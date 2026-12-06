# 测试库操作

## 核对库和配置目录

- 将用户提供的路径解析为实际路径。先确认 Obsidian 打开的是同一个库，再写入测试文件或插件产物。库名称代替路径时，用已知库列表找到路径。多个同名库用库 ID 显式定位。
- 优先用 Obsidian CLI。运行 `obsidian help` 核对当前版本提供的命令。必要时用 `obsidian vaults verbose` 查已知库，然后用 `obsidian vault=TEST_VAULT_ID vault info=path` 核对实际路径。所有作用于库的命令都带 `vault=...` 首参。路径或 ID 中含空格时正确引用。名称相同且无法区分时先澄清。
- 从应用的配置目录设置或公开 API `app.vault.configDir` 确认配置目录。默认是 `.obsidian`，允许用户自定义。安装目标是该目录下的 `plugins/<id>/`。规范化真实路径，并确认插件目录实际位于该测试库内。
- 用户只给了主库时，请用户指定独立测试库。适用时在用户同意后用指定样本建立临时库或副本，避免复制无关笔记和插件配置。写入测试样本、启用第三方插件和回退都限定在验证过的目标库。

## 部署与运行

1. 已有同 ID 目录时，检查是否是正在修改的插件。部署前备份将被替换的产物和与本轮相关的插件数据。遇到不同插件的同 ID 目录时换一个可用的开发 ID 或请用户确认目标，避免覆盖。保留可用的 `data.json`，除非当前任务需要迁移数据。
2. 把同一次构建生成的产物装入目标。首次安装时，必要时刷新该库的插件列表。启用并确认本次版本可用。已有插件改动后先部署新产物再重载。以下命令里的 ID 按实际情况替换。库启用第三方插件会影响该库的运行环境，检查当前启用项，避免为测试连带启用无关插件。

   ```text
   obsidian vault=TEST_VAULT_ID vault info=path
   obsidian vault=TEST_VAULT_ID plugin:enable id=PLUGIN_ID filter=community
   obsidian vault=TEST_VAULT_ID plugin:reload id=PLUGIN_ID
   obsidian vault=TEST_VAULT_ID dev:errors
   ```

3. 从正常入口运行。命令可以用 `command id=...`，按钮用应用界面点击，事件用会触发该事件的样本操作。确认使用正确的活动笔记、视图或设备。测试正例与最相关的边界。如果有设置，验证修改和重载后的值。如果注册了状态、监听或界面，测试停用与重启后没有残留或重复。日志和截图须与本轮操作对应。
4. CLI 不可用时，改用可访问的桌面界面，在同一测试库中刷新、启用、点选和读回。移动端支持按声明的平台实测，桌面模拟记为模拟。没有可访问的应用时，完成独立可做的构建和逻辑验证，并报告尚未完成应用内复测。

## 证据与回退

- 记录测试库、应用版本、平台、插件版本、用例、预期和实测。界面类用截图、DOM 或可追溯的观察。写入类对比文件内容或属性。控制台错误要能关联到本轮操作。单独标记未验证项。
- 批量写入用可恢复的样本。执行前记录受影响文件的状态。重测或退出时只恢复本轮有意改动的文件和产物。遇到其他来源的并行变更时先辨认，不整库覆盖。用户后续继续测试时保留通过验收的插件版本。

参考 [Obsidian CLI](https://obsidian.md/help/cli)、[官方构建与启用教程](https://docs.obsidian.md/Plugins/Getting%20started/Build%20a%20plugin)、[移动调试](https://docs.obsidian.md/Plugins/Getting%20started/Mobile%20development)。
