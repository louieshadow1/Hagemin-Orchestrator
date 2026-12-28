# 帮助下一个使用者

[首页](README.md) · [图解](docs/guide.md) · [English](#english)

欢迎改进文档、反馈使用问题或分享兼容性记录。不会写代码也可以参与。[下载与安装](docs/guide.md#install) · [从源码构建](BUILD.md) · [MIT 许可证](LICENSE) · [许可范围](RIGHTS.md)

请只提交你有权在 MIT 许可下分享的代码和文档。涉及外部素材时，请注明来源与授权。

- **看不懂某一步**　[说说你卡在哪里](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=01-help.yml)。可以直接写「我有 DeepSeek 的会员，但不知道该点哪个入口」。
- **想改一句文案**　提交文档修改，或[告诉我们原句和你的改法](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=03-idea.yml)。
- **用过某个组合**　[记录一次使用结果](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=02-compatibility.yml)。失败、仅配置成功和未观察到委派都有参考价值。

提交前可以先[搜索已有问题](https://github.com/louieshadow1/Hagemin-Orchestrator/issues)。所有内容公开。请使用虚构示例，省略密钥、账号、登录链接、真实项目、请求正文和原始日志。[查看安全说明](SECURITY.md)

<a name="example"></a>

## 怎样说明两个模型确实协作了？

只想改进文档，可以跳过实测。已经有可用版本、允许对外发送示例且愿意承担调用费用时，可以在空白项目中新建编排器会话，使用同一道题。

> 写一个 JavaScript 函数，给整数数组去重，保留第一次出现的顺序，不改原数组。请补上并运行测试，说明实际通过了哪些用例。

| 输入 | 预期输出 |
| --- | --- |
| `[3, 1, 3, 2, 1]` | `[3, 1, 2]` |
| `[0, -1, 0, -1]` | `[0, -1]` |
| `[]` | `[]` |

检查输入数组是否保持原样。再看本次会话的实际活动，记录看到了哪些角色，有没有回退。只看到方案名时，选择「只保存或切换」。没看到工作模型时，选择「只观察到思考模型」或「不确定」。

如果比较两套方案，请保持题目、初始文件和验收条件相同，每次新开会话。先记录正确性，再记耗时和可见用量。用量看不到就写「未知」。一次短题的结果只描述当次表现，不能说明长项目的质量或通用排名。

## 修改代码前

在 [plugin/](plugin/) 中查找插件实现，独立测试放在 [test/](test/)。从仓库根目录运行 `node --test test/smoke.mjs`。改动界面后运行 `node tools/demo.mjs`，打开 `dist/demo.html` 验证操作。新增发布文件时同步检查 `tools/build.py` 和 `tools/source.py` 的文件清单。

一次改动解决一个问题，写明验证步骤和未测试的范围。请勿提交运行文件、生成的 ZIP、真实账号配置或含个人信息的截图。

## English

[Ask for help](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=01-help.yml), [suggest a change](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=03-idea.yml) or [share a compatibility result](https://github.com/louieshadow1/Hagemin-Orchestrator/issues/new?template=02-compatibility.yml). Documentation fixes are welcome. No model calls are needed to contribute. See the [build guide](BUILD.md) for local tests and the [MIT License](LICENSE) and [license scope](RIGHTS.md) before sharing changes.

Optional test for an existing installation with permission to use external services. Calls may incur charges. In a new session and empty project, ask for a JavaScript function that removes duplicate integers in first-seen order without mutating its input. Ask it to write and run tests. Check the three examples above and verify the original input is intact.

Report what you observed for this session. Distinguish a saved profile from a planner call, a worker call or a fallback. If comparing profiles, keep the task and starting files identical. Record correctness first, then elapsed time and usage if available. One short example cannot establish a general ranking. Never post credentials, private code or raw logs.
