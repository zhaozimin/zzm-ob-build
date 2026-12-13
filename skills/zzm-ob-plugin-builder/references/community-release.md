# 社区上架

这条路线以 Obsidian 官方当期规则和开发者面板为准。开工前和提交前用下列原文核对并记录日期。规则变更时按新规定调整。当前无法读到规则时仍可开发和测试，提交就绪状态记为待核对。

## 开工前

- 按 [Manifest](https://docs.obsidian.md/Reference/Manifest) 和 [插件提交要求](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins) 核对名称、ID、描述、命令 ID、最低应用版本和平台。查社区目录中的名称与 ID。使用 Node.js 或 Electron API 时核对桌面限定要求，并据实设置 `isDesktopOnly`。声明移动端时用目标设备验收。
- 对照 [开发者政策](https://docs.obsidian.md/community-directory/developer-policies) 核对禁止项、必须披露的行为、依赖许可、署名、商标与分支项目规则。重点检查客户端遥测、混淆、自更新、广告和所有网络或库外访问。需要网络时记录服务和用途。需要披露时在 README 中写清。正式发布前核对作者、权利归属和许可证。学过别的插件时，按 [学习参考插件](reference-plugin.md) 第 4 节核对。
- 用 [官方 ESLint](https://github.com/obsidianmd/eslint-plugin) 和 [自检清单](https://docs.obsidian.md/oo/plugin) 补充验证。记录错误与警告的来源和处理。自动工具无法代替人工阅读的项目逐项复核。

## 提交前

1. 先完成指定测试库的运行验收。检查发布范围内的产物与源代码能复现。同一版本使用确定的生产构建和锁文件。产物中排除用户笔记、测试库路径、凭据和本地配置。
2. 准备源码仓库根目录的 `README.md`、`LICENSE`、`manifest.json` 和实际生产构建命令。检查版本格式 `x.y.z`、Release 标签与清单一致。准备 `main.js`、`manifest.json` 和有使用时的 `styles.css` 作为单独附件。最低版本变化时核对 [versions.json](https://docs.obsidian.md/Reference/Versions)。移除示例行为。若使用私有源码仓库，按官方流程配置扫描访问。
3. 只在明确授权范围内创建远端、发布 Release 和提交。按 [官方提交流程](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin) 完成首次提交，核对默认分支 HEAD 上的清单、GitHub 账号关联和社区目录条目。后续版本按官方更新流程走。
4. 从 [开发者面板](https://docs.obsidian.md/community-directory/manage-entry) 读取实际审核。依照阻断错误修复、重建、递增版本并重新发布。按面板区分阻断错误、警告和建议。仅在官方状态通过且应用内可以从社区目录安装时，报告已上架。授权止于准备材料时，交付待提交包和已核对的项目。
