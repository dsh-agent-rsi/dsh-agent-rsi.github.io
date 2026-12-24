# Replay (`@dsh-agent-rsi/replay`)

[Repository](https://github.com/dsh-agent-rsi/replay) · [JSON Protocol v1](https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md) · [CHANGELOG](https://github.com/dsh-agent-rsi/replay/blob/main/CHANGELOG.md)

`dsh-replay` (alias `dsh-rsi-replay`) is the **controlled experimentation and counterfactual branching tool** for AI agents. It records Git worktree checkpoints during DeepSeek Harness sessions, supports offline trace inspection, and forks isolated A/A or A/B branches from the exact same boundary to study how local interventions affect final outcomes (see [Design Philosophy](/introduction/design-philosophy) and [Validity & Limitations](/research/validity-and-limitations) for runtime restoration boundaries).

## Actions Overview

| Action | Model calls? | Purpose |
| --- | --- | --- |
| `record` | Yes | Run `dsh headless` with checkpoint recording enabled (`--project`, `--task`); returns session `id`, `store`, `checkpoints`, `missingCheckpoints` |
| `recorder` | No | Emit a standalone Cordis patch YAML for manual `dsh headless --patch ...` recording |
| `list` | No | List recorded projects or sessions under `--project` (optionally filtered by `--task`) |
| `inspect` | No | List event prefix through inclusive endpoint with `hasSnapshot` markers (`--project`, `--tree`) |
| `replay` | No | Read a window of recorded events or turns (`--text` exposes message/tool output) |
| `fork` | No | Restore a Git checkout and create a persisted child session |
| `run` | Yes | Fork and run a bounded branch (`--max-steps`, defaults to `1`) with optional variant overrides |
| `compare` | Yes | Run baseline + variant arms (2–10 variants, 1–20 repeats, max 50 expanded arms) interleaved by repeat, with `workspaceDiff`, `crossDiff`, `deltas`, and `stability` |

## Variant & A/B Flags

Apply controlled overrides to `run` or `compare`:

- `--inject TEXT`: Append to original prompt at `step/start`, or inject a steering user message at `step/end` (mutually exclusive with `--prompt`).
- `--prompt TEXT`: Replace the branch input.
- `--system TEXT`: Register an agent-scoped `replay:variant-system` system prompt section (`interpolate: false`).
- `--provider P`, `--model M`, `--reasoning-effort E`: Override model settings via `agent.model.select(...)` even mid-turn.
- `--patch FILE`: Pass an extra Cordis patch file (frozen and pre-validated once at start; SHA-256 recorded in `variant.patchSha256`).
- `--account`: Use saved DeepSeek account services (`deepseek-flash`) without writing tokens to disk.
- `--variants FILE`: JSON array of 2–10 arm definitions (or `{ "variants": [...] }`).
- `--repeats N`: Repeat each arm `N` times (`1–20`, total expanded arms `2–50`).

## Example

```bash
# Inspect checkpoints (offline)
dsh-replay inspect --id "$ID"

# Pure A/A test to measure baseline variance
dsh-replay compare --id "$ID" --event "$CUT" --repeats 3

# Controlled A/B test with inline system override
dsh-replay compare --id "$ID" --event "$CUT" \
  --name concise \
  --system "Minimize tool calls and keep edits focused." \
  --max-steps 6 --repeats 3 > compare.replay.json
```

## Multi-Agent & Full-Tree Support (`v0.2.0+`)

- **Full-tree accounting & DAG**: `run` / `compare` keep top-level metrics root-scoped (`scope: "root_agent"`) and attach `subagents`, `tree`, and execution DAG `graph` (`{ rootId, nodes, edges }` with optional Git tree SHAs and conservative `concurrentWriters`). `compare` adds `comparison.deltas[].treeDelta`.
- **Tree step budget**: `--max-tree-steps N` (or `maxTreeSteps` in `variants[]`) caps combined root + in-process local subagent steps (`limitScope: "tree"` when triggered).
- **Offline tree inspection**: `dsh-replay inspect --id "$ID" --tree` reads `subagent/catalog` offline and skips fork-inherited prefixes.
- **Isolated subagent replay**: `record` captures `subagentCheckpoints` (`step/start, step 1`), allowing `run`/`compare` to replay preset-free subagent sessions (`validity: "isolated_subagent_start"`).
- **Fail-closed workspace write attribution**: `subagents.items[]` exposes `writeActivity`, `workspaceAttribution` (`none` / `exact` / `path_filtered` / `ambiguous` / `unknown`), optional `touchedPaths` / `opaqueTools`, and optional `workspaceDiff` computed via literal Git pathspecs only when provably safe.

## Project Scoping (`v0.2.1+`)

- Pass `--project <name>` (and optional `--task <id>`) on `record` to store snapshots under `<projectsDir>/<project>/stores/<repo-hash>`, branches under `<projectsDir>/<project>/branches/`, and recording index entries under `DSH_REPLAY_PROJECTS_DIR` (default `$DSH_HOME/replay-projects`).
- List projects or indexed sessions offline with `dsh-replay list [--project <name> [--task <id>]]`, and pass `--project <name>` to `inspect`, `replay`, `fork`, `run`, and `compare`.

## Graded Diagnostic Inspection & Record Overrides (`v0.4.0+`)

- **Graded trace projection (`diagnostics.mjs`)**: `dsh-replay inspect --id "$ID" --detail summary|diagnostic|detailed` (default `summary`). Higher levels expose tool arguments and structured errors (`diagnostic`) plus `compaction`, `assistant/attempt`, `subagent/catalog`, and per-step `usage`/`stopReason` (`detailed`).
- **Redaction & blob persistence**: Automatically redacts env secrets, Bearer/Authorization headers, API token prefixes, PEM blocks, and sensitive JSON keys; hidden reasoning/thinking streams remain stripped at every level. Truncate oversized payloads safely with `--max-payload-bytes` and persist content-addressed redacted payloads via `--blob-dir`.
- **Composable slicing**: Narrow offline traces via `--step`, `--step-from`, `--step-to`, `--tools`, `--failed-only` (retains paired `tool/call`), and `--subagent`.
- **`record` telemetry & overrides**: `record` reports observed `model`, `provider`, `usage`, `steps`, `modelCalls`, `toolCalls`, and `toolErrors`, and supports `--provider`, `--model`, and `--reasoning-effort` overrides (preserving `agent-default-model` `provider` on partial overrides).

## Token Accounting & Safety Notes

- `usage` keeps **5 separate fields**: `inputTokens` (excludes cache reads/writes), `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, and `reasoningTokens`. Missing counters are `null`. Never add `reasoningTokens` into `outputTokens`.
- `--max-steps` applies to the **root agent only**; use `--max-tree-steps` to bound root + in-process local subagents.
- Every `fork`/`run`/`compare` result includes `notRestored: ["gitignored_files", "env_vars", "external_side_effects"]`.
- If `compare` fails mid-batch after preflight, it exits nonzero with `partial: true`, `completedArms`, `failedArm`, `pendingArms`, and writes `.replay-progress.json` under `--out` if specified.
