# Orchestrator（`@dsh-agent-rsi/orchestrator`）

`dsh-orchestrator`（别名 `dsh-rsi-orchestrator`）严格通过 JSON v1 协议闭环编排 Harness RSI 实验——统一管理目标发现、候选血缘继承、准入门禁、Pareto 前沿与可续跑文件系统 Archive，不依赖任何私有同级源码导入。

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
dsh-orchestrator run --config campaign.yaml --archive ./archive
dsh-orchestrator run --config campaign.yaml --archive ./archive --resume
dsh-orchestrator status --archive ./archive
dsh-orchestrator report --archive ./archive
```

| 动作 | 用途 |
| --- | --- |
| `validate` | 校验 `campaign.yaml`/JSON 并输出确定性 SHA-256 `configHash`（排除 `budget`，方便 `--resume` 时扩充预算）。 |
| `discover` | 支持 `--strategy auto\|before_delegation\|task_start\|before_failure\|last_end`（默认 `auto`：`before_delegation` → `task_start` → `last_end`，返回 `root.selectedStrategy` 与 `root.candidates`）；并结合 `dsh-replay inspect --tree` 与 `subagentCheckpoints` 识别子代理隔离重放目标、标注 `accountingComplete` 与 `concurrentWriters` 风险。 |
| `run` | 执行静态候选批次（`candidates[]`）与外部 `proposer` 多轮迭代搜索，内置原子写归档、Reader 报告生成与 `--resume` 断点续跑。 |
| `status` | 读取 `state.json`，返回活动进度、Pareto 前沿 ID 与候选摘要。 |
| `report` | 从归档状态渲染 `summary.md`（支持 `--out <FILE>` 指定输出路径）。 |

## 安全的根切点推荐（`--strategy`）

在多代理轨迹上直接从 `last_end` 继续重放，可能会继承已完成的子代理/工具结果，从而制造“省步数且正确”的虚假优化结论。因此 `discover` 默认采用 `--strategy auto`：

1. `before_delegation`：优先回到委派发生之前，重新验证多代理调度策略。
2. `task_start`：回退至第 1 轮任务起点。
3. `last_end`：仅作最后兜底，且处于最终完成位置时会发出告警。

如需定位故障修复切点，可传入 `--strategy before_failure`，或从 `root.candidates` 中手动挑选切点。

## 准入、Pareto 前沿与 Archive

- **准入模式**：支持 `pass`、`improve_or_maintain`、`pareto_non_dominated`，以及可选的 `requireAggregatePass`、`minPassRate`、`maxTreeSteps`、`maxTreeOutputTokens` 上限。
- **严格 `null` 保护**：缺失或不完整（`accountingComplete: false`）的树级指标一律保持 `null`/`inconclusive`，绝不退化为主代理口径或虚假支配其他候选。
- **父节点选择策略**：`best`、`pareto`、`latest_admitted`、`explore_ucb`。
- **文件系统 Archive**：原子写 `state.json`、只追加 `events.jsonl`、按候选保存 `replay-compare.json` / `eval-compare.json` / `eval-aggregate.json` / `reports/*.html|md`、每轮 proposer 日志及 `summary.md`。Reader 失败会记录 `reportError`，不会丢弃准入结论。

## 工具解析顺序

对于 `replay`、`eval` 与 `reader`，`dsh-orchestrator` 按以下顺序解析可执行文件：

1. 显式参数（`--replay-bin`、`--eval-bin`、`--reader-bin`）
2. 环境变量（`DSH_REPLAY_BIN`、`DSH_EVAL_BIN`、`DSH_READER_BIN`）
3. 同级目录源码（`../replay/cli.mjs`、`../eval/cli.mjs`、`../reader/bin/cli.mjs`）
4. `PATH` 中的可执行文件（`dsh-replay`、`dsh-eval`、`dsh-reader`，兼容 Windows `.cmd`/`.bat` 启动脚本）
