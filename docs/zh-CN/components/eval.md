# Eval (`@dsh-agent-rsi/eval`)

[代码仓库](https://github.com/dsh-agent-rsi/eval) · [JSON 协议 v1](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.zh-CN.md) · [CHANGELOG](https://github.com/dsh-agent-rsi/eval/blob/main/CHANGELOG.md)

`dsh-eval`（别名 `dsh-rsi-eval`）是面向 AI Agent 的**客观实验反馈与独立验证工具**。它以声明式 YAML/JSON 规则评测 `dsh-replay run` 单次结果、对比 `dsh-replay compare` 多臂实验并通过 `aggregate` 执行统计检验——严格区分质量提升、成本变化、配对退化、随机波动与证据不足，防止奖励投机（详见[设计理念](/zh-CN/introduction/design-philosophy)）。

## CLI 动作

```bash
dsh-eval validate  --spec evaluation.yaml
dsh-eval evaluate  --result replay-run.json --spec evaluation.yaml
dsh-eval compare   --result comparison.json --spec evaluation.yaml
dsh-eval aggregate --result all-tasks.eval.json [--config aggregate.yaml]
dsh-eval --json    # 从 stdin 读取一条 UTF-8 JSON 请求
```

支持通过 `--result -` 直接从管道接收输出：

```bash
dsh-replay compare --id "$ID" --event "$CUT" --name concise --inject "Be concise." --repeats 3 \
  | dsh-eval compare --result - --spec evaluation.yaml \
  | dsh-eval aggregate --result - --config aggregate.yaml
```

## 评测器类型（Spec v1）

规则文件为 UTF-8 YAML 或 JSON（`version: 1`，拒绝未知字段）。每个评测器具备唯一 `id`、`type`、可选 `required`（默认 `false`）、`description` 与 `run_if_status`。

| 类型 | 确定性？ | 关键能力 |
| --- | --- | --- |
| `metric` | 是 | 对点路径字段断言（禁止原型链字段），支持 `min`/`max`/`gt`/`lt`、`equals`/`not_equals`/`in`、`contains`/`matches`。缺失/`null` 数值返回 `inconclusive`。 |
| `diff` | 是 | 约束 `forbidden_paths`、`allowed_paths`、`required_paths`、`max_files`、`require_changes`。优先读取 `workspaceDiff`，否则执行隔离 Git diff。 |
| `command` | 是 | 执行测试命令（字符串或数组），支持 `expected_exit_code`、`timeout_ms`、`cwd`、`isolate: true`、`overlay: [{ from, to }]` 注入防篡改隐藏测试，以及 `stdout_contains`/`stdout_matches`。 |
| `external` | 自定义 | 通过 stdin/stdout JSON 调用外部程序（工作目录为 `specDir`）。支持 `scope: "single"`（含 `min_score`）与盲评 `scope: "pairwise"`（`candidateA`/`candidateB`、可选 `swap_order: true`、默认 `expose_evaluator_explain: false`）。 |

## 统计聚合（`aggregate`）

支持 4 种输入形状：
1. 单个 `eval compare` JSON 对象
2. `eval compare` 对象数组（多任务输入，每项必须具备唯一非空的 `task`/`taskId`）
3. `{ tasks: [...], baseline? }`
4. `{ runs: [...], baseline? }`

自动保证的核心不变量：
- **准入一致性**：实验组（treatment）取 `comparisons[].admissionVerdict`（合并单臂与必需 pairwise 裁判）。
- **防重复统计**：拒绝重复的非空 `resultId` 及多任务中缺失或重复的 `taskId`。
- **精确单侧 McNemar**：在任务级配对结果上执行 `BigInt` 精确二项求和（`b + c <= 1022`），不一致任务数不足时明确标记 `underpowered: true`。
- **噪声门禁**：仅在基线与实验组共享的配对任务上评估 `mad` / `sd` / `se` 门槛（带零方差 `min_delta` 下限）。
- **可靠性与完整性门禁（`v0.3.0+`）**：检查 `min_pass_rate`、`min_strict_pass_rate`、`min_wilson_low`、`max_errors`、`max_inconclusive_rate`、`require_no_flaky` 与 `min_repeats`；只要 `binary.error > 0` 即无条件判定为 `error`，防止评测报错伪装成通过。
- **配对退化率门禁（`v0.3.0+`）**：输出任务级配对 `regression` 统计（`regressedCount`、`regressedTaskIds`、`rate`、`strictRegressionRate`），并支持 `regression_gate` 上限（`max_rate`、`max_strict_rate`、`max_count`、`max_strict_count`）。
- **项目隔离（`v0.2.1+`）**：在 `evaluate`、`compare`、`aggregate` 中透传 `project`，默认 `allow_mixed_projects: false` 拒绝跨项目或部分缺标混用。
- **多代理资源摘要（`v0.2.0+`）**：`evaluate` 与 `compare` 透传 `resources.tree.*` 与 `resources.subagents.*` 标量摘要（`count`、`activations`、`maxDepth`、`failed`、`accountingComplete`、`concurrentWriters`）并输出 `resourceDeltas.tree` / `resourceDeltas.subagentCount`；`aggregate` 与 `noise_gates` 支持针对树级及子代理指标做检验（`null` 严格保持 `inconclusive`）。
- **多批次增量归并与逐任务证据索引（`v0.4.0+`）**：`aggregate` 支持 `merge_task_batches: true` 合并同一任务的多批 `eval compare` 结果并严格保持 `resultId` 唯一；`groups[group].perTask[]` 暴露 `failedEvaluators` 与 `runs[]` 单次执行明细。
- **四桶三态成本账本与 `judgeResources`（`v0.4.0+`）**：`cost.mjs` 汇总 `researchAgent`、`subjectCandidate`、`baseline` 与 `evaluatorJudge` 四桶成本，支持 `pricing`、`untracked_sources` 与 `observedFloorUsd`，数据不完整时总估算保持 `null`。
- **Command 评测器沙箱隔离（`v0.4.0+`）**：`command` 支持 `sandbox: "none" | "clean_env" | "bwrap"`、`allow_network` 与控制器覆盖环境变量 `DSH_EVAL_COMMAND_SANDBOX`。
- **面向自动化的错误退出码（`v0.4.1+`）**：在 `evaluate`、`compare` 或 `aggregate` 上传入 `--fail-on-error`（或 JSON `"failOnError": true`）时，若结果存在评测错误状态（含多组 `aggregate` 的 baseline 错误），将在完整输出标准 JSON 的同时返回退出码 `2`（默认及 `pass`/`fail`/`inconclusive` 仍为 `0`；CLI/schema 错误为 `1`）。

完整字段契约见 [`eval/PROTOCOL.zh-CN.md`](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.zh-CN.md)。
