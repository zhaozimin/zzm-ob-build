/*
  [INPUT]: 读取 Obsidian 的仓库登记文件 obsidian.json 与仓库的配置目录；调用本机的 obsidian 命令。
  [OUTPUT]: 导出 readApp（应用状态与仓库列表）、findVaults（按名字或路径找仓库）、configDir（仓库配置目录）、cli（调用命令行并判断成败）、cliVersion（Obsidian 版本，连不上为 null）、restricted（仓库是否开着安全模式，问不到为 null）、STEPS（给用户看的界面步骤）、VAULT_NEW（需求单里「没有测试库」的写法）、PROJECTS（插件工程、工程清单与参考源码的总目录）。
  [POS]: check-env.mjs、plugin.mjs、check-plan.mjs 与 find-plugin.mjs 共用的 Obsidian 读取层与常量。只读，不改任何仓库。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';

export const VAULT_NEW = '还没有，请带我新建';
export const PROJECTS = join(homedir(), 'Obsidian插件');

// 界面文字取自 Obsidian 简体中文界面
export const STEPS = {
  createVault: '点 Obsidian 左下角的仓库名 → 管理仓库… → 「新建仓库」右边的「创建」→ 名称填「插件测试库」→ 选一个位置 → 创建。再在新仓库里打开「设置 → 第三方插件」，点「退出受限模式」。',
  openFolder: '点 Obsidian 左下角的仓库名 → 管理仓库… → 「打开本地仓库」右边的「打开」→ 选中这个文件夹。',
  enableCli: '打开「设置 → 关于」，滑到最下面，打开「命令行界面」，再按弹出的提示点「注册」。看不到这一项时，到 https://obsidian.md/download 下载最新安装包，重新安装一次，笔记不受影响。',
  restartApp: '完全退出 Obsidian（Mac 按 ⌘Q，Windows 关掉所有窗口），再重新打开。',
  leaveRestricted: '在这个仓库里打开「设置 → 第三方插件」，点「退出受限模式」。退出后，这个仓库里的第三方插件才能运行。',
  showRibbon: '打开「设置 → 界面」，打开「显示功能区」，窗口最左侧会出现一列图标。',
  enablePlugin: '打开「设置 → 第三方插件」，在「已安装插件」里找到它，打开右边的开关。列表里没有时，先点「已安装插件」右边的「重新加载插件」图标。',
};

// ============================================================
//  应用状态
// ============================================================
const APP_DIRS = {
  darwin: () => [join(homedir(), 'Library/Application Support/obsidian')],
  win32: () => [join(process.env.APPDATA ?? join(homedir(), 'AppData/Roaming'), 'obsidian')],
  linux: () => [
    join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'obsidian'),
    join(homedir(), '.var/app/md.obsidian.Obsidian/config/obsidian'),
    join(homedir(), 'snap/obsidian/current/.config/obsidian'),
  ],
};

export function readApp() {
  const dir = (APP_DIRS[process.platform] ?? APP_DIRS.linux)().find((d) => existsSync(join(d, 'obsidian.json')));
  if (!dir) return null;
  const data = JSON.parse(readFileSync(join(dir, 'obsidian.json'), 'utf8'));
  const vaults = Object.entries(data.vaults ?? {}).map(([id, v]) => ({ id, name: basename(v.path), path: v.path, open: Boolean(v.open) }));
  return { cliEnabled: Boolean(data.cli), vaults: vaults.filter((v) => existsSync(v.path)) };
}

// ============================================================
//  仓库
// ============================================================
const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
// 从文件管理器复制的路径常带引号；~ 由终端展开，这里要自己展开
export const cleanPath = (text) => text.trim().replace(/^(["'])(.*)\1$/, '$2').replace(/^~(?=$|[\\/])/, homedir());
export const findVaults = (app, query) => {
  const text = cleanPath(query);
  return app.vaults.filter((v) => v.name === text || v.id === text || real(v.path) === real(text));
};

// 默认是 .obsidian，用户可以改名，所以按里面的文件认
export function configDir(vaultPath) {
  const isConfig = (name) => existsSync(join(vaultPath, name, 'app.json')) || existsSync(join(vaultPath, name, 'core-plugins.json'));
  const name = ['.obsidian', ...readdirSync(vaultPath).filter((n) => n.startsWith('.'))].find(isConfig);
  return name ? join(vaultPath, name) : null;
}

// ============================================================
//  命令行：出错时退出码也是 0，只能看输出文字。
//  报错的说法会变，查状态时只认正确答案的格式，其余一律算没问到
// ============================================================
// 仓库窗口重新载入时，发出去的命令会丢，进程一直不退，且不理会 SIGTERM，所以限时并强制结束
export function cli(...args) {
  const run = spawnSync('obsidian', args, { encoding: 'utf8', timeout: 5000, killSignal: 'SIGKILL' });
  const text = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
  return { ok: !run.error && run.status === 0 && !/^(Error:|Vault not found|The CLI is unable|Command line interface is not enabled)/m.test(text), text };
}
export const cliVersion = () => cli('version').text.match(/^\d+\.\d+\.\d+/m)?.[0] ?? null;
export const restricted = (vaultId) => ({ on: true, off: false })[cli(`vault=${vaultId}`, 'plugins:restrict').text] ?? null;
