# 架构与操作模式

DSH Agent RSI 采用 **AI-first、小工具、显式契约** 的架构，定位为**面向前沿智能体的可编程递归自我改进实验环境（Programmable Agent RSI Lab Environment）**。每个核心工具均可独立通过 CLI / JSON v1 运行，也能无缝组合为更高层的研究闭环。背后的核心原则与可信边界详见[设计理念](/zh-CN/introduction/design-philosophy)。

## 三条核心架构宪章（`v0.4`）

1. **最大化研究自由度（Maximize research freedom）**：基础设施不硬编码复杂的进化搜索算法、固定反思模板或研究记忆目录结构；前沿模型可在持久化 Git `research-workspace` 中自主编写优化器、消融脚本、SQLite 索引库与多父代交叉合成策略。
2. **最大化实验可观测性（Maximize experimental observability）**：在授权的 `search` 分区内，模型可按需查询自动脱敏的分级执行轨迹（`summary | diagnostic | detailed`）、工具入参与报错载荷、候选快照代码差异以及逐任务失败 Evaluator 索引。
3. **保持实验证据独立性（Preserve the independence of evidence）**：严格分离「探索策略（AI 主导）」与「证据规则（可信基础设施主导）」，通过四角色沙箱边界、两阶段 `Reserve -> Settle` 硬预算、绑定 `(project, validationDatasetHash)` 的不可重置 Validation 配额、显式 `evaluationContext` 可比性分级以及宿主机专属的 Fresh-Seed Holdout 终审确保结论可信。

## 系统分层与四角色安全拓扑

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │            ① 研究智能层（前沿 AI Agent / 外部 Proposer）            │
  │    读写: research-workspace/ · 只读: archive/public/ · 白名单 RPC   │
  │            （人类负责定义目标、预算、安全边界与成果审查）            │
  └────────────────────────┬──────────────────────────┬─────────────────┘
                           │ Mode A                   │ Mode B
                           │ (Agent as Proposer)      │ (Autonomous Researcher)
                           ▼                          ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │              ② @dsh-agent-rsi/orchestrator（实验控制器）            │
  │   双视图追加式 v2 账本 (vault/ + public/)、原子实验接口 (init /     │
  │   register / eval-step / query / serve / agent-exec) 与可选默认 run │
  └───────────────────────────────────┬─────────────────────────────────┘
                                      │ JSON v1
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │  ③ @dsh-agent-rsi/replay — 候选隔离沙箱 (bwrap) 与分级脱敏轨迹切片  │
  │  ④ @dsh-agent-rsi/eval   — 可信评测器、多批次增量归并与四桶成本账本 │
  │    @dsh-agent-rsi/reader — 零信任只读 HTML/Markdown 人机共享报告层  │
  └───────────────────────────────────┬─────────────────────────────────┘
                                      ▼
                        DeepSeek Harness (dsh 0.3.x) + Git worktree
```

## 两种主要 AI 操作模式

### Mode A — Agent as Proposer

外部 AI Agent 作为 `proposer.command` 接入 `dsh-orchestrator run`。由编排器统一托管默认实验循环：切点发现、L0 `preflight`、L1 `canary`、L2 全量 Search（含逐任务 Search 失败摘要）、脱敏 L3 `validation`、不可变快照、归档状态以及 Fresh-Seed `holdout`（`verify`）。

```text
dsh-orchestrator ──(脱敏后的 Search 历史 + 逐任务失败摘要 JSON)──► AI Proposer CLI
                 ◄──(候选提案 JSON)────────────────────────────
                 ──► replay ─► eval ─► reader ─► archive/
```

- **适用场景**：低成本、标准化、强预算约束的自动化优化实验。
- **当前支持**：已通过 `campaign.yaml` 的 `proposer.command` 支持（`dsh-agent-rsi/demo` 的 `autonomous` 模式支持 `--proposer-cmd` / `DSH_DEMO_PROPOSER_CMD` 与 `--workspace-mode ephemeral|persistent`）。

### Mode B — Agent as Autonomous Researcher

外部前沿 AI Agent 直接操控原子实验接口（`init`、`register`、`eval-step`、`query`、`diff-candidates`、`serve`、`agent-exec`）以及 `dsh-replay`、`dsh-eval`、`dsh-reader`，自主决定研究计划、A/A 噪声校准、搜索算法、子集消融实验、多父代候选合成与后续研究方向。

```text
Frontier AI Agent ──► dsh-orchestrator (register / eval-step / query / diff-candidates)
                  ──► dsh-replay       (inspect --detail diagnostic|detailed / replay / compare)
                  ──► dsh-eval         (validate / evaluate / compare / aggregate)
                  ──► dsh-reader       (面向人类审查的 HTML / Markdown 快照)
                  ──► research-workspace/ (自有搜索算法、研究笔记、SQLite 与分析工具)
