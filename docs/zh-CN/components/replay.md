# Replay (`@dsh-agent-rsi/replay`)

[代码仓库](https://github.com/dsh-agent-rsi/replay) · [JSON 协议 v1](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.zh-CN.md) · [CHANGELOG](https://github.com/dsh-agent-rsi/replay/blob/main/CHANGELOG.md)

`dsh-replay`（别名 `dsh-rsi-replay`，npm `0.1.5`）用于在 DeepSeek Harness 会话中记录 Git 工作区检查点、离线回放历史，并从完全相同的边界运行受控 A/A 或 A/B 分支。

## 动作总览

| Action | 调用模型？ | 作用 |
| --- | --- | --- |
| `record` | 是 | 启动 `dsh headless` 并开启检查点录制；返回会话 `id`、`store`、`checkpoints`、`missingCheckpoints` |
| `recorder` | 否 | 生成独立的 Cordis patch YAML，便于手动 `dsh headless --patch ...` 录制 |
| `inspect` | 否 | 列出到指定终点为止的事件前缀，并标记 `hasSnapshot` |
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

## Token 统计与安全说明

- `usage` 严格保留 **5 个独立字段**：`inputTokens`（不含缓存读写）、`cacheReadTokens`、`cacheWriteTokens`、`outputTokens`、`reasoningTokens`。缺失值为 `null`，切勿将 `reasoningTokens` 混入 `outputTokens`。
- `--max-steps` **仅作用于根 Agent**。
- 每个 `fork`/`run`/`compare` 结果均会列出 `notRestored: ["gitignored_files", "env_vars", "external_side_effects"]`。
- 若 `compare` 在预检后中途失败，会以非零码退出并返回 `partial: true`、`completedArms`、`failedArm`、`pendingArms`（若指定 `--out`，还会写入 `.replay-progress.json`）。
