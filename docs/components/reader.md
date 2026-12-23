# Reader (`@dsh-agent-rsi/reader`)

[Repository](https://github.com/dsh-agent-rsi/reader) · [README](https://github.com/dsh-agent-rsi/reader/blob/main/README.md) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md)

`dsh-reader` (alias `dsh-rsi-reader`) is the **shared human and AI review layer** — a zero-runtime-dependency, strictly read-only viewer that renders `dsh-agent-rsi/replay` and `dsh-agent-rsi/eval` JSON v1 artifacts into single-file HTML/Markdown reports, DAGs, and comparison views. While Reader focuses on human supervision, debugging, and synthesis, **machine-readable experimental data** comes directly from `replay`, `eval`, and `orchestrator` (see [Design Philosophy](/introduction/design-philosophy)).

<!-- BEGIN:AUTO:READER_INSTALL_NOTE -->
::: info Install note
Install from npm: `npm install -g @dsh-agent-rsi/reader@0.3.0`.
:::
<!-- END:AUTO:READER_INSTALL_NOTE -->

## Usage (CLI)

```bash
# Single-file offline HTML report
dsh-reader compare.replay.json --out replay-compare.html --force

# Pipe directly from dsh-replay
dsh-replay compare --id "$ID" --event "$CUT" --name concise --inject "Be concise." \
  | dsh-reader --out compare.html --force

# Markdown summary (inferred from .md extension or --format md)
dsh-reader aggregate.eval.json --out eval-aggregate.md --force

# Custom title
dsh-reader compare.eval.json --title "Sprint 12 Gate Check" --out eval-compare.html --force
```

Safety guarantees:
- Refuses to overwrite its input file (even with `--force`, including symlink/hardlink aliases).
- Requires `--force` / `-f` to replace an existing `--out` file.
- Writes atomically via a sibling temp file.

## Live Demo Reports

Generated directly from [`examples/offline-rsi-demo/`](https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io/tree/main/examples/offline-rsi-demo):
- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare (HTML)</a>
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare (HTML)</a>
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate (HTML)</a>

## DSH Web/Desktop Plugin

<!-- BEGIN:AUTO:READER_PLUGIN_CMD -->
```bash
dsh plugin --profile web add @dsh-agent-rsi/reader@0.3.0
```
<!-- END:AUTO:READER_PLUGIN_CMD -->

- Automatically claims `*.replay.json` and `*.eval.json` inside the session workspace (leaves generic `*.json` untouched).
- Adds a **DSH Reader** Guide tab in the right sidebar for dragging, picking, or pasting any `.json` artifact.

## Multi-Agent, Project & Integrity Views (`v0.2.0`–`v0.3.0`)

- Renders execution **DAG graphs**, **full-tree metrics** and comparison deltas, and **`subagentCheckpoints`** tables across single-file HTML, Markdown, and the DSH Web/Desktop plugin (`lib/client.js`).
- Surfaces `@dsh-agent-rsi/eval` multi-agent `resourceDeltas.tree` and `subagentCount` inside `eval` compare reports while keeping single-agent reports uncluttered.
- **`project` & `task` badges (`v0.2.1+`)**: Displays `project`, `projects[]` / `untaggedTaskCount` (on mixed `eval aggregate` runs), and `record` `task` labels with strict HTML/Markdown escaping.
- **Aggregate integrity & regression (`v0.3.0+`)**: Shows `err:N` / `inc:N` integrity badges in `Group Reliability` and a conditional escaped `Regression` column (showing paired `regression` rate/count, `strictRegressionRate` when distinct, and `regressedTaskIds`).

## Security Model

All strings inside JSON artifacts (`finalText`, events, diffs, variant prompts, errors, paths, IDs) are treated as untrusted:
- Strict HTML entity escaping + safe JSON-in-`<script>` escaping (`<` → `\u003c`, `\u2028`, `\u2029`).
- Strict CSP (`default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;`).
- DSH plugin renders inside `<iframe sandbox="allow-scripts" srcdoc="...">` (strictly omitting `allow-same-origin`).
- Markdown renderer uses dynamic backtick fences longer than any backtick run in content and escapes table pipes/newlines.
- Preserves all 5 token fields separately and renders `null` as `N/A` (never `0`).
