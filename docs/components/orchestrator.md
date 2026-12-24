# Orchestrator (`@dsh-agent-rsi/orchestrator`)

`dsh-orchestrator` (alias `dsh-rsi-orchestrator`) is **programmable experimental orchestration, candidate management, and evolutionary execution infrastructure** strictly over JSON v1. Its built-in strategies (`pareto`, `explore_ucb`, `best`, `latest_admitted`, tiered screening) are **reliable defaults and baselines — not the sole research decision center**. External frontier agents can plug in as `proposer.command` (**Mode A**) or drive the entire toolchain directly (**Mode B**) — see [Design Philosophy](/introduction/design-philosophy) and [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide).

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
dsh-orchestrator discover --project bench-a --strategy auto
dsh-orchestrator run --config campaign.yaml --archive ./archive
dsh-orchestrator run --config campaign.yaml --archive ./archive --resume
dsh-orchestrator verify --holdout holdout.yaml --archive ./archive  # Host-only
dsh-orchestrator status --archive ./archive
dsh-orchestrator report --archive ./archive
```

| Action | Purpose |
| --- | --- |
| `validate` | Validate `campaign.yaml`/JSON (including `project`, `preflight`, `canary`, `mutation`, `validation`, `holdout`, and cross-split `(project, store, sessionId, at\|turn)` identity isolation) and emit a deterministic SHA-256 `configHash` (excluding `budget` and `holdout`). |
| `discover` | Recommend a root checkpoint via `--strategy auto\|before_delegation\|task_start\|before_failure\|last_end` (default `auto`: `before_delegation` → `task_start` → `last_end`), either for one `--record` or in batch via `--project <NAME>`, and join `dsh-replay inspect --tree` with `subagentCheckpoints` plus `accountingComplete` and `concurrentWriters` warnings. |
| `run` | Execute static `candidates[]` batches or iterative external `proposer` loops through immutable harness snapshots, `mutation` trust region checks, L0 `preflight`, L1 `canary`, L2 full search, sanitized L3 `validation`, and optional post-search Fresh-Seed `holdout` verification with `--resume` support. |
| `verify` | Run standalone Fresh-Seed `holdout` verification against an existing archive (`verification.json` / `holdoutHash`) without reopening search. |
| `status` | Read `state.json` and return campaign progress, Pareto frontier IDs, `budgetExhaustedDimension`, and candidate summaries (`holdout.reportPath` resolves against the current archive dir for relocated/legacy archives; `internalError` is stripped by default unless `--include-internal-errors` / `--debug` is passed). |
| `report` | Render `summary.md` from archive state (optionally writing to `--out <FILE>`, automatically rewriting `## Reports` links relative to the output file's directory). |

## Safe root checkpoint discovery (`--strategy`)

Starting from `last_end` on a multi-agent trace can silently inherit already-completed subagent/tool outputs, creating false wins. `discover` defaults to `--strategy auto`:

1. `before_delegation` — re-runs delegation decisions before subagents execute.
2. `task_start` — falls back to the start of the task (turn 1).
3. `last_end` — last resort, emitting a warning when it sits at final completion.

Use `--strategy before_failure` to target failure recovery, `--project <NAME>` to scan recorded project sessions in batch, or inspect `root.candidates` to pick a cut manually.

## Trust region, tiered screening, Pareto frontier & archive

