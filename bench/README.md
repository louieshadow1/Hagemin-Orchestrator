# 两次规划、四次执行请求，能说明什么

**2026-12-28 · 两道合成题的历史记录。** GPT-6.3-Astra 负责规划，GPT-6.2-Sol 返回的两份答案都能复核。另一条路径由 OpenCode Go 接入 DeepSeek Flash。此次没有一题拿到双方可打分的答案，不能依据缺测给 Flash 排名。2.2 版按用户选择的服务展示分工，这份记录不决定起步方案。

| 合成 SQLite 题 | Astra 规划 | Sol 执行 | 两步合计 | Sol 结果 | Flash 结果 |
| --- | ---: | ---: | ---: | --- | --- |
| [区间归并](coverage.txt) | 30.026 秒 | 27.587 秒 | 57.613 秒 | 40/40 | 缺测，HTTP 400 |
| [受限路径](path.txt) | 40.117 秒 | 40.379 秒 | 80.496 秒 | 40/40 | 缺测，HTTP 200，未保存可评分答案 |

四个有效响应合计 2,605 个输入 token、6,092 个输出 token。规划占 3,748 个，执行占 4,949 个。计数来自本机网关，含模型服务报告的输出，不能直接换算为账单、剩余额度或换用 Go 后节省的比例。Go 请求也可能计费。耗时为各次请求用时之和，包含网络，只测了一次。

## 如何选、如何验证

- 每题只有一份 Astra 计划，均请求 xhigh。分别向 Sol 和 DeepSeek V4.1 Flash 请求 high，提交完全相同的题目与计划。第一题 Go 在前，第二题 Sol 在前。用脚本交接，每次独立请求，不带私有文件、历史对话或工具。Codex 使用隔离的本机网关并关闭重试和回退。Go 经现有网络直连官方兼容接口。请求路径有差异。
- 预定规则在共同有结果的题上比较整题通过数，再看用例通过数。质量相同时，合计耗时缩短至少 20% 才优先速度，否则优先 Codex 输入与输出 token 较少者。本次无成对结果，按可核验程度暂选 06。此处的 80 个用例只验证两份 SQL，不能按 80 个独立编程任务计算胜率。
- 第一次 Go 请求的测试脚本漏带 `x-opencode-session`，收到 400。未保留错误体，无法确认唯一原因。[上游问题 #31](https://github.com/minhdevtry/agy-byom/issues/31) 记录了相关情形。第二次已补会话标识，HTTP 200，解析结果未通过脚本的非空与长度检查。原始返回未保存，无法区分缺字段、空内容或超过 16,000 字符，无法判断答案正误。两次均计入 6 次上限，无额外补测。
- 模型目录与强度以本机为准。默认沿用窗口。128K / 256K 与 272K / 500K 都是可选配置，未做长上下文对照。没有单模型对照、真实仓库编辑、宿主自动委派或多轮工具测试。
- [Antigravity 原生编排说明](https://antigravity.google/docs/models/) 说明规划、执行和复核的分工。本插件的外部模型借助 [agy-byom](https://github.com/minhdevtry/agy-byom/tree/v1.5.13) 接入，真实委派请查同一会话的响应记录。[Aider 的 GitHub 实现](https://github.com/Aider-AI/aider/blob/main/aider/coders/architect_coder.py) 和 [分工对照实验](https://aider.chat/2024/09/26/architect.html#full-results) 可参考其单模型基线和执行模型交叉对比方法。模型与任务均不同，不套用其得分。

## 离线重跑

解压源码包，在源码根目录用 Python 3.11 或更高版本及 SQLite 3.40 或更高版本运行。脚本使用标准库与临时内存数据库，不联网，不调用账号。

```shell
python -B -X utf8 bench/grade.py
python -B -X utf8 bench/replay.py
```

[六次请求摘要](measurements.json) 含顺序、提示词模板、摘要值、请求强度、可用的时延与用量。可复算题目、计划、工作提示、SQL 的哈希，并用独立 Python 逻辑验证列数、行序和数值。离线复核无法重现历史延迟、证实服务商身份或判断未保存的输出。仅在隔离环境复核已审阅的查询。

| 题目 | 计划摘要 | 返回查询 |
| --- | --- | --- |
| 区间归并 | [Astra](answers/coverage-astra.txt) | [Sol](answers/coverage-sol.sql) |
| 受限路径 | [Astra](answers/path-astra.txt) | [Sol](answers/path-sol.sql) |

English summary — [replay.py](replay.py) verifies prompt consistency and runs both stored SQL answers on 40 fixtures each. Two Flash attempts are ungraded. These measurements do not determine the onboarding defaults. It cannot determine relative quality, cost savings or the best context window.
