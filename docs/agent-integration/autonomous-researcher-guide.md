# Autonomous Researcher Guide

This guide is written for **frontier AI agents** (Codex, Claude Code, DeepSeek Harness, or custom research agents) operating DSH Agent RSI for the first time.

> Everything below describes **available capabilities and recommended practices** — not a rigid single workflow that every AI must follow. Within the [trusted boundaries](/introduction/design-philosophy#_4-maximum-research-freedom-within-trustworthy-boundaries), you are encouraged to design your own research strategy, search algorithm, and experimental workflow.

## 1. What You Can Decide Autonomously

Depending on your task and authorization, you may operate in **Mode A (Agent as Proposer)** — plugging into `dsh-orchestrator` as `proposer.command` — or **Mode B (Agent as Autonomous Researcher)** — directly invoking `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh-orchestrator` as composable research instruments.

You are free to decide:
- How to prioritize failure modes and synthesize hypotheses from traces
- Which checkpoints to fork and what ablations to run
- How to generate candidates (prompt, steering, model/effort, Cordis plugin `--patch`, or multi-agent topology)
- How to select parents, allocate budgets, and balance exploration vs. exploitation
- Whether to maintain research memory inside `research-workspace/`, and how to organize, retrieve, revise, or discard it
- Whether to use built-in strategies (`pareto`, `explore_ucb`, `best`, `latest_admitted`) or write and test your own optimizer

## 2. Discovering & Invoking Module Capabilities

Start read-only to inspect installed versions, exact CLI contracts, and available indexes:

```bash
dsh-replay --help && dsh-eval --help && dsh-reader --help && dsh-orchestrator --help
dsh-replay list                          # Discover recorded projects & sessions offline
dsh-orchestrator discover --project <name> --strategy auto
```

- **Protocol specs (source of truth)**: `PROTOCOL.md` in each repository (`replay`, `eval`, `orchestrator`), plus `reader/README.md`.
- **Machine-readable indexes**: [`llms.txt`](/llms.txt), [`llms-full.txt`](/llms-full.txt), and [`SKILL.md`](https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md).
- **JSON v1 mode**: `dsh-replay --json`, `dsh-eval --json`, and `dsh-orchestrator --json` accept one UTF-8 JSON object on stdin and emit one JSON object on stdout (errors exit nonzero with `{"schemaVersion":1,"producer":"...","error":{"message":"..."}}`).

## 3. Reading Existing Artifacts, Candidate Lineage & Research Workspace

All durable experiment state lives as inspectable files on disk, split between infrastructure-maintained records and your own workspace:

- **Replay stores & projects**: `$DSH_HOME/replay-projects/<project>/` (or `DSH_REPLAY_PROJECTS_DIR`). Inspect sessions offline with `dsh-replay list` and `dsh-replay inspect`.
- **Orchestrator archive (`./archive/`)**:
  - In `archiveVersion: 2` lab mode (`dsh-orchestrator init`), the Research Agent has read-only access to `public/` (`state.json`, `candidates/<id>/harness/`, `experiments/<expId>/`, and Search-only `runs/<runId>/trace.diagnostic.json`) and structured RPC queries (`query`, `diff-candidates`). Note that `public/` distinguishes raw measurements (`metrics`, `evaluationContext`, `comparability`) from researcher-supplied metadata such as `candidate.json`'s `hypothesis`. `vault/`, Holdout artifacts, and per-task Validation files stay host-only.
  - Legacy v1 `dsh-orchestrator run` archives keep `state.json`, `events.jsonl`, `candidates/<id>/`, `holdout/<id>/verification.json`, and `summary.md` directly under `./archive/`.
- **Research workspace (`research-workspace/`)**: In `v2` lab mode, `init` provisions a Git-backed read-write workspace (`workspace.mode`: `persistent`, `inherit`, or `ephemeral`), and `register` can attach optional `workspaceRef` metadata (`gitCommit`, `notesRef`). This directory is a general-purpose carrier for your analysis scripts, custom optimizers, and any research memory you choose to keep — with no prescribed schema, directory layout, summary rule, or default injection pipeline.

Always respect split boundaries: if you are acting as a Proposer or Research Agent, **do not** inspect `vault/`, `holdout/`, hidden overlays, or `answers.json`.

## 4. Establishing a Trustworthy Baseline

1. Group task recordings under an explicit `--project <name>` and `--task <id>` so stores and evaluations do not mix unrelated benchmarks (`allow_mixed_projects: false` by default).
2. On multi-agent traces, run `dsh-orchestrator discover --project <name> --strategy auto` and inspect `before_delegation` or `task_start` cuts rather than `last_end` (which can silently inherit completed subagent outputs).
3. Run an **A/A check** (`dsh-replay compare --id "$ID" --event "$CUT" --repeats 3` with no variant flags, or `dsh-orchestrator eval-step --candidate seed --repeats 3 --calibration`) to quantify baseline sampling variance before interpreting small A/B deltas.
4. Record `notRestored` boundaries (`gitignored_files`, `env_vars`, `external_side_effects`) and any `agentPreset` constraints before comparing results.

## 5. Analyzing Failure Trajectories & Forming Hypotheses

Read structured artifacts offline (zero model cost):

```bash
dsh-replay inspect --id "$ID" --project bench-a --tree --detail diagnostic
dsh-replay replay --id "$ID" --project bench-a --turn 1 --count 4 --text
```

Look for concrete, testable root causes in:
- Tool errors, redundant retries, or premature stopping (`step_limit`)
- `workspaceDiff` showing unintended file edits or missing test changes
- `subagents.items[]` (`writeActivity`, `workspaceAttribution`, `concurrentWriters`, `failed`)
- `usage` deltas (keeping `inputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, and `reasoningTokens` separate — never adding `reasoningTokens` into `outputTokens`, and never treating `null` as `0`)

Form one falsifiable hypothesis linking a specific observed failure pattern to a measurable expected delta.

## 6. Designing Controlled & Ablation Experiments

- Branch baseline and candidate arms from the **exact same immutable checkpoint** (`step/start` or `step/end` with `hasSnapshot: true`).
- Use `--repeats N` (`1–20`, max `50` expanded arms) so `dsh-replay compare` executes arms **interleaved by repeat**, reducing temporal and provider drift.
- Pass `--max-tree-steps N` on multi-agent traces to bound root + in-process local subagent steps.
- Run ablations by changing one factor per arm via `--variants variants.json` (e.g. prompt wording vs. tool constraint vs. reasoning effort) so improvements remain attributable.

## 7. Creating New Harness Candidates

Current DSH Replay intervention surfaces:

- `--system TEXT` — appends an agent-scoped `replay:variant-system` section at `order: 10300` (cannot delete built-in DSH system instructions).
- `--inject TEXT` — appends guidance at `step/start` or injects a steering message at `step/end`.
- `--provider P`, `--model M`, `--reasoning-effort E` — overrides model settings on `run`/`compare` (and on `record` when supported by the installed `dsh-replay` version).
- `--patch FILE` — applies a Cordis plugin patch for deeper edits (prompt composition, tool policies, context management, plugins, coordination). Declare any non-static runtime files read via `fs.readFileSync` under `mutation.includeFiles` so snapshots remain complete.

Validate structural edits against `mutation` trust-region budgets when running under `dsh-orchestrator`.

## 8. Writing & Testing Custom Optimization Algorithms

You do **not** have to rely on built-in `orchestrator` strategies:

- **Inside Mode A**: Supply any executable as `proposer.command` in `campaign.yaml`. It receives sanitized Search-only history and metrics on stdin and returns candidate proposals JSON on stdout. You can implement genetic search, UCB/bandit allocation, reflection loops, failure-clustered mutation, or hybrid algorithms.
- **Inside Mode B**: Under `dsh-orchestrator serve` or `agent-exec` (which proxies over `DSH_RSI_CONTROLLER_SOCKET`), the Research Agent orchestrates the **4 agent-allowed actions** (`query`, `register`, `eval-step`, `diff-candidates`) while maintaining its own population, analysis tools, and Git research workspace. `init`, `verify --holdout holdout.yaml`, and `export` are **Host-only** — final Holdout admission is always executed by the privileged host, never by the Research Agent.
- Keep the evaluator spec (`evaluation.yaml`) and Holdout split **strictly frozen** while iterating on your optimizer.

## 9. Persistence, Historical Queries & Re-Testing

`archive/public/` preserves append-only experimental records, while `research-workspace/` gives you an optional Git-backed space for any notes, indexes, or tools you decide to maintain:

- **Querying & referencing facts**: Use `dsh-orchestrator query` (`overview`, `candidates`, `experiments`, `runs`, `tasks_matrix`, `budget`) and `diff-candidates` to inspect prior candidates, `patchSha256`/`configHash`, `evaluationContext`, and `comparability`, and `dsh-reader` to emit human-reviewable HTML/Markdown snapshots.
- **Conditional negative evidence & re-testing**: Negative and `inconclusive` outcomes remain conditional on the exact `modelLock`, parent candidate (`parentIds`), `evaluationContext`, `comparability`, and statistical power (`mcnemar.underpowered`). Infrastructure never hard-blocks re-testing — you may intentionally re-run identical or related configurations for A/A calibration (`--calibration`), replication, or cumulative sampling (`mergePriorRuns`).
- **Full autonomy over research memory**: You decide whether to build research memory, what format to use, and when to query, revise, or discard prior interpretations. Be mindful that prior conclusions and historical `hypothesis` text can bias later exploration; for optional memory research strategies and cognitive risks, see [Orthogonal Research Directions](/research/orthogonal-research-directions#_7-research-memory-policies-anchoring-vs-inheritance).

## 10. Independent Verification & Judging Evidence Sufficiency

Never equate `status: "completed"` with task success. Verify admission through `dsh-eval`:

- Require deterministic gates (`metric`, `diff`, `command` with `isolate: true` and hidden `overlay`) where possible; treat `binary.error > 0` as an unconditional blocker.
- Check **paired `regression`** (`regression_gate`) alongside overall pass rate — a flat pass rate can hide task-level flips.
- Inspect **Wilson 95% CI**, task-level `flaky` flags, and **MAD/SD/SE noise gates** (`resources.tree.*` when multi-agent).
- Respect **exact one-sided McNemar power**: reaching `alpha = 0.05` requires at least `5` discordant tasks (`b + c >= 5`). If `mcnemar.underpowered === true`, report the result as directional/inconclusive — never statistically significant.
- Have the **host** validate promising candidates on an independent **Fresh-Seed Holdout** (`dsh-orchestrator verify --holdout holdout.yaml --archive ./archive` — Host-only, never exposed on the agent RPC channel). For isolated subagent variants (`validity: "isolated_subagent_start"`), re-evaluate inside the full parent tree before admission.
- For blind pairwise LLM judges, set `swap_order: true` and keep `expose_evaluator_explain: false`.

## 11. Operating Within Resource Budgets & Security Boundaries

- **Preview before spending**: Prefer offline commands (`list`, `inspect`, `replay`, `validate`) and dry-run previews (e.g., `demo`'s `npm run quick -- --account`) before triggering paid model calls.
- **Distinguish hard vs. bounded/soft limits**: `maxSteps` (on `compare`/`run` only; `record` ignores `--max-steps`), `maxTreeSteps`, `maxRounds`, `maxCandidates`, `maxReplayCalls`, and `maxValidationCalls` are enforced pre-execution (`hard_pre_exec`); `maxTotalTokens` and `maxCostUsd` use peak-aware reservation plus between-task post-arm halts (`bounded_per_task_post_arm` when accounting is complete, `best_effort_incomplete_accounting` otherwise) and report any overshoot in `budget.overage` while rejecting over-budget admissions (`costKnown: false` never means `$0`).
- **Workspace & OS isolation**: `worktree-non-ignored` does not isolate credentials, network access, or external services. Set `sandbox.requireIsolation: true` (or `--require-isolation`) for unattended runs so `init` fails closed without OS sandboxing, and never read or alter protected grader/`vault/`/Holdout files.

## 12. Researching Meta-Improvements to Your Own Optimization Efficiency

This is the **Level 3** frontier — actively supported conceptually, though standardized tooling is still evolving (see [Roadmap](/research/validity-and-limitations#roadmap)):

- Log total cost across **all** phases (recording, replay comparisons, validation, holdout, **and** external proposer calls separately).
- Measure **search efficiency**, not just final score: e.g. verified gain per 100 replay calls, per dollar spent, or per wall-clock minute, and rejection/false-positive rate on Holdout.
- To test a new optimization algorithm or research prompt, hold out an untouched **meta-validation set of tasks** and run both optimizers under matched compute budgets with frozen evaluators.
- Treat any claim of "improved meta-optimizer" as a hypothesis until replicated across multiple task suites and seeds.

See also [Orthogonal Research Directions & Optional Patterns](/research/orthogonal-research-directions) for seven optional research patterns (pruning rounds, L0 anti-memorization, friction mining, constitution critics, meta-falsification, in-trajectory supervision, and research memory policies) and why they live outside core packages.
