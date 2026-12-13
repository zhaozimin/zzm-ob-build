#!/usr/bin/env node
/*
  [INPUT]: 依赖同目录 obsidian.mjs 与 zip.mjs；读取插件工程的 manifest.json、main.js、styles.css、LICENSE、怎么用.txt 与源码。
  [OUTPUT]: 四个命令。list 列出做过的插件与源码位置；install 把工程的构建产物装进一个仓库，装前备份、装后确认正在运行；rollback 换回装之前的版本；pack 把实测过的版本打成压缩包，附安装说明，存进工程的 安装包/，发给别人解压即可安装。源码快照与备份写入工程的 backups/，工程清单写入用户目录的「Obsidian插件/工程清单.json」。
  [POS]: 安装与打包的唯一入口，测试库与日常库共用。SKILL.md 第 3、4、5 节调用它。不退出受限模式，不删除用户的插件数据。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { PROJECTS, STEPS, cli, cliVersion, configDir, findVaults, readApp, restricted } from './obsidian.mjs';
import { zip } from './zip.mjs';

const INDEX = join(PROJECTS, '工程清单.json');
const PACKAGES = '安装包';
const HOW_TO = '怎么用.txt';
const PRODUCTS = ['main.js', 'manifest.json', 'styles.css'];
const NOT_SOURCE = new Set(['node_modules', 'backups', 'plan', PACKAGES, '.git', '.DS_Store']);
const USAGE = `用法：
  node plugin.mjs list
  node plugin.mjs install <工程目录> <仓库名或路径> [--replace]
  node plugin.mjs rollback <工程目录> <仓库名或路径> [备份名]
  node plugin.mjs pack <工程目录>`;

class Stop extends Error {}
const stop = (message) => { throw new Stop(message); };
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const stamp = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 23).replace('T', '_').replace(/:/g, '').replace('.', '-'); }; // 2026-12-12_062322-123
const STAMP_LENGTH = 21;

// ============================================================
//  工程清单：换一个对话，也能找到上次做的插件
// ============================================================
const readIndex = () => (existsSync(INDEX) ? readJson(INDEX) : {});
function record(manifest, project, vault) {
  const index = readIndex();
  const entry = (index[manifest.id] ??= { installed: {} });
  Object.assign(entry, { name: manifest.name, project });
  entry.installed[vault.path] = { version: manifest.version, at: stamp() };
  try {
    mkdirSync(PROJECTS, { recursive: true });
    writeFileSync(INDEX, `${JSON.stringify(index, null, 2)}\n`);
  } catch (e) { console.log(`提醒：工程清单没有写成（${e.message}）。把源码位置告诉用户：${project}`); }
}
function list() {
  const entries = Object.entries(readIndex());
  if (!entries.length) { console.log(`还没有记录。新工程默认放在 ${PROJECTS}`); return; }
  for (const [id, e] of entries) {
    console.log(`${e.name}（${id}）\n  源码：${e.project}${existsSync(e.project) ? '' : '（文件夹已不在）'}`);
    for (const [path, v] of Object.entries(e.installed)) console.log(`  已装：${path}，${v.version}，${v.at}`);
  }
}

// ============================================================
//  定位与校验
// ============================================================
function readProject(dir) {
  const project = resolve(dir);
  if (!existsSync(join(project, 'manifest.json'))) stop(`${project} 里没有 manifest.json，不是插件工程。`);
  const manifest = readJson(join(project, 'manifest.json'));
  if (manifest.id === 'starter-id' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(manifest.id ?? '')) stop(`插件 ID「${manifest.id}」不能用。只用小写英文和连字符，例如 review-helper。`);
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version ?? '')) stop(`版本号「${manifest.version}」格式不对，应为 1.0.0 这样的三段数字。`);
  return { project, manifest };
}
function newest(dir) {
  return Math.max(0, ...readdirSync(dir, { withFileTypes: true }).filter((f) => !NOT_SOURCE.has(f.name)).map((f) => (f.isDirectory() ? newest(join(dir, f.name)) : statSync(join(dir, f.name)).mtimeMs)));
}
function requireBuild(project) {
  const main = join(project, 'main.js');
  if (!existsSync(main)) stop('还没有 main.js。先在工程目录运行 npm run build。');
  if (existsSync(join(project, 'src')) && newest(join(project, 'src')) > statSync(main).mtimeMs) stop('源码比 main.js 新，装进去的会是旧版。先运行 npm run build。');
}
function locate(query, id) {
  const found = findVaults(readApp() ?? { vaults: [] }, query);
  if (found.length !== 1) stop(found.length ? `有 ${found.length} 个仓库叫「${query}」，改用完整路径。` : `找不到仓库「${query}」。`);
  const config = configDir(found[0].path) ?? stop(`「${query}」缺少配置目录，请用户在 Obsidian 里打开它一次。`);
  return { vault: found[0], target: join(config, 'plugins', id) };
}

// ============================================================
//  启用并确认：安全模式下命令行也会回答 Enabled，所以只认真正运行着的版本号
// ============================================================
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function activate(vault, manifest) {
  const at = `vault=${vault.id}`;
  const byHand = (why) => { console.log(`${why}\n请用户自己启用：${STEPS.enablePlugin}已经启用的，关掉再打开一次，换成新版。`); return false; };
  if (!vault.open || !cliVersion()) return byHand('命令行连不上这个仓库，文件已装好，但还没有确认插件在运行。');
  if (restricted(vault.id)) return byHand(`「${vault.name}」开着安全模式，插件不会运行。先${STEPS.leaveRestricted}`);
  const running = () => cli(at, 'eval', `code=app.plugins.plugins[${JSON.stringify(manifest.id)}]?.manifest.version ?? ""`).text.includes(`=> ${manifest.version}`);
  const known = () => cli(at, 'plugin', `id=${manifest.id}`).ok;
  if (!known()) { cli(at, 'reload'); for (let i = 0; i < 10 && !known(); i++) await pause(1000); }
  cli(at, 'plugin:enable', `id=${manifest.id}`, 'filter=community');
  cli(at, 'plugin:reload', `id=${manifest.id}`);
  for (let i = 0; i < 10; i++) { if (running()) { console.log(`已确认：${manifest.name} ${manifest.version} 正在「${vault.name}」里运行。`); return true; } await pause(500); }
  return byHand(`装好了，但 ${manifest.version} 没有运行起来。错误记录：\n${cli(at, 'dev:errors').text}`);
}

// Obsidian 1.15 起，新建的仓库默认隐藏左侧功能区，插件的图标也跟着看不见
function remindRibbon(vault, target) {
  const look = join(target, '../../appearance.json');
  const hidden = existsSync(look) && readJson(look).showRibbon === false;
  if (hidden && readFileSync(join(target, 'main.js'), 'utf8').includes('addRibbonIcon')) console.log(`要告诉用户：「${vault.name}」没有显示左侧功能区，看不到插件的图标。${STEPS.showRibbon}`);
}

// ============================================================
//  安装与换回
// ============================================================
const snapshotOf = (project, manifest) => join(project, 'backups', '源码', manifest.version);
function backup(project, vault, target, label) {
  const dir = join(project, 'backups', vault.name, `${label}_${stamp()}`);
  cpSync(target, dir, { recursive: true });
  return dir;
}
async function install(dir, query, replace) {
  const { project, manifest } = readProject(dir);
  requireBuild(project);
  const { vault, target } = locate(query, manifest.id);
  if (existsSync(join(target, 'manifest.json'))) {
    const old = readJson(join(target, 'manifest.json'));
    const ours = readIndex()[manifest.id]?.installed[vault.path];
    if (!ours && !replace && (old.name !== manifest.name || old.author !== manifest.author)) stop(`「${vault.name}」里已经有另一个 ID 相同的插件：${old.name}（作者 ${old.author}）。换一个 ID；确实要替换它时，得到用户同意后加 --replace。`);
    console.log(`已备份旧版 ${old.version}：${backup(project, vault, target, old.version)}`);
  }
  const snapshot = snapshotOf(project, manifest);
  rmSync(snapshot, { recursive: true, force: true });
  for (const name of readdirSync(project)) if (!NOT_SOURCE.has(name)) cpSync(join(project, name), join(snapshot, name), { recursive: true });

  mkdirSync(target, { recursive: true });
  for (const name of PRODUCTS) {
    if (existsSync(join(project, name))) cpSync(join(project, name), join(target, name));
    else rmSync(join(target, name), { force: true });
  }
  record(manifest, project, vault);
  console.log(`已装入：${target}`);
  remindRibbon(vault, target);
  return activate(vault, manifest);
}
async function rollback(dir, query, name) {
  const { project, manifest } = readProject(dir);
  const { vault, target } = locate(query, manifest.id);
  const root = join(project, 'backups', vault.name);
  const saved = existsSync(root) ? readdirSync(root).filter((n) => existsSync(join(root, n, 'manifest.json'))).sort((a, b) => a.slice(-STAMP_LENGTH).localeCompare(b.slice(-STAMP_LENGTH))) : [];
  if (!saved.length) stop(`「${vault.name}」里是第一次安装，没有旧版可换。不想用时，请用户在「设置 → 第三方插件」里关掉或卸载它。`);
  const pick = name ?? saved.at(-1);
  if (!saved.includes(pick)) stop(`没有叫「${pick}」的备份。现有：${saved.join('、')}`);
  console.log(`换回前先备份现在的版本：${backup(project, vault, target, '换回前')}`);
  rmSync(target, { recursive: true });
  cpSync(join(root, pick), target, { recursive: true });
  const old = readJson(join(target, 'manifest.json'));
  record(old, project, vault);
  console.log(`已换回：${pick}。其他备份：${saved.filter((n) => n !== pick).join('、') || '无'}`);
  return activate(vault, old);
}

// ============================================================
//  打包：只打装过、测过的那一版。设置文件 data.json 是用户自己的，不进包
// ============================================================
const SECRET = /\b(sk-[\w-]{20,}|gh[pousr]_\w{30,}|AIza[\w-]{30,}|AKIA[A-Z0-9]{16})/;
function requireShareable(project, manifest, products) {
  const tested = snapshotOf(project, manifest);
  const same = (name) => existsSync(join(tested, name)) && readFileSync(join(tested, name)).equals(readFileSync(join(project, name)));
  if (!products.every(same)) stop(`${manifest.version} 还没有装进仓库测过，或测过以后又改了。先升版本号、构建、装进测试库实测，再打包。`);
  const code = products.map((name) => readFileSync(join(project, name), 'utf8')).join('\n');
  if (code.includes('sourceMappingURL=data:')) stop('main.js 是调试用的构建，里面带着源码。运行 npm run build 后重新安装实测，再打包。');
  // Windows 路径写进代码后，反斜杠会变成两个
  const personal = [homedir(), ...(readApp()?.vaults ?? []).map((v) => v.path)].find((p) => code.includes(p) || code.includes(JSON.stringify(p).slice(1, -1)));
  if (personal) stop(`插件里写死了这台电脑的路径 ${personal}，别人用不了。改成设置项，重新构建并实测后再打包。`);
  if (SECRET.test(code)) stop('插件里有像密钥的内容，发出去等于公开。改成让使用者在设置页填自己的，重新构建并实测后再打包。');
}
const installGuide = (m, howTo) => `${m.name} ${m.version}
${m.description ?? ''}

【需要什么】
Obsidian ${m.minAppVersion} 或更新的版本，在「设置 → 关于」里看。${m.isDesktopOnly ? '只能在电脑上用。' : ''}

【怎么装】
1. 用 Obsidian 打开你要装插件的仓库。
2. 打开「设置 → 第三方插件」。看到「退出受限模式」时，点它。
3. 找到「已安装插件」这一行，点右边的文件夹图标（打开插件文件夹）。
4. 把「${m.id}」整个文件夹拖进去。
5. 回到 Obsidian，点同一行的刷新图标（重新加载插件）。
6. 在下面的列表里找到「${m.name}」，打开右边的开关。

【怎么用】
${howTo}

【以后更新】
打开新版的「${m.id}」文件夹，把里面的文件拖进原来的「${m.id}」文件夹，选「替换」。不要替换整个文件夹，否则你改过的设置会丢。再把插件的开关关掉、打开一次。
`;
function pack(dir) {
  const { project, manifest } = readProject(dir);
  requireBuild(project);
  const products = PRODUCTS.filter((name) => existsSync(join(project, name)));
  requireShareable(project, manifest, products);
  const howTo = existsSync(join(project, HOW_TO)) ? readFileSync(join(project, HOW_TO), 'utf8').trim() : '';
  if (!howTo) stop(`收到的人不知道怎么用。先在工程目录写「${HOW_TO}」，三到六行：先准备什么、点哪里、会看到什么、在哪里改设置。`);

  const inside = [...products, ...(existsSync(join(project, 'LICENSE')) ? ['LICENSE'] : [])];
  const file = join(project, PACKAGES, `${manifest.name.replace(/[\\/:*?"<>|]/g, '-')}-${manifest.version}.zip`);
  mkdirSync(join(project, PACKAGES), { recursive: true });
  writeFileSync(file, zip([
    ['安装说明.txt', Buffer.from(`\uFEFF${installGuide(manifest, howTo)}`)], // 开头的标记让各系统的记事本都认出中文
    ...inside.map((name) => [`${manifest.id}/${name}`, readFileSync(join(project, name))]),
  ]));
  console.log(`已打包：${file}\n包里有：安装说明.txt、${manifest.id}/（${inside.join('、')}）`);
}

// ============================================================
//  入口
// ============================================================
const [command, ...rest] = process.argv.slice(2);
const args = rest.filter((a) => !a.startsWith('--'));
try {
  if (command === 'list') list();
  else if (command === 'install' && args.length === 2) process.exitCode = (await install(...args, rest.includes('--replace'))) ? 0 : 1;
  else if (command === 'rollback' && args.length >= 2) process.exitCode = (await rollback(...args)) ? 0 : 1;
  else if (command === 'pack' && args.length === 1) pack(...args);
  else stop(USAGE);
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