```

- **适用场景**：开放式研究、自定义搜索算法、Cordis 插件重构、多智能体协作实验与元优化（Level 2–3）。
- **当前支持**：已通过 `v0.4` 双视图追加式 `archiveVersion: 2` 账本、Linux `bwrap` 四角色沙箱隔离（`agent-exec`）与 JSON v1 契约支持，详见[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)与[路线图](/zh-CN/research/validity-and-limitations#路线图)。

## 各核心模块的研究定位

- **[Replay](/zh-CN/components/replay)** —— AI Agent 的受控实验、反事实分支与分级诊断观测工具（支持 `summary | diagnostic | detailed`、自动敏感凭据脱敏、超大载荷内容寻址 Blob 落盘及按步/工具/失败切片过滤）。
- **[Eval](/zh-CN/components/eval)** —— AI Agent 的客观实验反馈与独立验证工具。支持同上下文多批次增量归并（`merge_task_batches`）、逐任务 `failedEvaluators` 索引、四桶三态诚实成本账本及 Linux `bwrap` / `clean_env` `command` 隔离。
- **[Reader](/zh-CN/components/reader)** —— AI 与人类共享的实验结果审查层，将 JSON v1 产物渲染为 XSS 隔离的单文件 HTML/Markdown 报告、执行树 DAG 与对比视图。
- **[Orchestrator](/zh-CN/components/orchestrator)** —— 可编程的实验事实账本、特权隔离控制器（`serve` / `agent-exec`）以及可选参考演化循环（`run`）。

## 核心工程护栏

1. **反事实公平先于统计**：基线与变体从完全相同的不可变 Git 树与历史前缀出发，并按 repeat 交错执行以降低时间漂移。
2. **追加式四层账本与可比性门禁**：将 `Candidate`、`Experiment`、`Run` 与 `Artifact` 拆分为独立追加式身份，连续补采样绝不覆盖历史证据；仅 `canonical_full` 全量 Search 评估（且未在 `validation` 失败）的候选有资格进入全局 `frontierIds` 与 `bestCandidateId`。
3. **信赖域与防篡改分离**：不可变 `candidates/<id>/harness/` 快照（逐任务 SHA-256 校验，Agent RPC 通道严格限制补丁源自 `research-workspace/` 内）、结构 `mutation` 预算、冻结评测规范/覆盖测试（`freezeEvalSpecs`），以及 Search / 配额受限脱敏 Validation / Fresh-Seed Holdout 切分（`holdoutHash`）。
4. **确定性门禁先于 LLM 裁判**：硬门禁（`metric`、`diff`、沙箱化 `command`）、配对 `regression_gate` 与 `binary.error > 0` 无条件拦截均不依赖模型 SDK。
5. **绝不隐藏缺失数据或伪造完整成本**：缺失计数器保持 `null`（`inconclusive`），`reasoningTokens` 绝不混入 `outputTokens`；存在未计量来源（`untracked`）时 `cost.accountingComplete` 严格为 `false`、`totalEstimatedUsd` 为 `null`（已知局部下界单独记为 `observedFloorUsd`）。
6. **零信任渲染**：`dsh-reader` 将所有 JSON 字符串视为不可信文本，DSH Web/Desktop iframe 严格禁用 `allow-same-origin`。

## 组织仓库布局

| 仓库 | 定位 |
| --- | --- |
| `dsh-agent-rsi/.github` | 组织主页 README、视觉横幅与公共元数据 |
| `dsh-agent-rsi/dsh-agent-rsi.github.io` | 官方网站、中英文 VitePress 文档、静态离线示例、自动同步脚本、`llms.txt` 与 `SKILL.md` |
| `dsh-agent-rsi/replay` | 受控反事实分支 CLI、分级自动脱敏诊断轨迹、多代理 DAG 与全树计账、工作区写入归因 |
| `dsh-agent-rsi/eval` | 声明式评测引擎、多批次增量归并、四桶三态成本核算、沙箱化 `command` 门禁与统计聚合 |
| `dsh-agent-rsi/reader` | 只读 HTML/Markdown 查看器、DAG/完整性/退化视图与 DSH Web/Desktop 插件 |
| `dsh-agent-rsi/orchestrator` | 可编程 RSI 实验控制器（`init / register / eval-step / query / serve / agent-exec`）及可选参考循环（`run`） |
| `dsh-agent-rsi/demo` | 基于 MiniShop SQLite 的可复现 RSI 基准演示，支持零成本离线校验、L1 预设与 L2 临时/持久化工作区 |
