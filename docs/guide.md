# 从已有的模型开始

[返回首页](../README.md) · [English](../README.en.md) · [安装](#install) · [选服务](#services) · [填 API](#api) · [选窗口](#context) · [保存与切换](#switch) · [核对结果](#verify)

<a name="install"></a>

## 安装或先体验

**想先看效果**　下载[离线体验包](https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-offline-demo.zip)并完整解压。双击 `demo.html` 练习分工、切换和撤销，打开 `guide.html` 阅读使用指南。体验页使用模拟数据，无需密钥，不改反重力设置。本文配图里的模型、地址、端口和勾选状态均为示例。

**想在反重力里使用**　社区版 v2.3.3 适用于 Windows x64。Google 插件市场尚未上架。先打开一次支持 Sidecar 的反重力桌面版，确认能在模型菜单里选择「编排器」。

1. 从 GitHub Releases 下载 [Windows 安装包](https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-win-x64.zip) 和 [SHA256SUMS.txt](https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/SHA256SUMS.txt)。文件名应以 `win-x64.zip` 结尾。源码压缩包不含运行文件。
2. 安装包未签名。在下载目录用 PowerShell 执行下面的命令。将结果与校验清单内同名文件的 64 位摘要对照，若不一致就停止安装。

   ```powershell
   Get-FileHash .\Hagemin-Orchestrator-2.3.3-win-x64.zip -Algorithm SHA256
   ```

3. 完整解压 ZIP，进入 `orchestrator-router`，双击 **`安装到反重力.cmd`**。看到安装完成或同版本校验通过后，在反重力打开「插件 → 已安装 → 哈gemin 编排器」。若未刷新，保存工作后重开反重力。

<details>
<summary>安装位置、升级与回退</summary>

更名后仍沿用原插件 ID，升级时无需卸载。安装目录为 `%USERPROFILE%\.gemini\config\plugins\orchestrator-router`，仅对当前 Windows 用户生效。已识别的原版 1.2.0、2.0.0、2.1.0、2.2.0、2.3.0、2.3.2 会先核对并备份到 `%USERPROFILE%\.gemini\config\orchestrator-router-backups`。遇到自改版、额外文件或未知版本，先单独备份并核对，避免覆盖自己的改动。

回退前先在「我的方案」撤销需要恢复的设置，再停用插件、保存工作并完全退出反重力。保留当前目录的备份，按[安装维护说明](../plugin/README.md)恢复已核对的旧版。请勿同时启用两个同名实例。[数据与权限](../SECURITY.md)

</details>

<a name="services"></a>

## 第一步　打开「我的模型」

先在反重力的模型菜单里找「编排器 / Orchestrator」。没有这个入口时，请先核对桌面版和账号是否支持编排器。插件无法开通权限。

**只选你已经有的服务。** 只用反重力原生模型时，点「Google 原生 → 预览分工」，直接去[选角色](#context)。其他服务先点「启动网关」。网关是运行在本机、负责连接外部模型的程序，BYOM Studio 是它的管理页面。

| 我已经有… | 我应该点哪里？ | 怎么知道能往下走？ |
| --- | --- | --- |
| ChatGPT Plus / Pro | 「ChatGPT · Codex → 连接账号」，在 Studio 完成登录，启用可用模型 | 返回插件，确认能选到需要的 Codex |
| OpenCode Go | 「OpenCode Go → 填写 Key」，只填 Go 签发的 Key | 如果同时连接了对应的 Codex，可在「已接入的搭配」预览 Codex + Go |
| DeepSeek 官方 API Key | 「自定义 API → 添加 API → 填入 DeepSeek 官方示例」 | 核对信息并填官方 Key，保存后检查模型列表 |
| 其他国产模型或自建服务 | 「自定义 API → 添加 API」 | 按[下面的表格](#api)核对协议和模型 ID |

如果只有聊天会员，先向签发方确认 API 是否可用。**不要把登录密码、Cookie 或其他平台的 Key 当作 API Key。**

<p align="center">
  <img src="images/services.png" width="620" alt="我的模型页面。上方选择已有服务，下方分别连接反重力原生、Codex、自定义 API 或 OpenCode Go。">
</p>

<a name="api"></a>

## 添加第三方模型时，表格怎么填？

只用原生模型、Codex 或 Go 的用户可以[跳过这一节](#context)。使用其他服务前，打开签发 Key 的平台文档，确认模型支持工具调用，且允许发送你的任务材料。

| 字段 | 从哪里找 | 容易填错的地方 |
| --- | --- | --- |
| 服务名称 | 自己起名，例如「日常 API」 | 不要把密钥写进名称 |
| 协议 | 查看平台支持的接口 | 在 Chat Completions 和 Responses 中选对应的一项 |
| API 根地址 | 复制平台提供的 Base URL | 保留平台要求的版本路径，别粘贴聊天网页地址或完整请求路径 |
| 模型 ID | 复制 API 模型列表里的标识 | 产品展示名可能和 ID 不同 |
| 最大上下文 | 查看该模型的上限，单位为 tokens | 填整数。例如上限为 128000 时，填 `128000` |
| API Key | 在签发方的控制台获取 | 只填在本机密钥框里，不发到聊天或 Issue |

核对服务地址和密钥归属，确认由本机网关保存，再点「保存并选模型」。这一步只更新模型目录。要验证账号能否调用模型，还需看实际请求结果，可能产生费用。

<a name="context"></a>

## 第二步　打开「我的编排器」

左边选**思考模型**，负责理解需求、拆解任务和复核。右边选**工作模型**，收到委派后读文件、修改代码和运行测试。只有一个可用模型，也可以同时选它。

例如，同时有 Google AI Pro、ChatGPT Plus 和 DeepSeek API 的用户，可以保存两套方案。日常改动用 Gemini 思考、DeepSeek 工作，疑难问题换 Codex 思考，仍由 DeepSeek 工作。每套只需选择两个角色。

**上下文窗口决定模型一次能看到多少材料。** 第一次沿用当前设置。材料太长时先去掉无关内容，再调大需要读长文的角色。

| 选项 | 思考 | 工作 | 适用场景 |
| --- | ---: | ---: | --- |
| 沿用当前 | 当前值 | 当前值 | 第一次连接，或不想影响其他会话 |
| 日常 | 128K | 256K | 需要阅读相关文件和测试输出 |
| 大项目 | 272K | 500K | 确实需要更多材料，且两边都支持 |

只有部分组合提供快捷档，还要两个模型分别支持对应的窗口值。原生模型由宿主管理。同一模型兼任两个角色时，窗口会联动。修改共享窗口也可能影响其他会话。

<p align="center">
  <img src="images/roles.png" width="620" alt="左右两张角色卡分别设置模型、推理强度和上下文。画面中手动选了 128K 和 64K。">
  <br><sub>图中手动选了 128K 和 64K。快捷档在两张角色卡上方。</sub>
</p>

<a name="switch"></a>

## 第三步　核对、保存、切换

1. 点「确认路由」。看清「任务材料的去向」、共享窗口变化和可能的回退服务。拿不准时先返回调整。
2. 勾选「同时保存为常用方案」，起一个容易认的名字，例如「日常改动」。只想收藏就点「只保存方案」，保留原来的默认分工。想立即使用可点「应用组合」。
3. 下次在「我的方案」找到方案，点「切换」，按提示确认。已有可用的 **Codex + Go** 预设时，可以直接从这里开始。DeepSeek 官方 API 用户选择自己保存的方案。
4. 在反重力**新建编排器会话**。要恢复最近一次应用的分工和窗口，点「我的方案 → 撤销」。若提示期间有其他修改，先手动核对。

<p align="center">
  <img src="images/review.png" width="620" alt="确认路由页面显示材料去向、共享窗口的变化，以及只保存方案和应用组合两个按钮。">
  <br><sub>这是测试环境。图中的端口无需照填。新装默认关闭 CLI 同步，只用桌面版时保持关闭。</sub>
</p>

<a name="verify"></a>

## 切换后，怎么看有没有用上？

- **菜单里有模型吗？** 在新会话检查模型菜单。外部模型缺失时，先在 Studio 保存并应用模型目录。如果面板提示未检测到桌面路由，按「查看步骤」指引，保存工作、完全退出反重力后，从本机插件提供的目录运行「带路由打开反重力.cmd」。
- **谁真正处理了任务？** 先确认可以向所选服务发送材料。在空白项目用[无隐私的小例子](../CONTRIBUTING.md#example)试一次。外部模型在同一会话的 Studio 活动里核对实际模型、回退和用量。简单任务可能只调用思考模型。
- **要手写请求 Body 吗？** 日常使用只需选模型。右上角「?」里可以查看单个模型的请求示例。查看示例不会调用模型。请勿公开真实请求内容。

[返回首页](../README.md) · [数据与撤销范围](../SECURITY.md) · [我卡在某一步](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=01-help.yml)
