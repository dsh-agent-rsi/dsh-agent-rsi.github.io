# CLI 与协议参考

精确的机器接口规范请始终以各仓库内的 `PROTOCOL.md` / `PROTOCOL.zh-CN.md` 为唯一权威来源。

## 权威规范入口

<!-- BEGIN:AUTO:CANONICAL_SPECS -->
| 组件 | 版本 / 来源 | CLI 命令 | 协议文档 |
| --- | --- | --- | --- |
| `@dsh-agent-rsi/replay` | `@dsh-agent-rsi/replay@0.4.0` | `dsh-replay`、`dsh-rsi-replay` | [中文协议](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.zh-CN.md) · [EN](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md) |
| `@dsh-agent-rsi/eval` | `@dsh-agent-rsi/eval@0.4.1` | `dsh-eval`、`dsh-rsi-eval` | [中文协议](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.zh-CN.md) · [EN](https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md) |
| `@dsh-agent-rsi/reader` | `@dsh-agent-rsi/reader@0.3.0` | `dsh-reader`、`dsh-rsi-reader` | [README](https://github.com/dsh-agent-rsi/reader/blob/main/README.zh-CN.md) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md) |
| `@dsh-agent-rsi/orchestrator` | `@dsh-agent-rsi/orchestrator@0.4.1` | `dsh-orchestrator`、`dsh-rsi-orchestrator` | [中文协议](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.zh-CN.md) · [EN](https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md) |
<!-- END:AUTO:CANONICAL_SPECS -->

## 兼容性矩阵

<!-- BEGIN:AUTO:COMPAT_MATRIX -->
| 项目 | Replay `0.4.0` | Eval `0.4.1` | Reader `0.3.0` | Orchestrator `0.4.1` |
| --- | --- | --- | --- | --- |
| Node.js | `>= 22` | `>= 22` | `>= 22` | `>= 22` |
| Git | 必需 | 仅缺 `workspaceDiff` 时需要 | 不需要 | 经由 `replay` / `eval` |
| DeepSeek Harness (`dsh`) | 在线运行需 `0.3.x`（`0.3.0-rc.5`） | 不需要 | 可选（Web/Desktop 插件） | 在线运行经由 `replay` |
| 操作系统 | Linux / macOS / Windows | Linux / macOS / Windows | Linux / macOS / Windows | Linux / macOS / Windows |
| 运行时依赖 | 零 | `yaml`（`^2.8.0`） | 零 | `yaml`（`^2.8.0`） |
| JSON 协议版本 | `schemaVersion: 1` | `schemaVersion: 1` | 兼容 v1 Replay 与 Eval | `schemaVersion: 1` |
<!-- END:AUTO:COMPAT_MATRIX -->

## 自动同步的 CLI `--help` 输出

由 `npm run sync:upstream` 直接从当前固定版本抓取生成。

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

## 常见问题排查

| 现象 | 原因 | 解决方法 |
| --- | --- | --- |
| 安装 `reader` 报 `EALLOWGIT` | npm 12+ 默认禁用 Git 依赖拉取 | 添加 `--allow-git=all`（或环境变量 `npm_config_allow_git=all`） |
| `fork` / `run` / `compare` 报 `Missing snapshot` | 所选事件无 `hasSnapshot: true`，或 `--store` / `$DSH_HOME` 不一致 | 使用同一 `$DSH_HOME` 执行 `dsh-replay inspect --id "$ID"` 选择有效快照 |
| `aggregate` 报重复 `resultId` 或缺少 `task` | 多任务输入未填写唯一 `task`/`taskId`，或不同臂复用了同一 `id` | 为每项任务写入唯一非空 `task` 字符串，并确保每个 arm 的 `id` 唯一 |
| `mcnemar.underpowered: true` | `alpha = 0.05` 下不一致任务少于 5 个 | 小样本演示的正常提示；扩充配对任务后再判断统计显著性 |
| `dsh-reader` 拒绝写入 `--out` | 目标文件已存在但未加 `--force`，或与输入文件指向同一文件 | 更换输出路径或添加 `--force`（输入文件永不允许被覆盖） |
| `metric` 评测器返回 `inconclusive` | 字段缺失或为 `null`（绝不填 `0`） | 确认 replay 结果中该字段路径存在且非空 |
