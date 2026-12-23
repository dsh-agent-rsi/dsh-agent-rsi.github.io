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
- **非操作系统沙箱**：独立工作目录不会隔离本机凭证、网络访问、绝对路径或外部服务。
- **步数上限范围**：`--max-steps` **仅作用于根 Agent**；如需限制主代理与进程内本地子代理合计步数，请传入 `--max-tree-steps N`（进程外子代理不受拦截）。单步内可能包含重试与多次工具调用。
- **多代理有效性边界与归因**：子代理隔离重放会标记 `validity: "isolated_subagent_start"`，因其作为独立根会话运行、脱离了原始父委派上下文，局部最优结论需放回完整父执行树复验后再作最终准入。`workspaceAttribution` 对 shell/opaque 工具、`~/` 路径、`workspace-root/change` 与缺失日志一律 fail-closed 为 `ambiguous` / `unknown`。
- **Token 统计规则**：`inputTokens` 不含缓存读写；`cacheReadTokens`、`cacheWriteTokens`、`outputTokens`、`reasoningTokens` 独立记录；缺失或未完成统计（`accountingComplete: false`）为 `null`，绝不填 `0`。
- **DSH 运行时与变异表面限制**：
  - 带有 `agentPreset` 的会话目前不支持通过 `dsh-replay run`/`compare` 直接回放执行。
  - `--system` 仅在 `order: 10300` 处追加 `replay:variant-system` 片段，无法删除或改写 DSH 内置系统指令；深度改造需使用 Cordis `--patch`（若插件通过 `fs.readFileSync` 读取非静态导入资源，需显式声明 `mutation.includeFiles`）。
  - `orchestrator` 已对 JSON 反馈脱敏（且默认在 `run`/`status` 中隐藏 `internalError`），但**不提供操作系统级文件权限隔离**；同机运行带 Shell 权限的自主 Proposer 时需自行隔离目录权限。
- **分发状态**：全部四个包（`replay`、`eval`、`reader`、`orchestrator`）均已通过 npm Trusted Publishing 正式发布（详见[安装指南](/zh-CN/getting-started/installation)）。
- **批量对比中途失败**：若 `compare` 在预检后中途失败，会在 `--out` 目录下写入 `.replay-progress.json`，并保留已创建的分支目录与子会话供排查。

## 当前限制 AI 自主研究的架构缺口（Future Work）

为严格区分现有能力与长期愿景，以下具体工程问题目前仍限制完全自主的 Level 2–3 AI 研究：

1. **操作系统级沙箱与 Holdout 硬权限隔离**：`dsh-orchestrator` 提供 JSON 脱敏与 `freezeEvalSpecs` 哈希锁定，但不强制提供操作系统/容器级隔离来阻止拥有同机 Shell 权限的自主 Agent 读取 Holdout 文件或凭据。
2. **跨实验研究记忆与谱系索引**：归档当前按单个 campaign 清晰落盘，尚缺乏跨多轮、多任务检索历史假设、负面结论与 Harness 演进关系的统一索引层。
3. **标准化元评测框架（Level 3）**：虽然外部 Agent 已可替换 `proposer.command`（Mode A）或在 Mode B 下编写自定义循环，但工具链尚无内置框架用于在相同预算与未见任务集上对照评测不同*优化算法本身*。
4. **子代理候选自动回注主树**：隔离子代理起点重放（`validity: "isolated_subagent_start"`）支持低成本局部探索，但将优胜子代理候选自动回注完整父执行树二次验收的流程仍在规划中。
5. **对 DeepSeek Harness 运行时的绑定**：在线 `record`/`run`/`compare` 当前依赖 `dsh` `0.3.x`，接入其他 Agent 运行时还需抽象一层标准适配协议。
6. **更大规模的标准基准**：`demo` 的 MiniShop（6/3/3 切分，McNemar 效力不足）仅用于教学与复现。验证前沿模型的真实自我改进需要规模更大、对强基线仍有改进空间的配对基准（`>= 10`–`50+` 任务）。
7. **Proposer 一等费用计量**：`dsh-demo` 已支持分开记录外部 Proposer 上报的 JSONL 遥测，但 `dsh-orchestrator` 核心归档尚未对任意外部 CLI 优化器提供统一的、供应商侧可核验的账单计量。

## 路线图

| 优先级 | 事项 | 状态 |
| --- | --- | --- |
| P0 | 组织首页（`.github`）与中英文 VitePress 官网文档站（`dsh-agent-rsi.github.io`） | 已完成 |
| P0 | 零 API 费用离线演示与可交互 Reader HTML 报告 | 已完成 |
| P1 | 外部 Agent 入口（`llms.txt`、`llms-full.txt`、`SKILL.md`） | 已完成 |
| P1 | 交互式首页与上游版本文档自动同步流水线 | 已完成 |
| P1 | 将 `@dsh-agent-rsi/reader` 正式发布至 npm | 已完成 |
| P1 | 多代理全树计账、DAG 视图、工作区写入归因与 `orchestrator`（`v0.2.0`） | 已完成 |
| P1 | Project 作用域隔离与录制索引（`replay` / `eval` / `reader` / `orchestrator` `v0.2.1`） | 已完成 |
| P1 | 分层 L0 `preflight` 与 L1 `canary` 预筛（`orchestrator` `v0.2.2`） | 已完成 |
| P1 | 不可变 Harness 快照、`mutation` 信赖域、`freezeEvalSpecs`、配对 `regression_gate`、完整性护栏、脱敏 `validation` 与 Fresh-Seed `holdout`（`v0.3.0`–`v0.3.2`） | 已完成 |
| P1 | 最小可运行示例 `dsh-agent-rsi/demo`（MiniShop SQLite，`offline` / `quick` / `minimal` / `autonomous`） | 已完成 |
| P1 | AI-first `设计理念`与`自主研究智能体指南`（中英文） | 已完成 |
| P1 | 子代理局部优化候选回注完整父执行树的二次验收闭环 | 规划中 |
| P1 | 在 GitHub Pages 提供纯静态拖拽版 Reader | 规划中 |
| P1 | 面向 Mode B Agent 的 OS/容器级沙箱与独立进程 Holdout 执行器 | 规划中 |
| P2 | 建立标准多任务 `benchmarks` 仓库（`>= 10` 个配对任务，兼顾 McNemar 统计效力与前沿模型改进空间） | 规划中 |
| P2 | 跨实验研究索引与结构化记忆层 | 规划中 |
| P2 | 标准化 Level 3 元评测框架（同预算对比不同搜索/优化算法） | 规划中 |
| P2 | 跨 Agent 运行时适配层与统一的 Proposer 费用计量 | 规划中 |
| P2 | 补充更多实战教程（复现失败、Skill 评测、插件 A/B、降低 Token 消耗） | 规划中 |
