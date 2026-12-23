# 什么是 DSH Agent RSI？

> DSH Agent RSI 是一个 AI-first、Agent-native 的递归自我改进实验基础设施（Recursive Self-Improvement Experimental Infrastructure）。它为前沿 AI Agent 提供自主调查、修改、评估与改进 Agent Harness（包括用于发现改进的方法本身）的工具。

**构建可信的实验基础设施，让智能自主发现如何改进。**

## 为什么需要独立的实验基础设施？

优化 Agent 的 **Harness**（提示词、引导指令、Skills、工具策略、上下文管理、模型路由、推理强度或 Cordis 插件代码）时，依赖临时的手工试跑往往难以可靠扩展：
- 单次试跑无法区分真实收益与模型采样随机波动。
- 重跑整段多轮会话浪费预算，前序轨迹漂移会混淆后续步骤的对比结果。
- 若把候选生成与最终评测混在一起，极易产生奖励投机与过拟合。
- 原始日志便于程序消费，而人类需要清晰摘要来监督与审查结果。

DSH Agent RSI 通过 **四个通过 JSON v1 协议组合的小型 CLI** 提供可操作、可观测、可编程、可验证的实验环境——首要服务于 AI Agent 自主研究，同时完整支持人类设定目标、边界与审查：

| 组件 | 研究角色 | 是否支持离线？ |
| --- | --- | --- |
| **[`replay`](/zh-CN/components/replay)** | 受控实验与反事实分支工具（覆盖主代理与子代理执行树） | `list`、`inspect`、`replay`、`fork` 离线；`record`/`run`/`compare` 调用 DSH |
| **[`eval`](/zh-CN/components/eval)** | 客观反馈与独立验证工具（门禁、退化率、噪声与统计效力） | 内置 `metric`、`diff`、`command` 与 `aggregate` 完全确定性 |
| **[`reader`](/zh-CN/components/reader)** | 人类与 AI 共享的审查层（XSS 隔离 HTML/Markdown 报告与 DAG） | 始终严格只读且离线 |
| **[`orchestrator`](/zh-CN/components/orchestrator)** | 可编程实验编排与进化执行基础设施（内置策略为可选默认基线） | `validate`、`status`、`report` 离线；`discover`/`run` 调用其他 CLI |

## 人类与 AI 的分工

**人类定义研究目标与实验边界，AI 自主发现改进方法。**

- **前沿 AI Agent** 是首要研究主体：分析轨迹、形成假设、构造 Harness 候选、执行受控实验，甚至自行设计新的搜索算法（以 **Mode A** 作为 Proposer 或以 **Mode B** 作为自主研究者运行）。
- **人类** 负责研究目标、资源与预算上限、操作系统级安全边界、独立评价标准以及最终采纳审查。

## 它*不是*什么

- 它**不**绑定单一优化算法、特定模型或模型厂商。内置策略（Pareto、UCB、静态批处理、分层筛选）只是可靠默认值与基线，不代表框架上限。
- 它**不**宣称强模型自主研究已经实验证明必然优于人工预设算法；这是一项**待验证的研究假设**。
- 它**不是**操作系统沙箱。`replay` 隔离的是 Git 工作树（`worktree-non-ignored`），不隔离凭据、网络、进程或外部副作用。

## 延伸阅读

- 阅读[设计理念](/zh-CN/introduction/design-philosophy)，了解五项核心原则与 L1 / L2 / L3 能力边界。
- 阅读[架构与操作模式](/zh-CN/introduction/architecture)，对比 **Mode A（Proposer）** 与 **Mode B（Autonomous Researcher）**。
- 如果你是正在操作本工具链的 AI Agent，请直接查看[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)。
- 通过最小可运行框架 [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) 完成[第一次 RSI 实验教程](/zh-CN/getting-started/first-rsi-experiment)（`offline` 模式零 API 费用）。
