# 核心概念

掌握以下六个概念，就能设计出严谨、可复现的 Harness RSI 实验。

## 1. 会话（Session）、轮次（Turn）、步骤（Step）与事件（Event）

DeepSeek Harness 将每次会话持久化为按 `seq`（从 `0` 开始）递增的事件日志：
- **Session**：保存在 `$DSH_HOME` 下、拥有不可变 `id` 的完整对话记录。
- **Turn**（从 `1` 开始）：一次用户输入周期，从 `turn/start` 到 `turn/end`。
- **Step**：轮次内部的一次模型/工具迭代（`step/start` … `step/end`），单步可能包含重试或多次工具调用。
- **Event**（从 `0` 开始）：单条记录（`seq`、`type`、`turn`、`step` 及可选正文/载荷）。

## 2. 检查点（Checkpoint）与分叉（Fork）

`dsh-replay` 会在私有裸 Git 仓库（`$DSH_HOME/replay-stores/<repo-hash>`）中为以下边界创建独立提交：
- 每个轮次（Turn）的首个 `step/start`
- 每一个 `step/end`

快照范围为 **`worktree-non-ignored`**：
- **包含**：已跟踪文件（含未暂存改动）以及未被 `.gitignore` 忽略的新建文件。
- **排除**：被忽略的文件/依赖（如 `node_modules/`）、Git 历史、暂存区状态、环境变量、后台进程、数据库和外部副作用。遇到子模块、符号链接或合并冲突时会明确拒绝。

分叉会创建新的独立工作目录与子会话，不会修改原会话、源仓库文件或暂存区。

## 3. 反事实重放（Counterfactual Replay）

从检查点分叉时，DeepSeek Harness 会关闭未完成的原轮次，并开启一个**以历史记录为条件的新轮次**（`validity: "conditional_new_turn"`）。

这支持两类受控反事实提问：
- *同一 `step/end` 检查点、同一代码状态：注入一条引导提示 vs 自然继续，结果有何不同？*
- *第 1 轮 `step/start`、同一代码状态：更换 `--system`、`--model`、`--reasoning-effort` 或 Cordis `--patch` 会带来什么变化？*

## 4. 评测与准入（Evaluation & Admission）

切勿把 `status: "completed"` 等同于任务成功。`dsh-eval` 将执行状态与**准入裁决**严格区分：

- `status`：`pass` | `fail` | `inconclusive` | `error`（单个评测器还可能返回 `skipped`）。
- `score`：默认 `null`（如需透出某个评测器的数值分，请显式配置 `score_from: <id>`）。
- **必需门禁优先级**（若未标注任何 `required: true`，则对全部评测器生效）：
  1. 任意 `error` → `error`
  2. 任意 `fail` → `fail`
  3. 任意 `inconclusive`（或被跳过的必需门禁）→ `inconclusive`
  4. 其余 → `pass`
- **`admissionVerdict`**：在 `eval compare` 中同时聚合单臂评测器与 pairwise 裁判，确保必需的 pairwise 裁判失败时一定阻断准入。
- **Pareto 关系**：仅在已评测的质量维度（`verdict.status`、评测器状态/分数、`pairwise:<id>` 胜者）上计算；缺失维度会返回 `incomparable`，绝不会误判为 `dominates`。

## 5. A/A 与 A/B 测试

- **A/A 测试**：不传任何变体参数运行 `dsh-replay compare --id "$ID" --event "$CUT" --repeats 3`，用于衡量基线自身在状态、回复、工作区 diff 与 Token 上的随机波动。
- **A/B（及多臂）测试**：支持 2–10 个命名变体、1–20 次重复（总展开臂数 2–50），并按 repeat **交错执行**（先跑所有变体的第 1 轮，再跑第 2 轮），削弱时间与服务端漂移。

## 6. 统计可靠性（Statistical Reliability）

`dsh-eval aggregate` 提供四道统计防线：

1. **Wilson 95% 置信区间**：在小样本下给出诚实的通过率区间（例如 `6/6` 为 `[0.610, 1.000]`，而非天真的 `100% ± 0%`）。
2. **任务级稳定性（Flaky）**：`binary.flaky` 仅反映是否存在「同一任务重复结果不一致」（`flakyTasks > 0`），绝不把不同任务的难度差异误标为 flaky。
3. **噪声门禁（`MAD` / `SD` / `SE`）**：要求配对任务上的改进幅度超过 `max(min_delta, multiplier × noise)`（并检查 `min_repeats`）。
4. **精确单侧 McNemar 检验**：严格在**任务级配对结果**（`b` = 败→胜，`c` = 胜→败）上使用 `BigInt` 精确二项求和（`b + c <= 1022`）。当 `alpha = 0.05` 下不一致任务数少于 `5` 个时，明确标记 `underpowered: true` 并返回 `inconclusive`。
