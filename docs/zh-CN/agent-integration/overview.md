# Codex、Claude Code 与自定义 Agent 集成

**DSH Agent RSI** 是一个 **AI-first、Agent-native 的递归自我改进实验基础设施**，首要服务于前沿 AI Agent（**Codex**、**Claude Code**、**DeepSeek Harness** 或自定义研究 Agent）自主调查、修改、评估并改进 Agent Harness 及优化方法本身（人类负责定义目标、边界与审查成果）。

## 两种主要操作模式

- **Mode A — Agent as Proposer**：作为 `proposer.command` 接入 `dsh-orchestrator`，适用于标准化、受控的自动优化循环。
- **Mode B — Agent as Autonomous Researcher**：通过 JSON v1 直接操控 `dsh-replay`、`dsh-eval`、`dsh-reader` 与 `dsh-orchestrator`（及自定义搜索/元优化脚本）。

详见[架构与操作模式](/zh-CN/introduction/architecture)与[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)。

## 机器友好入口

| 入口 | 地址 | 用途 |
| --- | --- | --- |
| `llms.txt` | `https://dsh-agent-rsi.github.io/llms.txt` | 精简文档地图与协议索引 |
| `llms-full.txt` | `https://dsh-agent-rsi.github.io/llms-full.txt` | 英文核心文档与 `SKILL.md` 合并全文 |
| `SKILL.md` | `https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md` | 面向外部 Agent 的工作流与安全护栏 |
| 设计理念 | `https://dsh-agent-rsi.github.io/zh-CN/introduction/design-philosophy.html` | 核心定位、五项原则、可进化/受保护边界与 L1–L3 层级 |
| 自主研究智能体指南 | `https://dsh-agent-rsi.github.io/zh-CN/agent-integration/autonomous-researcher-guide.html` | 面向前沿 AI Agent 的 12 项能力与推荐研究实践 |
| Replay 协议 v1 | `https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md` | `dsh-replay --json` 精确输入输出规范 |
| Eval 协议 v1 | `https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md` | `dsh-eval --json` 与 YAML/JSON 规则规范 |
| Orchestrator 协议 v1 | `https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.zh-CN.md` | `campaign.yaml`（`version: 1`）、`discover --strategy` 与归档规范 |
| Demo `AGENTS.md` | `https://github.com/dsh-agent-rsi/demo/blob/main/AGENTS.md` | MiniShop SQLite RSI 实验的安全工作流与防篡改边界（`offline` / `quick` / `minimal` / `autonomous`；付费模式需显式 `--live`） |

## 零上下文验收提示词

可以直接把下面这段提示词交给 **Codex**、**Claude Code** 或任意带终端权限的 Agent：

```text
请先阅读 https://dsh-agent-rsi.github.io/llms.txt、
https://dsh-agent-rsi.github.io/introduction/design-philosophy.html 和
https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html。

1. 先用 https://github.com/dsh-agent-rsi/demo 离线验证工具链
   （npm ci、npm run doctor -- --json、npm run quick -- --account --json 预览、
   npm run offline -- --json 并核查 outcome.selectionReason 与
   budgetSummary.{costKnown,billableUsageComplete}，如需保留报告先执行
   npm run export -- --out ./saved-run，完成后 npm run reset；
   付费模式须显式传入 --live 与预算上限，Windows PowerShell 请使用 npm.cmd；
   若仅验证 eval+reader 也可运行 examples/offline-rsi-demo）。
2. 检查我的仓库，在 evaluation.yaml（及 aggregate.yaml 的 regression_gate /
   完整性阈值）中冻结最终评测硬门禁，并保持独立 Holdout——绝不修改最终评测规则来刷分。
3. 自主选择 Mode A（自定义 proposer.command 接入 dsh-orchestrator）或 Mode B
   （直接操控 dsh-replay / dsh-eval / dsh-reader 并编写自有搜索算法）。
   按 --project/--task 录制基线、测量 A/A 波动、挑选安全切点（多代理优先
   before_delegation/task_start），并在预算内自由迭代提示词、Skill、Cordis --patch 或搜索方法。
4. 诚实汇报 Wilson 95% CI、配对退化率、错误/存疑计数、噪声门禁、McNemar 统计效力
   与未验证边界，并用 dsh-reader 生成审查报告。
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
