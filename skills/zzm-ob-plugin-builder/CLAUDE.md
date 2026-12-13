# zzm-ob-plugin-builder/

> L2 | 父级: `../../CLAUDE.md`

- `LICENSE` — 随 Skill 分发的 MIT 许可证。与仓库根目录的许可证一致。
- `SKILL.md` — 接收需求单并检查环境，按类型与逐句追问出方案报告，经检查脚本与用户确认后，再驱动开发、测试、装进日常库和后续调试。
- `assets/intake.html` — 六步辅助填写表。由 `scripts/open-page.mjs` 打开。左栏显示位置示意与步骤完成度，右栏逐步填写。本步完成才能进下一步。第 1 步收功能需求，其余选项都从需求推出。触发入口与显示位置分开多选。可改项一步回显需求原文，取值为不需要、交给 AI 判断或用户列出。第 5 步收插件名称、测试库与交付方式；名称可留空，由 AI 起名；测试库可选「还没有」，由 AI 带着新建。复制后再打开是空白表单，沿用测试库；清空或换新后，上一份可一键换回。末步复制的提示词即需求单。调用区写 Skill ID `zzm-ob-plugin-builder` 与中文名，不加 / 或 $，并附 GitHub 与国内线路（Gitee 加 npmmirror）两个安装源，安装位置为用户目录 `~/.agents/skills`。页头与试课票根来自 ob-shell。右栏高度随视口固定，步骤内容在栏内滚动。
- `assets/plan-report.html` — 开工前方案报告模板，单文件自包含。`#audit-catalog` 是追问维度与类型专项的唯一编号表；`#plan` 由 AI 每轮改写。与 zzm.css、ob-shell、logo.png 一起复制到插件工程 `plan/`，页头与填写表一致。`#prev` 存上一版数据，由 check-plan.mjs 嵌入。v2 起在原位置标红改过的字，并写明原来的内容；各版版式相同。页面依次显示逐句对照、操作过程、AI 打算怎么做与做好的标准、选择题、补充和折叠信息。句子和做法可逐条纠正；自查缺项时顶部警示且不进入开工状态。草稿按方案内容的指纹保存，内容不同的方案不共用草稿。
- `assets/zzm.css` — 设计系统 v0.11.0 锁版本副本，来源 ui.zhaozimin。填写表与方案报告只从这里取颜色、光影、按钮和卡片。升级时整份替换，不手改。
- `assets/ob-shell.css` — 填写表与方案报告共用的外壳样式：版心、页头、品牌区、试课票根、输入槽。
- `assets/ob-shell.js` — 共用页头脚本：按网络选择 edu 的 .cn 或 .com，把票根指向体验课页 `?p=u` 并带来源标记 `src=ob-skill`。
- `assets/logo.png` — 两页的 logo 与页签图标，256px，取自 Eagle「EDU logo（macOS 圆角高光版）」。
- `assets/starter/` — 插件起步工程，TypeScript 加 esbuild，依赖版本锁定，`minAppVersion` 为 1.13.0。含 `manifest.json`、`package.json`、`tsconfig.json`、`esbuild.config.mjs`、`.gitignore` 与只做注册的 `src/main.ts`。新工程整份复制，占位 ID 为 `starter-id`。
- `references/vault-testing.md` — 测试库里的安装、实测、带用户测、取证和回退。
- `references/daily-vault.md` — 把验收过的插件装进用户日常库：装前只读检查、安装、装后交代、更新与换回。
- `references/question-method.md` — 逐句追问法。U1–U11 通用维度，每项写明追问什么、默认做法和例子；规定细节只有三种去处。
- `references/plugin-types.md` — 九类插件的判断依据与专项问题，按插件做的动作多选。
- `references/settings-page.md` — 设置页排法。按功能数与行数判断分不分标签页，附标签页的实现代码、样式与验收步骤。
- `references/user-habits.md` — 常见动作的全部路径。U1 据此列多选题。
- `scripts/open-page.mjs` — 用系统默认浏览器打开本地页面，三个系统共用一条命令。
- `scripts/obsidian.mjs` — Obsidian 读取层：仓库列表、配置目录、命令行调用与成败判断、给用户看的界面步骤。被 check-env.mjs、plugin.mjs 与 check-plan.mjs 引用。
- `scripts/check-env.mjs` — 环境门禁。检查 Node.js、下载源、Obsidian、测试库、命令行界面与安全模式，列出要用户办的事和点哪里。
- `scripts/plugin.mjs` — 测试库与日常库共用的安装入口。`install` 装前备份、留源码快照、装后确认正在运行，目标库隐藏了左侧功能区时给出显示的步骤；`rollback` 换回旧版；`list` 读用户目录 `Obsidian插件/工程清单.json`，列出做过的插件与源码位置。
- `scripts/check-plan.mjs` — 方案报告门禁。无参数时核对编号表与两份参考文档、文档链接、成员清单一致；带报告路径时核对数据完整、自查齐全、设置页分不分标签页有结论与外壳文件同版本，并把同目录上一版的 `#plan` 嵌入报告。
- `references/community-release.md` — 社区目录规则、提交前核对与审核状态。

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
