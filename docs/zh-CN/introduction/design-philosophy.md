# 设计理念

> DSH Agent RSI 是一个 AI-first、Agent-native 的递归自我改进实验基础设施（Recursive Self-Improvement Experimental Infrastructure）。它为前沿 AI Agent 提供自主调查、修改、评估与改进 Agent Harness（包括用于发现改进的方法本身）的工具。

**构建可信的实验基础设施，让智能自主发现如何改进。**

**人类定义研究目标与实验边界，AI 自主发现改进方法。**

## 首要操作主体与职责分工

DSH Agent RSI 的首要操作主体是具备自主研究、推理、编程与工具调用能力的前沿 AI Agent。人类同样是受完整支持的重要用户群体，但主要职责聚焦于定义研究目标、管理算力与 API 预算、设置安全与可信边界、监督实验过程以及审查研究成果。

| 职责维度 | AI Agent（首要研究主体） | 人类（目标与边界制定者） |
| --- | --- | --- |
| 研究方向与约束 | 提出假设、设计实验、迭代研究方法 | 定义研究目标、预算上限、风险容忍度与任务范围 |
| 执行与探索 | 调用 CLI、分析轨迹、构建候选、编写优化器 | 授权付费运行、配置系统级隔离与仓库权限 |
| 独立验证 | 读取结构化反馈、设计消融实验、诚实判断证据 | 维护最终评价标准、隐藏测试与独立 Holdout |
| 监督与沉淀 | 记录候选谱系、实验产物与机器可读日志 | 审阅 HTML/Markdown 报告、审计可信度、决定是否采纳 |

## 五项核心设计原则

### 1. AI-first / Agent-native

整个工具链首先服务于 AI Agent 的自主操作：

- **CLI-first 与可组合工具**：四个职责聚焦的命令行工具（`dsh-replay`、`dsh-eval`、`dsh-reader`、`dsh-orchestrator`）可通过 Unix 管道或子进程直接组合，不依赖 GUI 或隐藏后台状态。
- **机器可读的 JSON v1 契约**：所有控制动作均支持版本化 JSON 输入输出（`--json` 模式），失败时返回结构化错误信封与非零退出码。
- **显式状态与产物**：快照、diff、评测结果、候选谱系与实验归档均以明文文件持久化（`state.json`、`events.jsonl`、`*.replay.json`、`*.eval.json`）。
- **可复现实验与程序化检查**：检查点将反事实分叉锚定在同一份 Git 树（`worktree-non-ignored`）上；`inspect`、`replay`、`list`、`status` 均支持完全离线调用。
- **结构化反馈与可续跑编排**：评测器返回明确状态（`pass` / `fail` / `inconclusive` / `error`）与解耦的资源差值；`orchestrator` 归档支持 `--resume` 断点续跑。
- **面向 Agent 的可读文档**：通过 [`llms.txt`](/llms.txt)、[`llms-full.txt`](/llms-full.txt)、[`SKILL.md`](https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md) 与[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)，零上下文 Agent 无需历史对话即可发现全部能力与边界。

人类可读的 HTML、Markdown、DAG 可视化与侧边栏插件主要服务于**监督、审查、调试与研究成果理解**。强调 AI-first 不会降低人类使用的便利性，但人类界面习惯也不应成为限制 AI 自主操作能力的瓶颈。

### 2. 基础设施优先于预设算法（Infrastructure over Prescribed Algorithms）

项目优先建设**通用实验基础设施**，尽量减少对具体优化算法的强制假设。

内置的 Pareto 前沿、UCB 父代选择（`explore_ucb`）、静态候选批处理、L0/L1 分层筛选（`preflight`/`canary`）与 `mutation` 变异预算，均属于**可靠的默认工具、参考实现与实验基线**，而**不是**项目最终能力的上限。

外部 AI Agent 应能自主决定并持续迭代：

- 如何分析失败轨迹并归纳证据
- 如何提出可证伪的研究假设并设计消融实验
- 如何生成候选与选择父代
- 如何在探索与利用之间分配实验预算
- 如何设计、组合或替换新的搜索算法与变异算子
- 如何在 `research-workspace/` 中组织、继承、查询、修订或舍弃自己的研究记忆与科研工具
- 如何修改 Harness 结构、插件与多代理协作策略
- 如何改进自己的研究流程与优化方法

我们鼓励 AI Agent 在受控实验边界内自行编写、测试和迭代新的优化算法与研究记忆机制。

为兼顾实验可复现性与开放式探索，DSH 将**不可变的实验记录**（由基础设施维护的 `archive/public/`）与**可修订的研究认知**（由 AI 自主管理的 `research-workspace/`）明确分离。在记录层内，**原始测量事实**（指标、轨迹、`evaluationContext`、`comparability`）与**研究者提交的假设**、**持续演化的研究解释**严格区分——不同条件下的矛盾认知可以共存，并可随时被修正、重建或遗忘。核心基础设施不预设固定记忆 Schema、标准目录结构、强制总结节奏或默认记忆注入流程；只有在实验证据表明存在通用文件系统与 Git 无法有效覆盖的跨方法共性需求时，才考虑将相关能力提升为核心原语。

