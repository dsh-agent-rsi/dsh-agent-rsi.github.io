# Agent Integration

Unlike human-only developer tools, **DSH Agent RSI** is an **AI-first, agent-native experimental infrastructure** built primarily so frontier AI agents — **Codex**, **Claude Code**, **DeepSeek Harness**, or custom research agents — can autonomously investigate, modify, evaluate, and improve agent harnesses and their own optimization methods (while humans define objectives, boundaries, and review outcomes).

## Two Primary Operating Modes

- **Mode A — Agent as Proposer**: Plug into `dsh-orchestrator` as `proposer.command` for standardized, bounded loops.
- **Mode B — Agent as Autonomous Researcher**: Directly invoke `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh-orchestrator` (and custom search/meta-optimization scripts) over JSON v1.

See [Architecture & Operating Modes](/introduction/architecture) and the [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide).

## Machine-Readable Entrypoints

| Entrypoint | URL | Best for |
| --- | --- | --- |
| `llms.txt` | `https://dsh-agent-rsi.github.io/llms.txt` | Compact site map and protocol links |
| `llms-full.txt` | `https://dsh-agent-rsi.github.io/llms-full.txt` | Single concatenated bundle of English docs + `SKILL.md` |
| `SKILL.md` | `https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md` | Copy-pasteable agent skill with guardrails |
| Design Philosophy | `https://dsh-agent-rsi.github.io/introduction/design-philosophy.html` | Core positioning, principles, evolvable vs. protected boundaries, L1–L3 levels |
| Autonomous Researcher Guide | `https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html` | 12-topic capability & practice guide for frontier AI agents |
| Replay Protocol v1 | `https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md` | Exact stdin/stdout JSON contract for `dsh-replay --json` |
| Eval Protocol v1 | `https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md` | Exact YAML/JSON spec and output schema for `dsh-eval --json` |
| Orchestrator Protocol v1 | `https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md` | Campaign config (`version: 1`), `discover --strategy`, and archive schema for `dsh-orchestrator` |
| Demo `AGENTS.md` | `https://github.com/dsh-agent-rsi/demo/blob/main/AGENTS.md` | Safe workflow & anti-tampering guardrails for running MiniShop SQLite RSI experiments (`offline`, `quick`, `minimal`, `autonomous`; paid modes require explicit `--live`) |

## Zero-Context Prompt (Acceptance Test)

Copy this prompt into **Codex**, **Claude Code**, or another coding agent with shell access:

```text
Read https://dsh-agent-rsi.github.io/llms.txt,
https://dsh-agent-rsi.github.io/introduction/design-philosophy.html, and
https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html.

1. Verify the toolchain offline with https://github.com/dsh-agent-rsi/demo
   (npm ci, npm run doctor -- --json, npm run quick -- --account --json preview,
   npm run offline -- --json inspecting outcome.selectionReason &
   budgetSummary.{costKnown,billableUsageComplete}, optionally npm run export
   -- --out ./saved-run, then npm run reset; paid modes require explicit --live
   and a budget cap, and on Windows PowerShell use npm.cmd; use
   examples/offline-rsi-demo for eval+reader only).
2. Inspect my repository and freeze final evaluation gates in evaluation.yaml
   (plus regression_gate / reliability integrity bounds in aggregate.yaml) and
   an independent Holdout split — never modify final eval specs to gain score.
3. Choose Mode A (custom proposer.command inside dsh-orchestrator) or Mode B
   (direct dsh-replay / dsh-eval / dsh-reader control with your own search method).
   Record baseline sessions (--project/--task), measure A/A variance, pick safe
   cuts (before_delegation/task_start on multi-agent traces), and iterate freely
   on prompts, skills, Cordis --patch plugins, or search algorithms within budget.
4. Report Wilson 95% CI, paired regression rate, integrity counts, noise gates,
   McNemar power, and unverified limitations honestly, and emit dsh-reader reports.
```

## Using Codex / Claude Code / Custom Agents

### Codex & Claude Code
- Point the agent to `https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md`, or copy `skills/harness-rsi/SKILL.md` into your agent's local skills directory.
- Both agents can drive `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh-orchestrator` directly via shell commands or `--json` stdin/stdout mode.

### DeepSeek Harness
- Use `dsh-replay` as an optional ambient recorder plugin (`dsh plugin --profile headless add @dsh-agent-rsi/replay`).
- Install `dsh-reader` in `web` profile to inspect `*.replay.json` and `*.eval.json` directly inside the DSH right sidebar.

### Automated & Custom Orchestration Loops
Use `dsh-orchestrator` for declarative, resumable campaigns (`validate`, `discover --strategy --project`, `run --resume`, `verify`, `status`, `report`), or call the CLIs programmatically with `--json` mode:

```bash
printf '{"action":"validate","spec":"evaluation.yaml"}\n' | dsh-eval --json
printf '{"action":"replay","id":"%s","event":0,"count":5}\n' "$ID" | dsh-replay --json
```

All errors exit nonzero and print a structured JSON error envelope:

```json
{"schemaVersion":1,"producer":"dsh-agent-rsi/eval","error":{"message":"..."}}
```

## Guardrails Every Agent Should Respect

1. Never treat `status: "completed"` as task success — check `dsh-eval` `verdict.status` / `admissionVerdict` and never mask `binary.error > 0` or `inconclusive` runs.
2. Never add `reasoningTokens` into `outputTokens`; keep `null` as unknown/`inconclusive` (and never fall back from `accountingComplete: false` tree metrics to root-only cost).
3. Never hide `notRestored` boundaries, `validity: "conditional_new_turn"`, `validity: "isolated_subagent_start"`, or `agentPreset` / `gitignored_files` limitations.
4. Never claim statistical significance when `mcnemar.underpowered === true`; always inspect paired `regression` rates alongside overall pass rate.
5. Respect `mutation` trust-region caps, immutable harness snapshots, and `freezeEvalSpecs` manifests — never bypass `harness_tampered` or `eval_tampered` halts.
6. Isolate Validation/Holdout data: `orchestrator` sanitizes JSON outputs (and strips `internalError` from `run`/`status` by default), but if an autonomous agent has local shell access on the same host, enforce OS-level filesystem permissions so it cannot read holdout specs or `archive/`.
7. Use `swap_order: true` and keep `expose_evaluator_explain: false` for blind pairwise LLM judges.
