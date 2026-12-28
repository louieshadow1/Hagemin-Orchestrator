<p align="center">
  <a href="docs/images/hajimi.jpg"><img src="plugin/assets/logo.svg" width="112" alt="Hajimi · Open the original picture"></a>
</p>

<h1 align="center">哈gemin 编排器</h1>

<p align="center">
  <strong>Hagemin Orchestrator · A community plugin for Google Antigravity</strong><br>
  Save a planner, a worker and their context settings. Switch profiles when your task changes.
</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <a href="docs/guide.md">Illustrated guide in Chinese</a> ·
  <a href="https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=01-help.yml">Get help</a> ·
  <a href="SECURITY.md#english">Privacy</a> ·
  <a href="LICENSE">MIT license</a>
</p>

<p align="center">
  <strong><a href="https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-win-x64.zip">Download for Windows x64</a></strong> ·
  <a href="https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-offline-demo.zip">Offline demo</a> ·
  <a href="https://github.com/louieshadow1/Hagemin-Orchestrator/releases/tag/v2.3.3">v2.3.3 release notes and checksums</a>
</p>

> **Community release with a Simplified Chinese interface.** Installation is manual. This plugin has not yet been listed in the Antigravity Marketplace. To try the workflow without a login or API key, extract the offline demo and open `demo.html`.

The **planner** breaks down a task and reviews the result. The **worker** edits files and runs tests when Antigravity delegates work. You can use the same model for both roles.

<p align="center">
  <img src="docs/images/profiles.png" width="600" alt="Offline preview showing Codex as the planner, DeepSeek via OpenCode Go as the worker and a list of saved profiles.">
  <br><sub>Offline demonstration with simulated models and connection status.</sub>
</p>

## 1. Installation and requirements

1. Open Antigravity desktop on Windows x64 at least once. Check for Sidecar support and Orchestrator access.
2. Download the [Windows package](https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/Hagemin-Orchestrator-2.3.3-win-x64.zip). This community build is unsigned. In PowerShell, run `Get-FileHash .\Hagemin-Orchestrator-2.3.3-win-x64.zip -Algorithm SHA256` in your download folder and compare it with [SHA256SUMS.txt](https://github.com/louieshadow1/Hagemin-Orchestrator/releases/download/v2.3.3/SHA256SUMS.txt).
3. Extract the entire archive. In `orchestrator-router`, double-click **`安装到反重力.cmd`**. Open **哈gemin 编排器** under installed plugins. Save your work and restart Antigravity if needed.

Upgrading from v2.3.2? Run the same installer. It verifies and backs up the original installation. The plugin ID and profile paths stay the same.

The installer copies the plugin to the current user's Antigravity plugin folder. The source archive under Code → Download ZIP omits the runtime binaries. [Upgrade and recovery notes in Chinese](docs/guide.md#install).

## 2. Connect only the services you use

Open **我的模型** (My models). Native Gemini users can select **Google 原生 → 预览分工** without starting a gateway. For external models, choose **启动网关** (Start gateway). BYOM Studio manages the local gateway.

| What you have | Where to connect |
| --- | --- |
| ChatGPT with Codex access | Select **ChatGPT · Codex → 连接账号**. Sign in through Studio, enable an available Codex model and check the model list. |
| DeepSeek through OpenCode Go | Use **OpenCode Go → 填写 Key** with a Go-issued key. If the built-in pairing is available, go straight to **我的方案 → Codex + Go → 切换**. |
| A DeepSeek API key from DeepSeek | Select **自定义 API → 添加 API → 填入 DeepSeek 官方示例**. Verify the details and enter your key locally. Save your own profile for this route. |
| Another compatible service | Select **自定义 API → 添加 API**. Enter a name, protocol (Chat Completions or Responses), base URL, model ID, maximum context in tokens and the provider's key. Check tool support. |

Check API eligibility separately from any chat subscription. Keys go only in the local connection form. The plugin provides no credentials or extra quota. [See the connection screen](docs/images/services.png).

## 3. Pick your roles and switch

In **我的编排器** (My orchestrator), select **思考模型** (planner) and **工作模型** (worker). Start with the current context limits.

| Context | Planner | Worker |
| --- | ---: | ---: |
| 沿用当前 · Keep current | Unchanged | Unchanged |
| 日常 · Everyday | 128K | 256K |
| 大项目 · Large project | 272K | 500K |

Presets appear only for eligible combinations when both models support the respective sizes. Each role has its own limit. Antigravity manages native limits. Changing a shared model's window may affect other sessions.

1. Choose **确认路由** (Review routing). Check providers, fallback behavior and any changes to shared settings. External requests may send prompts, code and tool output to those services and incur charges.
2. Select **同时保存为常用方案**, name the profile and choose **只保存方案** to keep the current defaults. Choose **应用组合** to apply immediately. Desktop-only users can leave CLI sync off.
3. Next time, choose **我的方案 → 切换** (My profiles → Switch), confirm any changes and **start a new Orchestrator session**. Use **撤销** to attempt to restore the last applied settings.

[Role selection](docs/images/roles.png) · [Route review](docs/images/review.png) · [Try a synthetic task](CONTRIBUTING.md#english)

## Did the worker run?

Check the model menu in a new session. If models are missing, save and apply the catalog in Studio, then follow the plugin's desktop routing instructions. For external calls, inspect Studio activity for the same session and check which model handled each request, including fallbacks. A simple task may use only the planner.

[Ask a question](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=01-help.yml) · [Share a compatibility result](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=02-compatibility.yml) · [Suggest a change](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=03-idea.yml)

Issues are public. Leave out credentials, account details, sign-in links, private code and raw logs.

## Source and examples

[Plugin source](plugin/) · [Importable profiles](examples/) · [Sample request body](plugin/examples/body.json) · [Build and test](BUILD.md) · [Synthetic benchmark and limitations](bench/README.md)

The original code and documentation are available under the [MIT License](LICENSE). Keep the copyright and permission notices when redistributing. The Hajimi artwork has separate rights. See [license scope](RIGHTS.md) and [third-party notices](THIRD_PARTY.md).
