# 正交研究方向与可选模式

DSH Agent RSI `v0.4.0` 将**不可变的实验基础设施**与**研究方法论**严格解耦（参见[设计理念](/zh-CN/introduction/design-philosophy)与 [`DESIGN.md`](https://github.com/dsh-agent-rsi/orchestrator/blob/main/DESIGN.md)）。

以下 7 个方向都对应长期自进化实验中的真实痛点，但它们**有意不硬编码进核心包**（`orchestrator`、`eval`、`replay`），也**不塞进最小示例仓库 [`demo`](https://github.com/dsh-agent-rsi/demo)**：

- **保持 Mode B 零污染科研基线**：如果提前把人工搜索启发式（删减排期、摩擦分类器、元证伪流程或固定记忆工作流）写进默认框架，就会污染“前沿模型能否自主发现这些方法”的核心验证。
- **保持 `demo` 精简可信**：MiniShop 的 `6/3/3` 切分定位是确定性 SQL 评分的 10 秒教学与验证入口；硬叠多轮消融排期或主观 LLM 裁判只会增加开销与方差，模糊基础设施本身的能力边界。
- **对未来的证据驱动原语保持开放**：基础设施只负责忠实观测、资源计账与独立验证，不预设单一进化算法或认知 Schema；只有在实验证据表明存在现有工具无法有效满足的跨方法共性基础设施需求时，才考虑将其提升为核心原语。

若确实需要评估这些模式，应将其作为**可选插件**、**研究工作区自建脚本**，或 A/B/C/D 对照实验中的**独立人工基线组**。

## 总览矩阵

| # | 方向 | 解决的真实痛点 | 正确归属层 | 是否进核心 / `demo`？ | 核心风险 / 坑点 |
| --- | --- | --- | --- | --- | --- |
| 1 | **定期 freehand 删减 / 消融轮次** | 多轮演化的提示词/代码“补丁山”膨胀 | AI 研究策略 | 否（不硬编码调度表） | 过严的 `mutation.maxChangedLines` 可能误拦纯删减精简 |
| 2 | **L0 防记忆 / 防 grader 词泄漏** | 把 Search 具体字面值、ID 或评分器措辞写死 | 证据边界 / 可选 L0 插件 | 可选挂载于现有 `preflight.checks` | 通用领域词易误杀；若扫描隐藏 Validation/Holdout 原文会制造侧信道预言机 |
| 3 | **轨迹通用隐性摩擦挖掘** | 重试、徘徊、无效委派、压缩损耗 | 算法归 AI；原始事实归框架 | 不写死摩擦分类器 | `eval-step` 当前默认落盘 `diagnostic`，不含 `detailed` 级的 `compaction`/`assistant/attempt`/分步 `usage` |
| 4 | **可配置宪法的异构模型 Critic** | 缺乏客观单测的开放式任务评审 | `dsh-eval` `external` 裁判 / 可选顾问 | 否（不作核心硬门禁） | 方差与保守偏见、成本倒挂、对宪法条款的 Goodhart 迎合 |
| 5 | **前置信号元证伪** | Canary / 代理指标漂移导致误杀真提升或放行伪提升 | AI 元研究方法（Meta-RSI） | 否（保留给模型自发涌现） | 若从不抽查前置失败候选，会出现存活者偏差 |
| 6 | **轨迹中实时异构监督** | 运行中途死循环或陷入死胡同 | L3 被测 Harness 自身（非基础设施） | **反对**放入回放/评测基础设施 | 基础设施介入会破坏确定性、截断失败轨迹并污染归因 |
| 7 | **研究记忆策略与经验继承/独立探索权衡** | 跨轮/跨代经验复用 vs. 研究路径依赖 | AI 研究方法（`research-workspace/`）；事实归 `archive/public/` | 不预设固定 Schema 或默认流程 | 历史锚定与自我锚定、条件性失败造成的假阴性禁令、经由 `public/` 元数据的隐性假设泄漏 |

---

## 1. 定期 Freehand 删减 / 消融轮次

多轮进化很容易导致规则与防御补丁只增不减，既膨胀上下文也掩盖退化。

- **现有能力已覆盖基础**：[`selectBestCandidate`](https://github.com/dsh-agent-rsi/orchestrator/blob/main/archive.mjs) 已在打平时按奥卡姆 `complexity`（`totalChars`、`totalLines`）裁决；`mutation` 已有 `maxTotalChars`、`maxTotalLines`、`maxSystemChars`；v2 `register` 原生支持 `parentIds: []` 从零重写与任意子集消融。
- **为何不写死进核心**：规定“每 N 轮强制删减”等同退回路线 A（人类硬编码搜索调度）。Mode B 下应让研究 Agent 通过 `query` 观察 `complexity` 增长并自主决定何时精简或重写。
- **实操留意**：若未来确实遇到 `mutation.maxChangedLines` 误拦大段纯删除简化，再区分“新增行数”与“纯删除行数”即可。

## 2. L0 防记忆 / 防 Grader 词泄漏

OS 级 `bwrap` 隔离已物理阻断读取 Validation / Holdout 原文；但在 **Search** 集上，研究 Agent 合法可见输入、报错与失败 evaluator 名称，仍可能无意把具体数据值或 grader 断言词硬编码进 Harness。

- **零核心改动落地方式**：`dsh-orchestrator run` 与 `register` 已内置 0-token 的确定性 **`preflight.checks`**。可参考 `demo` 现有 [`preflight-check.mjs`](https://github.com/dsh-agent-rsi/demo/blob/main/scripts/lib/preflight-check.mjs) 外挂脚本，优先检查禁访路径、评分器文件名与高熵字面量（如具体主键 ID）。
- **必须避开两个坑**：
  1. **高误杀率**：粗暴 n-gram 重合会误拦合法领域知识（例如 SQL 条件 `status != 'refunded'` 或常见异常类名），建议先做高熵字面量拦截或 advisory 告警。
  2. **侧信道预言机风险**：绝不能扫描隐藏 Validation / Holdout 原文并把“命中了哪个词”回显给研究 Agent，否则检查器本身会变成答案泄漏通道。涉及隐藏集的扫描只应留在 `vault/` 内或仅返回泛化拒绝信息。

## 3. 轨迹通用隐性摩擦挖掘

重复报错重试、冗余读文件、无效子代理委派与破坏性上下文压缩，往往在最终通过率下降之前就暴露出 Token 浪费。

- **严守“事实 vs 启发式”边界**：**不要**在 `replay` / `orchestrator` 里内置通用“摩擦分类器”——并发调试中连续重跑测试是合法流程，而非空转。应让研究 Agent 在持久化 Git `research-workspace` 内自写分析脚本。
- **事实层小备注**：`dsh-replay inspect` 在 `--detail detailed` 下已经能投影 `compaction`（压缩前后 Token）、`assistant/attempt` 重试错误、`subagent/catalog` 与分步 `usage`/`stopReason`（[`replay/diagnostics.mjs`](https://github.com/dsh-agent-rsi/replay/blob/main/diagnostics.mjs)）；而 `eval-step` 当前落盘的 `public/runs/<runId>/trace.diagnostic.json` 使用的是 `detail: "diagnostic"`。未来若实测需要，只需提供可选的 `traceDetail: "detailed"` 事实投影开关，不引入任何启发式判定。

## 4. 可配置宪法的异构模型 Critic

对于缺乏客观单测的开放式任务，用异构旗舰模型按“宪法”审阅候选 diff 有参考价值，但它不适合做核心默认硬门禁：

- **作硬门禁的风险**：LLM Critic 存在随机方差、篇幅偏好和对非传统 L3 改动的保守偏见；评语直接回喂给 Proposer 易诱发针对宪法的 Goodhart 迎合；单次审阅费用甚至可能高于直接跑 2 个确定性 Canary 任务。
- **正确接入方式**：使用 `dsh-eval` 既有的 `type: "external"` 评估器（`scope: "pairwise"`、`swap_order: true`、`expose_evaluator_explain: false`）。`v0.4.0` 会自动把裁判 Token/USD 记入四桶成本账本中的 `evaluatorJudge` 桶。

## 5. 前置信号元证伪（Leading-Indicator Meta-Falsification）

所有廉价前置代理信号（Canary 子集、L0 启发式、Critic 分数、单任务探针）都存在 **Proxy Drift**：随迭代漂移，开始误杀真实改进或放行噪声。

- **为何不硬编码**：`v0.4.0` 追加式账本已保留 `preflight`、`subset_paired`、`canonical_full` 与脱敏 `validation` 的完整配对事实。计算代理相关性、假阳性/假阴性率，并对少量前置失败候选做抽样对照（消除存活者偏差），正是极佳的**二阶 Meta-RSI 观测点**；如果写死进核心框架，就无法判断元证伪是前沿模型自发领悟还是人类预置。

## 6. 轨迹中实时异构监督

该建议混杂了两个截然不同的层级，必须明确拆分：

1. **基础设施侧在执行期实时介入（明确反对）**：让 `dsh-replay` 中途调用另一模型纠偏或掐断正在运行的分支，会破坏确定性、等同裁判下场代打、截断完整失败轨迹（削弱根因定位），并成倍推高延迟与成本。防死循环与越权应继续依赖 `--max-steps`、`--max-tree-steps`、`bwrap` 与预算上限等确定性硬约束。
2. **候选 Harness 内部自带异构监督（合法 L3 空间）**：候选的 Cordis `--patch` 插件或多代理拓扑完全可以自带异构审查子代理。但必须归类为 **L3 跨模型系统级实验**——严禁混入固定单模型的 `canonical_full` 榜单，并将监督模型 Token/USD 全额计入 `subjectCandidate` 成本桶。

## 7. 研究记忆策略、历史锚定与经验继承

跨轮次、跨代模型共享研究经验有助于减少重复试错，但无条件注入历史解释也可能引入**路径依赖（Path Dependence）**——尤其是前一代较弱模型的归因限制了后续更强模型的探索视角。

- **严格区分三类信息**：区分**原始测量事实**（`archive/public/` 中的指标、轨迹、`evaluationContext`、`comparability`）、**研究者提供的假设**（如 `candidate.json` 中的 `hypothesis`）与**可修订的研究认知**（`research-workspace/`）。绑定不同模型、父候选或评测条件的矛盾结论可以共存，而非被强行压缩为一份单一共识摘要。
- **值得研究的四类认知风险**：
  - *历史锚定与过早收敛*：既有因果叙事将多轮探索收窄到局部方向。
  - *自我锚定与重复诊断成本*：先独立提出方案再查记忆虽能保护原创性，但可能诱发对既有方案的合理化辩护，或增加重复轨迹诊断成本。
  - *假阴性锚定*：将特定模型、父候选、`subset_paired` 或 `underpowered` 下的历史失败误当成永久探索禁令，而非可复测的条件性观察。
  - *隐性泄漏通道*：即便没有专用记忆文件，`archive/public/` 仍暴露 `candidate.hypothesis`、候选命名、历史 `harness/` 代码与 `frontierIds`，当前最优 Harness 本身也编码了过往研究选择。
- **可对比的研究条件与记忆策略**：
  - *信息条件*：**Independent from Seed**（仅原始 Seed、任务与基线）、**Independent from Current**（给定当前 Harness 但隐藏此前研究过程）、**Evidence Only**（仅历史测量结果与评测条件）与 **Full History**。
  - *读取策略*：**先读后想（memory-first）**、**先想后查（propose-first then review）**、**按需拉取（on-demand pull）** 与 **完全不读（memory-free）**。
- **实证观察与对照实验**：在引入任何专用核心原语前，值得先在真实 Mode B 实验中观察前沿模型在无预设 Schema 条件下是否会自主涌现有效研究记忆——重点跟踪是否及何时创建记忆、自主选择的存储形式、是否记录负面结果、是否修正历史结论、检索是否真正参与决策、是否重构记忆系统，以及重复实验率与单位预算收益；并可在同模型、同预算、同任务下设置三组对照：**（A）** 仅告知存在持久化工作区，**（B）** 告知可用工作区积累研究经验，**（C）** 提供具体研究记忆管理建议。
- **未来可能的 `P1` 基础设施扩展（尚未实现）**：若实证结果证明存在跨方法的共性需求，后续可考虑新增有明确边界范围的 **Research Workspace Snapshot**（覆盖 `dirty` 工作区与确定性 `inherit` 恢复，并显式界定 `.gitignore`、并发写入、SQLite WAL、Git filters/LFS 与凭据隔离边界）、**按分支独立工作区与可选只读快照挂载**，以及跨越挂载视图、RPC `query`、Git 历史与上下文传递的**可控历史信息可见性**。

## 可选实现的存放建议

- **当前阶段**：保持核心包与 `demo` 精简，把这 7 条作为研究假设与可选模式沉淀在文档中。
- **完成首轮真实 Mode B 实验后**：若需沉淀复用配方、L0 示例脚本、宪法 Critic 外部评估器或 `100`～`200` 任务的高统计功效基准集，建议单独建立 `cookbook` / `benchmarks` 仓库，让 `demo` 始终保持小巧干净、便于复现，并确保固定人工配方与前沿模型自主研究之间的公平 A/B/C/D 对比。

## 延伸阅读

- [设计理念](/zh-CN/introduction/design-philosophy)
- [自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)
- [可信度、已知限制与路线图](/zh-CN/research/validity-and-limitations)