### 3. 随前沿模型扩展（Frontier-Model Scalable）

基础设施保持**模型无关**与**优化算法可替换**。随着前沿基础模型在长程规划、自主编程、科学推理、工具使用和多智能体协作上的能力增强，同一套实验原语应允许模型发挥更高水平的自主研究能力，而尽量避免将某一代模型的能力限制固化为永久架构约束。

> **重要认识论边界**：强模型自主研究能否稳定发现优于人工预设算法的 Harness 或搜索策略，是一项**设计目标与待验证的研究假设**，不应被表述为已经得到实验证明的性能优势。

### 4. 可信边界内的最大研究自由度

只有在验证机制保持独立可信的前提下，研究自由度才具有科学价值。DSH Agent RSI 严格区分**可进化的研究对象**与**受保护的可信基础设施**：

| 可进化的研究对象（高自由度） | 受保护的可信基础设施（独立保护） |
| --- | --- |
| System prompts、引导指令与 Skills | 最终评价标准与准入规则（`evaluation.yaml`、`aggregate.yaml`） |
| 工具使用策略、上下文管理与记忆机制 | 隐藏测试集、参考答案与 `overlay` 覆盖文件 |
| 规划、验证与委派策略 | 独立 Fresh-Seed Holdout 切分与 `holdoutHash` |
| 多智能体协作与子代理拓扑 | 快照完整性与防篡改校验（`freezeEvalSpecs`、SHA-256） |
| Harness 插件与代码（如 Cordis `--patch`） | 权限模式与操作系统级安全隔离 |
| 搜索算法、变异算子与 Proposer 实现 | 资源、步数与成本上限 |
| 研究工作流与元优化策略 | 可追溯的实验记录与归档（`events.jsonl` 等） |

AI Agent **可以**提出新的辅助诊断或评价方法以帮助分析失败，但**绝不能**通过修改或绕过最终评价规则、隐藏测试集或 Holdout 来制造虚假提升。

*当前边界说明*：`dsh-orchestrator` 提供了哈希锁定（`freezeEvalSpecs`、不可变 `candidates/<id>/harness/` 快照）、脱敏 Validation 反馈与跨切分身份隔离，但**不提供操作系统级沙箱**。当自主 Agent 与编排器同机运行并拥有 Shell 权限时，必须在操作系统/容器层配置目录与凭据隔离。

### 5. 开放式自我改进（Open-Ended Self-Improvement）

项目的长期研究方向是支持开放式自我改进——不仅优化任务表现，也探索如何提升自身发现、验证与积累改进的能力：

| 层级 | 定义 | 当前状态 |
| --- | --- | --- |
| **Level 1 — Harness Optimization** | AI 优化提示词、工具策略、技能、上下文管理与执行策略 | **已实现**（`replay` `--system`/`--inject`/`--model`/`--reasoning-effort`/`--patch`、`eval`、`orchestrator`、`demo` L1 预设） |
| **Level 2 — Autonomous Agent Design** | AI 自主设计和修改 Agent 结构、代码、工作流及多智能体协作机制 | **部分可扩展**（支持 Cordis `--patch`、多代理全树 DAG 计账、子代理隔离重放与 `demo` `autonomous` L2 动态提示词生成；子代理回注主树与完整在线验证仍在进行中） |
| **Level 3 — Recursive Meta-Improvement** | AI 进一步改进负责产生改进的研究方法、优化器、搜索策略和实验流程，并验证其是否提升了未来研究效率 | **长期研究愿景**（可通过可替换 `proposer.command` 与 Mode B 直接操控 CLI 开展探索；标准化元评测框架尚未建成） |

文档严格区分**已经实现的能力**、**现有接口允许扩展的能力**与**长期研究愿景**，不会将尚未验证的自主进化描述为已经实现。

## 延伸阅读

- [架构与操作模式](/zh-CN/introduction/architecture) —— 对比 **Mode A（Agent as Proposer）** 与 **Mode B（Agent as Autonomous Researcher）** 及系统架构图。
- [自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide) —— 面向首次接入的前沿 AI Agent 的能力说明与推荐研究实践。
- [可信度、已知限制与路线图](/zh-CN/research/validity-and-limitations) —— 完整的复现边界、统计效力说明以及当前限制 AI 自主研究的技术缺口。
- [正交研究方向与可选模式](/zh-CN/research/orthogonal-research-directions) —— 有意不硬编码进核心包与 `demo` 的 7 项正交研究思路与归属边界。
