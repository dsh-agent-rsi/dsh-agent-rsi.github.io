# Eval (`@dsh-agent-rsi/eval`)

[Repository](https://github.com/dsh-agent-rsi/eval) · [JSON Protocol v1](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md) · [CHANGELOG](https://github.com/dsh-agent-rsi/eval/blob/main/CHANGELOG.md)

`dsh-eval` (alias `dsh-rsi-eval`) evaluates single `dsh-replay run` results, compares `dsh-replay compare` arms with admission and Pareto logic, and aggregates repeated multi-task experiments with rigorous statistics.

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
- **Reliability gates**: Check `min_pass_rate`, `min_wilson_low`, `require_no_flaky`, and `min_repeats`.
- **Multi-agent resources (`v0.2.0+`)**: `evaluate` and `compare` pass through `resources.tree.*` and `resources.subagents.*` summaries (`count`, `activations`, `maxDepth`, `failed`, `accountingComplete`, `concurrentWriters`) and emit `resourceDeltas.tree` / `resourceDeltas.subagentCount`. `aggregate` and `noise_gates` support `resources.tree.*`, `resources.tree.usage.*`, and `resources.subagents.*`, keeping `null` strictly `inconclusive`.

See the full schema in [`eval/PROTOCOL.md`](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md).
