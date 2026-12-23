# 架构与操作模式

DSH Agent RSI 采用 **AI-first、小工具、显式契约** 的架构。每个核心工具均可独立通过 CLI / JSON v1 运行，也能无缝组合为更高层的研究闭环。背后的核心原则与可信边界详见[设计理念](/zh-CN/introduction/design-philosophy)。

## 系统分层

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │                 研究智能层（前沿 AI Agent 为首要主体）               │
  │      提出假设 · 设计实验 · 构建候选与插件 · 编写并迭代优化算法       │
  │            （人类负责定义目标、预算、安全边界与成果审查）            │
  └────────────────────────┬──────────────────────────┬─────────────────┘
                           │ Mode A                   │ Mode B
                           │ (Agent as Proposer)      │ (Autonomous Researcher)
                           ▼                          │
  ┌──────────────────────────────────────┐            │
  │      @dsh-agent-rsi/orchestrator     │            │
  │  可选默认循环、切点发现、不可变快照、 │◄───────────┤  直接调用 JSON v1 / CLI
  │       信赖域护栏与可续跑归档          │            │  并运行自定义研究脚本
  └───────────────────┬──────────────────┘            │
                      │ JSON v1                       ▼
                      ▼                 ┌──────────────────────────────┐
  ┌─────────────────────────────────────┴──────────────────────────────┐
  │  @dsh-agent-rsi/replay  —  受控实验分支与反事实重放                 │
  │  @dsh-agent-rsi/eval    —  客观反馈、独立门禁与统计检验             │
  │  @dsh-agent-rsi/reader  —  人类与 AI 共享的审查与可视化报告层       │
  └────────────────────────────────────────────────────────────────────┘
                      │
                      ▼
        DeepSeek Harness (dsh 0.3.x) + Git worktree
```

## 两种主要 AI 操作模式

### Mode A — Agent as Proposer

外部 AI Agent 作为 `proposer.command` 接入 `dsh-orchestrator`。由编排器统一托管实验循环：切点发现、L0 `preflight`、L1 `canary`、L2 全量 Search、脱敏 L3 `validation`、不可变快照、归档状态以及 Fresh-Seed `holdout`（`verify`）。

```text
dsh-orchestrator ──(脱敏后的 Search 历史 JSON)──► AI Proposer CLI
                 ◄──(候选提案 JSON)──────────────
                 ──► replay ─► eval ─► reader ─► archive/
```

- **适用场景**：低成本、标准化、强预算约束的自动化优化实验。
- **当前支持**：已通过 `campaign.yaml` 的 `proposer.command` 支持（`dsh-agent-rsi/demo` 的 `autonomous` 模式展示了基于 `--proposer-cmd` / `DSH_DEMO_PROPOSER_CMD` 的接入方式）。

### Mode B — Agent as Autonomous Researcher

外部前沿 AI Agent 直接操控 `dsh-replay`、`dsh-eval`、`dsh-reader` 与 `dsh-orchestrator`，自主决定研究计划、搜索策略、消融实验设计、候选构造方式、失败分析逻辑与后续研究方向。

```text
Frontier AI Agent ──► dsh-replay (list / inspect / replay / fork / compare)
                  ──► dsh-eval   (validate / evaluate / compare / aggregate)
                  ──► dsh-reader (面向人类审查的 HTML / Markdown 快照)
                  ──► dsh-orchestrator (可选 discover / verify / archive)
                  ──► 自定义脚本（自有搜索、bandit、演化与元评测逻辑）
```

- **适用场景**：开放式研究、自定义搜索算法、Cordis 插件重构、多智能体协作实验与元优化（Level 2–3）。
- **当前支持**：通过 CLI `--json` v1 契约、明文文件系统归档与离线检查工具即可运行，详见[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)。
- **尚待建设**：针对同机自主 Agent 的操作系统级沙箱隔离、跨实验研究记忆索引、子代理候选回注主树以及标准化元评测框架仍在[路线图](/zh-CN/research/validity-and-limitations#路线图)中。

## 各核心模块的研究定位

- **[Replay](/zh-CN/components/replay)** —— AI Agent 的受控实验与反事实分支工具。捕获 Git 检查点、离线回放轨迹、从完全相同的 `step/start` 或 `step/end` 边界分叉，并提供多代理全树计账（同时保留运行时恢复边界与 `notRestored` 限制）。
- **[Eval](/zh-CN/components/eval)** —— AI Agent 的客观实验反馈与独立验证工具。区分质量提升、成本变化、配对退化、随机波动与证据不足（`underpowered`），防止奖励投机。
- **[Reader](/zh-CN/components/reader)** —— AI 与人类共享的实验结果审查层。将 JSON v1 产物渲染为 XSS 隔离的单文件 HTML/Markdown 报告、执行树 DAG 与对比视图。*区分说明*：Reader 负责人类可读展示；机器可读原始数据由 `replay`、`eval` 与 `orchestrator` 直接输出。
- **[Orchestrator](/zh-CN/components/orchestrator)** —— 可编程的实验编排、候选管理与进化执行基础设施。内置策略（`pareto`、`explore_ucb`、`best`、`latest_admitted`、分层筛选）是**可选研究工具与可靠默认基线**，而非唯一的研究决策中心。

## 核心工程护栏

1. **反事实公平先于统计**：基线与变体从完全相同的不可变 Git 树与历史前缀出发，并按 repeat 交错执行以降低时间漂移。
2. **信赖域与防篡改分离**：不可变 `candidates/<id>/harness/` 快照（逐任务 SHA-256 校验）、结构 `mutation` 预算、冻结评测规范/覆盖测试（`freezeEvalSpecs`），以及 Search / 脱敏 Validation / Fresh-Seed Holdout 切分（`holdoutHash`）。
3. **确定性门禁先于 LLM 裁判**：硬门禁（`metric`、`diff`、`command`）、配对 `regression_gate` 与 `binary.error > 0` 无条件拦截均不依赖模型 SDK。
4. **绝不隐藏缺失数据或压扁指标**：缺失计数器保持 `null`（`inconclusive`），`reasoningTokens` 绝不混入 `outputTokens`，顶层 `verdict.score` 默认 `null`。
5. **零信任渲染**：`dsh-reader` 将所有 JSON 字符串视为不可信文本，DSH Web/Desktop iframe 严格禁用 `allow-same-origin`。

## 组织仓库布局

| 仓库 | 定位 |
| --- | --- |
| `dsh-agent-rsi/.github` | 组织主页 README、视觉横幅与公共元数据 |
| `dsh-agent-rsi/dsh-agent-rsi.github.io` | 官方网站、中英文 VitePress 文档、静态离线示例、自动同步脚本、`llms.txt` 与 `SKILL.md` |
| `dsh-agent-rsi/replay` | 受控实验与反事实分支 CLI、多代理 DAG 与全树计账 |
| `dsh-agent-rsi/eval` | 独立评测与统计聚合引擎 |
| `dsh-agent-rsi/reader` | 只读 HTML/Markdown 查看器、DAG/完整性/退化视图与 DSH Web/Desktop 插件 |
| `dsh-agent-rsi/orchestrator` | 可编程实验编排、可选默认策略、不可变快照与可续跑归档 |
| `dsh-agent-rsi/demo` | MiniShop SQLite 最小可运行入门示例（用于教学与低成本复现，不代表框架上限） |
