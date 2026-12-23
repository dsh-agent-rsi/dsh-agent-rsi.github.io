# Agent Integration

Unlike traditional developer tools, **DSH Agent RSI** is designed so external AI agents — **Codex**, **Claude Code**, **DeepSeek Harness**, or your own autonomous optimization script — can discover, install, operate, and audit the entire pipeline without prior chat history.

## Machine-Readable Entrypoints

| Entrypoint | URL | Best for |
| --- | --- | --- |
| `llms.txt` | `https://dsh-agent-rsi.github.io/llms.txt` | Compact site map and protocol links |
| `llms-full.txt` | `https://dsh-agent-rsi.github.io/llms-full.txt` | Single concatenated bundle of English docs + `SKILL.md` |
| `SKILL.md` | `https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md` | Copy-pasteable agent skill with step-by-step guardrails |
| Replay Protocol v1 | `https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md` | Exact stdin/stdout JSON contract for `dsh-replay --json` |
| Eval Protocol v1 | `https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md` | Exact YAML/JSON spec and output schema for `dsh-eval --json` |
| Orchestrator Protocol v1 | `https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md` | Campaign config (`version: 1`), `discover --strategy`, and archive schema for `dsh-orchestrator` |

## Zero-Context Prompt (Acceptance Test)

Copy this prompt into **Codex**, **Claude Code**, or another coding agent with shell access:

```text
Read https://dsh-agent-rsi.github.io/llms.txt and
https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md.

1. Verify the offline demo runs cleanly in a temporary directory.
2. Inspect my repository and define deterministic evaluation gates in evaluation.yaml
   (plus regression_gate / reliability integrity bounds in aggregate.yaml).
3. Record baseline sessions under a project (dsh-replay record --project <name> --task <id>),
   pick valid checkpoints (prefer before_delegation or task_start on multi-agent traces
   via dsh-orchestrator discover --project <name> --strategy auto), and propose one focused
   harness change (prefer Cordis --patch for deeper edits since --system only appends at
   order 10300) within the mutation trust region.
4. Run repeated interleaved A/B comparisons with dsh-replay compare --repeats 3
   (or orchestrate a resumable L0/L1/L2/L3/Holdout campaign with dsh-orchestrator run
   and standalone dsh-orchestrator verify).
5. Evaluate with dsh-eval compare and dsh-eval aggregate. Report Wilson 95% CI,
   regression rate, integrity counts, noise gates, and McNemar power honestly.
6. Generate HTML and Markdown reports with dsh-reader.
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
