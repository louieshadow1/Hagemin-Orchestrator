# 独立构建 / Build from source

## 只做体验和回归 / Offline development

在源码根目录运行。使用 Node.js 24，核心测试和演示生成器只依赖标准库。无需 npm 安装、旧版 ZIP、账号、网关、Antigravity 或模型额度。 / Run from the source root with Node.js 24. No npm install, network, credentials or previous plugin package are required.

```sh
node --test test/smoke.mjs
node tools/demo.mjs
```

用现代浏览器打开 `dist/demo.html`。测试在系统临时目录生成独立样例，检查原生起步、七套方案分别开关 CLI 同步后切换和撤销、上下文、脱敏、过期操作、目录重新排序、旧版身份核对、服务地址变化、角色约束及导入模板。浏览器测试可选，需本地 Playwright 和 Chromium。 / Optional browser test using an existing Playwright installation and Chromium. You can pass the absolute Playwright module directory and browser executable as two arguments.

```sh
node test/demo.mjs
```

运行 `python -B tools/source.py` 生成源码包和离线体验包。使用 Python 3.10+ 和 Node.js 24。脚本只收入文件清单指定的内容，输出到 `dist/`。体验包包含 `demo.html`、`guide.html`、`LICENSE` 与 `RIGHTS.md`。两个 HTML 文件也内嵌 MIT 许可声明，便于单独分发。 / Run `python -B tools/source.py` to build the source and offline demo archives. Review the allowlist when adding a new file.

## 目录 / Repository layout

| 目录 | 内容 |
| --- | --- |
| [plugin/](plugin/) | 插件主体与侧栏 / Sidecar, routing, installer and notices |
| [examples/](examples/) | 可导入的分工方案 / Portable profiles |
| [plugin/examples/](plugin/examples/) | 两个角色的配置和单模型请求 / CLI settings and request body |
| [native/](native/) · [tools/](tools/) | Windows 启动器与构建脚本 / Windows helper and packaging |
| [test/](test/) · [bench/](bench/) | 离线回归与合成题复核 / Regression tests and synthetic benchmark |
| [docs/](docs/guide.md) | 安装与上手 / Installation and walkthrough |

## 生成 Windows x64 安装包 / Windows build

需要 Windows x64、Python 3.10+ 和 `%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe`。此处编译自有的 `native/Host.cs`，打包脚本不下载或启动网关。 / Supply the following two Windows x64 runtime inputs under `.cache/runtime/`. Verify the publisher and download provenance separately. The build checks both SHA-256 pins before compilation.

| 文件 / File | 来源 / Source | SHA-256 |
| --- | --- | --- |
| `node.exe` | [Node.js 24.21.0 win-x64](https://nodejs.org/dist/v24.21.0/win-x64/) | `ba4e6d110e8c1592a1ecd390f6b05f3da124b13871a5be62b341a07a853c6c32` |
| `agy-byom.exe` | [agy-byom 1.5.13 Windows amd64](https://github.com/minhdevtry/agy-byom/releases/tag/v1.5.13) | `e6d7a80f77ab76c8e6ee80cfa7cc7c720c070fcc9a934ac07bf49e91ffa61f12` |

```powershell
python -B tools/build.py
agy plugin validate .\dist\Hagemin-Orchestrator-2.3.3-win-x64-local.zip --strict --json
```

第二条仅用于装有 agy CLI 的环境。严格验证检查插件结构，真实路由仍需在宿主中按实际响应确认。打包结果和旁侧校验值在 `dist/`。可用 `--runtime-dir` 指定其他只含可信输入的目录。若缺编译器、依赖或散列不匹配，先核对版本与来源。升级网关时还需核对 `plugin/app/gateway.mjs` 的运行时校验。

A fresh compile may change the helper's resources, timestamps and hash. It is a local unsigned build. Avoid overwriting a modified install. To build the 2.3.3 release with the existing helper, provide the verified original 2.0.0 `Host.exe` as a third input and run `python -B tools/build.py --reuse-host`. This flag skips compilation. The 2.0.0 ZIP that supplied the original helper has SHA-256 `8cfbddb858e7374c99f2409e95a99e4257369e5c01fbd016b52098f9960e4a6d`. Compression library versions and line endings may also affect the final hash.

## 代码入口 / Code map

| 文件 | 用途 |
| --- | --- |
| [catalog.mjs](plugin/app/catalog.mjs) | 模型目录、上下文选项、方案匹配 / catalog and limits |
| [actions.mjs](plugin/app/actions.mjs) | 应用、撤销和冲突检测 / transactions |
| [providers.mjs](plugin/app/providers.mjs) | 服务接入、窗口同步 / provider changes |
| [ui.js](plugin/sidecars/orchestrator_router/ui.js) | 侧栏交互 / sidecar UI |
| [demo.mjs](tools/demo.mjs) 与 [simulator.js](tools/simulator.js) | 复用 UI 和校验，替换宿主连接 / standalone simulation |
| [build.py](tools/build.py) | 源文件白名单、运行文件校验、编译与打包 / packaging |
| [guide.py](tools/guide.py) | 将插件内的 README 与混用示例截图生成无脚本的离线指南。运行 `python -B tools/guide.py` 可独立预览 |

调整 UI 后重新生成演示并运行浏览器测试，检查模拟页仍无密钥框与网络请求。请勿将自用网关配置、运行文件、真实目录或测试照片纳入源码。Include [LICENSE](LICENSE), [RIGHTS.md](RIGHTS.md) and all applicable upstream notices in every release. See [THIRD_PARTY.md](THIRD_PARTY.md).
