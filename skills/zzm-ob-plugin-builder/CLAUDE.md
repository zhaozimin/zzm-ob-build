# zzm-ob-plugin-builder/

> L2 | 父级: `../../CLAUDE.md`

- `LICENSE` — 随 Skill 分发的 MIT 许可证。与仓库根目录的许可证一致。
- `SKILL.md` — 接收需求单并检查环境，按类型与逐句追问出方案报告，经检查脚本与用户确认后，再驱动开发、测试、装进日常库和后续调试。
- `assets/intake.html` — 用户进入 Skill 的唯一页面，由 `scripts/open-page.mjs` 打开。一页两区，由页头「1 看使用教程 → 2 填写需求」切换：教程区给没看过视频的人，讲先做哪三件事、准备、全程总览、八步详解、成果文件和卡住时的处理；填写区是六步向导，每步标题旁有一个问号，说明文字也写在这里。本文件只写结构与文字，页头、票根与底部操作条来自 ob-shell。
- `assets/intake.js` — 填写区的全部逻辑。左栏显示位置示意与步骤完成度，右栏逐步填写。本步完成才能进下一步。第 1 步收功能需求，其余选项都从需求推出；同一步可点名任意多款参考插件和想要的功能，此时具体例子可留空。触发入口与显示位置分开多选。可改项一步回显需求原文，取值为不需要、交给 AI 判断或用户列出。第 5 步收插件名称、测试库与交付方式（本地自用、发给别人用、社区上架）；名称可留空，由 AI 起名；测试库可选「还没有」，由 AI 带着新建。复制后再打开是空白表单，沿用测试库；清空或换新后，上一份可一键换回。末步复制的提示词即需求单。调用区写 Skill ID `zzm-ob-plugin-builder` 与中文名，不加 / 或 $，并附 GitHub 与国内线路（Gitee 加 npmmirror）两个安装源，安装位置为用户目录 `~/.agents/skills`。右栏高度随视口固定，步骤内容在栏内滚动。
- `assets/view.js` — 两区切换。没去过填写区的先显示教程，去过的直接显示填写区，记在浏览器本地；两边各记住滚动位置；复制提示词后可直达教程第 3 步。
- `assets/help.js` — 填写区每一步的问号说明。鼠标移上去弹出，移开收起；点一下固定，供触屏和键盘使用。说明里的链接直达教程对应小节。
- `assets/intake.css` — 页头两步切换与填写区的样式。
- `assets/guide.css` — 教程区的样式，规则都收在 `.guide` 与 `.toc` 之下。
- `assets/guide/` — 教程用的十张截图，取自 Obsidian 1.15.1 中文界面、填写表与示例插件「复习状态助手」。
- `assets/plan-report.html` — 开工前方案报告模板，单文件自包含。`#audit-catalog` 是追问维度与类型专项的唯一编号表；`#plan` 由 AI 每轮改写。与 zzm.css、ob-shell、logo.png 一起复制到插件工程 `plan/`，页头与填写表一致。`#prev` 存上一版数据，由 check-plan.mjs 嵌入。v2 起在原位置标红改过的字，并写明原来的内容；各版版式相同。页面依次显示逐句对照、操作过程、AI 打算怎么做与做好的标准、选择题、补充和折叠信息。`refs` 记录参考插件的出处与学到的功能，显示在折叠信息里。句子和做法可逐条纠正；自查缺项时顶部警示且不进入开工状态。草稿按方案内容的指纹保存，内容不同的方案不共用草稿。
- `assets/zzm.css` — 设计系统 v0.11.0 锁版本副本，来源 ui.zhaozimin。教程、填写表与方案报告只从这里取颜色、光影、按钮和卡片。升级时整份替换，不手改。
- `assets/ob-shell.css` — 教程、填写表与方案报告共用的外壳样式：版心、页头、品牌区、试课票根、输入槽、底部操作条。
- `assets/ob-shell.js` — 共用页头脚本：按网络选择 edu 的 .cn 或 .com，把票根指向体验课页 `?p=u` 并带来源标记 `src=ob-skill`。
- `assets/logo.png` — 两页的 logo 与页签图标，256px，取自 Eagle「EDU logo（macOS 圆角高光版）」。
- `assets/starter/` — 插件起步工程，TypeScript 加 esbuild，依赖版本锁定，`minAppVersion` 为 1.13.0。含 `manifest.json`、`package.json`、`tsconfig.json`、`esbuild.config.mjs`、`.gitignore` 与只做注册的 `src/main.ts`。新工程整份复制，占位 ID 为 `starter-id`。
- `references/vault-testing.md` — 测试库里的安装、实测、带用户测、取证和回退。
- `references/daily-vault.md` — 把验收过的插件装进用户日常库：装前只读检查、安装、装后交代、更新与换回。
- `references/sharing.md` — 打包发给别人：去掉只在用户电脑上成立的内容、写怎么用、打包、交给用户。
- `references/question-method.md` — 逐句追问法。U1–U11 通用维度，每项写明追问什么、默认做法和例子；规定细节只有三种去处。
- `references/plugin-types.md` — 九类插件的判断依据与专项问题，按插件做的动作多选。
- `references/settings-page.md` — 设置页排法。按功能数与行数判断分不分标签页，附标签页的实现代码、样式与验收步骤。
- `references/reference-plugin.md` — 学习参考插件：找源码、读懂用户点名的那一个功能、写进方案、按许可证决定能否用原代码。
- `references/user-habits.md` — 常见动作的全部路径。U1 据此列多选题。
- `scripts/open-page.mjs` — 用系统默认程序打开本地页面或文件夹，三个系统共用一条命令。
- `scripts/obsidian.mjs` — Obsidian 读取层：仓库列表、配置目录、命令行调用与成败判断、给用户看的界面步骤。另存插件工程总目录 `PROJECTS`。被 check-env.mjs、plugin.mjs、check-plan.mjs 与 find-plugin.mjs 引用。
- `scripts/check-env.mjs` — 环境门禁。检查 Node.js、下载源、Obsidian、测试库、命令行界面与安全模式，列出要用户办的事和点哪里。
- `scripts/plugin.mjs` — 安装与打包入口，测试库与日常库共用。`install` 装前备份、留源码快照、装后确认正在运行，目标库隐藏了左侧功能区时给出显示的步骤；`rollback` 换回旧版；`pack` 把实测过的版本连同安装说明打成压缩包，存进工程的 `安装包/`，写死本机路径或密钥时拒绝；`list` 读用户目录 `Obsidian插件/工程清单.json`，列出做过的插件与源码位置。
- `scripts/zip.mjs` — 生成标准 zip，中文文件名跨系统可读。只被 `plugin.mjs` 引用。
- `scripts/find-plugin.mjs` — 参考插件下载入口。按插件名、市场链接或 GitHub 地址找到仓库，把源码与文档存进 `Obsidian插件/参考插件/`，报告版本、许可证与入口文件；重名或找不到时列候选。GitHub 连不上时走 jsDelivr。
- `scripts/check-plan.mjs` — 方案报告门禁。无参数时核对编号表与两份参考文档、填写表的问号说明、文档与网页的链接、成员清单一致；带报告路径时核对数据完整、自查齐全、设置页分不分标签页有结论、参考插件有出处且学来的动作写进逐句对照、外壳文件同版本，并把同目录上一版的 `#plan` 嵌入报告。
- `references/community-release.md` — 社区目录规则、提交前核对与审核状态。

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
