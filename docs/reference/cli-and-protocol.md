# CLI & Protocol Reference

For exact machine schemas, always treat the component `PROTOCOL.md` files as the single source of truth.

## Canonical Specs

| Component | Version / Source | CLI Binaries | Protocol |
| --- | --- | --- | --- |
| `@dsh-agent-rsi/replay` | `0.1.5` (npm) | `dsh-replay`, `dsh-rsi-replay` | [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md) · [中文](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.zh-CN.md) |
| `@dsh-agent-rsi/eval` | `0.1.0` (npm) | `dsh-eval`, `dsh-rsi-eval` | [PROTOCOL.md (EN)](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md) · [中文](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.zh-CN.md) |
| `@dsh-agent-rsi/reader` | `git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95` *(npm pending)* | `dsh-reader`, `dsh-rsi-reader` | [README.md](https://github.com/dsh-agent-rsi/reader/blob/main/README.md) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md) |

## Compatibility Matrix

| Requirement | Replay `0.1.5` | Eval `0.1.0` | Reader (`18bce68`) |
| --- | --- | --- | --- |
| Node.js | `>= 22` | `>= 22` | `>= 22` |
| Git | Required | Only if no `workspaceDiff` | Not required |
| DeepSeek Harness (`dsh`) | `0.3.x` (`0.3.0-rc.4`) for live runs | Not required | Optional (Web/Desktop plugin) |
| OS | Linux, macOS, Windows | Linux, macOS, Windows | Linux, macOS, Windows |
| Runtime dependencies | Zero | `yaml` (`^2.8.0`) | Zero |
| JSON Schema version | `schemaVersion: 1` | `schemaVersion: 1` | Reads v1 replay & eval |

## Quick CLI Reference

```bash
# Replay
dsh-replay record (<PROMPT> | --prompt TEXT) [--store DIR] [--account] [--permission-mode MODE] [--approval-policy ask|never]
dsh-replay recorder --out PATCH.yml [--store DIR] [--account]
dsh-replay inspect --id ID [--event N] [--store DIR] [--text]
dsh-replay replay --id ID (--turn N | --event N) [--count N] [--store DIR] [--text]
dsh-replay fork --id ID (--turn N | --event N) [--store DIR] [--out NEW_DIR]
dsh-replay run --id ID (--turn N | --event N) [--store DIR] [--out NEW_DIR] [--max-steps N] [--account] \
  [--inject TEXT | --prompt TEXT] [--system TEXT] [--provider P] [--model M] [--reasoning-effort E] [--patch FILE]
dsh-replay compare --id ID (--turn N | --event N) [--store DIR] [--out NEW_DIR] [--max-steps N] [--account] [--repeats N] \
  (--variants FILE | [--name LABEL] [--inject TEXT | --prompt TEXT] [--system TEXT] [--provider P] [--model M] [--reasoning-effort E] [--patch FILE])
dsh-replay --json

# Eval
dsh-eval validate --spec <FILE>
dsh-eval evaluate --result (<FILE> | -) --spec <FILE>
dsh-eval compare --result (<FILE> | -) --spec <FILE>
dsh-eval aggregate --result (<FILE> | -) [--config <FILE>]
dsh-eval --json

# Reader
dsh-reader [FILE] [--format html|md] [--out PATH] [--force] [--title TEXT]
```

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `EALLOWGIT` when installing `reader` | npm 12+ disables Git deps by default | Pass `--allow-git=all` (or set `npm_config_allow_git=all`) |
| `Missing snapshot` on `fork` / `run` / `compare` | Event lacks `hasSnapshot: true`, or wrong `--store` / `$DSH_HOME` | Run `dsh-replay inspect --id "$ID"` and pick an event with `hasSnapshot: true` using the same `$DSH_HOME` |
| `aggregate` rejects duplicate `resultId` or missing `task` | Multi-task input lacks unique `task`/`taskId`, or shares arm `id` values | Stamp unique non-empty `task` strings on every compare entry and ensure each arm has a distinct `id` |
| `mcnemar.underpowered: true` | Fewer than 5 discordant tasks for `alpha = 0.05` | Expected on small demos; collect more paired tasks before claiming significance |
| `dsh-reader` refuses to write `--out` | Target file exists without `--force`, or `--out` resolves to the input file | Choose a new output path or add `--force` (never overwrite input) |
| `metric` evaluator returns `inconclusive` | Field is missing or `null` (never coerced to `0`) | Confirm the field path exists and is populated in the replay output |
