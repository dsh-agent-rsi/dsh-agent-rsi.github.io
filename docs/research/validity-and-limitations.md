# Validity, Known Limitations & Roadmap

Honest engineering requires documenting what a toolkit **cannot** prove, not only what it can.

## Evaluation Validity Principles

1. **Counterfactual, not full runtime reproduction**: Forking closes open turns and starts a **new turn conditioned on recorded history** (`validity: "conditional_new_turn"`). It controls repo state and prompt prefix, not in-memory runtime caches or provider-side batching.
2. **Task success ≠ turn completion**: `status: "completed"` only means the model turn ended without hitting `step_limit` or crashing. Always gate admission on `dsh-eval` evaluators (`command`, `diff`, `metric`, or audited `external` checks).
3. **Separate quality from cost**: `dsh-eval` defaults `verdict.score` to `null` and leaves resource metrics in `resourceDeltas`. A cheaper patch that fails a required test gate is still rejected.
4. **Statistical power matters**:
   - Repeat runs (`--repeats N`) measure **within-task variance** and flakiness.
   - Exact one-sided **McNemar** measures **across-task paired flips**. With fewer than `5` discordant tasks (`b + c < 5`), even a 100% directional win cannot reach `alpha = 0.05` (`0.5^4 = 0.0625`).
   - Treat single-task or 2-task experiments as directional smoke tests, not population-level proof.

## Known Reproducibility Limitations

From the current pinned releases of `dsh-replay` and `dsh-eval` (see [Installation](/getting-started/installation) and [Upstream Releases](/reference/releases)):

- **Environment boundaries (`notRestored`)**: Git snapshots restore tracked files (including unstaged edits) and non-ignored untracked files (`scope: "worktree-non-ignored"`). They do **not** restore:
  - `gitignored_files` (e.g. `node_modules/`, `.env`, build caches)
  - `env_vars`
  - `external_side_effects` (APIs, databases, remote pushes, background processes)
