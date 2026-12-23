# Codex、Claude Code 与自定义 Agent 集成

**DSH Agent RSI** 从第一天起就同时面向人类与外部 AI Agent 设计。任何零历史上下文的 Agent（**Codex**、**Claude Code**、**DeepSeek Harness** 或自定义编排脚本）只需读取入口链接，就能自行完成安装验证、基线录制、假设实验、统计聚合与报告生成。

## 机器友好入口

| 入口 | 地址 | 用途 |
| --- | --- | --- |
| `llms.txt` | `https://dsh-agent-rsi.github.io/llms.txt` | 精简文档地图与协议索引 |
| `llms-full.txt` | `https://dsh-agent-rsi.github.io/llms-full.txt` | 英文核心文档与 `SKILL.md` 合并全文 |
| `SKILL.md` | `https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md` | 面向外部 Agent 的分步工作流与安全护栏 |
| Replay 协议 v1 | `https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md` | `dsh-replay --json` 精确输入输出规范 |
| Eval 协议 v1 | `https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md` | `dsh-eval --json` 与 YAML/JSON 规则规范 |
| Orchestrator 协议 v1 | `https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.zh-CN.md` | `campaign.yaml`（`version: 1`）、`discover --strategy` 与归档规范 |

## 零上下文验收提示词

可以直接把下面这段提示词交给 **Codex**、**Claude Code** 或任意带终端权限的 Agent：

```text
请先阅读 https://dsh-agent-rsi.github.io/llms.txt 和
https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md。

1. 先在临时目录跑通 offline-rsi-demo 验证工具链。
2. 检查我的仓库，在 evaluation.yaml 中编写确定性评测硬门禁
   （并在 aggregate.yaml 中配置 regression_gate 与可靠性完整性阈值）。
3. 使用 dsh-replay record --project <name> --task <id> 录制基线会话，选择有效检查点
   （多代理轨迹请优先用 dsh-orchestrator discover --project <name> --strategy auto
   选择 before_delegation 或 task_start 切点），在 mutation 信赖域内提出一个单一且聚焦的
   Harness 改动（深度修改优先用 Cordis --patch，因 --system 仅在 order 10300 追加）。
4. 使用 dsh-replay compare --repeats 3 执行交错重复的 A/B 对比（或使用
   dsh-orchestrator run 执行 L0/L1/L2/L3/Holdout 编排与 verify 独立验收）。
5. 使用 dsh-eval compare 与 dsh-eval aggregate 统计 Wilson 95% CI、
   退化率、错误/存疑计数、噪声门禁与 McNemar 统计效力。
6. 使用 dsh-reader 生成 HTML 与 Markdown 审阅报告。
```

## 不同 Agent 的接入方式

### Codex / Claude Code
- 直接在提示词中引用 `https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md`，或将仓库中的 `skills/harness-rsi/SKILL.md` 复制到本地 skills 目录。
- 两者均可直接通过命令行或 `--json` stdin/stdout 模式驱动 `dsh-replay`、`dsh-eval`、`dsh-reader` 与 `dsh-orchestrator`。

### DeepSeek Harness
- 可选安装 `dsh-replay` 作为环境录制插件（`dsh plugin --profile headless add @dsh-agent-rsi/replay`）。
- 在 `web` profile 安装 `dsh-reader`，即可在右侧边栏直接打开 `*.replay.json` 与 `*.eval.json`。

### 自动化与自定义编排循环
可直接使用 `dsh-orchestrator` 运行可续跑的声明式实验活动（`validate`、`discover --strategy --project`、`run --resume`、`verify`、`status`、`report`），也可以通过 `--json` 模式以程序方式调用：

```bash
printf '{"action":"validate","spec":"evaluation.yaml"}\n' | dsh-eval --json
printf '{"action":"replay","id":"%s","event":0,"count":5}\n' "$ID" | dsh-replay --json
```

失败时进程以非零码退出，并输出结构化错误信封：

```json
{"schemaVersion":1,"producer":"dsh-agent-rsi/eval","error":{"message":"..."}}
```

## Agent 必须遵守的 7 条护栏

1. 绝不将 `status: "completed"` 等同于任务成功，务必检查 `dsh-eval` 的 `verdict.status` / `admissionVerdict`，绝不掩盖 `binary.error > 0` 或 `inconclusive` 结果。
2. 绝不将 `reasoningTokens` 加进 `outputTokens`；缺失值保持 `null`（`accountingComplete: false` 的树指标绝不退化为主代理口径）。
3. 绝不隐瞒 `notRestored` 环境边界、`validity: "conditional_new_turn"`、`validity: "isolated_subagent_start"`，以及 `agentPreset` / `gitignored_files` 限制。
4. 当 `mcnemar.underpowered === true` 时，绝不宣称具有统计显著性；同时检查配对 `regression` 退化率与整体通过率。
5. 严格遵守 `mutation` 信赖域上限、不可变 Harness 快照与 `freezeEvalSpecs` 冻结清单——绝不绕过 `harness_tampered` 或 `eval_tampered` 停机告警。
6. 严格隔离 Validation / Holdout：`orchestrator` 已对 JSON 输出做脱敏（并默认隐藏 `run`/`status` 中的 `internalError`），但若自主 Agent 与编排器同机运行且拥有 Shell 权限，需通过操作系统级文件权限阻止其读取 holdout 配置或 `archive/`。
7. 使用盲评 `external` `pairwise` 裁判时，务必开启 `swap_order: true` 并保持默认 `expose_evaluator_explain: false`。
