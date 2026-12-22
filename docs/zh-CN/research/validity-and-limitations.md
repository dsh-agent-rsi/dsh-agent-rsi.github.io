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
- **步数上限范围**：`--max-steps` **仅作用于根 Agent**，且单步内可能包含重试与多次工具调用。
- **Token 统计规则**：`inputTokens` 不含缓存读写；`cacheReadTokens`、`cacheWriteTokens`、`outputTokens`、`reasoningTokens` 独立记录；缺失或未完成统计为 `null`，绝不填 `0`。
- **分发状态**：若某组件尚未发布至 npm（详见[安装指南](/zh-CN/getting-started/installation)），请通过固定 Git 提交安装，npm 12+ 需加 `--allow-git=all`。
- **批量对比中途失败**：若 `compare` 在预检后中途失败，会在 `--out` 目录下写入 `.replay-progress.json`，并保留已创建的分支目录与子会话供排查。

## 路线图

| 优先级 | 事项 | 状态 |
| --- | --- | --- |
| P0 | 组织首页（`.github`）与中英文 VitePress 官网文档站（`dsh-agent-rsi.github.io`） | 已完成 |
| P0 | 零 API 费用离线演示与可交互 Reader HTML 报告 | 已完成 |
| P1 | 外部 Agent 入口（`llms.txt`、`llms-full.txt`、`SKILL.md`） | 已完成 |
| P1 | 交互式首页与上游版本文档自动同步流水线 | 已完成 |
| P1 | 将 `@dsh-agent-rsi/reader` 正式发布至 npm | 规划中 |
| P1 | 在 GitHub Pages 提供纯静态拖拽版 Reader | 规划中 |
| P2 | 建立标准多任务 `benchmarks` 仓库（`>= 10` 个配对任务，满足 McNemar 统计效力） | 规划中 |
| P2 | 补充更多实战教程（复现失败、Skill 评测、插件 A/B、降低 Token 消耗） | 规划中 |
