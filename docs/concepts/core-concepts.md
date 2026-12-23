# Core Concepts

Understanding six core ideas will help you design trustworthy Harness RSI experiments.

## 1. Session, Turn, Step & Event

DeepSeek Harness persists every session as an ordered log of events indexed by `seq` (starting at `0`):
- **Session**: A recorded conversation with an immutable `id` stored under `$DSH_HOME`.
- **Turn** (1-indexed): One user prompt cycle from `turn/start` through `turn/end`.
- **Step**: One model/tool iteration inside a turn (`step/start` … `step/end`). A single step may include retries or multiple tool calls.
- **Event** (0-indexed): An individual record (`seq`, `type`, `turn`, `step`, optional payload/text).

## 2. Checkpoint & Fork

`dsh-replay` captures a standalone commit in a private bare Git repository (`$DSH_HOME/replay-stores/<repo-hash>`) at:
- The first `step/start` of each turn
- Every `step/end`

Each snapshot uses scope **`worktree-non-ignored`**:
- **Included**: tracked files (including unstaged edits) and non-ignored untracked files.
- **Excluded**: gitignored files/dependencies (e.g. `node_modules/`), Git history, staging area state, environment variables, running processes, databases, and external side effects. Submodules, symlinks, and merge conflicts are rejected explicitly.

Forking creates a fresh checkout directory and a persisted child session without modifying the original session, source files, or staging area.

## 3. Counterfactual Replay

When `dsh-replay` forks from a checkpoint, DeepSeek Harness closes any open turn in the child session and starts a **new turn conditioned on recorded history** (`validity: "conditional_new_turn"`).

This enables controlled counterfactual questions:
- *Same checkpoint (`step/end`), same repo state — what happens if we inject a steering hint vs let the model continue normally?*
- *Turn 1 (`step/start`), same repo state — what changes when we swap `--system`, `--model`, `--reasoning-effort`, or a Cordis `--patch`?*

## 4. Evaluation & Admission

Never equate `status: "completed"` with task success. `dsh-eval` separates execution status from **admission verdicts**:

- `status`: `pass` | `fail` | `inconclusive` | `error` (individual evaluators may also return `skipped`).
- `score`: `null` by default (opt in to surfacing one evaluator's numeric score via `score_from: <id>`).
- **Precedence across required gates** (or all evaluators when none are marked `required: true`):
  1. Any `error` → `error`
  2. Any `fail` → `fail`
  3. Any `inconclusive` (or skipped gate) → `inconclusive`
  4. Otherwise → `pass`
- **`admissionVerdict`**: In `eval compare`, combines single-arm evaluators **and** pairwise evaluators for each treatment arm so a failing required pairwise judge always blocks admission.
- **Pareto relation**: Computed strictly over evaluated quality dimensions (`verdict.status`, evaluator statuses/scores, `pairwise:<id>` winners). Missing dimensions produce `incomparable` — never a false `dominates`.

## 5. A/A and A/B Testing

- **A/A testing**: Run `dsh-replay compare --id "$ID" --event "$CUT" --repeats 3` with **no variant** to measure the baseline model's own variance in status, final text, workspace diffs, and token usage.
- **A/B (and multi-arm) testing**: Compare `baseline` against 1–9 named variants (`--variants variants.json` or inline flags). `compare` supports `repeats` 1–20 (total expanded arms 2–50) and executes arms **interleaved by repeat** (`repeat 1` across all variants, then `repeat 2`, etc.) to reduce time-of-day and provider-drift bias.

## 6. Statistical Reliability

`dsh-eval aggregate` provides six safeguards against noisy or misleading conclusions:

1. **Wilson 95% CI**: Gives honest pass-rate intervals on small sample sizes (e.g., `6/6` yields `[0.610, 1.000]`, not a naive `100% ± 0%`).
2. **Task-level flakiness**: `binary.flaky` tracks whether *any task* had inconsistent repeat outcomes (`flakyTasks > 0`), never confusing cross-task difficulty differences with flakiness.
3. **Noise gates (`MAD` / `SD` / `SE`)**: Require treatment improvements over paired tasks to beat `max(min_delta, multiplier × noise)` (with `min_repeats`).
4. **Exact one-sided McNemar**: Evaluates **task-level paired outcomes** (`b` = fail→pass, `c` = pass→fail) using exact `BigInt` binomial summation for `b + c <= 1022`. When fewer than `5` discordant tasks exist for `alpha = 0.05`, it explicitly flags `underpowered: true` and returns `inconclusive`.
5. **Paired regression gate (`v0.3.0+`)**: Overall pass rate can stay flat while fixing one task and breaking another. `regression_gate` bounds pass→fail flips (`regressedCount`, `rate`, `strictRegressionRate`).
6. **Evaluation integrity guards (`v0.3.0+`)**: `min_strict_pass_rate`, `max_errors`, `max_inconclusive_rate`, and the unconditional `binary.error > 0` check prevent infrastructure failures or missing verdicts from masquerading as passes.

## 7. Harness Trust Region & Dataset Splits

When running iterative campaigns in `dsh-orchestrator`, three additional layers protect against policy drift and overfitting:
- **Structural trust region**: Immutable `candidates/<id>/harness/` snapshots (verified via SHA-256 before/after every task Replay) plus `mutation` file/line/char caps and deep `freezeEvalSpecs` hashes.
- **Project scoping (`v0.2.1+`)**: `--project` isolates snapshot stores, branches, and recordings across benchmarks (`allow_mixed_projects: false` by default in `dsh-eval`).
- **Search / Validation / Holdout separation**: Search sees full traces; Validation returns sanitized aggregate metrics only; Holdout runs once post-search against a Fresh-Seed baseline (`dsh-orchestrator verify` / `holdoutHash`), with strict cross-split `(project, store, sessionId, at|turn)` isolation.

## 8. Research Surface vs. Trusted Infrastructure (Mode A & Mode B)

DSH Agent RSI cleanly separates what an AI agent is encouraged to evolve from what must remain independently protected:

- **Evolvable research surface**: System prompts, skills, tool policies, context/memory mechanisms, planning/verification/delegation strategies, Cordis plugins, search algorithms, mutation operators, and meta-optimization workflows.
- **Protected trustworthy infrastructure**: Final evaluation criteria, hidden tests/answers, independent Holdout splits, SHA-256 snapshot/spec integrity, permission boundaries, OS-level isolation, resource caps, and traceable archives.
- **Operating modes**: **Mode A (Agent as Proposer)** plugs an AI into `dsh-orchestrator`'s loop; **Mode B (Agent as Autonomous Researcher)** lets a frontier AI drive `replay`, `eval`, `reader`, and `orchestrator` directly. See [Design Philosophy](/introduction/design-philosophy) and [Architecture & Operating Modes](/introduction/architecture).
