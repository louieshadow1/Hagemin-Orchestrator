<p align="center">
  <a href="docs/images/hajimi.jpg"><img src="plugin/assets/logo.svg" width="60" alt="哈基米，点击查看完整原图"></a>
</p>

<h1 align="center">哈gemin 编排器<br><sub>Hagemin Orchestrator</sub></h1>

<p align="center">
  <strong>选谁来想，选谁来做。</strong><br>
  为 Google Antigravity 保存模型分工和上下文设置，下次一键切换。
</p>

<p align="center">
  <strong><a href="https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-win-x64.zip">Windows&nbsp;x64</a></strong> ·
  <a href="https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-offline-demo.zip">离线体验</a> ·
  <a href="docs/guide.md">图文指南</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="docs/guide.md#switch"><img src="docs/images/profiles.png" width="600" alt="离线演示中已选 Codex + Go。上方显示思考模型和工作模型，下方可切换其他方案。"></a>
  <br><sub>「我的方案」离线演示 · 模型名称和可用状态均为示例</sub>
</p>

<p align="center">
  <a href="https://github.com/louieshadow1/Hagemin-Orchestrator/releases/tag/v2.3.3">v2.3.3 发布说明与校验值</a> ·
  <a href="docs/guide.md#api">添加模型</a> ·
  <a href="docs/guide.md#context">上下文预设</a> ·
  <a href="https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new/choose">反馈</a> ·
  <a href="LICENSE">MIT 许可证</a>
</p>

> **独立社区版 · 简体中文 · Windows x64**　当前通过 GitHub 手动安装，尚未在 Google Antigravity 市场上架。想先看看效果，可以下载离线体验包，解压后打开 `demo.html`，无需账号或密钥。

日常改个小功能，可以直接用已有的 Gemini。遇到棘手的故障，可以让 Codex 分析原因、复核结果，让 DeepSeek 在收到委派后修改代码、运行测试。也可以让同一个模型兼任两个角色。

## 1. 怎么安装？

1. 先打开一次 **Windows x64 版反重力**。确认支持 Sidecar 插件，模型菜单里能选「编排器 / Orchestrator」。
2. [下载 Windows 安装包](https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-win-x64.zip)，**完整解压**。打开 `orchestrator-router` 文件夹，双击 **`安装到反重力.cmd`**。
3. 回到「插件 → 已安装 → 哈gemin 编排器」。如果还没显示，保存工作后重开反重力。

**从旧版升级**　插件 ID 和配置目录保持不变。使用原版 v2.3.2 的用户可以直接安装新版，安装程序会先校验并备份旧版，保留已保存的方案。

Windows 包未签名。运行前请[核对 SHA-256 和安装范围](docs/guide.md#install)。GitHub 的 Code → Download ZIP 下载的是源码，缺少安装用的运行文件。

## 2. 已有 Codex 和 DeepSeek，怎么一键用？

先看 **DeepSeek 的密钥由谁签发**。首次在「我的模型」启动网关，打开 BYOM Studio 登录 ChatGPT，确认能选到 Codex。接下来只走对应的一条路。

| 你手上的服务 | 第一次怎么接 | 以后怎么用 |
| --- | --- | --- |
| OpenCode Go 提供的 DeepSeek | 在「OpenCode Go」填写 Go Key，确认两边模型都可用 | 「我的方案 → Codex + Go → 切换」 |
| DeepSeek 官方 API | 「自定义 API → 添加 API → 填入 DeepSeek 官方示例」，再填官方 Key | 选 Codex 思考、DeepSeek 工作，保存后按方案名切换 |
| 只有聊天会员，没拿到 API Key | 先确认服务商是否提供 API 权限 | 可以先用已有的 Gemini 或 Codex |

切换后按提示确认，**新建编排器会话**。反重力决定是否委派任务。想先试着搭配，选「只保存方案」就能保留原来的默认设置。[看切换和验证步骤 →](docs/guide.md#switch)

## 3. 只有 Gemini，或想加其他国产模型呢？

- **只用 Gemini**　从「我的模型 → Google 原生 → 预览分工」开始，无需启动网关。
- **国产或自建 API**　[按图填写协议、根地址、模型 ID 和窗口上限](docs/guide.md#api)。有支持工具调用的兼容服务就可以尝试，无需先订阅 Codex。

| 上下文 | 思考模型 | 工作模型 |
| --- | ---: | ---: |
| 首次建议 | 沿用当前 | 沿用当前 |
| 日常 | 128K | 256K |
| 大项目 | 272K | 500K |

两列分别是两个角色的窗口上限，不能相加。只有符合条件的组合才会显示快捷档，原生模型由反重力管理。[如何选择窗口 →](docs/guide.md#context)

**使用前看一眼「任务材料的去向」。** 外部模型和回退服务可能收到提示词、代码和工具结果，并产生费用。插件不附带账号或额度。[数据与权限](SECURITY.md)

## 示例、源码和实测

| 我想做什么 | 从这里开始 |
| --- | --- |
| 看一套可导入的方案 | [原生 Gemini](examples/05-native.json) · [双 Codex](examples/06-codex.json) · [Codex + Go](examples/04-codex-go.json) |
| 查看请求 Body 和模型配置 | [单模型请求](plugin/examples/body.json) · [双角色配置](plugin/examples/04.settings.json) · [详细说明](plugin/README.md) |
| 了解协作效果 | [两道合成题与离线复核](bench/README.md) · [分享你的验证方法](CONTRIBUTING.md#example) |
| 阅读源码或本地构建 | [插件](plugin/) · [启动器](native/) · [测试](test/) · [构建指南](BUILD.md) |

原创代码和文档采用 [MIT 许可证](LICENSE)。欢迎修改和再发布，请保留版权及许可声明。哈基米原图另有权利归属。[许可范围](RIGHTS.md) · [第三方组件与署名](THIRD_PARTY.md)

## 一起改进

[使用求助](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=01-help.yml) · [分享模型实测](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=02-compatibility.yml) · [提个建议](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=03-idea.yml) · [已有问题](https://github.com/louieshadow1/Hagemin-Orchestrator/issues)

第一次接触 AI 也欢迎来提问。说说你在哪一步卡住、原本想完成什么就够了。**所有 Issue 都是公开的，请勿粘贴密钥、账号、登录链接、私人代码或完整日志。**

## English

哈gemin 编排器 (Hagemin Orchestrator) is an independent Google Antigravity plugin for Windows x64. [Read the English guide](README.en.md) for the manual installation, offline demo and model setup.
