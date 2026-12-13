/*
  [INPUT]: 依赖 obsidian 的 Plugin。
  [OUTPUT]: 默认导出插件类，Obsidian 启用插件时调用 onload。
  [POS]: 插件入口。只做注册：命令、菜单、视图、事件和设置页。功能写在同目录的其他文件里。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { Plugin } from 'obsidian';

export default class extends Plugin {
	async onload(): Promise<void> {}
}
