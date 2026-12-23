# 第一次 RSI 实验教程

在 5～10 分钟内，你将完整走完 **DSH Agent RSI** 的 8 步闭环：

```text
① Record ──► ② Inspect ──► ③ 提出假设改动 ──► ④ Replay & Compare
                                                       │
⑧ 迭代 ◄── ⑦ Review (Reader) ◄── ⑥ Aggregate ◄── ⑤ Evaluate
```

你可以选择两条路线：

| 路线 | 适用人群 | 模型费用 |
| --- | --- | --- |
| **[路线 A：免费离线演示](#路线-a-免费离线演示)** | 首次了解项目或验证工具链安装 | **免费**（内置脱敏合成数据） |
| **[路线 B：真实在线实验](#路线-b-真实在线实验)** | 希望实际优化自己的 Harness 提示词、Skill 或补丁 | 使用自己的 DSH 模型额度 |

---

## 路线 A：免费离线演示

该路线在本地使用 `dsh-eval` 和 `@dsh-agent-rsi/reader`，评测两份脱敏合成的 `replay compare` 产物（每任务 3 次重复，`baseline` vs `guided-diff`），所有路径和会话 ID 均为虚构值（`/workspace/demo/...`）。

### 第一步：安装并运行

```bash
git clone https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io.git
cd dsh-agent-rsi.github.io/examples/offline-rsi-demo
npm install
npm run demo
```

### 第二步：脚本执行的 4 个阶段

1. **校验规则**：`dsh-eval validate --spec evaluation.yaml` 在执行前校验 schema v1。
2. **评测两个任务**：`dsh-eval compare` 分别评测 `data/task-1-greet-empty.replay.json`（`fix-empty-greeting`）与 `data/task-2-parse-port.replay.json`（`validate-port-range`），包含：
   - `completed-status`（`metric`，必需）
   - `no-tool-errors`（`metric`，必需）
   - `scope-guard`（`diff`，必需——修改必须限制在 `src/**` 或 `test/**`）
   - `output-token-budget`（`metric`，建议项——`outputTokens <= 1200`）
   - `patch-check`（`external`，必需——`judges/check-patch.mjs` 确定性本地裁判）
3. **聚合重复与跨任务统计**：`dsh-eval aggregate --result out/all-tasks.eval.json --config aggregate.yaml` 计算 Wilson 95% 置信区间、flaky 状态、MAD 噪声门禁与精确单侧 McNemar。
4. **渲染审阅报告**：`dsh-reader` 在 `./out/` 输出 3 份单文件 HTML 报告与 1 份 Markdown 摘要。

### 第三步：预期输出（已实测）

```text
1/4 Validating evaluation.yaml...
    valid=true, evaluators=5
2/4 Evaluating task 1 & task 2 replay comparisons...
3/4 Aggregating repeats and tasks...
4/4 Rendering HTML and Markdown reports with dsh-reader...

=== Summary ===
Aggregate verdict : pass — 1/1 treatment group(s) passed aggregate gates (guided-diff).
baseline          : 33.3% (2/6), Wilson95=[0.097, 0.700], flaky=true
guided-diff       : 100.0% (6/6), Wilson95=[0.610, 1.000], flaky=false
McNemar (exact)   : b=2, c=0, p=0.25, underpowered=true, status=inconclusive
Gates             :
  - mcnemar (required=false): inconclusive — One-sided McNemar underpowered (b=2, c=0, discordant=2 < 5 needed for alpha=0.05, p=0.2500).
  - quality-gain (required=true): pass — passRate improved by 0.6667 >= threshold 0.2 (noise=0, mad×2).
  - token-reduction (required=false): pass — resources.usage.outputTokens improved by 275 >= threshold 177.9 (noise=88.96, mad×2).
  - stability (required=true): pass — Reliability satisfied (6/6 passed, wilson95.low=0.610).
```

### 第四步：正确解读结论

请特别关注输出中的两个关键信号：
- **重复稳定性与噪声门槛均通过**：`guided-diff` 通过率 6/6（`flaky=false`，Wilson 95% CI `[0.610, 1.000]`），高于 `baseline` 的 2/6（`flaky=true`），且 `outputTokens` 降低 `275`（超过 MAD×2 阈值 `177.9`）。
- **诚实的统计效力提示**：精确单侧 **McNemar** 返回 `underpowered=true`（`b=2, c=0, p=0.2500`）。即使两个任务全部由失败转为通过，**仅 2 个不一致任务在数学上也无法达到 `alpha = 0.05`**（至少需要 `5` 个不一致任务才能满足 `0.5^5 = 0.03125 < 0.05`）。要做跨任务显著性结论，必须扩大任务集。

### 第五步：打开交互式报告

- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare HTML</a> —— 并排 diff、Token 对比表与稳定性矩阵
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare HTML</a> —— 硬门禁结果、`admissionVerdict` 与 Pareto 关系
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate HTML</a> —— Wilson 95% CI、McNemar 与噪声门禁

---

## 路线 B：真实在线实验

请先完成[安装指南](/zh-CN/getting-started/installation)（需要 `dsh` `0.3.x`），并进入一个**小型、受信任的 Git 仓库根目录**。

### ① 录制基线会话

```bash
dsh-replay record "Fix the empty-input bug in src/greet.js and add a unit test." > record.json
# 若使用已保存的 DeepSeek 账号，请添加 --account
```

记录返回的 `id`，保存为环境变量 `$ID`。

### ② 检查可用检查点（离线，无模型调用）

```bash
dsh-replay inspect --id "$ID"
dsh-replay replay --id "$ID" --turn 1 --count 2 --text
```

选择一个 `hasSnapshot: true` 的事件序号 `$CUT`：
- 第 1 轮的 `step/start` → 从初始仓库状态重跑整轮。
- 某一步的 `step/end` → 在已有工具结果之后分叉继续。

### ③ 提出单一、可证伪的假设

例如：添加一段简短的 `--system` 指示，提醒模型检查边界条件并减少不必要的工具调用，预期能提高通过率并降低 `outputTokens`。

*（提示：若想先衡量基线自身的随机波动，可先不传任何变体参数运行一次 `--repeats 3` 的 A/A 测试。）*

### ④ 执行交错重复的 A/B 对比

```bash
dsh-replay compare --id "$ID" --event "$CUT" \
  --name guided-diff \
  --system "Check edge cases and add a minimal focused unit test in test/. Keep tool calls minimal." \
  --max-steps 6 \
  --repeats 3 > compare.replay.json
```

`compare` 会按 repeat 交错执行（先跑所有变体的第 1 轮，再跑第 2 轮），减少时间漂移，并自动附上 `workspaceDiff`、`comparison.deltas` 和 `comparison.stability`。

### ⑤ 使用声明式规则评测

编写 `evaluation.yaml`（`version: 1`，详见 [Eval 组件文档](/zh-CN/components/eval)）：

```bash
dsh-eval validate --spec evaluation.yaml
dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
```

### ⑥ 聚合可靠性与噪声门禁

```bash
dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
```

多任务聚合时请传入 `eval compare` 对象数组（`[task1, task2, ...]`），并确保每项都有**唯一且非空的 `task` 字段**、每个 arm 的 `id` 全局唯一。

### ⑦ 使用 Reader 生成审阅报告

```bash
dsh-reader compare.replay.json --out replay-compare.html --force
dsh-reader compare.eval.json --out eval-compare.html --force
dsh-reader aggregate.eval.json --out eval-aggregate.html --force
dsh-reader aggregate.eval.json --out eval-aggregate.md --force
```

### ⑧ 迭代决策

仅当满足以下条件时才保留改动：
- 必需门禁（`required: true`）通过；
- `admissionVerdict` 相对 `baseline` 没有回归，`binary.error === 0`，且配对退化率满足 `regression_gate`；
- 收益超过噪声阈值（多任务结论需检查 McNemar 是否满足统计效力）；
- 已在 `dsh-reader` 中审阅 diff 与 `notRestored` 边界（多轮活动请再通过 `dsh-orchestrator verify --config holdout.yaml --archive ./archive` 做 Fresh-Seed Holdout 验收）。