- **Tiered L0 / L1 screening (`v0.2.2+`)**: Zero-replay L0 `preflight` filters invalid or pure-refactor candidates before calling models; L1 `canary` screens on a small task subset before full L2 search.
- **Immutable harness snapshots & `mutation` trust region (`v0.3.0`–`v0.3.2`)**: Materializes each candidate under `candidates/<id>/harness/` (copying Cordis patch files plus transitively referenced `.yml`/`.yaml`/`.json`/`.mjs`/`.js`/`.cjs` deps and `includeFiles`), enforces SHA-256 verification before/after every task Replay (`harness_tampered` on mismatch), and bounds edits via `mutation` (`allowFields`/`frozenFields`, `maxChangedFiles`, `maxChangedLines`, `maxChangedChars`, `maxTotalChars`, `maxTotalLines`, `maxSystemChars`, `extraFrozenFiles`). Equal candidates tie-break by Occam `complexity` (`totalChars`, `totalLines`).
- **Anti-tampering & dataset isolation (`v0.3.0`–`v0.3.2`)**: `freezeEvalSpecs` hashes search/validation specs, `aggregateConfig`, `command` overlays/scripts, transitive deps, and `extraFrozenFiles` (`eval_tampered` on change); cross-split duplicate `(project, store, sessionId, at|turn)` checkpoints — including mixing `at` and `turn` on the same session — are rejected.
- **Admission integrity, regression & seed-drift gates**: Supports `pass`, `improve_or_maintain`, and `pareto_non_dominated`, with `requireAggregatePass`, `minPassRate`, `maxEvalErrors` (default `0`), `allowZeroPass` (default `false`), `requireCompletePairs`, `maxInconclusiveRate`, `minStrictPassRate`, `maxRegressions`, `maxRegressionRate`, `maxStrictRegressionRate`, `maxTreeSteps`, `maxTreeOutputTokens`, and cached seed-drift guards (`maxSeedPassRateDrop`, `maxSeedTreeStepsRatio`, `maxSeedTreeOutputTokensRatio`).
- **Validation & Fresh-Seed holdout**: Optional in-loop `validation` returns strictly sanitized aggregate metrics (plus sanitized 7-field `pairedBaselineMetrics` and `pairedDelta` when paired against a baseline) to `proposer-input.json` (exception `internalError` stays archive-internal unless `--include-internal-errors` / `--debug` is set). Post-search `holdout` (and standalone `verify`) compares against a freshly sampled seed baseline, tracks `holdoutHash` for safe `--resume` invalidation, and marks exhausted-budget reruns as `unverified`.
- **Budget exhaustion dimension & multi-round paired deltas**: When `stopReason === "budget_exhausted"`, `state.json`, `campaign_finished`, `status`, `run`, and `summary.md` report `budgetExhaustedDimension` (`"maxCandidates"` or `"maxReplayCalls"`, reset to `null` on `--resume`). Full L2 Search evaluations record per-round `pairedBaselineMetrics` and `pairedDelta`, and `summary.md` displays a `Paired Δ (vs Round Base)` column alongside a cumulative multi-round paired seed baseline summary note next to the canonical first-valid `seed` row.
- **Strict null preservation**: Missing or partial (`accountingComplete: false`) tree metrics stay `null`/`inconclusive` and never fall back to root-only cost or falsely dominate another candidate.
- **Parent selection policies**: `best`, `pareto`, `latest_admitted`, and `explore_ucb`.
- **Filesystem archive**: Atomic `state.json`, append-only `events.jsonl`, per-candidate `harness/` snapshots, `replay-compare.json` / `eval-compare.json` / `eval-aggregate.json` / `reports/*.html|md`, per-round proposer logs, `verification.json`, and `summary.md`. Reader failures record `reportError` without discarding admission verdicts.

## Programmable Lab API & Four-Role Isolation (`v0.4.0+`)

Alongside `dsh-orchestrator run` (Mode A), `v0.4.0` introduces an append-only `archiveVersion: 2` dual-view ledger (`vault/` private state vs. read-only `public/` projections; see [`DESIGN.md`](https://github.com/dsh-agent-rsi/orchestrator/blob/main/DESIGN.md)) and atomic Mode B research commands:

- **Host-only privileged actions**: `init` (`--require-isolation`, persistent/inherit/ephemeral Git `research-workspace`, dataset-bound non-resettable `validation` quota), `serve` (JSON v1 RPC over Unix socket / Windows named pipe / `--stdio`), `agent-exec`, `verify --holdout holdout.yaml` (unified v2 `verifyLedgerHoldout` with auto `sessionHoldoutFreeze`, model consistency checks, and vault-only cost settlement), and `export`.
- **Agent-allowlisted actions** (`AGENT_ALLOWED_ACTIONS`): `register` (multi-parent `parentIds`, `mutation` & L0 `preflight`), `eval-step` (`--calibration`, subset probes, `mergePriorRuns`, 4-tier `comparability`), `query` (`public/`-only structured views), and `diff-candidates`.
- **Fail-closed isolation**: Linux `bwrap` isolates Role ① (`agent-exec`), Role ③ (`dsh-replay`), and Role ④ (`dsh-eval`). Setting `sandbox.requireIsolation: true` (or `--require-isolation`, including on `init --resume`) fails closed with `ISOLATION_REQUIRED` when `backend !== "bwrap"` (covering `unsafe_local` and unimplemented `container` image wrappers).
- **Peak-aware budget & model consistency enforcement**: Two-phase `Reserve -> Settle` tracks `budget.overage`, live between-task token/USD halts, `budget.guarantee` (`tokenAccountingComplete` independent of pricing), and 4-bucket cost totals (including on `aggregate` failures). Observed runtime model consistency (`matched` / `mismatch` / `unobserved`, plus `canonicalObservedModel`/`Provider` locking) rejects undeclared drift and `crossArmModelDrift` across Search, Validation, and Holdout and excludes `incomparable` runs from `mergePriorRuns`.

## CLI resolution order

For `replay`, `eval`, and `reader`, `dsh-orchestrator` resolves binaries in order:

1. Explicit flag (`--replay-bin`, `--eval-bin`, `--reader-bin`)
2. Environment variable (`DSH_REPLAY_BIN`, `DSH_EVAL_BIN`, `DSH_READER_BIN`)
3. Sibling repo checkout (`../replay/cli.mjs`, `../eval/cli.mjs`, `../reader/bin/cli.mjs`)
4. Executable on `PATH` (`dsh-replay`, `dsh-eval`, `dsh-reader`, including Windows `.cmd`/`.bat` shims)
