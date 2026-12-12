# zzm-ob做插件

把你的需求做成 Obsidian 插件。用需求表先写清要解决的问题和一个具体使用例子，再选启动方式、显示位置、可改项与测试库，然后让 AI 开发、安装和验收。也可以继续调试同一个插件，或准备提交到 Obsidian 社区目录。

## 安装

```bash
npx skills add zhaozimin/zzm-ob-build
```

从 Gitee 安装时使用同一款 Skill。

```bash
npx skills add https://gitee.com/ziminzhao/zzm-ob-build.git
```

安装时选择你正在使用的 AI 工具。只安装到当前项目可沿用默认选项。

## 使用

> 用 zzm-ob做插件，帮我做一个 Obsidian 插件。

AI 会打开需求表。填完后点「复制提示词」，再把需求粘贴回对话。AI 先出一份方案报告：左边是你的原话，右边是 AI 的理解；你没提到的细节写成「AI 补充」或选择题；还写明 AI 打算怎么做。你在报告里纠正、选择后复制反馈，通常两到三轮。报告里没有要改的地方时，复制「开工」，AI 才开始写插件。开发与验收需要能运行命令、访问项目文件的 AI 工具，以及 Obsidian 和你指定的测试库。首次开发使用 Node.js 和 npm。

Skill ID 为 `zzm-ob-plugin-builder`。

## 许可证

本 Skill 使用 [MIT 许可证](LICENSE)。
