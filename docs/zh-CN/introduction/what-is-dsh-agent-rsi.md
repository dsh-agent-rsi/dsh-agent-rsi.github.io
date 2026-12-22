# 什么是 DSH Agent RSI？

**DSH Agent RSI** 是一套面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的可组合工具链，用于实现**可度量的 Harness 递归自改进（Recursive Self-Improvement, RSI）**。

在实际优化编程 Agent 时，你很少修改模型权重，而是持续调整 **Harness**：系统提示词、引导指令、Skill、工具策略、模型路由、推理强度或 Cordis 插件补丁。

## 为什么需要 Harness RSI？

当前大多数 Harness 改动仍依赖直觉：
- 改完一段提示词，重跑一次任务，感觉变好了就合入。
- 即使本次通过了，也无法区分收益究竟来自你的改动，还是模型采样波动。
- 每次从头重跑多轮会话浪费 Token，且早期轨迹偏移会干扰对后期步骤的比较。
- 原始 JSON 日志适合自动化脚本，但不方便人类快速审阅和定位问题。

**DSH Agent RSI** 通过四个职责清晰、可独立安装的 CLI 工具解决上述问题，并由统一的 **JSON v1 协议**连接（同时支持单代理与多代理执行树）：

| 组件 | 核心回答的问题 | 是否可离线运行？ |
| --- | --- | --- |
| **[`replay`](/zh-CN/components/replay)** | *主代理与子代理每一步发生了什么？从同一检查点分叉注入变体后结果如何变化？* | `inspect`、`replay`、`fork` 完全离线；`record`、`run`、`compare` 会调用 DSH |
| **[`eval`](/zh-CN/components/eval)** | *改动是否真正通过硬门禁、没有回归，并且超过采样噪声？* | 内置 `metric`、`diff`、`command` 与 `aggregate` 均为确定性执行 |
| **[`reader`](/zh-CN/components/reader)** | *如何让人类在一个安全、只读的界面里审阅 DAG、diff、裁决、Token 与置信区间？* | 始终严格只读、离线 |
| **[`orchestrator`](/zh-CN/components/orchestrator)** | *如何安全发现切点、批量运行候选、追踪 Pareto 前沿并支持断点续跑？* | `validate`、`status`、`report` 离线；`discover` / `run` 调用同级 CLI |

## 它 *不是* 什么？

- 它**不是**封闭的自动优化 Agent 或私有评测榜单。探索优化方向的能力完全交给任意人类或外部模型（Codex、Claude Code、DeepSeek Harness 或自定义脚本）。
- 它**不是**把质量、成本和延迟强行捏合的综合总分。`dsh-eval` 默认保持 `score: null`，避免掩盖硬门禁失败。
- 它**不是**完整的虚拟机或操作系统沙箱。`replay` 隔离的是 Git 工作区文件（`worktree-non-ignored`），不隔离环境变量、凭证、网络访问或外部副作用。

## 下一步

- 阅读[架构与设计理念](/zh-CN/introduction/architecture)了解四个组件如何协作。
- 按照[安装指南](/zh-CN/getting-started/installation)安装固定版本。
- 花 5～10 分钟完成[第一次 RSI 实验教程](/zh-CN/getting-started/first-rsi-experiment)（含零费用离线演示）。
