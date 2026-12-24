# CLI & Protocol Reference

For exact machine schemas, always treat the component `PROTOCOL.md` files as the single source of truth.

## Canonical Specs

<!-- BEGIN:AUTO:CANONICAL_SPECS -->
| Component | Version / Source | CLI Binaries | Protocol |
| --- | --- | --- | --- |
| `@dsh-agent-rsi/replay` | `@dsh-agent-rsi/replay@0.4.0` | `dsh-replay`, `dsh-rsi-replay` | [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md) · [中文](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.zh-CN.md) |
| `@dsh-agent-rsi/eval` | `@dsh-agent-rsi/eval@0.4.1` | `dsh-eval`, `dsh-rsi-eval` | [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md) · [中文](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.zh-CN.md) |
| `@dsh-agent-rsi/reader` | `@dsh-agent-rsi/reader@0.3.0` | `dsh-reader`, `dsh-rsi-reader` | [README.md](https://github.com/dsh-agent-rsi/reader/blob/main/README.md) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md) |
| `@dsh-agent-rsi/orchestrator` | `@dsh-agent-rsi/orchestrator@0.4.1` | `dsh-orchestrator`, `dsh-rsi-orchestrator` | [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md) · [中文](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.zh-CN.md) |
<!-- END:AUTO:CANONICAL_SPECS -->

## Compatibility Matrix

<!-- BEGIN:AUTO:COMPAT_MATRIX -->
| Requirement | Replay `0.4.0` | Eval `0.4.1` | Reader `0.3.0` | Orchestrator `0.4.1` |
| --- | --- | --- | --- | --- |
| Node.js | `>= 22` | `>= 22` | `>= 22` | `>= 22` |
| Git | Required | Only if no `workspaceDiff` | Not required | Via `replay` / `eval` |
| DeepSeek Harness (`dsh`) | `0.3.x` (`0.3.0-rc.5`) for live runs | Not required | Optional (Web/Desktop plugin) | Via `replay` for live runs |
| OS | Linux, macOS, Windows | Linux, macOS, Windows | Linux, macOS, Windows | Linux, macOS, Windows |
| Runtime dependencies | Zero | `yaml` (`^2.8.0`) | Zero | `yaml` (`^2.8.0`) |
| JSON Schema version | `schemaVersion: 1` | `schemaVersion: 1` | Reads v1 replay & eval | `schemaVersion: 1` |
<!-- END:AUTO:COMPAT_MATRIX -->

## Auto-Synced CLI `--help` Output

Captured verbatim from the currently pinned package versions during `npm run sync:upstream`.

<!-- BEGIN:AUTO:CLI_HELP -->
### `dsh-replay --help` (`0.4.0`)

```text
dsh-replay (dsh-rsi-replay) 0.4.0
  record (<PROMPT> | --prompt TEXT) [--project NAME] [--task ID] [--store DIR] [--account] [--permission-mode MODE] [--approval-policy ask|never] [--provider P] [--model M] [--reasoning-effort E]
  recorder --out PATCH.yml [--store DIR] [--account]
  list [--project NAME [--task ID]]
  inspect --id ID [--project NAME] [--event N] [--store DIR] [--text] [--tree] [--detail summary|diagnostic|detailed]
          [--subagent SUB_ID] [--step N | [--step-from N] [--step-to N]] [--tools T1,T2] [--failed-only] [--max-payload-bytes N] [--blob-dir DIR]
  replay --id ID [--project NAME] (--turn N | --event N) [--count N] [--store DIR] [--text] [--detail summary|diagnostic|detailed]
         [--subagent SUB_ID] [--step N | [--step-from N] [--step-to N]] [--tools T1,T2] [--failed-only] [--max-payload-bytes N] [--blob-dir DIR]
  fork --id ID [--project NAME] (--turn N | --event N) [--store DIR] [--out NEW_DIR]
  run --id ID [--project NAME] (--turn N | --event N) [--store DIR] [--out NEW_DIR] [--max-steps N] [--max-tree-steps N] [--account]
      [--inject TEXT | --prompt TEXT] [--system TEXT] [--provider P] [--model M] [--reasoning-effort E] [--patch FILE]
  compare --id ID [--project NAME] (--turn N | --event N) [--store DIR] [--out NEW_DIR] [--max-steps N] [--max-tree-steps N] [--account] [--repeats N]
      (--variants FILE | [--name LABEL] [--inject TEXT | --prompt TEXT] [--system TEXT] [--provider P] [--model M] [--reasoning-effort E] [--patch FILE])
  --json    Read one request from stdin. See PROTOCOL.md.
  --version Print version.
Store defaults to DSH_REPLAY_STORE or $DSH_HOME/replay-stores/<repo-hash> (or <projectsDir>/<project>/stores/<repo-hash> when --project is set).
Branch --out defaults to a fresh directory under $DSH_HOME/replay-branches/ (or <projectsDir>/<project>/branches/ when --project is set).
Projects root defaults to DSH_REPLAY_PROJECTS_DIR or $DSH_HOME/replay-projects.
Only record, run and compare invoke a model and may execute real tools. Default count and max-steps are 1.
```

### `dsh-eval --help` (`0.4.1`)

```text
dsh-eval (dsh-rsi-eval) 0.4.1
  evaluate --result (<FILE> | -) --spec <FILE> [--fail-on-error]
  compare --result (<FILE> | -) --spec <FILE> [--fail-on-error]
  aggregate --result (<FILE> | -) [--config <FILE>] [--fail-on-error]
  validate --spec <FILE>
  --fail-on-error Exit with code 2 when evaluation output contains error status (stdout JSON is still emitted).
  --json    Read one request from stdin. See PROTOCOL.md.
  --version Print version.
Default evaluators (metric, diff, command) are deterministic and require no model SDK.
Use external evaluators for trajectory, LLM-as-judge, or pairwise checks.
```

### `dsh-reader --help` (`0.3.0`)

```text
dsh-reader (dsh-rsi-reader) 0.3.0
Read-only viewer and report generator for DeepSeek Harness replay JSON artifacts.

Usage:
  dsh-reader [FILE] [--format html|md] [--out PATH] [--force] [--title TEXT]
  dsh-reader --help
  dsh-reader --version

Examples:
  dsh-replay compare --id "$ID" --event "$CUT" --name concise --inject "Be concise." | dsh-reader --out compare.html
  dsh-reader trace.replay.json --out trace.md
  dsh-replay inspect --id "$ID" --text | dsh-reader --format md

Format resolution:
  1. Explicit --format (html | md | markdown)
  2. Inferred from --out extension (.md / .markdown -> md)
  3. Default: html

Output safety:
  Refuses to overwrite the input file (even with --force).
  Refuses to overwrite an existing --out file unless --force / -f is passed.
```

### `dsh-orchestrator --help` (`0.4.1`)

```text
dsh-orchestrator (dsh-rsi-orchestrator) 0.4.1
  validate --config <FILE>
  discover (--id <SESSION_ID> [--project <NAME>] | --record <RECORD.json> | --project <NAME>) [--store <DIR>] [--strategy auto|before_delegation|task_start|before_failure|last_end] [--replay-bin <BIN>] [--replay-timeout-ms N]
  run --config <FILE> --archive <DIR> [--resume] [--include-internal-errors] [--replay-bin <BIN>] [--eval-bin <BIN>] [--reader-bin <BIN>] [--replay-timeout-ms N] [--eval-timeout-ms N]
  init --config <FILE> --archive <DIR> [--resume] [--workspace-mode persistent|ephemeral|inherit] [--workspace-dir <DIR>] [--inherit-from <DIR>] [--sandbox-mode auto|bwrap|container|unsafe_local] [--require-isolation] [--quota-registry <FILE>] [--reset-project-validation-quota]
  register [--archive <DIR>] --name <ID> [--parent <ID> | --parents <ID1,ID2>] [--hypothesis <TEXT>] [--system <TEXT>] [--prompt <TEXT> | --inject <TEXT>] [--patch <FILE>]
  eval-step [--archive <DIR>] --candidate <ID> [--baseline <ID>] [--split search|validation] [--tasks <T1,T2>] [--repeats N] [--no-merge-prior] [--calibration]
  query [--archive <DIR>] [--view overview|candidates|experiments|runs|tasks_matrix|budget] [--candidates <C1,C2>] [--tasks <T1,T2>] [--context-hash <HASH>] [--comparability canonical_full|subset_paired|insufficient_evidence|incomparable] [--status <STATUS>] [--split search|validation]
  diff-candidates [--archive <DIR>] --candidate-a <ID> --candidate-b <ID> [--context-hash <HASH>]
  export --archive <DIR> --out <DIR> [--candidate <ID>]
  serve --archive <DIR> (--stdio | [--socket <PATH>]) [--replay-bin <BIN>] [--eval-bin <BIN>] [--reader-bin <BIN>] [--replay-timeout-ms N] [--eval-timeout-ms N]
  agent-exec --archive <DIR> --command <CMD> [--timeout-ms N] [--sandbox-mode auto|bwrap|container|unsafe_local] [--replay-bin <BIN>] [--eval-bin <BIN>] [--reader-bin <BIN>]
  verify --archive <DIR> --holdout <FILE> [--candidate <ID>] [--out <FILE>] [--replay-bin <BIN>] [--eval-bin <BIN>] [--replay-timeout-ms N] [--eval-timeout-ms N]
  status --archive <DIR> [--include-internal-errors]
  report --archive <DIR> [--out <FILE>]
  --json     Read one UTF-8 JSON request from stdin. See PROTOCOL.md.
  --version  Print version.
  --help     Print help.
```
<!-- END:AUTO:CLI_HELP -->

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `EALLOWGIT` when installing `reader` | npm 12+ disables Git deps by default | Pass `--allow-git=all` (or set `npm_config_allow_git=all`) |
| `Missing snapshot` on `fork` / `run` / `compare` | Event lacks `hasSnapshot: true`, or wrong `--store` / `$DSH_HOME` | Run `dsh-replay inspect --id "$ID"` and pick an event with `hasSnapshot: true` using the same `$DSH_HOME` |
| `aggregate` rejects duplicate `resultId` or missing `task` | Multi-task input lacks unique `task`/`taskId`, or shares arm `id` values | Stamp unique non-empty `task` strings on every compare entry and ensure each arm has a distinct `id` |
| `mcnemar.underpowered: true` | Fewer than 5 discordant tasks for `alpha = 0.05` | Expected on small demos; collect more paired tasks before claiming significance |
| `dsh-reader` refuses to write `--out` | Target file exists without `--force`, or `--out` resolves to the input file | Choose a new output path or add `--force` (never overwrite input) |
| `metric` evaluator returns `inconclusive` | Field is missing or `null` (never coerced to `0`) | Confirm the field path exists and is populated in the replay output |
