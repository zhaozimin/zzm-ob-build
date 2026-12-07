# zzm-ob-plugin-builder/

> L2 | 父级: `../../CLAUDE.md`

- `SKILL.md` — 接收初始化选择和需求，驱动开发、测试和后续调试。
- `LICENSE` — 随 Skill 分发的 MIT 许可证。与仓库根目录的许可证一致。
- `assets/intake.html` — 七步辅助填写表。SKILL.md 用默认浏览器直接打开它。左栏显示位置示意与步骤完成度，右栏逐步填写。本步完成才能进下一步。第 1 步收插件名称与测试库。名称可留空，由 AI 起名。触发入口与显示位置分开多选。末步复制的提示词即需求单，调用行使用`zzm-ob-plugin-builder`，保留文字调用格式。页头「个人知识管理」试课票根仿 edu 30 天体验课票根，按网络选择 edu 的 .cn 或 .com，直达体验课页 `?p=u` 并带来源标记 `src=ob-skill`。右栏高度随视口固定，步骤内容在栏内滚动。
- `assets/zzm.css` — 设计系统 v0.11.0 锁版本副本，来源 ui.zhaozimin。intake.html 只从这里取颜色、光影、按钮、卡片和输入槽。升级时整份替换，不手改。
- `assets/favicon.png` — 填写表的 logo 与页签图标，来源 edu.zhaozimin。
- `references/vault-testing.md` — 从核对测试库到运行、取证和回退。
- `references/community-release.md` — 社区目录规则、提交前核对与审核状态。

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
