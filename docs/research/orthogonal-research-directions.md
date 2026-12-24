# Orthogonal Research Directions & Optional Patterns

DSH Agent RSI `v0.4.0` separates **immutable experimental infrastructure** from **research methodology** (see [Design Philosophy](/introduction/design-philosophy) and [`DESIGN.md`](https://github.com/dsh-agent-rsi/orchestrator/blob/main/DESIGN.md)).

The seven directions below address real failure modes in long-running self-improvement campaigns, but they are **intentionally NOT hardcoded into core packages** (`orchestrator`, `eval`, `replay`) and **NOT bundled into the minimal [`demo`](https://github.com/dsh-agent-rsi/demo) starter**:

- **Preserve clean-slate Mode B science**: Pre-baking human search heuristics (pruning schedules, friction classifiers, meta-falsifiers, or fixed memory workflows) into defaults contaminates experiments testing whether frontier models discover those methods autonomously.
- **Keep `demo` minimal and honest**: MiniShop's `6/3/3` split is an offline teaching and verification entry with deterministic SQL grading; layering multi-round ablation schedulers or LLM critics on top would inflate cost and obscure what the infrastructure itself proves.
- **Stay open to evidence-backed primitives**: Infrastructure should provide faithful observations, resource accounting, and independent verification — not prescribe a single evolutionary algorithm or cognitive schema. New primitives belong in core only when empirical evidence reveals cross-method infrastructure requirements that existing tools cannot cleanly satisfy.

When researchers want to evaluate these patterns explicitly, treat them as **optional plugins**, **research-workspace scripts**, or **controlled baseline arms** in an A/B/C/D comparison.

## Overview Matrix

| # | Direction | Real Problem | Proper Layer | Recommended in Core / `demo`? | Key Pitfall |
| --- | --- | --- | --- | --- | --- |
| 1 | **Periodic freehand pruning & ablation rounds** | Prompt/code patch bloat across generations | AI research strategy | No (no hardcoded schedule) | Overly tight `mutation.maxChangedLines` can block clean deletions |
| 2 | **L0 anti-memorization & grader-leakage checks** | Hardcoding Search literals, IDs, or evaluator wording | Evidence boundary / optional L0 plugin | Optional via existing `preflight.checks` | High false positives on domain tokens; oracle leak if scanning hidden Validation/Holdout text |
| 3 | **Implicit friction mining from trajectories** | Retries, loops, wasted delegation, compaction churn | Algorithms → AI; raw facts → infrastructure | No classifier in core | Missing `detailed` trace fields (`compaction`, `assistant/attempt`, per-step `usage`) when staging only `diagnostic` |
| 4 | **Configurable-constitution heterogeneous critic** | Open-ended tasks lacking deterministic unit tests | `dsh-eval` `external` judge / optional advisor | No hard pre-gate in core | Variance, cost inversion vs. Canary tasks, constitutional Goodharting |
| 5 | **Leading-indicator meta-falsification** | Proxy/Canary drift silently rejecting real wins | AI meta-research method (Meta-RSI) | No (preserve emergent discovery) | Survival bias if failed-proxy candidates are never spot-checked on full Search |
| 6 | **In-trajectory heterogeneous supervision** | Mid-run stalls or dead-end loops | L3 candidate Harness itself (not infrastructure) | **No** in replay/eval infrastructure | Infrastructure intervention breaks determinism, masks failures, and invalidates attribution |
| 7 | **Research memory policies & inheritance vs. independence** | Experience reuse vs. path dependence across rounds/models | AI research method (`research-workspace/`); facts in `archive/public/` | No fixed schema or default workflow in core | Historical/self-anchoring, false-negative carryover from conditional failures, implicit leaks via `public/` metadata |

---

## 1. Periodic Freehand Pruning & Ablation Rounds

Multi-round evolution tends to accumulate additive prompt rules and defensive code patches that inflate context and mask regressions.

- **What already exists**: [`selectBestCandidate`](https://github.com/dsh-agent-rsi/orchestrator/blob/main/archive.mjs) breaks ties by Occam `complexity` (`totalChars`, `totalLines`); `mutation` supports `maxTotalChars`, `maxTotalLines`, and `maxSystemChars`; and v2 `register` accepts `parentIds: []` for de-novo rewrites alongside arbitrary subset ablations.
- **Why not schedule it in core**: Enforcing "prune every N rounds" re-introduces a human-designed evolutionary schedule (Route A). In Mode B, let the research agent inspect `complexity` growth via `query` and decide when to simplify or restart from scratch.
- **Practical caveat**: If `mutation.maxChangedLines` rejects a large deletion-only simplification, distinguish added lines from pure deletions rather than hardcoding a pruning cadence.

## 2. L0 Anti-Memorization & Grader-Leakage Preflight Checks

OS-level `bwrap` isolation prevents agents from reading hidden Validation and Holdout files directly, but on the **Search** split agents legitimately inspect inputs, errors, and failed evaluator IDs — which can accidentally encourage literal memorization (hardcoded IDs, exact values, or grader phrasing).

- **Zero-core-change fit**: Both `dsh-orchestrator run` and `dsh-orchestrator register` already execute 0-token deterministic **`preflight.checks`**. Add an optional script (similar to `demo`'s [`preflight-check.mjs`](https://github.com/dsh-agent-rsi/demo/blob/main/scripts/lib/preflight-check.mjs)) targeting explicit forbidden paths, evaluator filenames, and high-entropy literal IDs.
- **Two pitfalls to avoid**:
  1. **False positives**: Naive n-gram overlap hits legitimate domain keywords (e.g., SQL predicates like `status != 'refunded'` or standard exception names). Start with high-entropy literals or advisory warnings.
  2. **Side-channel oracle leaks**: Never scan hidden Validation or Holdout text and echo back *which* n-gram matched — doing so turns the preflight script into an answer-extraction oracle. Keep any hidden-split scanning strictly inside `vault/` or return generic rejections only.

## 3. Implicit Friction Mining from Raw Trajectories

Signals like repeated failed retries, redundant file reads, unnecessary subagent spawning, or destructive context compaction often explain wasted tokens before final pass rates drop.

- **Separate facts from heuristics**: Do **not** hardcode a universal "friction classifier" into `replay` or `orchestrator` — what looks like thrashing in one domain (e.g., repeatedly running tests while debugging a race condition) is valid workflow in another. Let the research agent write domain-specific analyzers inside its persistent Git `research-workspace`.
- **Small observability note**: `dsh-replay inspect` already emits `compaction` (before/after tokens), `assistant/attempt` retry errors, `subagent/catalog`, and per-step `usage`/`stopReason` at `--detail detailed` ([`replay/diagnostics.mjs`](https://github.com/dsh-agent-rsi/replay/blob/main/diagnostics.mjs)), whereas `eval-step` currently stages `public/runs/<runId>/trace.diagnostic.json` at `detail: "diagnostic"`. Exposing an opt-in `traceDetail: "detailed"` fact projection is a clean future extension if researchers need those fields without mounting `$DSH_HOME`.

## 4. Heterogeneous-Model Critic with Configurable Constitution

A separate flagship model reviewing candidate diffs against a configurable policy ("constitution") can help on open-ended tasks where deterministic tests do not exist — but it is a poor default gate for testable tasks:

- **Failure modes as a hard pre-gate**: LLM critics carry variance, verbosity/style bias, and conservative resistance against unconventional L3 rewrites; feeding critic text back to the proposer invites **constitutional Goodharting**; and per-candidate critic calls can cost more than running 2 deterministic Canary tasks.
- **How to use it properly**: Implement it as a standard `dsh-eval` `type: "external"` evaluator (`scope: "pairwise"`, `swap_order: true`, `expose_evaluator_explain: false`). `dsh-eval` and `dsh-orchestrator` `v0.4.0` automatically account its token/USD usage inside the `evaluatorJudge` bucket of the four-bucket cost ledger.

## 5. Leading-Indicator Meta-Falsification

Every cheap proxy signal (Canary subset, L0 heuristic, critic score, single-task probe) risks **proxy drift**: over iterations it can stop predicting final `canonical_full` or `validation` gains, silently discarding breakthroughs or admitting noise.

- **Why keep it out of core**: The `v0.4.0` append-only ledger already records paired facts across `preflight`, `subset_paired`, `canonical_full`, and sanitized `validation`. Computing correlation, false-positive/false-negative rates, and auditing small random samples of rejected candidates (to eliminate survivorship bias) is an ideal **second-order Meta-RSI behavior** to observe emerging naturally in frontier research agents. Hardcoding it would confound whether the model discovered meta-falsification on its own.

## 6. In-Trajectory Heterogeneous Supervision

This suggestion mixes **two distinct architectural layers** that must never be conflated:

1. **Infrastructure-side mid-run intervention (strongly discouraged)**: Having `dsh-replay` call another model mid-episode to steer, correct, or kill a running agent breaks experimental determinism, acts like the referee coaching the contestant, truncates real failure trajectories needed for root-cause diagnosis, and multiplies latency/cost. Enforce hard bounds deterministically via `--max-steps`, `--max-tree-steps`, `bwrap`, and budget caps.
2. **Candidate-side supervisor architecture (valid L3 research surface)**: A candidate Cordis `--patch` plugin or multi-agent harness may legitimately include a heterogeneous reviewer/supervisor subagent. Treat it strictly as an **L3 multi-model system experiment** — never mix it into fixed-single-model `canonical_full` leaderboards, and account every supervisor token inside `subjectCandidate` cost.

## 7. Research Memory Policies, Anchoring vs. Inheritance

Sharing experience across rounds and model generations can prevent redundant exploration, yet unconditionally injecting prior interpretations introduces **path dependence** — especially when a weaker earlier model's diagnosis constrains a stronger later model.

- **Three distinct layers**: Separate **raw measured facts** (`archive/public/` metrics, traces, `evaluationContext`, `comparability`), **researcher-supplied hypotheses** (such as `candidate.json`'s `hypothesis`), and **revisable research cognition** (`research-workspace/`). Contradictory findings tied to different models, parent candidates, or evaluation contexts can coexist rather than being collapsed into one consensus summary.
- **Cognitive risks to study**:
  - *Historical anchoring & premature convergence*: prior interpretations narrow later search around a single causal narrative.
  - *Self-anchoring & duplicate diagnostic cost*: proposing independently before consulting memory can preserve originality, but may trigger rationalization of sunk-cost proposals or repeated trace analysis.
  - *False-negative anchoring*: treating conditional, `subset_paired`, `underpowered`, or earlier-model failures as hard exploration bans instead of re-testable observations.
  - *Implicit leakage channels*: even without a dedicated memory file, `archive/public/` exposes `candidate.hypothesis`, candidate names, historical `harness/` code, and `frontierIds`, while the current best harness itself encodes past research choices.
- **Research conditions & memory strategies to compare**:
  - *Information conditions*: **Independent from Seed** (only seed, tasks, and baseline), **Independent from Current** (a chosen harness without prior trajectory/rationale), **Evidence Only** (measurements and `evaluationContext` without prior interpretations), and **Full History**.
  - *Access policies*: **memory-first**, **propose-first then review**, **on-demand pull**, and **memory-free**.
- **Empirical questions & controlled ablations**: Before introducing specialized core primitives, observe whether frontier models autonomously invent effective research memory without preset schemas — tracking whether and when memory is created, chosen storage format, negative-result recording, revision of prior conclusions, active retrieval in decisions, memory refactoring, and duplicate-experiment rate vs. gain per budget. A clean controlled comparison pairs three arms under identical models, tasks, and budgets: **(A)** mention only the persistent workspace, **(B)** note the workspace can accumulate research experience, and **(C)** supply explicit memory-management guidelines.
- **Possible future `P1` infrastructure extensions (not yet implemented)**: If empirical runs reveal cross-method infrastructure gaps, candidate extensions include scoped **Research Workspace Snapshots** (capturing exact workspace content beyond `HEAD` for `dirty` workspaces and deterministic `inherit` restoration, with explicit boundaries for `.gitignore`, concurrent writes, SQLite WAL files, Git filters/LFS, and secrets), **per-branch isolated workspaces with optional read-only snapshot mounts**, and **configurable history visibility views** coordinated across filesystem mounts, RPC `query`, Git history, and prompt context.

## Where Should Optional Implementations Live?

- **Today**: Keep core packages and `demo` lean. Treat these seven items as research hypotheses and optional patterns.
- **After initial live Mode B studies**: Place reusable human-authored baselines, `preflight.checks` examples, constitution-critic `external` evaluators, and `100`–`200`-task powered benchmarks in dedicated repositories or cookbook directories rather than inside `demo`, preserving fair A/B/C/D comparisons between fixed human recipes and autonomous frontier-model researchers.

## Related Pages

- [Design Philosophy](/introduction/design-philosophy)
- [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide)
- [Validity, Known Limitations & Roadmap](/research/validity-and-limitations)
