# Orchestrator（`@dsh-agent-rsi/orchestrator`）

`dsh-orchestrator`（别名 `dsh-rsi-orchestrator`）是严格基于 JSON v1 的**可编程实验编排、候选管理与进化执行基础设施**。内置策略（`pareto`、`explore_ucb`、`best`、`latest_admitted`、分层筛选）属于**可靠默认值与实验基线，而非唯一的研究决策中心**。外部前沿 Agent 既可作为 `proposer.command` 接入现有循环（**Mode A**），也可直接操控整条工具链（**Mode B**）——详见[设计理念](/zh-CN/introduction/design-philosophy)与[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)。

- 仓库地址：[dsh-agent-rsi/orchestrator](https://github.com/dsh-agent-rsi/orchestrator)
- 协议文档：[中文协议](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.zh-CN.md) · [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md)

## 适用场景

- 希望用一份声明式 `campaign.yaml`（`version: 1`）串联多轮 `dsh-replay` → `dsh-eval` → `dsh-reader` 自动化实验。
- 正在优化**多代理执行树**，需要安全地选在委派前切点而非盲目从末尾继续。
- 需要断点续跑（`--resume`）以及完整可审计的文件系统归档（`state.json`、`events.jsonl`、候选产物与 `summary.md`）。

## 核心命令

```bash
dsh-orchestrator validate --config campaign.yaml
dsh-orchestrator discover --record recorded.json --strategy auto
dsh-orchestrator discover --project bench-a --strategy auto
dsh-orchestrator run --config campaign.yaml --archive ./archive
dsh-orchestrator run --config campaign.yaml --archive ./archive --resume
dsh-orchestrator verify --holdout holdout.yaml --archive ./archive  # 仅宿主机
dsh-orchestrator status --archive ./archive
dsh-orchestrator report --archive ./archive
```

| 动作 | 用途 |
| --- | --- |
| `validate` | 校验 `campaign.yaml`/JSON（含 `project`、`preflight`、`canary`、`mutation`、`validation`、`holdout` 及跨数据集 `(project, store, sessionId, at\|turn)` 身份隔离）并返回确定性 SHA-256 `configHash`（排除 `budget` 与 `holdout`）。 |
| `discover` | 支持 `--strategy auto\|before_delegation\|task_start\|before_failure\|last_end`（默认 `auto`：`before_delegation` → `task_start` → `last_end`），支持单条 `--record` 或批量 `--project <NAME>`；并结合 `dsh-replay inspect --tree` 与 `subagentCheckpoints` 识别子代理隔离重放目标及 `accountingComplete` / `concurrentWriters` 风险。 |
| `run` | 按不可变 Harness 快照、`mutation` 信赖域、L0 `preflight`、L1 `canary`、L2 全量搜索、脱敏 L3 `validation` 及可选 Fresh-Seed `holdout` 验收执行静态候选或外部 `proposer` 循环，支持 `--resume` 断点续跑。 |
| `verify` | 对既有 Archive 独立执行 Fresh-Seed `holdout` 验收（`verification.json` / `holdoutHash`），不重开搜索。 |
| `status` | 读取 `state.json`，返回活动进度、Pareto 前沿 ID、`budgetExhaustedDimension` 与候选摘要（`holdout.reportPath` 按当前归档目录解析，兼容已迁移与旧版归档；默认过滤 `internalError`，显式传 `--include-internal-errors` / `--debug` 才输出）。 |
| `report` | 从归档状态渲染 `summary.md`（支持 `--out <FILE>` 指定输出路径，并自动按目标文件目录重写 `## Reports` 下的相对链接）。 |

## 安全的根切点推荐（`--strategy`）

在多代理轨迹上直接从 `last_end` 继续重放，可能会继承已完成的子代理/工具结果，从而制造“省步数且正确”的虚假优化结论。因此 `discover` 默认采用 `--strategy auto`：

1. `before_delegation`：优先回到委派发生之前，重新验证多代理调度策略。
2. `task_start`：回退至第 1 轮任务起点。
3. `last_end`：仅作最后兜底，且处于最终完成位置时会发出告警。

如需定位故障修复切点，可传入 `--strategy before_failure`；传入 `--project <NAME>` 可批量扫描项目下的录制会话；也可从 `root.candidates` 中手动挑选切点。

## 信赖域、分层筛选、Pareto 前沿与 Archive

- **L0 / L1 分层预筛（`v0.2.2+`）**：零回放成本的 L0 `preflight` 在调用模型前拦截无效或纯重构候选；L1 `canary` 在少量代表性任务上快速失败预筛，通过后再进入全量 L2。
- **不可变 Harness 快照与 `mutation` 信赖域（`v0.3.0`–`v0.3.2`）**：每个候选在 `candidates/<id>/harness/` 下物化不可变快照（递归复制 Cordis patch 及其引用的 `.yml`/`.yaml`/`.json`/`.mjs`/`.js`/`.cjs` 依赖和 `includeFiles`），每次任务 Replay 前后均执行 SHA-256 复验（篡改即 `harness_tampered`），并受 `mutation`（`allowFields`/`frozenFields`、`maxChangedFiles`、`maxChangedLines`、`maxChangedChars`、`maxTotalChars`、`maxTotalLines`、`maxSystemChars`、`extraFrozenFiles`）约束；同等候选按奥卡姆 `complexity`（`totalChars`、`totalLines`）平局裁决。
- **防篡改冻结与数据集隔离（`v0.3.0`–`v0.3.2`）**：`freezeEvalSpecs` 对 search/validation 评测规范、`aggregateConfig`、`command` overlay/脚本、传递依赖及 `extraFrozenFiles` 建立哈希清单（变更即 `eval_tampered`）；严格拦截跨数据集重复的 `(project, store, sessionId, at|turn)` 切点（含同会话混用 `at` 与 `turn`）。
- **完整性、退化率与 Seed 漂移准入门禁**：支持 `pass`、`improve_or_maintain`、`pareto_non_dominated`，以及 `requireAggregatePass`、`minPassRate`、`maxEvalErrors`（默认 `0`）、`allowZeroPass`（默认 `false`）、`requireCompletePairs`、`maxInconclusiveRate`、`minStrictPassRate`、`maxRegressions`、`maxRegressionRate`、`maxStrictRegressionRate`、`maxTreeSteps`、`maxTreeOutputTokens` 与缓存 Seed 漂移护栏（`maxSeedPassRateDrop`、`maxSeedTreeStepsRatio`、`maxSeedTreeOutputTokensRatio`）。
- **Validation 与 Fresh-Seed Holdout**：可选环内 `validation` 仅向 `proposer-input.json` 提供脱敏聚合指标（有配对基线时附带脱敏 7 字段 `pairedBaselineMetrics` 与 `pairedDelta`；异常 `internalError` 仅保留在 Archive 内部，`run`/`status` 默认隐藏）。搜索结束后的 `holdout`（及独立 `verify`）使用重新采样的 Seed 基线配对验收，通过 `holdoutHash` 精确控制 `--resume` 复用并在预算耗尽时标记为 `unverified`。
- **预算触顶维度与每轮配对基线差值**：当 `stopReason === "budget_exhausted"` 时，`state.json`、`campaign_finished`、`status`、`run` 与 `summary.md` 会明确报告 `budgetExhaustedDimension`（`"maxCandidates"` 或 `"maxReplayCalls"`，`--resume` 时重置为 `null`）。全量 L2 Search 评估同时记录当轮 `pairedBaselineMetrics` 与 `pairedDelta`，`summary.md` 会展示 `Paired Δ (vs Round Base)` 列并在首次有效 `seed` 基线旁附注多轮配对 Seed 基线的均值与波动范围。
- **严格 `null` 保护**：缺失或不完整（`accountingComplete: false`）的树级指标一律保持 `null`/`inconclusive`，绝不退化为主代理口径或虚假支配其他候选。
- **父节点选择策略**：`best`、`pareto`、`latest_admitted`、`explore_ucb`。
- **文件系统 Archive**：原子写 `state.json`、只追加 `events.jsonl`、按候选保存 `harness/` 快照、`replay-compare.json` / `eval-compare.json` / `eval-aggregate.json` / `reports/*.html|md`、每轮 proposer 日志、`verification.json` 与 `summary.md`。Reader 失败会记录 `reportError`，不会丢弃准入结论。

## 可编程实验账本与四角色隔离（`v0.4.0+`）

在保留 `dsh-orchestrator run`（Mode A）兼容性的同时，`v0.4.0` 引入双视图追加式 `archiveVersion: 2` 账本（私有 `vault/` vs 只读 `public/`；详见 [`DESIGN.md`](https://github.com/dsh-agent-rsi/orchestrator/blob/main/DESIGN.md)）与原子 Mode B 实验接口：

- **仅宿主机（Host-only）特权动作**：`init`（支持 `--require-isolation`、`persistent`/`inherit`/`ephemeral` Git 研究工作区与跨活动不可重置 `validation` 配额）、`serve`（Unix socket / Windows 命名管道 / `--stdio` JSON v1 RPC）、`agent-exec`、`verify --holdout holdout.yaml`（统一 v2 `verifyLedgerHoldout`，含自动 `sessionHoldoutFreeze`、模型一致性校验与仅 `vault` 成本结算）以及 `export`。
- **Agent 白名单动作**（`AGENT_ALLOWED_ACTIONS`）：`register`（多父代 `parentIds`、`mutation` 与 L0 `preflight`）、`eval-step`（`--calibration`、任意子集、`mergePriorRuns` 与四级 `comparability`）、`query`（仅读 `public/` 结构化视图）与 `diff-candidates`。
- **Fail-closed 隔离守卫**：Linux `bwrap` 隔离 Role ①（`agent-exec`）、Role ③（`dsh-replay`）与 Role ④（`dsh-eval`）。开启 `sandbox.requireIsolation: true`（或 `--require-isolation`，`init --resume` 同样生效）时，凡非 `bwrap` 后端（含 `unsafe_local` 与尚未封装镜像的 `container`）均立即抛 `ISOLATION_REQUIRED`。
- **峰值预留预算与实际模型一致性**：两阶段 `Reserve -> Settle` 账本支持任务间实时读盘检查与停机、`budget.overage`、`budget.guarantee`（独立于定价记录 `tokenAccountingComplete`）以及 `aggregate` 失败后的全额成本结算。运行时实际模型一致性校验（`matched` / `mismatch` / `unobserved` 及 `canonicalObservedModel`/`Provider` 锁定）覆盖 Search、Validation 与 Holdout，拒绝未声明漂移及 Validation 跨模型漂移，并在 `mergePriorRuns` 中排除 `incomparable` 实验。

## 工具解析顺序

对于 `replay`、`eval` 与 `reader`，`dsh-orchestrator` 按以下顺序解析可执行文件：

1. 显式参数（`--replay-bin`、`--eval-bin`、`--reader-bin`）
2. 环境变量（`DSH_REPLAY_BIN`、`DSH_EVAL_BIN`、`DSH_READER_BIN`）
3. 同级目录源码（`../replay/cli.mjs`、`../eval/cli.mjs`、`../reader/bin/cli.mjs`）
4. `PATH` 中的可执行文件（`dsh-replay`、`dsh-eval`、`dsh-reader`，兼容 Windows `.cmd`/`.bat` 启动脚本）
