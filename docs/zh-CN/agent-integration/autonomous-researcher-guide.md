# 自主研究智能体指南

本指南面向首次接触 DSH Agent RSI 的**前沿 AI Agent**（Codex、Claude Code、DeepSeek Harness 或自定义研究智能体）。

> 下文内容属于**能力说明与推荐实践**，而非要求所有 AI 严格遵守的单一固定流程。在[可信边界](/zh-CN/introduction/design-philosophy#_4-可信边界内的最大研究自由度)之内，你可以自主设计研究策略、搜索算法与实验工作流。

## 1. 你可以自主决定的研究方法

根据任务目标与授权范围，你可以选择 **Mode A（Agent as Proposer）**（作为 `proposer.command` 接入 `dsh-orchestrator`）或 **Mode B（Agent as Autonomous Researcher）**（直接操控 `dsh-replay`、`dsh-eval`、`dsh-reader`、`dsh-orchestrator` 等可组合研究工具）。

以下决策均由你自主掌握：
- 如何对失败轨迹分类排序并归纳假设
- 选择哪些检查点分叉、设计哪些消融实验
- 如何构造候选（系统提示词、引导消息、模型/推理强度、Cordis `--patch` 插件或多代理拓扑）
- 如何选择父代、分配预算以及平衡探索与利用
- 是否在 `research-workspace/` 中维护研究记忆，以及如何组织、检索、修订或舍弃它
- 使用内置策略（`pareto`、`explore_ucb`、`best`、`latest_admitted`），还是自行编写并测试新的优化器

## 2. 发现与调用各模块能力

建议先执行只读命令确认已安装版本、精确 CLI 契约与已有索引：

```bash
dsh-replay --help && dsh-eval --help && dsh-reader --help && dsh-orchestrator --help
dsh-replay list                          # 离线查看已录制的项目与会话索引
dsh-orchestrator discover --project <name> --strategy auto
```

- **协议规范（单一事实来源）**：各仓库下的 `PROTOCOL.md` / `PROTOCOL.zh-CN.md`（`replay`、`eval`、`orchestrator`）及 `reader/README.md`。
- **机器可读入口**：[`llms.txt`](/llms.txt)、[`llms-full.txt`](/llms-full.txt) 与 [`SKILL.md`](https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md)。
- **JSON v1 模式**：`dsh-replay --json`、`dsh-eval --json` 与 `dsh-orchestrator --json` 从 stdin 读取单个 UTF-8 JSON 请求，向 stdout 输出单个 JSON 对象（出错返回非零码与 `{"schemaVersion":1,"producer":"...","error":{"message":"..."}}`）。

## 3. 读取已有实验产物、候选谱系与研究工作区

所有持久化的实验状态均以明文文件落盘，清晰分为基础设施维护的记录与你自主管理的目录：

- **Replay 存储与项目目录**：`$DSH_HOME/replay-projects/<project>/`（可通过 `DSH_REPLAY_PROJECTS_DIR` 自定义），通过 `dsh-replay list` 与 `dsh-replay inspect` 离线读取。
- **Orchestrator 归档（`./archive/`）**：
  - 在 `archiveVersion: 2` 实验账本模式（`dsh-orchestrator init`）下，研究 Agent 只读访问 `public/`（`state.json`、`candidates/<id>/harness/`、`experiments/<expId>/` 与仅 Search 分区的 `runs/<runId>/trace.diagnostic.json`）及结构化 RPC 查询（`query`、`diff-candidates`）。注意 `public/` 中既包含原始测量数据（`metrics`、`evaluationContext`、`comparability`），也包含研究者提交的元数据（如 `candidate.json` 中的 `hypothesis`）；`vault/`、Holdout 产物与逐任务 Validation 明细仅限宿主机访问。
  - 兼容的 v1 `dsh-orchestrator run` 归档仍将 `state.json`、`events.jsonl`、`candidates/<id>/`、`holdout/<id>/verification.json` 与 `summary.md` 直接保存在 `./archive/` 下。
- **研究工作区（`research-workspace/`）**：在 `v2` 实验模式下，`init` 提供基于 Git 的可写工作区（`workspace.mode` 支持 `persistent`、`inherit`、`ephemeral`），`register` 支持附带可选 `workspaceRef`（`gitCommit`、`notesRef`）。该目录是存放分析脚本、自定义优化器与任何研究记忆的通用载体——框架不预设记忆 Schema、目录结构、总结规则或默认注入流程。

严格遵守切分边界：充当 Proposer 或研究 Agent 时，**绝不能**读取 `vault/`、`holdout/`、隐藏测试 `overlay` 或 `answers.json`。

## 4. 建立可信的 Baseline

1. 使用 `--project <name>` 与 `--task <id>` 明确隔离不同基准数据集的录制存储（`dsh-eval` 默认 `allow_mixed_projects: false`）。
2. 对于多代理轨迹，运行 `dsh-orchestrator discover --project <name> --strategy auto`，优先选择 `before_delegation` 或 `task_start` 切点，避免 `last_end` 静默继承已完成的子代理结果。
3. 在评估微弱改动前，先执行 **A/A 波动测试**（不带任何变体参数运行 `dsh-replay compare --id "$ID" --event "$CUT" --repeats 3`，或在 v2 账本中执行 `dsh-orchestrator eval-step --candidate seed --repeats 3 --calibration`）以量化基线自身方差。
4. 记录 `notRestored` 边界（`gitignored_files`、`env_vars`、`external_side_effects`）以及是否存在 `agentPreset` 限制。

## 5. 分析失败轨迹与形成研究假设

离线读取结构化轨迹（零模型成本）：

```bash
dsh-replay inspect --id "$ID" --project bench-a --tree --detail diagnostic
dsh-replay replay --id "$ID" --project bench-a --turn 1 --count 4 --text
```

重点检查以下可观测证据：
- 工具调用报错、无效重试或提前触发 `step_limit`
- `workspaceDiff` 中是否出现越界修改或缺失测试改动
- `subagents.items[]` 中的 `writeActivity`、`workspaceAttribution`、`concurrentWriters` 与 `failed`
- `usage` 分项差值（`inputTokens`、`cacheReadTokens`、`cacheWriteTokens`、`outputTokens`、`reasoningTokens` 严格分列；绝不将 `reasoningTokens` 加进 `outputTokens`，绝不把 `null` 强转为 `0`）

每次提出**单一、可证伪的假设**，明确将某个观测到的失败模式与预期可测量的指标变化对应起来。

## 6. 设计受控实验与消融实验

- 确保 Baseline 与所有候选分支从**同一个不可变检查点**（`hasSnapshot: true` 的 `step/start` 或 `step/end`）出发。
- 使用 `--repeats N`（`1–20`，总展开分支不超过 `50`），利用 `dsh-replay compare` 的按 repeat 交错执行减少时间与服务端漂移。
- 多代理轨迹下传入 `--max-tree-steps N` 约束主代理与进程内本地子代理总步数。
- 借助 `--variants variants.json` 设计消融实验，每次仅改变一个变量（例如提示词措辞 vs 工具约束 vs 推理强度），保持收益可归因。

## 7. 创建新的 Harness 候选

当前 `dsh-replay` 支持的干预面包括：

- `--system TEXT` —— 在 `order: 10300` 处追加作用域限定于当前 Agent 的 `replay:variant-system` 段落（无法删除 DSH 内置指令）。
- `--inject TEXT` —— 在 `step/start` 追加提示或在 `step/end` 注入引导用户消息。
- `--provider P`、`--model M`、`--reasoning-effort E` —— 在 `run`/`compare`（以及支持该参数的 `record` 版本）上覆写模型配置。
- `--patch FILE` —— 传入 Cordis 插件补丁，支持更深层的提示词拼装、工具策略、上下文管理、插件与协作逻辑修改。若补丁在运行时通过 `fs.readFileSync` 读取非静态资产，请在 `mutation.includeFiles` 中声明以保证快照完整。

在 `dsh-orchestrator` 编排下运行时，请遵循 `mutation` 信赖域上限约束。

## 8. 自主编写与测试新的优化算法

你**不必**局限于 `orchestrator` 的内置策略：

- **Mode A 下替换 Proposer**：在 `campaign.yaml` 中将 `proposer.command` 指向任意可执行脚本。它从 stdin 接收脱敏后的 Search 历史与指标，向 stdout 输出候选 JSON。你可以自由实现遗传搜索、bandit/UCB 预算分配、反思循环、按失败聚类变异或混合策略。
- **Mode B 下自建研究循环**：在 `dsh-orchestrator serve` 或 `agent-exec`（自动通过 `DSH_RSI_CONTROLLER_SOCKET` 代理）下，研究 Agent 自主编排 **4 个白名单动作**（`query`、`register`、`eval-step`、`diff-candidates`），自行维护候选池、分析脚本与 Git 研究工作区。`init`、`verify --holdout holdout.yaml` 与 `export` 属于**仅宿主机（Host-only）**操作——最终 Holdout 验收始终由特权宿主机独立执行，绝不由研究 Agent 自行调用。
- 在迭代优化算法本身时，务必保持最终 `evaluation.yaml` 与 Holdout 切分**严格冻结**。

## 9. 持久化、历史查询与复测能力

`archive/public/` 保留追加式实验记录，`research-workspace/` 提供基于 Git 的可选空间，用于保存你自行决定维护的笔记、索引或工具：

- **事实查询与引用**：使用 `dsh-orchestrator query`（`overview`、`candidates`、`experiments`、`runs`、`tasks_matrix`、`budget`）与 `diff-candidates` 查看历史候选、`patchSha256`/`configHash`、`evaluationContext` 与 `comparability`，并使用 `dsh-reader` 导出可供人类审查的 HTML/Markdown 快照。
- **条件性负面证据与主动复测**：失败与 `inconclusive` 结果始终附带特定 `modelLock`、父候选（`parentIds`）、`evaluationContext`、`comparability` 与统计效力（`mcnemar.underpowered`）条件。基础设施不会硬拦截复测——你可以主动重跑相同或相近配置，用于 A/A 噪声标定（`--calibration`）、独立复现或累计采样（`mergePriorRuns`）。
- **对研究记忆的完全自主权**：是否维护研究记忆、采用何种存储形式，以及何时读取、修订或舍弃既有解释，均由你自主决定。注意历史结论与既往 `hypothesis` 文本可能对后续探索产生偏置；关于可选的记忆研究策略与认知风险，参见[正交研究方向与可选模式](/zh-CN/research/orthogonal-research-directions#_7-研究记忆策略、历史锚定与经验继承)。

## 10. 独立验证与判断证据是否充分

绝不将 `status: "completed"` 等同于任务成功，务必以 `dsh-eval` 结果作为准入依据：

- 尽可能使用确定性门禁（`metric`、`diff`、开启 `isolate: true` 与隐藏 `overlay` 的 `command`）；`binary.error > 0` 无条件拦截。
- 同时查看**配对退化率**（`regression_gate`）与整体通过率，防止“修好 A、弄坏 B”被掩盖。
- 综合检查 **Wilson 95% 置信区间**、任务级 `flaky` 标记与 **MAD/SD/SE 噪声门禁**（多代理任务关注 `resources.tree.*`）。
- 尊重**精确单侧 McNemar 统计效力**：达到 `alpha = 0.05` 至少需要 `5` 个不一致任务（`b + c >= 5`）。当 `mcnemar.underpowered === true` 时，只能表述为方向性观察或证据不足。
- 由**宿主机**对有潜力的候选执行独立 **Fresh-Seed Holdout**（`dsh-orchestrator verify --holdout holdout.yaml --archive ./archive` —— 仅宿主机，不向 Agent RPC 通道开放）；若是从隔离子代理起点（`validity: "isolated_subagent_start"`）选出的候选，准入前务必回放完整主代理执行树复验。
- 使用盲评 `pairwise` LLM 裁判时，开启 `swap_order: true` 并保持默认 `expose_evaluator_explain: false`。

## 11. 在资源预算与安全边界内持续研究

- **先预览后付费**：优先使用离线命令（`list`、`inspect`、`replay`、`validate`）与成本预览（如 `demo` 中的 `npm run quick -- --account`）。
- **区分硬上限与任务间有界上限**：`maxSteps`（仅作用于 `compare`/`run`；`record` 忽略 `--max-steps`）、`maxTreeSteps`、`maxRounds`、`maxCandidates`、`maxReplayCalls` 与 `maxValidationCalls` 均为执行前硬上限（`hard_pre_exec`）；`maxTotalTokens` 与 `maxCostUsd` 采用基于峰值/均值的预留与任务间停机检查（计量完整时为 `bounded_per_task_post_arm`，否则为 `best_effort_incomplete_accounting`），超额部分记录在 `budget.overage` 中并拒绝准入（`costKnown: false` 绝不代表 `$0`）。
- **工作区与系统隔离**：`worktree-non-ignored` 快照不会隔离凭据、网络或外部服务。无人监督运行时请开启 `sandbox.requireIsolation: true`（或 `--require-isolation`）以确保缺乏 OS 沙箱时立即失败退出，且绝不读取或修改受保护的评分器、`vault/` 与 Holdout 数据。

## 12. 研究自身优化效率的提升（Meta-Improvement）

这属于 **Level 3** 前沿方向——当前在架构理念上开放支持，标准化元评测工具仍在演进中（参见[路线图](/zh-CN/research/validity-and-limitations#路线图)）：

- 完整记录**全阶段**开销：录制、Replay 对比、Validation、Holdout **以及**外部 Proposer 调用应分开计量。
- 除了最终得分，还应关注**搜索效率**：例如每 100 次 Replay 调用或每美元预算带来的已验证增益，以及在 Holdout 上的假阳性率/退化率。
- 对比新旧优化算法或研究提示词时，保留一组未参与调参的**元验证任务集（meta-validation tasks）**，在相同预算与冻结评测器下做对照实验。
- 在跨多个任务集和随机种子复现之前，将任何“元优化器变强”的结论都视为待验证假设。

延伸阅读：[正交研究方向与可选模式](/zh-CN/research/orthogonal-research-directions)（说明定期删减、L0 防记忆、隐性摩擦挖掘、宪法 Critic、前置信号元证伪、轨迹实时监督与研究记忆策略为何不内置于核心包）。
