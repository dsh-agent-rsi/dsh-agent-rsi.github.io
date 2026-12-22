# Orchestrator (`@dsh-agent-rsi/orchestrator`)

`dsh-orchestrator` (alias `dsh-rsi-orchestrator`) closes the Harness RSI experiment loop strictly over JSON v1 — coordinating target discovery, candidate lineage, admission gates, Pareto frontier tracking, and resumable filesystem archiving without any private sibling imports.

- Repository: [dsh-agent-rsi/orchestrator](https://github.com/dsh-agent-rsi/orchestrator)
- Protocol: [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md) · [中文协议](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.zh-CN.md)

## When to use it

- You want a single declarative `campaign.yaml` (`version: 1`) to run repeated `dsh-replay` → `dsh-eval` → `dsh-reader` iterations.
- You are optimizing **multi-agent execution trees** and need safe checkpoint selection before delegation rather than blindly resuming at the final step.
- You want resumable campaigns with an auditable filesystem archive (`state.json`, `events.jsonl`, candidate artifacts, and `summary.md`).

## Core commands

```bash
dsh-orchestrator validate --config campaign.yaml
dsh-orchestrator discover --record recorded.json --strategy auto
dsh-orchestrator run --config campaign.yaml --archive ./archive
dsh-orchestrator run --config campaign.yaml --archive ./archive --resume
dsh-orchestrator status --archive ./archive
dsh-orchestrator report --archive ./archive
```

| Action | Purpose |
| --- | --- |
| `validate` | Validate `campaign.yaml`/JSON and emit a deterministic SHA-256 `configHash` (excluding `budget`, so caps can be raised safely on `--resume`). |
| `discover` | Recommend a root checkpoint via `--strategy auto\|before_delegation\|task_start\|before_failure\|last_end` (default `auto`: `before_delegation` → `task_start` → `last_end`, returning `root.selectedStrategy` & `root.candidates`), and join `dsh-replay inspect --tree` with `subagentCheckpoints` to surface isolated subagent targets plus `accountingComplete` and `concurrentWriters` warnings. |
| `run` | Execute static `candidates[]` batches and optional iterative external `proposer` loops with atomic archive writes, Reader report generation, and `--resume` support. |
| `status` | Read `state.json` and return campaign progress, Pareto frontier IDs, and candidate summaries. |
| `report` | Render `summary.md` from archive state (optionally writing to `--out <FILE>`). |

## Safe root checkpoint discovery (`--strategy`)

Starting from `last_end` on a multi-agent trace can silently inherit already-completed subagent/tool outputs, creating false wins. `discover` defaults to `--strategy auto`:

1. `before_delegation` — re-runs delegation decisions before subagents execute.
2. `task_start` — falls back to the start of the task (turn 1).
3. `last_end` — last resort, emitting a warning when it sits at final completion.

Use `--strategy before_failure` to target failure recovery or inspect `root.candidates` to pick a cut manually.

## Admission, Pareto frontier & archive

- **Admission modes**: `pass`, `improve_or_maintain`, and `pareto_non_dominated`, with optional `requireAggregatePass`, `minPassRate`, `maxTreeSteps`, and `maxTreeOutputTokens` caps.
- **Strict null preservation**: Missing or partial (`accountingComplete: false`) tree metrics stay `null`/`inconclusive` and never fall back to root-only cost or falsely dominate another candidate.
- **Parent selection policies**: `best`, `pareto`, `latest_admitted`, and `explore_ucb`.
- **Filesystem archive**: atomic `state.json`, append-only `events.jsonl`, per-candidate `replay-compare.json` / `eval-compare.json` / `eval-aggregate.json` / `reports/*.html|md`, per-round proposer logs, and `summary.md`. Reader failures record `reportError` without discarding admission verdicts.

## CLI resolution order

For `replay`, `eval`, and `reader`, `dsh-orchestrator` resolves binaries in order:

1. Explicit flag (`--replay-bin`, `--eval-bin`, `--reader-bin`)
2. Environment variable (`DSH_REPLAY_BIN`, `DSH_EVAL_BIN`, `DSH_READER_BIN`)
3. Sibling repo checkout (`../replay/cli.mjs`, `../eval/cli.mjs`, `../reader/bin/cli.mjs`)
4. Executable on `PATH` (`dsh-replay`, `dsh-eval`, `dsh-reader`, including Windows `.cmd`/`.bat` shims)
