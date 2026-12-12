# zzm-ob做插件

把你的需求做成 Obsidian 插件。用需求表先写清要解决的问题和一个具体使用例子，再选启动方式、显示位置、可改项与测试库，然后让 AI 开发、安装和验收。也可以继续调试同一个插件，或准备提交到 Obsidian 社区目录。

## 安装

### 让 AI 帮你安装

复制这段话，发给任意一个 AI 工具：

```text
请帮我安装「zzm-ob做插件」这个 Skill，它能把我的需求做成 Obsidian 插件。

1. 执行：npx skills add zhaozimin/zzm-ob-build -g -y
   GitHub 连不上时改用：npx skills add https://gitee.com/ziminzhao/zzm-ob-build.git -g -y
2. 必须装到用户目录 ~/.agents/skills，让我电脑上的所有 AI 工具共用。不要装进当前项目文件夹，也不要只装给你自己。
3. 装好后确认 ~/.agents/skills/zzm-ob-plugin-builder/SKILL.md 存在。如果你只读取自己的 Skill 目录，就在那里建一个指向它的链接，不要复制第二份。
4. 完成后告诉我装在哪里，然后读取这个 SKILL.md，打开需求填写表，让我开始填写。
```

### 自己用命令安装

```bash
npx skills add zhaozimin/zzm-ob-build -g -y
```

GitHub 连不上时，从 Gitee 安装同一款 Skill。

```bash
npx skills add https://gitee.com/ziminzhao/zzm-ob-build.git -g -y
```

`-g` 表示装到用户目录 `~/.agents/skills`。装一次，这台电脑上的 AI 工具共用同一份。不加 `-g` 会装进当前项目，换个项目就用不了。

Codex、Cursor、OpenCode 等工具直接读取 `~/.agents/skills`。Claude Code、Hermes 等工具读取自己的目录，需要一个指向 `~/.agents/skills` 的链接。某个工具没有识别到这款 Skill 时，保留 `universal`，把它的 ID 加在后面：

```bash
npx skills add zhaozimin/zzm-ob-build -g -a universal claude-code hermes-agent -y
```

## 使用

> 用 zzm-ob做插件，帮我做一个 Obsidian 插件。

AI 会打开需求表。填完后点「复制提示词」，再把需求粘贴回对话。AI 先出一份方案报告：左边是你的原话，右边是 AI 的理解；你没提到的细节写成「AI 补充」或选择题；还写明 AI 打算怎么做。你在报告里纠正、选择后复制反馈，通常两到三轮。报告里没有要改的地方时，复制「开工」，AI 才开始写插件。开发与验收需要能运行命令、访问项目文件的 AI 工具，以及 Obsidian 和你指定的测试库。首次开发使用 Node.js 和 npm。

Skill ID 为 `zzm-ob-plugin-builder`。

## 许可证

本 Skill 使用 [MIT 许可证](LICENSE)。
