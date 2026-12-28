# 编排器速切 · Orchestrator Router

**谷歌反重力插件（Google Antigravity）** · Windows x64 · 简体中文 · 独立社区项目

在反重力里给不同任务保存不同的模型分工。例如，日常改动用 Gemini，排查复杂故障时让 Codex 制定计划、DeepSeek 负责修改和测试。下次换任务，在「我的方案」里点一下「切换」即可。

[查看讨论与反馈](https://github.com/louieshadow1/orchestrator-router/issues)　·　[提交问题](https://github.com/louieshadow1/orchestrator-router/issues/new)　·　[English](#english)

> **发布状态**　当前仓库提供插件介绍与用户支持。插件尚未在 Google Antigravity 市场上架，仓库暂未提供安装包或源码。

## 两个模型怎样分工

| 角色 | 负责什么 |
| --- | --- |
| 思考模型 | 理解需求、拆解任务、检查结果 |
| 工作模型 | 收到委派后查阅文件、修改代码、运行测试 |

可以让同一个模型兼任两个角色。插件保存并切换配置，实际是否委派由 Antigravity 决定。

## 如何使用

1. **我的模型**　只用 Google 原生模型时，直接预览分工。使用 Codex 时，通过本机网关的 BYOM Studio 连接 ChatGPT。DeepSeek 官方 Key 在「自定义 API」里添加，OpenCode Go 签发的 Key 走「OpenCode Go」入口。
2. **我的编排器**　分别选择思考模型和工作模型，检查上下文与任务材料的去向。初次使用建议沿用当前窗口。点「只保存方案」可以保留现有默认设置。
3. **我的方案**　选择方案，点「切换」，按提示确认共享窗口变化。新建编排器会话，核对实际模型。需要回退时点「撤销」。

| 上下文预设 | 思考模型 | 工作模型 |
| --- | --- | --- |
| 日常 | 128K | 256K |
| 大项目 | 272K | 500K |

预设仅在两个模型都支持相应窗口时可用。原生模型的上下文由宿主管理。调整共享模型的窗口可能影响其他会话。

## 使用前请留意

- 需要支持 Sidecar 的 Windows x64 桌面版和编排器权限。插件不提供订阅或额外额度。聊天会员与 API 权限由服务商分别管理。
- 外部模型连接使用第三方本机网关。提示词、代码与工具结果可能交给所选服务或回退服务，并产生费用。使用团队代码前，请核对数据授权。
- [提交问题](https://github.com/louieshadow1/orchestrator-router/issues/new)时，请写明版本、复现步骤、预期和实际结果。**请勿公开密钥、登录链接、私人代码、完整配置或未经遮挡的截图。**

## English

Orchestrator Router is an independent community plugin for Google Antigravity on Windows x64. Save a planner, a worker and their context settings as a profile. Switch profiles for a new session, or undo the last change. Antigravity decides when to delegate work.

This repository currently hosts documentation and [user support](https://github.com/louieshadow1/orchestrator-router/issues). The plugin is not yet listed in the Antigravity Marketplace. No installer or source code is published here. Please omit credentials, private code and raw logs from public reports.
