# 可信度、已知限制与路线图

诚实的工程文档既要写明工具链**能证明什么**，更要写明**不能证明什么**。

## 评测可信度原则

1. **反事实分支，而非完整运行时复现**：分叉会关闭原轮次并启动一个**基于历史记录的新轮次**（`validity: "conditional_new_turn"`）。它控制了仓库状态与提示词前缀，但不复现内存缓存或服务端批处理行为。
2. **完成轮次 ≠ 任务成功**：`status: "completed"` 只代表模型正常结束、未触及 `step_limit` 或报错。准入判定必须依赖 `dsh-eval` 的评测门禁。
3. **质量与成本分离**：`dsh-eval` 默认 `verdict.score: null`，资源变化保留在 `resourceDeltas`。即使更省 Token，只要必需测试失败就仍会被拒绝。
4. **重视统计效力**：
   - 重复次数（`--repeats N`）度量的是**单任务内部波动**与 flakiness。
   - 精确单侧 **McNemar** 度量的是**跨任务配对翻转**。当不一致任务数少于 `5`（`b + c < 5`）时，即使全部正向改善也无法在 `alpha = 0.05` 下显著（`0.5^4 = 0.0625`）。
   - 单任务或 2 任务实验应视为方向性冒烟验证，而非总体显著性证明。

## 已知复现边界

基于当前固定的 `dsh-replay` 与 `dsh-eval` 版本（见[安装指南](/zh-CN/getting-started/installation)与[版本动态](/zh-CN/reference/releases)）：

- **未恢复的环境状态（`notRestored`）**：Git 快照仅覆盖已跟踪文件（含未暂存改动）及未忽略的新建文件（`scope: "worktree-non-ignored"`），**不包含**：
  - `gitignored_files`（如 `node_modules/`、`.env`、构建产物）
  - `env_vars`
  - `external_side_effects`（外部 API、数据库、远程推送、后台进程）
- **Git 工作区限制**：不支持子模块、符号链接和合并冲突；Git filters/attributes 可能影响检出结果；请在小型、无并发写入的仓库中使用。
- **沙箱隔离边界（`isolationLevel`）**：在支持用户命名空间的 Linux 主机（`bubblewrap`）上，`v0.4` 对 Role ①（`agent-exec`）、Role ③（`dsh-replay` 候选沙箱）与 Role ④（`dsh-eval` `command` `sandbox: "bwrap"`，`--unshare-all --clearenv`）执行内核级挂载与 PID 隔离（`isolationLevel: "bwrap_namespace"`），物理遮蔽 `archive/vault/`、`campaign.yaml`、`holdout.yaml`、`answers.json`、Validation/Holdout 规约与宿主机令牌；在非 Linux 或无命名空间权限环境下，`"auto"` 回退至清洗环境变量的本地进程并在 `ledger.json` 中如实标记 `isolationLevel: "process_untrusted"`。
- **步数上限范围**：`--max-steps` **仅作用于根 Agent**；如需限制主代理与进程内本地子代理合计步数，请传入 `--max-tree-steps N`（进程外子代理不受拦截）。单步内可能包含重试与多次工具调用。
- **多代理有效性边界与归因**：子代理隔离重放会标记 `validity: "isolated_subagent_start"`，因其作为独立根会话运行、脱离了原始父委派上下文，局部最优结论需放回完整父执行树复验后再作最终准入。`workspaceAttribution` 对 shell/opaque 工具、`~/` 路径、`workspace-root/change` 与缺失日志一律 fail-closed 为 `ambiguous` / `unknown`。
- **Token 与成本核算规则**：`inputTokens` 不含缓存读写；`cacheReadTokens`、`cacheWriteTokens`、`outputTokens`、`reasoningTokens` 独立记录；当存在缺失计数器、未走计量代理的外部研究客户端（`untrackedSources`）或未完成子代理树统计（`accountingComplete: false`）时，总估算成本保持 `null`（已知下界单独记为 `observedFloorUsd`），绝不伪造为 `0`。
- **DSH 运行时与变异表面限制**：
  - 带有 `agentPreset` 的会话目前不支持通过 `dsh-replay run`/`compare` 直接回放执行。
  - `--system` 仅在 `order: 10300` 处追加 `replay:variant-system` 片段，无法删除或改写 DSH 内置系统指令；深度改造需使用 Cordis `--patch`（若插件通过 `fs.readFileSync` 读取非静态导入资源，需显式声明 `mutation.includeFiles`）。
  - 断点分叉重放（`checkpoint_fork`）继承录制前缀；面向完整架构重写的零前缀冷启动模式（`fresh_episode`）规划在 `P1` 落地。
- **分发状态**：全部四个包（`replay`、`eval`、`reader`、`orchestrator`）均已通过 npm Trusted Publishing 正式发布（详见[安装指南](/zh-CN/getting-started/installation)）。
- **研究工作区谱系边界（`workspaceRef` 与 `inherit`）**：`v0.4` 记录 `research-workspace` 的 `headCommit` 与 `dirty` 状态，`workspace.mode: "inherit"` 复制源工作目录内容（排除 `.git`）；当前尚未将脏工作区中的未提交改动保存为不可变内容快照。
- **批量对比中途失败**：若 `compare` 在预检后中途失败，会在 `--out` 目录下写入 `.replay-progress.json`，并保留已创建的分支目录与子会话供排查。

## 面向 Level 2–3 自主研究的后续演进方向（Future Work）