- **Git worktree constraints**: Submodules, symlinks, and merge conflicts are rejected. Git filters/attributes can affect checkout. Use small repositories without concurrent writers.
- **No OS sandbox**: Separate working directories do not isolate credentials, network access, absolute paths, or external services.
- **Step limits**: `--max-steps` applies to the **root agent only**. Use `--max-tree-steps N` to bound combined root + in-process local subagent steps (external out-of-process subagents are not intercepted). A single step may include retries and multiple tool calls.
- **Multi-agent validity & attribution**: Isolated subagent turn-start replays report `validity: "isolated_subagent_start"` because the child runs as a new root session outside its original parent context — validate promising child variants against the full parent tree before final admission. Subagent `workspaceAttribution` fails closed to `ambiguous` / `unknown` for shell/opaque tools, `~/` paths, `workspace-root/change`, or missing logs.
- **Token accounting**: `usage.inputTokens` excludes cache reads and writes. `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, and `reasoningTokens` are separate fields. Missing counters or incomplete attempt/tree totals (`accountingComplete: false`) are `null` — never coerced to `0`.
- **DSH runtime & mutation surface constraints**:
  - Sessions recorded with an `agentPreset` cannot currently be executed via `dsh-replay run`/`compare`.
  - `--system` appends a `replay:variant-system` section at `order: 10300`; it cannot delete or rewrite built-in DSH system instructions. Use a Cordis `--patch` (and `mutation.includeFiles` for non-static assets read via `fs.readFileSync`) for deeper harness changes.
  - `orchestrator` sanitizes JSON feedback (and strips `internalError` from `run`/`status` by default), but does **not** enforce OS-level filesystem isolation against a same-host autonomous Proposer with shell access.
- **Distribution status**: All four packages (`replay`, `eval`, `reader`, `orchestrator`) are published on npm with provenance (see [Installation](/getting-started/installation)).
- **Partial compare failures**: A mid-batch failure after preflight writes `.replay-progress.json` under `--out` if specified, and leaves already-created branch directories/sessions on disk for inspection.

## Architectural Gaps & Future Work for Autonomous AI Research

To distinguish current capabilities from long-term research vision, the following concrete gaps currently constrain fully autonomous Level 2–3 AI research:

1. **OS-level sandboxing & hard Holdout ACLs**: `dsh-orchestrator` sanitizes JSON outputs and hash-locks specs (`freezeEvalSpecs`), but does not enforce OS/container-level isolation preventing a same-host autonomous agent with shell access from reading Holdout files or credentials.
2. **Cross-campaign experiment memory & lineage index**: Archives are stored cleanly per campaign on disk, yet there is no unified searchable index or knowledge graph linking hypotheses, negative results, and harness deltas across many campaigns.
3. **Meta-evaluation harness (Level 3)**: While external agents can replace `proposer.command` (Mode A) or run custom Mode B scripts, the toolkit does not yet provide a built-in harness for benchmarking competing *optimization algorithms* against held-out meta-validation task suites under matched cost budgets.
4. **Subagent candidate re-injection**: Isolated subagent turn-start replays (`validity: "isolated_subagent_start"`) enable cheap local exploration, but automated re-injection back into full parent-tree replay verification is still planned.
5. **Runtime coupling to DeepSeek Harness**: Live `record`/`run`/`compare` execution currently targets `dsh` `0.3.x`. Supporting additional agent runtimes requires an explicit adapter layer over JSON v1.
6. **Standardized large benchmarks**: MiniShop (`demo`) is a teaching/reproducibility demo (6/3/3 split, underpowered for McNemar). Evaluating real frontier-model RSI requires larger paired benchmarks (`>= 10`–`50+` tasks) where baseline models have genuine headroom.
7. **First-class proposer metering**: `dsh-demo` now tracks external proposer JSONL telemetry separately when emitted, while core `dsh-orchestrator` archives do not yet enforce unified, provider-verified billing across arbitrary external proposer CLIs.

## Roadmap

| Priority | Item | Status |
| --- | --- | --- |
| P0 | Organization profile (`.github`) & bilingual VitePress website & wiki (`dsh-agent-rsi.github.io`) | Ready |
| P0 | Self-contained offline demo + live Reader HTML reports | Ready |
| P1 | AI agent entrypoints (`llms.txt`, `llms-full.txt`, `SKILL.md`) | Ready |
| P1 | Interactive landing page & automated upstream release docs sync | Ready |
| P1 | Publish `@dsh-agent-rsi/reader` to npm with trusted publishing | Ready |
| P1 | Multi-agent full-tree accounting, DAG views, workspace attribution & `orchestrator` (`v0.2.0`) | Ready |
| P1 | Project scoping & batch recording index (`replay` / `eval` / `reader` / `orchestrator` `v0.2.1`) | Ready |
| P1 | Tiered L0 `preflight` & L1 `canary` screening (`orchestrator` `v0.2.2`) | Ready |
| P1 | Immutable harness snapshots, `mutation` trust region, `freezeEvalSpecs`, paired `regression_gate`, integrity guards, sanitized `validation` & Fresh-Seed `holdout` (`v0.3.0`–`v0.3.2`) | Ready |
| P1 | Minimal runnable `dsh-agent-rsi/demo` (MiniShop SQLite, `offline` / `quick` / `minimal` / `autonomous`) | Ready |
| P1 | AI-first `Design Philosophy` & `Autonomous Researcher Guide` (EN + zh-CN) | Ready |
| P1 | Candidate re-injection from isolated subagent optimization back into full parent tree replay | Planned |
| P1 | Static drag-and-drop web build of Reader on GitHub Pages | Planned |
| P1 | Hard OS/container sandbox integration & separate-process Holdout runner for Mode B agents | Planned |
| P2 | Standard multi-task `benchmarks` repository (`>= 10` paired tasks for powered McNemar, frontier headroom) | Planned |
| P2 | Cross-campaign experiment index & structured research memory layer | Planned |
| P2 | Standardized Level 3 meta-evaluation harness (comparing search algorithms under matched budgets) | Planned |
| P2 | Runtime adapter layer beyond DeepSeek Harness & unified proposer cost accounting | Planned |
| P2 | Applied tutorials (reproducing failures, skill evaluation, plugin A/B, token reduction) | Planned |
