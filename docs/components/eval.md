# Eval (`@dsh-agent-rsi/eval`)

[Repository](https://github.com/dsh-agent-rsi/eval) · [JSON Protocol v1](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md) · [CHANGELOG](https://github.com/dsh-agent-rsi/eval/blob/main/CHANGELOG.md)

`dsh-eval` (alias `dsh-rsi-eval`) is the **objective experimental feedback and independent verification tool** for AI agents. It evaluates single `dsh-replay run` outputs, compares `dsh-replay compare` arms with admission and Pareto checks, and aggregates repeated multi-task experiments — distinguishing quality gains, cost changes, regressions, sampling noise, and insufficient evidence to guard against reward hacking (see [Design Philosophy](/introduction/design-philosophy)).

## CLI Actions

```bash
dsh-eval validate  --spec evaluation.yaml
dsh-eval evaluate  --result replay-run.json --spec evaluation.yaml
dsh-eval compare   --result comparison.json --spec evaluation.yaml
dsh-eval aggregate --result all-tasks.eval.json [--config aggregate.yaml]
dsh-eval --json    # reads one UTF-8 JSON request from stdin
```

Passing `--result -` reads JSON directly from stdin, so you can pipe from `dsh-replay compare`:

```bash
dsh-replay compare --id "$ID" --event "$CUT" --name concise --inject "Be concise." --repeats 3 \
  | dsh-eval compare --result - --spec evaluation.yaml \
  | dsh-eval aggregate --result - --config aggregate.yaml
```

## Evaluators (Spec v1)

Specs are YAML or JSON (`version: 1`, unknown keys rejected). Each evaluator has a unique `id`, `type`, optional `required` (default `false`), `description`, and `run_if_status`.

| Type | Deterministic? | Key options |
| --- | --- | --- |
| `metric` | Yes | `field` (dot-path, no prototype keys), `min`/`max`/`gt`/`lt`, `equals`/`not_equals`/`in`, `contains`/`matches`. Missing/`null` numerics return `inconclusive`. |
| `diff` | Yes | `forbidden_paths`, `allowed_paths`, `required_paths`, `max_files`, `require_changes`. Consumes `workspaceDiff` or computes an isolated Git diff (including committed edits). |
| `command` | Yes | `command` (string or string array), `expected_exit_code`, `timeout_ms`, `cwd` (`spec_dir` or relative), `isolate: true`, `overlay: [{ from, to }]` for tamper-proof hidden tests, `stdout_contains`/`stdout_matches`. |
| `external` | Custom | Runs any executable with JSON on stdin/stdout (`specDir` cwd). Supports `scope: "single"` (with optional `min_score`) and blind `scope: "pairwise"` (`candidateA`/`candidateB`, optional `swap_order: true`, `expose_fields`, `expose_evaluator_explain: false` by default). |

## Statistical Aggregation (`aggregate`)

`dsh-eval aggregate` accepts:
1. A single `eval compare` JSON object
2. An array of `eval compare` objects (each entry must have a unique non-empty `task`/`taskId`)
3. `{ tasks: [...], baseline? }`
4. `{ runs: [...], baseline? }`

Key invariants enforced automatically:
- **Admission integrity**: Treatment arms from `compare` inputs use `admissionVerdict` (single-arm + required pairwise checks).
- **Anti-duplication**: Duplicate non-empty `resultId` values across arms/runs and missing/duplicate `taskId` values in multi-task inputs are rejected.
- **Exact one-sided McNemar**: Runs on task-level paired outcomes (`BigInt` binomial sum for `b + c <= 1022`). Marks `underpowered: true` when discordant tasks are too few for `alpha`.
- **Noise gates**: Compare paired tasks shared by baseline and treatment using `mad`, `sd`, or `se`, with a zero-variance `min_delta` floor.
- **Reliability & integrity gates (`v0.3.0+`)**: Check `min_pass_rate`, `min_strict_pass_rate`, `min_wilson_low`, `max_errors`, `max_inconclusive_rate`, `require_no_flaky`, and `min_repeats`. Any `binary.error > 0` unconditionally forces `error` status so operational failures never masquerade as passes.
- **Paired regression gate (`v0.3.0+`)**: Reports task-level paired `regression` (`regressedCount`, `regressedTaskIds`, `rate`, `strictRegressionRate`) and enforces optional `regression_gate` bounds (`max_rate`, `max_strict_rate`, `max_count`, `max_strict_count`).
- **Project scoping (`v0.2.1+`)**: Propagates `project` labels across `evaluate`, `compare`, and `aggregate`, and rejects mixed or partially tagged projects unless `allow_mixed_projects: true` is configured.
- **Multi-agent resources (`v0.2.0+`)**: `evaluate` and `compare` pass through `resources.tree.*` and `resources.subagents.*` summaries (`count`, `activations`, `maxDepth`, `failed`, `accountingComplete`, `concurrentWriters`) and emit `resourceDeltas.tree` / `resourceDeltas.subagentCount`. `aggregate` and `noise_gates` support `resources.tree.*`, `resources.tree.usage.*`, and `resources.subagents.*`, keeping `null` strictly `inconclusive`.
- **Multi-batch coalescing & per-task evidence index (`v0.4.0+`)**: `aggregate` supports `merge_task_batches: true` to coalesce repeated same-task `eval compare` batches while enforcing unique `resultId`s; `groups[group].perTask[]` exposes `failedEvaluators` and per-run `runs[]` records.
- **Four-bucket cost ledger & `judgeResources` (`v0.4.0+`)**: `cost.mjs` tracks costs across four buckets (`researchAgent`, `subjectCandidate`, `baseline`, `evaluatorJudge`) with `pricing`, `untracked_sources`, `observedFloorUsd`, and honest `null` totals when incomplete.
- **Command evaluator sandboxing (`v0.4.0+`)**: `command` evaluators support `sandbox: "none" | "clean_env" | "bwrap"`, `allow_network`, and controller override `DSH_EVAL_COMMAND_SANDBOX`.
- **Automation-friendly error exit code (`v0.4.1+`)**: pass `--fail-on-error` (or JSON `"failOnError": true`) on `evaluate`, `compare`, or `aggregate` to exit with code `2` when an evaluation error status occurs (including multi-group `aggregate` baseline errors), while still emitting full JSON on stdout (`0` by default and on `pass`/`fail`/`inconclusive`; `1` on CLI/schema errors).

See the full schema in [`eval/PROTOCOL.md`](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md).
