# Replay (`@dsh-agent-rsi/replay`)

[代码仓库](https://github.com/dsh-agent-rsi/replay) · [JSON 协议 v1](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.zh-CN.md) · [CHANGELOG](https://github.com/dsh-agent-rsi/replay/blob/main/CHANGELOG.md)

`dsh-replay`（别名 `dsh-rsi-replay`）是面向 AI Agent 的**受控实验与反事实分支工具**。它在 DeepSeek Harness 会话中记录 Git 工作区检查点、支持离线轨迹检查，并从完全相同的边界分叉隔离的 A/A 或 A/B 实验分支，帮助研究局部修改如何影响最终结果（运行时恢复边界详见[设计理念](/zh-CN/introduction/design-philosophy)与[可信度与已知限制](/zh-CN/research/validity-and-limitations)）。

## 动作总览

| Action | 调用模型？ | 作用 |
| --- | --- | --- |
| `record` | 是 | 启动 `dsh headless` 并开启检查点录制（支持 `--project`、`--task`）；返回会话 `id`、`store`、`checkpoints`、`missingCheckpoints` |
| `recorder` | 否 | 生成独立的 Cordis patch YAML，便于手动 `dsh headless --patch ...` 录制 |
| `list` | 否 | 列出已录制的 project 或指定 `--project` 下的会话索引（可按 `--task` 过滤） |
| `inspect` | 否 | 列出到指定终点为止的事件前缀，并标记 `hasSnapshot`（支持 `--project`、`--tree`） |
| `replay` | 否 | 离线读取指定事件或轮次窗口（`--text` 会显示正文与工具输出） |
| `fork` | 否 | 恢复 Git 工作区快照并创建持久化子会话 |
| `run` | 是 | 分叉并运行受限步数分支（`--max-steps`，默认 `1`），支持变体注入 |
| `compare` | 是 | 在同一检查点运行基线与变体（2–10 变体、1–20 重复、最多 50 展开臂），交错执行并输出 `workspaceDiff`、`crossDiff`、`deltas` 与 `stability` |

## 变体注入与 A/B 参数

- `--inject TEXT`：在 `step/start` 处追加到原提示词，在 `step/end` 处作为引导消息注入（与 `--prompt` 互斥）。
- `--prompt TEXT`：完全替换分支输入提示词。
- `--system TEXT`：注册 agent 级 `replay:variant-system` 系统提示词段（`interpolate: false`）。
- `--provider P`、`--model M`、`--reasoning-effort E`：通过 `agent.model.select(...)` 覆写模型配置，中途分叉同样生效。
- `--patch FILE`：附加 Cordis 补丁文件（开始时一次性冻结并校验，记录 `variant.patchSha256`）。
- `--account`：复用本机已保存的 DeepSeek 账号服务（`deepseek-flash`），不向磁盘写入令牌。
- `--variants FILE`：包含 2–10 个臂定义的 JSON 文件（数组或 `{ "variants": [...] }`）。
- `--repeats N`：每组重复执行 `N` 次（`1–20`，总展开臂数 `2–50`）。

## 示例

```bash
# 查看检查点（离线）
dsh-replay inspect --id "$ID"

# 纯 A/A 测试，衡量基线波动
dsh-replay compare --id "$ID" --event "$CUT" --repeats 3

# 受控 A/B 对比，附带 system 覆写
dsh-replay compare --id "$ID" --event "$CUT" \
  --name concise \
  --system "Minimize tool calls and keep edits focused." \
  --max-steps 6 --repeats 3 > compare.replay.json
```

## 多代理与全树支持（`v0.2.0+`）

- **全树计账与 DAG**：`run` / `compare` 保持顶层指标为主代理口径（`scope: "root_agent"`），附加 `subagents`、`tree` 与执行 DAG `graph`（含可选 Git tree SHA 与保守的 `concurrentWriters`）；`compare` 附加 `comparison.deltas[].treeDelta`。
- **全树步数预算**：`--max-tree-steps N`（或 `variants[]` 中的 `maxTreeSteps`）限制主代理与进程内本地子代理合计步数（触发时记录 `limitScope: "tree"`）。
- **离线树检查**：`dsh-replay inspect --id "$ID" --tree` 离线读取 `subagent/catalog` 并自动跳过 fork 继承前缀。
- **子代理隔离重放**：`record` 采集 `subagentCheckpoints`（`step/start, step 1`），支持 `run` / `compare` 直接重放无预设子代理（标记 `validity: "isolated_subagent_start"`）。
- **Fail-closed 工作区写入归因**：`subagents.items[]` 提供 `writeActivity`、`workspaceAttribution`（`none` / `exact` / `path_filtered` / `ambiguous` / `unknown`）、可选 `touchedPaths` / `opaqueTools`，仅在可证明安全时用字面 Git pathspec 计算 `workspaceDiff`。

## 项目作用域（`v0.2.1+`）

- 在 `record` 上传入 `--project <name>`（及可选 `--task <id>`），可将快照库（`<projectsDir>/<project>/stores/<repo-hash>`）、分支目录（`<projectsDir>/<project>/branches/`）与录制索引隔离在 `DSH_REPLAY_PROJECTS_DIR`（默认 `$DSH_HOME/replay-projects`）下。
- 使用 `dsh-replay list [--project <name> [--task <id>]]` 离线查询项目或录制索引，并在 `inspect` / `replay` / `fork` / `run` / `compare` 上传入 `--project <name>`。

## 分级诊断投影与录制覆写（`v0.4.0+`）

- **分级轨迹投影（`diagnostics.mjs`）**：`dsh-replay inspect --id "$ID" --detail summary|diagnostic|detailed`（默认 `summary`）。`diagnostic` 暴露脱敏后的工具调用参数与结构化错误，`detailed` 进一步暴露 `compaction`、`assistant/attempt`、`subagent/catalog` 与分步 `usage`/`stopReason`。
- **自动脱敏与 Blob 持久化**：自动脱敏环境变量密钥、Bearer/Authorization 头、常见 API token 前缀、PEM 块与敏感 JSON 键；所有级别始终剔除隐藏推理/思维链流。支持 `--max-payload-bytes` UTF-8 安全截断与 `--blob-dir` 内容寻址落盘。
- **可组合切片过滤**：支持 `--step`、`--step-from`、`--step-to`、`--tools`、`--failed-only`（保留配对 `tool/call`）与 `--subagent`。
- **`record` 遥测与模型覆写**：`record` 返回实际 `model`、`provider`、`usage`、`steps`、`modelCalls`、`toolCalls` 与 `toolErrors`，并支持 `--provider` / `--model` / `--reasoning-effort` 覆写（部分覆写时保留 `agent-default-model` 的 `provider`）。

## Token 统计与安全说明

- `usage` 严格保留 **5 个独立字段**：`inputTokens`（不含缓存读写）、`cacheReadTokens`、`cacheWriteTokens`、`outputTokens`、`reasoningTokens`。缺失值为 `null`，切勿将 `reasoningTokens` 混入 `outputTokens`。
- `--max-steps` **仅作用于根 Agent**；如需限制主代理与进程内本地子代理合计步数，请使用 `--max-tree-steps`。
- 每个 `fork`/`run`/`compare` 结果均会列出 `notRestored: ["gitignored_files", "env_vars", "external_side_effects"]`。
- 若 `compare` 在预检后中途失败，会以非零码退出并返回 `partial: true`、`completedArms`、`failedArm`、`pendingArms`（若指定 `--out`，还会写入 `.replay-progress.json`）。
