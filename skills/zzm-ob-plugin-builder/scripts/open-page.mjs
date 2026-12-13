#!/usr/bin/env node
/*
  [INPUT]: 参数为一个本地 HTML 文件或文件夹的路径。
  [OUTPUT]: 用系统默认程序打开它：网页用浏览器，文件夹用访达或资源管理器。打印绝对路径，供打不开时手动打开。
  [POS]: 教程与填写表、方案报告、安装包文件夹的唯一打开方式。三个系统、各种终端共用一条命令。只用 Node 内置模块。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(process.argv[2] ?? '');
if (!process.argv[2] || !existsSync(file)) {
  console.error(`找不到文件：${file}`);
  process.exit(1);
}
// 直接启动打开程序，不经过终端解析，路径里的空格和中文不受影响
const OPENERS = { darwin: 'open', win32: 'explorer.exe' };
const child = spawn(OPENERS[process.platform] ?? 'xdg-open', [file], { detached: true, stdio: 'ignore' });
child.on('error', () => {
  console.error(`没能自动打开。请用户手动打开：${file}`);
  process.exitCode = 1;
});
child.on('spawn', () => {
  child.unref();
  console.log(`已打开：${file}`);
});
