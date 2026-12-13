# zzm-ob做插件

把你的需求做成 Obsidian 插件。自带使用教程，没做过插件也能跟着做。用需求表先写清要解决的问题和一个具体使用例子，再选启动方式、显示位置、可改项与测试库，然后让 AI 开发、安装和验收。看中了某款开源插件的一个功能，也可以让 AI 去学。先在测试库里试，满意后装进你的日常库，还能打包发给别人。也可以继续调试同一个插件，或准备提交到 Obsidian 社区目录。

## 安装

### 让 AI 帮你安装

复制这段话，发给任意一个 AI 工具：

```text
请帮我安装「zzm-ob做插件」这个 Skill，它能把我的需求做成 Obsidian 插件。

1. 执行：npx skills add zhaozimin/zzm-ob-build -g -y
   装不上时改用国内线路：npx --registry=https://registry.npmmirror.com skills add https://gitee.com/ziminzhao/zzm-ob-build.git -g -y
2. 必须装到用户目录 ~/.agents/skills，让我电脑上的所有 AI 工具共用。不要装进当前项目文件夹，也不要只装给你自己。
3. 装好后确认 ~/.agents/skills/zzm-ob-plugin-builder/SKILL.md 存在。如果你只读取自己的 Skill 目录，就在那里建一个指向它的链接，不要复制第二份。
4. 完成后告诉我装在哪里，然后读取这个 SKILL.md，按其中的说明打开使用教程和需求填写表。
```

### 自己用命令安装

```bash
npx skills add zhaozimin/zzm-ob-build -g -y
```

装不上时改用国内线路，从 Gitee 和国内 npm 镜像安装同一款 Skill。

```bash
npx --registry=https://registry.npmmirror.com skills add https://gitee.com/ziminzhao/zzm-ob-build.git -g -y
```

要更新到新版本，再执行一次安装命令。

`-g` 表示装到用户目录 `~/.agents/skills`。装一次，这台电脑上的 AI 工具共用同一份。不加 `-g` 会装进当前项目，换个项目就用不了。

Codex、Cursor、OpenCode 等工具直接读取 `~/.agents/skills`。Claude Code、Hermes 等工具读取自己的目录，需要一个指向 `~/.agents/skills` 的链接。某个工具没有识别到这款 Skill 时，保留 `universal`，把它的 ID 加在后面：

```bash
npx skills add zhaozimin/zzm-ob-build -g -a universal claude-code hermes-agent -y
```

## 使用

> 用 zzm-ob做插件，帮我做一个 Obsidian 插件。

1. **看教程**：AI 在浏览器里打开一个页面，先显示使用教程。看完点「去填写需求」，切到需求表。
2. **填需求**：一共六步。哪一步不懂，把鼠标移到标题旁的问号上。想学某款插件的功能时，写插件名或 GitHub 地址，数量不限。填完点「复制提示词」，粘贴回对话。
3. **备环境**：AI 检查 Node.js、网络、Obsidian 和测试库，缺什么就告诉你点哪里。没有测试库时，AI 带你新建。
4. **核对方案**：AI 把需求逐句写成方案报告。你纠正、选择、补充后复制反馈，通常两到三轮。没有要改的地方时，复制「开工」。
5. **开发与实测**：AI 写插件，装进测试库，按方案里的标准逐条测试。
6. **装进日常库**：你试用满意后，AI 先做只读检查，经你同意再安装。每次更新前自动备份，可以换回旧版。
7. **发给别人**：需要时，AI 把插件打成一个压缩包，里面是插件文件夹和一份安装说明。对方解压，照着说明装就能用。

源码、方案和备份放在用户目录的 `Obsidian插件/<插件 ID>/`。以后换一个新对话，说「改一下 <插件名>」就能接着改。

需要能运行命令、读写文件的 AI 工具，Obsidian 1.13 或更新版本，以及 Node.js 20 或更新版本。目前在 macOS 上完成了实测，Windows 和 Linux 尚未实测。

Skill ID 为 `zzm-ob-plugin-builder`。

## 许可证

本 Skill 使用 [MIT 许可证](LICENSE)。
