# 数据、权限与安全反馈

[首页](README.md) · [切换与撤销](docs/guide.md#switch) · [English](#english)

**请勿在 GitHub 公开密钥、账号、授权链接、Cookie、请求正文、原始日志或项目文件。** 如果密钥已经泄露，先在签发平台撤销或轮换，再清理公开内容。

## 任务会发给谁？

只选择反重力原生模型时，可以跳过第三方网关。连接 Codex、OpenCode Go 或自定义 API 时，插件使用本机的第三方网关 agy-byom。网关运行在本机，仍会按配置向外部服务发送请求。

应用前检查「任务材料的去向」，并在 Studio 检查是否允许失败回退。提示词、代码片段和工具输出可能交给所选服务或回退服务，并产生费用。请先核对团队的数据授权和服务商规则。只想了解界面，可以直接阅读[离线演示图解](docs/guide.md)。

## 哪些设置会变化？

| 操作 | 影响 |
| --- | --- |
| 保存方案 | 方案和撤销记录保存在 `%LOCALAPPDATA%\AntigravityPresets\router-v2.json`。「只保存方案」保留默认分工。 |
| 接入外部服务 | 账号和 Key 由网关管理。默认目录为 `%APPDATA%\agy-byom`，也可能由 `AGY_BYOM_CONFIG_DIR` 指定。请保护该目录。 |
| 应用或切换 | 更新 `~/.gemini/config/config.json` 的编排字段。调整网关模型的共享窗口可能影响其他会话。 |
| 启用 CLI 同步 | 新装默认关闭。开启后还会更新 `~/.gemini/antigravity-cli/settings.json`。 |
| 撤销 | 尝试恢复最近一次应用的分工和窗口。请另行处理账号、密钥、费用和已修改的项目文件。 |

停用或卸载前，先恢复需要的模型设置。看到其他程序已修改配置的提示时，请手动检查，避免覆盖。

## 想报告安全问题？

请勿在公开 Issue 或拉取请求中描述可利用细节。先查看[仓库安全页](https://github.com/louieshadow1/Hagemin-Orchestrator/security)。如果页面提供私密报告入口，请从那里联系维护者。没有入口时，可在公开区仅请求私密联系方式，等渠道确认后再提供已脱敏的说明。任何渠道都无需提供真实凭据。

## English

Keep keys, sign-in links, cookies, account details, private code, request bodies and logs out of public reports. Revoke or rotate exposed credentials with the issuer immediately.

Native models can work without the optional gateway. External routes use a local third-party gateway, agy-byom. Prompts, code and tool output may reach selected or fallback providers and incur charges. Check routing, fallback settings and data permissions before applying a profile.

Saving a profile preserves the current defaults. Applying it updates desktop routing and may affect shared model windows. CLI sync is off on a fresh installation. Undo attempts to restore the previous role and window settings. Manage credentials, billing and project files separately.

For a security concern, use private reporting on the [Security page](https://github.com/louieshadow1/Hagemin-Orchestrator/security) if available. Otherwise request a private contact without posting sensitive details. Never include real credentials.
