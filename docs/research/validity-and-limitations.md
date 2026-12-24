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
- **Sandbox boundaries (`isolationLevel`)**: On Linux hosts with user namespaces (`bubblewrap`), `v0.4` enforces kernel mount/PID isolation (`isolationLevel: "bwrap_namespace"`) across Role ① (`agent-exec`), Role ③ (`dsh-replay` candidate sandbox), and Role ④ (`dsh-eval` `command` `sandbox: "bwrap"` with `--unshare-all --clearenv`), physically masking `archive/vault/`, `campaign.yaml`, `holdout.yaml`, `answers.json`, Validation/Holdout specs, and host tokens. On non-Linux or unprivileged hosts, `"auto"` falls back to clean-env local execution and honestly stamps `isolationLevel: "process_untrusted"` in `ledger.json`.
- **Step limits**: `--max-steps` applies to the **root agent only**. Use `--max-tree-steps N` to bound combined root + in-process local subagent steps (external out-of-process subagents are not intercepted). A single step may include retries and multiple tool calls.
- **Multi-agent validity & attribution**: Isolated subagent turn-start replays report `validity: "isolated_subagent_start"` because the child runs as a new root session outside its original parent context — validate promising child variants against the full parent tree before final admission. Subagent `workspaceAttribution` fails closed to `ambiguous` / `unknown` for shell/opaque tools, `~/` paths, `workspace-root/change`, or missing logs.
- **Token & cost accounting**: `usage.inputTokens` excludes cache reads and writes. `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, and `reasoningTokens` are separate fields. Missing counters, un-proxied external Research Agent clients (`untrackedSources`), or incomplete multi-agent totals (`accountingComplete: false`) keep total cost estimates `null` (reporting partial known spend separately as `observedFloorUsd`) — never coerced to `0`.
- **DSH runtime & mutation surface constraints**:
  - Sessions recorded with an `agentPreset` cannot currently be executed via `dsh-replay run`/`compare`.
  - `--system` appends a `replay:variant-system` section at `order: 10300`; it cannot delete or rewrite built-in DSH system instructions. Use a Cordis `--patch` (and `mutation.includeFiles` for non-static assets read via `fs.readFileSync`) for deeper harness changes.
  - Checkpoint-fork replay inherits the recorded prefix; cold-start `fresh_episode` execution for full architectural rewrites is planned for `P1`.
- **Distribution status**: All four packages (`replay`, `eval`, `reader`, `orchestrator`) are published on npm with provenance (see [Installation](/getting-started/installation)).
- **Research workspace lineage (`workspaceRef` & `inherit`)**: `v0.4` records `research-workspace` `headCommit` and `dirty` status, and `workspace.mode: "inherit"` copies working directory contents (excluding `.git`). Uncommitted changes in a dirty workspace are not captured as an immutable content snapshot today.
- **Partial compare failures**: A mid-batch failure after preflight writes `.replay-progress.json` under `--out` if specified, and leaves already-created branch directories/sessions on disk for inspection.

## Remaining Gaps & Future Work for Level 2–3 Autonomous Research

While `v0.4` delivers append-only dual-view ledgers, graded diagnostic traces, persistent Git `research-workspace` lineage, and Linux `bwrap` four-role sandboxing, the following concrete items remain open for `P1`–`P2`:

1. **Cross-platform container isolation & isolated Role ③ session stores**: On non-Linux hosts without `bubblewrap`, `"auto"` degrades to `isolationLevel: "process_untrusted"`; a turnkey container wrapper (`podman`/`docker`) and per-experiment isolated `$DSH_HOME` session stores are planned for `P1`.
2. **Cold-start `Fresh Episode` execution**: Pairing fast `Checkpoint Fork` discovery with cold-start `Fresh Episode` verification is needed when an agent rewrites planning or multi-agent topology from turn 1.
3. **Subagent candidate re-injection & `firstDivergence` diffing**: Automated re-injection of optimized isolated subagent variants back into full parent-tree replay verification, plus branch trajectory `firstDivergence` localization.
4. **Scoped workspace snapshots, isolated branch workspaces & history visibility controls**: Optional scoped snapshots of `research-workspace/` (for exact `dirty`/`inherit` lineage), per-branch isolated workspaces with read-only snapshot mounts, and configurable history visibility views across filesystem mounts and RPC `query` are planned only as future `P1` extensions if empirical runs validate cross-method need.
5. **Runtime coupling to DeepSeek Harness**: Live `record`/`run`/`compare` execution currently targets `dsh` `0.3.x`. Supporting additional agent runtimes requires an explicit adapter layer over JSON v1.
6. **Powered benchmarks & Meta-RSI evaluation**: MiniShop (`demo`) is a teaching/reproducibility demo (6/3/3 split, underpowered for McNemar). Evaluating real frontier-model RSI and second-order Meta-RSI transfer requires `100`–`200` paired tasks and held-out OOD task distributions under matched total cost budgets (including external Research Agent client tokens).

For optional methodology ideas intentionally kept outside core packages and `demo` (pruning rounds, L0 anti-memorization, friction mining, constitution critics, meta-falsification, in-trajectory supervision, and research memory policies), see [Orthogonal Research Directions](/research/orthogonal-research-directions).

## Roadmap

| Priority | Item | Status |
| --- | --- | --- |
| P0 | Organization profile (`.github`) & bilingual VitePress website & wiki (`dsh-agent-rsi.github.io`) | Ready |
| P0 | Self-contained offline demo + live Reader HTML reports | Ready |
| P0 | Graded diagnostic trace projection, secret redaction & slice filtering (`replay` `v0.4`) | Ready |
| P0 | Multi-batch run coalescing (`merge_task_batches`), per-task failure index, 4-bucket cost ledger & `command` `bwrap` sandbox (`eval` `v0.4`) | Ready |
| P0 | Dual-view append-only v2 ledger, atomic lab API (`init / register / eval-step / query / diff-candidates / serve / agent-exec / export`), persistent Git `research-workspace`, 2-phase budget & dataset-bound Validation quota (`orchestrator` & `demo` `v0.4`) | Ready |
| P1 | AI agent entrypoints (`llms.txt`, `llms-full.txt`, `SKILL.md`) & AI-first `Design Philosophy` / `Autonomous Researcher Guide` | Ready |
| P1 | Interactive landing page & automated upstream release docs sync | Ready |
| P1 | Publish `@dsh-agent-rsi/reader` to npm with trusted publishing | Ready |
| P1 | Multi-agent full-tree accounting, DAG views, workspace attribution & `orchestrator` (`v0.2.0`) | Ready |
| P1 | Project scoping & batch recording index (`replay` / `eval` / `reader` / `orchestrator` `v0.2.1`) | Ready |
| P1 | Tiered L0 `preflight` & L1 `canary` screening (`orchestrator` `v0.2.2`) | Ready |
| P1 | Immutable harness snapshots, `mutation` trust region, `freezeEvalSpecs`, paired `regression_gate`, integrity guards, sanitized `validation` & Fresh-Seed `holdout` (`v0.3.0`–`v0.3.2`) | Ready |
| P1 | Minimal runnable `dsh-agent-rsi/demo` (MiniShop SQLite, `offline` / `quick` / `minimal` / `autonomous`) | Ready |
| P1 | Cold-start `Fresh Episode` execution mode paired with `Checkpoint Fork` replay | Planned |
| P1 | Branch `firstDivergence` diffing, subagent candidate re-injection & parallel scheduling | Planned |
| P1 | Scoped Research Workspace snapshots, per-branch isolated workspaces with read-only mounts & configurable history visibility views | Planned |
| P1 | Static drag-and-drop web build of Reader on GitHub Pages & cross-platform container sandbox wrapper | Planned |
| P2 | 100–200 paired-task powered benchmark & 4-arm controlled experiment (Fixed vs. GEPA vs. Proposer vs. Autonomous Lab) | Planned |
| P2 | Cross-distribution OOD Meta-RSI transfer evaluation & runtime adapter layer beyond DeepSeek Harness | Planned |
| P2 | Applied tutorials (reproducing failures, skill evaluation, plugin A/B, token reduction) | Planned |
