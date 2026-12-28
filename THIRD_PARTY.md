# 上游项目与署名 / Third-party notices

这是独立的社区适配项目。文中的产品名用于说明兼容性，未获得 Google、OpenAI 或其他服务商的官方背书。 / This is an independent integration. Product names identify compatible software and services.

| 组件 | 用途 | 来源与声明 |
| --- | --- | --- |
| Node.js 24.21.0 | Windows 包运行时 | [Node.js](https://nodejs.org/) · [许可及第三方声明](plugin/licenses/node-LICENSE.txt) |
| agy-byom 1.5.13 | 本机第三方模型网关 | [上游版本](https://github.com/minhdevtry/agy-byom/releases/tag/v1.5.13) · [MIT](plugin/licenses/agy-byom-LICENSE.txt) · [附带声明与图标署名](plugin/licenses/agy-byom-NOTICES.txt) |
| Antigravity Sidecar SDK | 宿主加载面板 | [Google 文档](https://antigravity.google/docs/sidecars/)，由宿主提供，源码包不含 SDK |
| Playwright、Chromium | 可选的独立浏览器测试 | [Playwright](https://playwright.dev/)，由测试者自行提供 |

源代码包省略所有第三方运行文件。Windows 构建把两项运行依赖与对应声明一起打包。请在再分发之前核对使用版本、依赖及原始许可。

页面和插件头像使用维护者提供的[哈基米原图](docs/images/hajimi.jpg)，原图保留画面中的署名。图片的权利归原权利人所有，项目的 [MIT 许可证](LICENSE) 不覆盖这张图片。The Hajimi image was supplied by the maintainer. Its original attribution is preserved. The project’s MIT license excludes this artwork.

Runtime binaries, SDKs, accounts and tokens are excluded from the source bundle. Windows builds include Node.js and agy-byom with upstream notices. Keep those notices intact and review the applicable terms before redistribution. See [BUILD.md](BUILD.md) for version pins and [RIGHTS.md](RIGHTS.md) for the project's own licensing status.