在 `v0.4` 落地双视图追加式账本、分级脱敏轨迹、持久化 Git `research-workspace` 与 Linux `bwrap` 四角色沙箱之后，以下工程能力仍在 `P1`–`P2` 持续推进：

1. **跨平台容器沙箱封装与 Role ③ 独立会话库**：在不支持 `bubblewrap` 的非 Linux 主机上，`"auto"` 当前降级为 `isolationLevel: "process_untrusted"`；开箱即用的 `podman`/`docker` 容器封装与单次实验隔离的 `$DSH_HOME` 会话库规划在 `P1` 完成。
2. **`Fresh Episode` 冷启动执行模式**：将低成本 `Checkpoint Fork` 局部发现与零前缀 `Fresh Episode` 完整架构验证组合成双速实验闭环。
3. **子代理候选自动回注主树与 `firstDivergence` 定位**：将隔离子代理局部优胜变体自动回注完整父执行树复验，并定位两分支首次行为分叉点。
4. **有边界的研究工作区快照、分支隔离工作区与可控历史可见性**：在实证验证存在跨方法共性需求时，作为 `P1` 可选扩展提供 `research-workspace/` 精确内容快照（支持 `dirty` / `inherit` 严格谱系）、按分支独立工作区与可选只读快照挂载，以及跨挂载视图与 RPC `query` 的历史信息可见性控制。
5. **跨 Agent 运行时适配层**：在线 `record`/`run`/`compare` 当前面向 `dsh` `0.3.x`，接入更多 Agent 运行时需抽象统一的 JSON v1 适配协议。
6. **高统计功效基准与二阶 Meta-RSI 验证**：`demo` 的 MiniShop（6/3/3 切分）仅用于教学与快速复现；正式算法对比与跨任务分布（OOD）Meta-RSI 验证需建设 `100`～`200` 个配对任务并统一核算外部研究 Agent 客户端的总推理成本。

关于有意保留在核心包与 `demo` 之外的 7 项可选研究模式（定期删减轮次、L0 防记忆、隐性摩擦挖掘、异构宪法 Critic、前置信号元证伪、轨迹实时监督与研究记忆策略），详见[正交研究方向与可选模式](/zh-CN/research/orthogonal-research-directions)。

## 路线图

| 优先级 | 事项 | 状态 |
| --- | --- | --- |
| P0 | 组织首页（`.github`）与中英文 VitePress 官网文档站（`dsh-agent-rsi.github.io`） | 已完成 |
| P0 | 零 API 费用离线演示与可交互 Reader HTML 报告 | 已完成 |
| P0 | 分级诊断轨迹投影、敏感凭据自动脱敏与按步/工具/失败切片过滤（`replay` `v0.4`） | 已完成 |
| P0 | 多批次增量归并（`merge_task_batches`）、逐任务失败索引、四桶三态成本账本与 `command` `bwrap` 隔离（`eval` `v0.4`） | 已完成 |
| P0 | 双视图追加式 v2 账本、原子实验接口（`init / register / eval-step / query / diff-candidates / serve / agent-exec / export`）、持久化 Git 研究工作区、两阶段预算与跨活动不可重置 Validation 配额（`orchestrator` & `demo` `v0.4`） | 已完成 |
| P1 | 外部 Agent 入口（`llms.txt`、`llms-full.txt`、`SKILL.md`）及 AI-first `设计理念` / `自主研究智能体指南` | 已完成 |
| P1 | 交互式首页与上游版本文档自动同步流水线 | 已完成 |
| P1 | 将 `@dsh-agent-rsi/reader` 正式发布至 npm | 已完成 |
| P1 | 多代理全树计账、DAG 视图、工作区写入归因与 `orchestrator`（`v0.2.0`） | 已完成 |
| P1 | Project 作用域隔离与录制索引（`replay` / `eval` / `reader` / `orchestrator` `v0.2.1`） | 已完成 |
| P1 | 分层 L0 `preflight` 与 L1 `canary` 预筛（`orchestrator` `v0.2.2`） | 已完成 |
| P1 | 不可变 Harness 快照、`mutation` 信赖域、`freezeEvalSpecs`、配对 `regression_gate`、完整性护栏、脱敏 `validation` 与 Fresh-Seed `holdout`（`v0.3.0`–`v0.3.2`） | 已完成 |
| P1 | 最小可运行示例 `dsh-agent-rsi/demo`（MiniShop SQLite，`offline` / `quick` / `minimal` / `autonomous`） | 已完成 |
| P1 | `Fresh Episode` 冷启动执行模式（与 `Checkpoint Fork` 组成双速发现/验证闭环） | 规划中 |
| P1 | 分支首次行为分叉定位（`firstDivergence`）、子代理候选回注父树与并行实验调度 | 规划中 |
| P1 | 有边界的 Research Workspace 快照、按分支独立工作区与只读快照挂载、可控历史信息可见性 | 规划中 |
| P1 | GitHub Pages 纯静态拖拽版 Reader 与跨平台容器沙箱封装 | 规划中 |
| P2 | 100～200 配对任务高统计功效基准集与四组同总成本科学对照实验 | 规划中 |
| P2 | 跨任务分布（OOD Benchmark）二阶 Meta-RSI 迁移评测与跨 Agent 运行时适配层 | 规划中 |
| P2 | 补充实战教程（复现失败、Skill 评测、插件 A/B、降低 Token 消耗） | 规划中 |
