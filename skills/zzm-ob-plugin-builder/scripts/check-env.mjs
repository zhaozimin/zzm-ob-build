#!/usr/bin/env node
/*
  [INPUT]: 依赖同目录 obsidian.mjs；参数为需求单里的「测试库」一栏：仓库名、文件夹路径，或「还没有，请带我新建」。
  [OUTPUT]: 逐项检查 Node.js、npm 下载源、Obsidian、测试库、命令行界面与安全模式，打印已就绪的项和要用户办的事（含点哪里）。有事要办时退出码为 1。
  [POS]: 收到需求单后的第一道门禁。SKILL.md 第 1 节要求先跑它。只读，不改任何文件和设置。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STEPS, VAULT_NEW, cleanPath, cliVersion, configDir, findVaults, readApp, restricted } from './obsidian.mjs';

const MIN_NODE = 20;
const MIN_OBSIDIAN = [1, 13]; // 起步工程与设置页写法要求的最低版本
const MIRROR = 'https://registry.npmmirror.com';
const DAILY_NOTES = 200; // 笔记多于此数的仓库，多半是日常库

const ready = [];
const now = []; // 写方案前要办
const later = []; // 装进测试库前要办

// ============================================================
//  开发工具
// ============================================================
const reachable = (registry) => fetch(`${registry.replace(/\/$/, '')}/obsidian`, { method: 'HEAD', signal: AbortSignal.timeout(6000) }).then((r) => r.ok, () => false);

async function checkTools() {
  ready.push(`Node.js ${process.versions.node}`);
  let registry;
  try { registry = execSync('npm config get registry', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch {
    later.push('找不到 npm。到 https://nodejs.org 下载 LTS 版重新安装，npm 会一起装上。');
    return;
  }
  if (await reachable(registry)) ready.push(`依赖下载源可用：${registry}`);
  else if (await reachable(MIRROR)) ready.push(`依赖下载源 ${registry} 连不上，国内镜像可用。安装依赖时用：npm install --registry=${MIRROR}`);
  else later.push('依赖下载源和国内镜像都连不上。检查网络或代理后再试。');
}

// ============================================================
//  测试库
// ============================================================
function checkVault(app, query) {
  if (!query || query === VAULT_NEW) {
    now.push(`还没有测试库。${STEPS.createVault}建好后回到对话说「建好了」。`);
    return null;
  }
  const found = findVaults(app, query);
  if (found.length > 1) {
    now.push(`有 ${found.length} 个仓库都叫「${query}」，请用户选一个：\n${found.map((v) => `     ${v.path}`).join('\n')}`);
    return null;
  }
  if (!found.length) {
    const path = cleanPath(query);
    if (existsSync(join(path, 'package.json'))) now.push(`「${query}」是放代码的文件夹，不是 Obsidian 仓库。请用户换成测试库。`);
    else if (existsSync(path)) now.push(`「${query}」还没有用 Obsidian 打开过。确认它就是测试库后：${STEPS.openFolder}`);
    else now.push(`找不到叫「${query}」的仓库。这台电脑上的仓库有：${app.vaults.map((v) => v.name).join('、') || '一个也没有'}。请用户选一个，或新建：${STEPS.createVault}`);
    return null;
  }
  const [vault] = found;
  const config = configDir(vault.path);
  if (!config) {
    now.push(`「${vault.name}」还没有打开过，缺少配置。请用户在 Obsidian 里打开它一次。`);
    return null;
  }
  const notes = readdirSync(vault.path, { recursive: true }).filter((f) => f.endsWith('.md')).length;
  const enabled = join(config, 'community-plugins.json');
  const plugins = existsSync(enabled) ? JSON.parse(readFileSync(enabled, 'utf8')) : [];
  const summary = `「${vault.name}」，${notes} 篇笔记，已启用第三方插件：${plugins.join('、') || '无'}`;
  if (notes > DAILY_NOTES) now.push(`测试库 ${summary}。它像是日常库。请用户确认，或新建一个：${STEPS.createVault}`);
  else ready.push(`测试库 ${summary}\n     路径：${vault.path}\n     仓库 ID：${vault.id}`);
  return vault;
}

// ============================================================
//  Obsidian 命令行与安全模式
// ============================================================
function checkCli(app, vault) {
  if (!app.cliEnabled) { later.push(`命令行界面没有打开，AI 无法自动测试。${STEPS.enableCli}`); return; }
  const number = cliVersion();
  if (!number) { later.push(`命令行连不上 Obsidian。${STEPS.restartApp}`); return; }
  const [major, minor] = number.split('.').map(Number);
  if (major < MIN_OBSIDIAN[0] || (major === MIN_OBSIDIAN[0] && minor < MIN_OBSIDIAN[1])) later.push(`Obsidian ${number} 太旧，至少要 ${MIN_OBSIDIAN.join('.')}。打开「设置 → 关于」，点「检查更新」。`);
  else ready.push(`Obsidian ${number}，命令行可用`);
  if (!vault) return;
  if (!vault.open) { later.push(`测试库没有打开。请用户在 Obsidian 里打开「${vault.name}」。`); return; }
  const safeMode = restricted(vault.id);
  if (safeMode) later.push(`「${vault.name}」开着安全模式，插件装了也不会运行。${STEPS.leaveRestricted}`);
  else if (safeMode === false) ready.push('测试库已退出受限模式，可以运行插件');
  else later.push(`问不到「${vault.name}」的安全模式状态。请用户在 Obsidian 里切到这个仓库，等它加载完再试。`);
}

// ============================================================
//  入口
// ============================================================
if (Number(process.versions.node.split('.')[0]) < MIN_NODE) {
  console.log(`Node.js 版本太旧（${process.versions.node}），至少要 ${MIN_NODE}。请用户到 https://nodejs.org 下载 LTS 版，安装后重新打开 AI 工具，再运行本检查。`);
  process.exit(1);
}
await checkTools();
const app = readApp();
if (!app) now.push('这台电脑没有安装 Obsidian，或装好后还没打开过。到 https://obsidian.md/download 下载安装，打开一次。');
else checkCli(app, checkVault(app, process.argv[2]?.trim()));

const print = (title, items) => { if (items.length) console.log(`${title}\n${items.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}\n`); };
print('已就绪', ready);
print('现在要办（办完才能写方案）', now);
print('测试前要办（可以和写方案同时进行）', later);
console.log(now.length + later.length ? `还差 ${now.length + later.length} 项。一次告诉用户，办完后重新运行本检查。` : '全部就绪。');
process.exitCode = now.length + later.length ? 1 : 0;
