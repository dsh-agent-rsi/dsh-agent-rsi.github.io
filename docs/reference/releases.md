# Upstream Releases & Auto-Sync

This page is **generated automatically** from `data/ecosystem.json`, `data/cli-help.json`, and `data/upstream-changelogs.json`.

- Last semantic sync: `2026-12-24T11:07:55.647Z`
- Tested DeepSeek Harness: `0.3.0-rc.5`
- Node.js requirement: `>= 22`

## Current Pinned Ecosystem

| Package | Channel | Version / Tag | Main Commit | Install Spec |
| --- | --- | --- | --- | --- |
| [`@dsh-agent-rsi/replay`](https://github.com/dsh-agent-rsi/replay) | npm | `0.4.0` (`v0.4.0`) | [`ea0cfa8`](https://github.com/dsh-agent-rsi/replay/commit/ea0cfa849bf6004ab062d7da79947994a5e50894) | `@dsh-agent-rsi/replay@0.4.0` |
| [`@dsh-agent-rsi/eval`](https://github.com/dsh-agent-rsi/eval) | npm | `0.4.0` (`v0.4.0`) | [`de9332b`](https://github.com/dsh-agent-rsi/eval/commit/de9332b0b986b36869ad1549c6b19b8bc50fc5f4) | `@dsh-agent-rsi/eval@0.4.0` |
| [`@dsh-agent-rsi/reader`](https://github.com/dsh-agent-rsi/reader) | npm | `0.3.0` (`v0.3.0`) | [`3fd0a30`](https://github.com/dsh-agent-rsi/reader/commit/3fd0a30fb85c55af29720e7aa796f1cce8df4d9a) | `@dsh-agent-rsi/reader@0.3.0` |
| [`@dsh-agent-rsi/orchestrator`](https://github.com/dsh-agent-rsi/orchestrator) | npm | `0.4.0` (`v0.4.0`) | [`4a84ca4`](https://github.com/dsh-agent-rsi/orchestrator/commit/4a84ca4d6b352aabf74d5fdfc08092449517bc44) | `@dsh-agent-rsi/orchestrator@0.4.0` |

## How Auto-Sync Works

1. When `replay`, `eval`, `reader`, or `orchestrator` cuts a release tag, its `release.yml` can dispatch `upstream-release` to `dsh-agent-rsi.github.io` (when `DOCS_SYNC_TOKEN` is configured).
2. A daily scheduled workflow (`sync-docs.yml`) also checks npm and GitHub for new releases as a fallback.
3. `scripts/sync-ecosystem.mjs` updates `data/ecosystem.json`, captures verbatim `--help` outputs, refreshes `examples/offline-rsi-demo` and its HTML reports, verifies the VitePress build and links, and commits + deploys to GitHub Pages **only when semantic data changes** (never empty timestamp-only commits).

## dsh-agent-rsi/replay (`0.4.0`)

### [0.4.0] - 2026-12-24

#### Added
- Graded diagnostic trace projection (`diagnostics.mjs`) for `dsh-replay inspect` via `--detail summary|diagnostic|detailed` (preserving default `summary` compatibility).
- Mandatory secret redaction across env secrets, Bearer/Authorization headers, common API token prefixes, PEM blocks, and sensitive JSON keys (hidden reasoning/thinking streams remain stripped at every detail level).
- UTF-8 codepoint-safe payload truncation with content-addressed blob persistence (`--max-payload-bytes`, `--blob-dir`) and composable trace slicing (`--step`, `--step-from`, `--step-to`, `--tools`, `--failed-only`, `--subagent`).
- `record` telemetry (`model`, `provider`, `usage`, `steps`, `modelCalls`, `toolCalls`, `toolErrors`) and `--provider` / `--model` / `--reasoning-effort` overrides on `record`.

#### Changed
- Updated CI and release workflow tested DeepSeek Harness toolchain to `0.3.0-rc.5`.
- Aligned `README.md` and `README.zh-CN.md` positioning with AI-first experimental infrastructure.

#### Fixed
- Preserved `agent-default-model` `provider` when partial `--model` / `--reasoning-effort` overrides are passed to `record` (`cli.mjs`, `plugin.mjs`), avoiding provider-missing Cordis patch failures.


### [0.2.1] - 2026-12-23

#### Added
- First-class `--project <name>` support (`projects.mjs`) with isolated per-project stores (`<projectsDir>/<project>/stores/<repo-hash>`), default branch checkouts (`<projectsDir>/<project>/branches/`), and concurrency-safe atomic per-session recording indices (`<projectsDir>/<project>/records/<safe-id>.json`, `mode: 0o600`), configurable via absolute `DSH_REPLAY_PROJECTS_DIR` (default `$DSH_HOME/replay-projects`).
- Optional `--task <ID>` label on `record` and `list` (confined to `record`/`list` so it never collides with `eval`'s spec-derived `task`), plus strict lowercase 32-char Windows-safe project ID validation and `outside(root, projectDir)` worktree protection.
- New read-only `dsh-replay list [--project <NAME> [--task <ID>]]` JSON v1 action reporting projects, sorted recording summaries (excluding `finalText`), and bounded `corruptFiles` reasons (`invalid_json` | `invalid_record` | `id_mismatch`).
- Verified project membership checks on consuming actions (`inspect`, `replay`, `fork`, `run`, `compare`) matching both root and recorded `subagentCheckpoints`/`missingCheckpoints` session IDs strictly in `cli.mjs` (keeping `plugin.mjs` project-unaware), plus a helpful missing-snapshot hint when `--project`/`--store` is omitted.

#### Fixed
- Replaced `git clone --branch <s-64hex-seq>` in `restore()` with `git init` + `git fetch` (via `file://` URL) + `git checkout -B replay FETCH_HEAD` (removing `FETCH_HEAD` afterward) and persisted `core.longpaths=true` in newly created bare snapshot stores and restored checkouts. Eliminates ~85 characters of Git ref/lockfile path overhead (`refs/remotes/origin/s-<64hex>-<seq>.lock`) to prevent Windows `update_ref failed` errors on deep output/archive directories.


### [0.2.0] - 2026-12-22

#### Added
- Multi-agent full-tree accounting (`subagents`, `tree`) and execution DAG skeleton (`graph: { rootId, nodes, edges }` with optional `startTree`/`endTree` Git tree SHAs and conservative non-ancestor `concurrentWriters`), keeping top-level `steps`, `modelCalls`, `toolCalls`, `toolErrors`, `usage`, and `scope: "root_agent"` strictly backwards-compatible with JSON v1.
- Separate `provider` (live activation provider name) and `mode` (catalog mode) fields on `subagents.items`, with strict `null` usage propagation (`accountingComplete: false` on missing logs, retries, or unprojected external children).
- `--max-tree-steps N` (`maxTreeSteps` on `run`, `compare`, and per-arm `variants[]`) enforcing a combined root + in-process local subagent step budget via synchronous slot reservation in `agent/pre-step` (recording `limitScope: "tree"` when triggered).
- Offline `inspect --tree` (and auto-attach when non-inherited root events contain `subagent/catalog`), respecting `--event N` and skipping fork-inherited prefixes on both root and descendants.
- `comparison.deltas[].treeDelta` (including `subagentCountDelta` and 5-field `usageDelta`) when either arm carries `tree` metrics.
- Isolated subagent turn-start replay: `record` captures subagent `step/start, step 1` snapshots separately under `subagentCheckpoints`, and `run`/`compare` accept preset-free subagent session IDs at turn-start boundaries (re-admitting initial `agent-message` delegation input and reporting `validity: "isolated_subagent_start"`, `sourceOrigin: "subagent"`, `sourceParent`, and `sourceDepth`).
- Fail-closed lightweight subagent workspace write attribution: `subagents.items[]` now includes `writeActivity` (`"read_only" | "structured" | "opaque" | "unknown"`), `workspaceAttribution` (`"none" | "exact" | "path_filtered" | "ambiguous" | "unknown"`), optional `touchedPaths` / `opaqueTools`, and optional `workspaceDiff` (computed only when attribution is `"exact"` or `"path_filtered"` via literal Git pathspecs), factoring in overlapping root-window and lineage (ancestor and descendant) writes.

#### Changed
- Narrowed `concurrentWriters` to flag only overlapping non-ancestor potential writers (read-only peers and provably disjoint structured-write peers are cleared, while opaque/shell/unknown tools, `~/` paths, `workspace-root/change`, catalog-only peers with unknown timing, missing logs, and overlapping paths fail closed). Downstream consumers reading `subagents.concurrentWriters` (including `eval`'s `arms[].resources.subagents.concurrentWriters`) will now see `false` where read-only or disjoint structured-write children previously triggered a false positive.

#### Fixed
- Aligned `run`/`compare` completion waiting with `dsh headless` (`agent.whenIdle()` + `subagents?.waitForTreeWork(agent)`) so asynchronous subagents settle before the branch exits, and drained descendants safely in `finally`.
- Released reserved `agent/pre-step` budget slots when downstream middleware throws, aligned child stop-reason handling with DSH `SubagentStopReasonMap`, and preserved genuine root terminal outcomes when a tree cap fires only on a child.
- Included `tree.mjs` in `package.json` `files` so packed npm tarballs and `dsh plugin add` installs work standalone.
- Hardened Windows `.cmd`/`.bat` shim parsing and backslash-before-percent (`\%`) quoting in `cli.mjs`.
- Isolated temporary Git test repositories from global `commit.gpgSign=true` and switched Windows symlink test to a sibling directory junction in `selection.test.mjs`.

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/replay/blob/main/CHANGELOG.md)

## dsh-agent-rsi/eval (`0.4.0`)

### [0.4.0] - 2026-12-24

#### Added
- Multi-batch run coalescing in `aggregate` (`merge_task_batches: true`), disambiguating per-batch arms across repeated evaluations while preserving strict `resultId` uniqueness.
- Per-task evidence index on `groups[group].perTask[]`, exposing `failedEvaluators` and per-run `runs[]` records (`resultId`, `repeat`, `status`, `score`, `failedEvaluators`).
- Four-bucket, three-state cost accounting and `judgeResources` aggregation (`cost.mjs`), supporting `pricing`, `untracked_sources`, `observedFloorUsd`, and honest `null` totals when usage or pricing is incomplete.
- `command` evaluator execution isolation (`sandbox: "none" | "clean_env" | "bwrap"`, `allow_network`, and controller `DSH_EVAL_COMMAND_SANDBOX` override).

#### Changed
- Aligned `README.md` and `README.zh-CN.md` positioning with AI-first RSI infrastructure.


### [0.3.0] - 2026-12-23

#### Added
- Paired `regression` summary on every `aggregate` comparison (`pairedTasks`, `excludedTasks`, `unpairedBaselineTasks`, `unpairedTreatmentTasks`, `completePairs`, `baselinePassCount`, `strictBaselinePassCount`, `regressedCount`, `nonPassFromPassCount`, `fixedCount`, `regressionRate`, `strictRegressionRate`, `regressedTaskIds`, `nonPassFromPassTaskIds`, `fixedTaskIds`).
- Optional `regression_gate` in `aggregateConfig` (`max_rate`, `max_strict_rate`, `max_count`, `max_non_pass_from_pass`, `require_complete_pairs`, `required`) and integrity fields in `reliability_gates` (`min_strict_pass_rate`, `max_errors`, `max_inconclusive_rate`); omitting them preserves existing `configHash` values.

#### Fixed
- Prevented configured `aggregate` gates (e.g., `reliability_gates` checking decisive `passRate`) from masking treatment/A-A evaluation `error` runs as `pass`: unless a required `reliability_gate` explicitly permits the observed error count via `max_errors`, any `error` run now produces `status: "error"`.


### [0.2.1] - 2026-12-23

#### Added
- Stateless `project` label validation and pass-through in `evaluate` and `compare` (reducing matching labels to one task-level `project` and rejecting conflicting labels).
- Fail-closed cross-project isolation guard in `aggregate` across all four input shapes (single compare, array, `{ tasks }`, `{ runs }`): rejects mixed or partially tagged projects by default and rejects wrapper-level `project` keys; supports opt-in `allow_mixed_projects: true` in `aggregateConfig` to emit sorted `projects[]` and `untaggedTaskCount` (preserving existing `configHash` when omitted).

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/eval/blob/main/CHANGELOG.md)

## dsh-agent-rsi/reader (`0.3.0`)

### [0.3.0] - 2026-12-23

#### Added
- Render optional paired `regression` rates/counts (including `strictRegressionRate` when it differs and escaped `regressedTaskIds`) as a conditional `Regression` column in `eval-aggregate` HTML and Markdown reports.
- Display evaluation integrity badges (`err:N`, `inc:N`) in the `Group Reliability` table when error, inconclusive, or skipped runs are present, and rebuild `lib/client.js`.


### [0.2.1] - 2026-12-23

#### Added
- Extract and display optional `project` (plus `projects[]` / `untaggedTaskCount` on mixed `eval aggregate` outputs and `task` on `replay record`) across HTML topbars, Markdown headers, and the rebuilt DSH Web/Desktop plugin (`lib/client.js`), with strict HTML and Markdown escaping.


### [0.2.0] - 2026-12-22

#### Added
- Multi-agent DAG graph views, full-tree metrics and comparison deltas, and `subagentCheckpoints` tables across HTML, Markdown, and the rebuilt DSH Web/Desktop plugin (`lib/client.js`).
- Support for `@dsh-agent-rsi/eval` multi-agent `resourceDeltas.tree` and `subagentCount` in `eval` compare reports.
- Adaptive light/dark SVG cover banners (`assets/banner-light.svg`, `assets/banner-dark.svg`) and aligned README navigation and Shields.io status badges, bundled in npm tarballs.

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/reader/blob/main/CHANGELOG.md)

## dsh-agent-rsi/orchestrator (`0.4.0`)

### [0.4.0] - 2026-12-24

#### Added
- Dual-view append-only `archiveVersion: 2` ledger (`ledger.mjs`, separating private `vault/` state from read-only `public/` projections) and formal `DESIGN.md` charter.
- Atomic programmable lab API (`init`, `register`, `eval-step`, `query`, `diff-candidates`, `serve` JSON v1 RPC, `agent-exec`, `export`) supporting multi-parent `parentIds`, A/A calibration (`--calibration`), incremental `mergePriorRuns`, and 4-tier `comparability` (`canonical_full`, `subset_paired`, `insufficient_evidence`, `incomparable`).
- Persistent, `inherit`, and `ephemeral` Git `research-workspace` lineage modes for cross-session and cross-task research accumulation.
- Four-role Linux `bwrap` sandbox (`sandbox.mjs`) with fail-closed `sandbox.requireIsolation` (`--require-isolation`, `ISOLATION_REQUIRED`) and dataset-bound non-resettable `validation` quota registry.
- Two-phase `Reserve -> Settle` budget ledger with peak-aware token/USD reservations, live between-task cap halting, `budget.overage`, `budget.guarantee` (tracking `tokenAccountingComplete` independently of pricing), and 4-bucket honest cost accounting.
- Observed runtime model consistency (`MODEL_CONSISTENCY_STATUSES`, `evaluateBatchModelConsistency`, `canonicalObservedModel`/`Provider` locking) enforced across Search, Validation, and Holdout.
- Unified v2 `verifyLedgerHoldout` enforcing `requireIsolation`, automatic `sessionHoldoutFreeze`, model consistency, and vault-only cost settlement.
- Search-only `searchTaskSummaries` in Mode A `proposer-input.json`.

#### Changed
- Aligned bilingual `README` and `PROTOCOL` documentation with AI-first Mode A / Mode B architecture and corrected `verify --holdout` CLI flag documentation.

#### Fixed
- Failed closed with `ISOLATION_REQUIRED` for non-`bwrap` backends when `sandbox.requireIsolation=true` (covering unimplemented `container` image wrappers and `init --resume`) and rejected unsupported `container` execution under `useSandbox=true`.
- Propagated locked `canonicalObservedModel`/`Provider` into `evaluateBatchModelConsistency`, excluded `incomparable` experiments from `mergePriorRuns`, and rejected `validation` on `crossArmModelDrift` (matching Holdout).
- Moved `aggregate` calls inside the inner `try/catch` and reused shared arm/judge cost-settlement helpers so `aggregate` failures and outer fallback catches settle full USD, buckets, peaks, and overage metadata.
- Refreshed live `vault/ledger.json` settled and active-reservation totals between tasks to avoid stale baselines across concurrent host `eval-step` processes.
- Made `v0.4` tests hermetic for standalone CI and `prepublishOnly`.


### [0.3.2] - 2026-12-23

#### Fixed
- Rejected mixing `at` and `turn` checkpoint styles on the same `(project, store, sessionId)` across search `tasks`, `validation.tasks`, and `holdout.tasks` (including standalone `verify` via `state.reservedTasks`), closing the `turn: 1` vs `at: 6` cross-split alias gap with zero extra subprocess overhead (`config.mjs`).
- Added per-task pre- and post-Replay `checkHarnessSnapshot` verification for both baseline and candidate inside `runTaskEvaluation` (covering canary, full L2, validation, and holdout), halting immediately with `harness_tampered` if a snapshot is modified between tasks (`loop.mjs`).
- Stripped archive-internal `internalError` from `run` and `status` CLI JSON responses by default so direct CLI callers cannot observe private validation `sessionId`s, exposing it only with explicit `--include-internal-errors` / `--debug` (`includeInternalErrors: true`) (`cli.mjs`).


### [0.3.1] - 2026-12-23

#### Fixed
- Added `holdoutHash` (`computeHoldoutHash`) covering holdout tasks/checkpoints, eval spec & dependency file hashes, aggregate/admission config, repeats, and candidate/seed `manifestHash`. On `--resume`, cached `state.holdout` results are reused only when `holdoutHash` matches and status is neither `error` nor `unverified`; when holdout changes with insufficient remaining `replayCalls` budget, `state.holdout` is overwritten with `status: "unverified"` (`holdout_unverified` event) instead of keeping a stale `admitted` verdict (`harness.mjs`, `loop.mjs`).
- Separated persistent `state.evalFreeze` (search/validation specs only, allowing operators to swap holdout specs legitimately before `--resume`) from an in-memory session holdout freeze so mid-run holdout tampering by a proposer still halts immediately with `eval_tampered`.
- Added `verifyHarnessSnapshot(candidate)` enforcing `manifest.json`, inline `.md` content, file-level `sha256` (with path-traversal checks), `filesHash`, and `manifestHash` before parent inheritance, before Replay execution, on `--resume`, after preflight, and during `validation`/`holdout` verification. Removed the silent fallback in `resolveExecVariant`; tampering logs `harness_snapshot_violation` and fails closed with `HARNESS_SNAPSHOT_TAMPERED` (`status: "error"`, `stopReason: "harness_tampered"`).
- Sanitized operational exceptions thrown during the `validation` stage so raw `err.message` (which may contain private validation `sessionId`s) is preserved only in archive-internal `candidate.internalError`, while `candidate.reason` and `proposer-input.json` always expose `"Validation infrastructure error."` (with defense-in-depth masking in `summarizeCandidatesForProposer`).
- Enforced cross-split task identity isolation (`(project, store, sessionId, at|turn)`) across search `tasks`, `validation.tasks`, and `holdout.tasks` so renaming a task ID cannot leak the same session checkpoint across splits (`config.mjs`).

#### Added
- Documented a recommended strict autonomous RSI configuration template in `PROTOCOL.md` and `PROTOCOL.zh-CN.md`.

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/orchestrator/blob/main/CHANGELOG.md)
