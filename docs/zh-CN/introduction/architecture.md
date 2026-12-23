# 架构与设计理念

DSH Agent RSI 采用**小工具、强契约**的架构：每个仓库均可独立安装与测试，四个组件可以通过 Unix 管道或 stdin/stdout JSON v1 协议无缝串联。

## 整体架构

```text
  DeepSeek Harness (dsh 0.3.x) + Git 工作区
                     │
                     ▼
        ┌────────────────────────────────┐
        │   @dsh-agent-rsi/orchestrator  │   切点发现 (--project / --strategy)
        │       (dsh-orchestrator)       │   不可变快照、信赖域、L0/L1/L2/L3/Holdout
        └────────────┬───────────────────┘
                     │  JSON v1 (discover / run / verify / resume / report)
                     ▼
        ┌────────────────────────────────┐
        │      @dsh-agent-rsi/replay     │   项目级检查点、list 索引、交错 A/B 运行
        │          (dsh-replay)          │   全树 DAG 与子代理写入归因
        └────────────┬───────────────────┘
                     │  JSON v1 (record / list / replay / compare / run / inspect / fork)
                     ▼
        ┌────────────────────────────────┐
        │       @dsh-agent-rsi/eval      │   校验 YAML/JSON 规则 (version: 1)
        │           (dsh-eval)           │   门禁、regression_gate、完整性、McNemar
        └────────────┬───────────────────┘
                     │  JSON v1 (validate / evaluate / compare / aggregate)
                     ▼
        ┌────────────────────────────────┐
        │      @dsh-agent-rsi/reader     │   只读 HTML / Markdown 报告生成器
        │          (dsh-reader)          │   DAG、project、err/inc 与 Regression 视图
        └────────────────────────────────┘
```

## 核心设计理念

1. **反事实公平性优先于统计检验**：基线与实验组从**完全相同的不可变 Git 树与历史前缀**分叉；重复实验按 repeat 交错执行（先跑所有变体的第 1 轮，再跑第 2 轮），降低时间漂移。
2. **信赖域与防篡改护栏**：为每个候选物化不可变 `candidates/<id>/harness/` 快照（每次任务 Replay 前后执行 SHA-256 复验），通过结构 `mutation` 预算限制改动幅度，冻结评测规范/overlay/脚本（`freezeEvalSpecs`），并严格隔离 Search、脱敏 Validation 与 Fresh-Seed Holdout（`holdoutHash`）。
3. **确定性硬门禁与完整性护栏优先于 LLM 裁判**：状态断言、路径边界检查、单元测试（`command`）、配对 `regression_gate` 与无条件 `binary.error > 0` 拦截不依赖任何模型 SDK；外部裁判与盲评（`scope: "pairwise"` + `swap_order: true`）通过 stdin/stdout JSON 可插拔接入。
4. **不隐藏缺失数据、不强行合并指标**：缺失 Token 保持 `null`（展示为 `N/A`，绝不 coerce 为 `0`）；`reasoningTokens` **绝不**混入 `outputTokens`；顶层 `verdict.score` 默认 `null`；不完整的多代理树指标（`accountingComplete: false`）绝不退化为主代理口径。
5. **探索与基础设施解耦**：工具链提供可靠的录制、重放、评测、编排与审阅基础设施，把假设生成与策略探索交给**任意**外部 Agent 或开发者。
6. **同时面向人类与机器**：每个 CLI 既服务人类（`dsh-reader` 报告），又提供严格的 JSON v1 协议（`--json`）以及 [`llms.txt`](/zh-CN/agent-integration/overview) 和 `skills/harness-rsi/SKILL.md`。
7. **零信任渲染安全**：`dsh-reader` 把 JSON 产物中的所有文本视为不可信输入，严格转义 HTML/Markdown，并在 DSH 插件中使用不含 `allow-same-origin` 的 `<iframe sandbox="allow-scripts">`。

## 组织仓库结构

| 仓库 | 用途 |
| --- | --- |
| `dsh-agent-rsi/.github` | 组织首页 README、横幅与公共标识 |
| `dsh-agent-rsi/dsh-agent-rsi.github.io` | 官方首页、中英文 VitePress 文档站、离线演示、自动同步流水线、`llms.txt` 与 `harness-rsi` skill |
| `dsh-agent-rsi/replay` | 检查点录制、多代理 DAG 与全树计账、子代理隔离重放、工作区写入归因 |
| `dsh-agent-rsi/eval` | 声明式评测引擎、树/子代理资源差值、准入与 Pareto 计算、统计聚合 |
| `dsh-agent-rsi/reader` | 只读 HTML/Markdown 报告器、多代理 DAG 视图与 DSH Web/Desktop 插件 |
| `dsh-agent-rsi/orchestrator` | 演化式 RSI 编排器、`discover` 切点推荐策略、Pareto 前沿与可续跑文件系统 Archive |
