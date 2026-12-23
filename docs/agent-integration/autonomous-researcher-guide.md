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

## 3. Reading Existing Artifacts & Candidate Lineage

All durable experiment state is stored as inspectable files on disk:

- **Replay stores & projects**: `$DSH_HOME/replay-projects/<project>/` (or `DSH_REPLAY_PROJECTS_DIR`). Inspect sessions offline with `dsh-replay list` and `dsh-replay inspect`.
- **Orchestrator archive (`./archive/`)**:
  - `state.json` — campaign status, `bestCandidateId`, Pareto frontier, `budgetUsed`, candidate list, and metrics
  - `events.jsonl` — append-only execution log
  - `candidates/<id>/harness/` — immutable snapshot of the candidate's harness artifacts
  - `candidates/<id>/tasks/<task>/` (plus `canary/` and `validation/`) — `replay-compare.json`, `eval-compare.json`
  - `candidates/<id>/reports/` — `dsh-reader` HTML/Markdown summaries
  - `holdout/<id>/verification.json` — independent Fresh-Seed Holdout result
  - `summary.md` — human/agent-readable campaign overview

Always respect split boundaries: if you are acting as a Proposer inside a campaign, **do not** inspect `holdout/`, hidden overlays, or `answers.json`.

## 4. Establishing a Trustworthy Baseline

1. Group task recordings under an explicit `--project <name>` and `--task <id>` so stores and evaluations do not mix unrelated benchmarks (`allow_mixed_projects: false` by default).
2. On multi-agent traces, run `dsh-orchestrator discover --project <name> --strategy auto` and inspect `before_delegation` or `task_start` cuts rather than `last_end` (which can silently inherit completed subagent outputs).
3. Run an **A/A check** (`dsh-replay compare --id "$ID" --event "$CUT" --repeats 3` with no variant flags) to quantify baseline sampling variance before interpreting small A/B deltas.
4. Record `notRestored` boundaries (`gitignored_files`, `env_vars`, `external_side_effects`) and any `agentPreset` constraints before comparing results.

## 5. Analyzing Failure Trajectories & Forming Hypotheses

Read structured artifacts offline (zero model cost):

```bash
dsh-replay inspect --id "$ID" --project bench-a --tree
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
- **Inside Mode B**: Write your own research script (Node/Python/etc.) that calls `dsh-replay --json` and `dsh-eval --json` directly, manages your own population/archive/memory, and invokes `dsh-orchestrator verify` (or an isolated holdout script) only for final admission.
- Keep the evaluator spec (`evaluation.yaml`) and Holdout split **strictly frozen** while iterating on your optimizer.

## 9. Saving Reusable Research Findings

To ensure findings survive across sessions and models:

- Persist exact inputs and hashes: checkpoint `(project, store, sessionId, at|turn)`, `patchSha256`, `configHash`, `holdoutHash`, and model identifiers (`record` vs. `evaluate`).
- Save negative results and inconclusive runs alongside winners so future researchers do not repeat falsified hypotheses.
- Use `dsh-reader` to emit human-reviewable HTML/Markdown snapshots for milestone reviews and PR discussions.

## 10. Independent Verification & Judging Evidence Sufficiency

Never equate `status: "completed"` with task success. Verify admission through `dsh-eval`:

- Require deterministic gates (`metric`, `diff`, `command` with `isolate: true` and hidden `overlay`) where possible; treat `binary.error > 0` as an unconditional blocker.
- Check **paired `regression`** (`regression_gate`) alongside overall pass rate — a flat pass rate can hide task-level flips.
- Inspect **Wilson 95% CI**, task-level `flaky` flags, and **MAD/SD/SE noise gates** (`resources.tree.*` when multi-agent).
- Respect **exact one-sided McNemar power**: reaching `alpha = 0.05` requires at least `5` discordant tasks (`b + c >= 5`). If `mcnemar.underpowered === true`, report the result as directional/inconclusive — never statistically significant.
- Validate promising candidates on an independent **Fresh-Seed Holdout** (`dsh-orchestrator verify`). For isolated subagent variants (`validity: "isolated_subagent_start"`), re-evaluate inside the full parent tree before admission.
- For blind pairwise LLM judges, set `swap_order: true` and keep `expose_evaluator_explain: false`.

## 11. Operating Within Resource Budgets & Security Boundaries

- **Preview before spending**: Prefer offline commands (`list`, `inspect`, `replay`, `validate`) and dry-run previews (e.g., `demo`'s `npm run quick -- --account`) before triggering paid model calls.
- **Distinguish hard vs. soft limits**: `maxSteps` (on `compare`/`run` only; `record` ignores `--max-steps`), `maxTreeSteps`, `maxRounds`, `maxCandidates`, and `maxReplayCalls` are enforced strictly; USD cost estimates depend on complete token usage (`costKnown: false` never means `$0`).
- **Workspace & OS isolation**: `worktree-non-ignored` does not isolate credentials, network access, or external services. Never run untrusted tasks without OS/container sandboxing, and never read or alter protected grader/Holdout files.

## 12. Researching Meta-Improvements to Your Own Optimization Efficiency

This is the **Level 3** frontier — actively supported conceptually, though standardized tooling is still evolving (see [Roadmap](/research/validity-and-limitations#roadmap)):

- Log total cost across **all** phases (recording, replay comparisons, validation, holdout, **and** external proposer calls separately).
- Measure **search efficiency**, not just final score: e.g. verified gain per 100 replay calls, per dollar spent, or per wall-clock minute, and rejection/false-positive rate on Holdout.
- To test a new optimization algorithm or research prompt, hold out an untouched **meta-validation set of tasks** and run both optimizers under matched compute budgets with frozen evaluators.
- Treat any claim of "improved meta-optimizer" as a hypothesis until replicated across multiple task suites and seeds.
