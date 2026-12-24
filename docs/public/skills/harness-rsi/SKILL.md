---
name: harness-rsi
description: Run controlled, measurable Harness Recursive Self-Improvement (RSI) experiments with dsh-replay, dsh-eval, dsh-reader, and dsh-orchestrator. Use when recording DeepSeek Harness sessions (single- or multi-agent), comparing prompt/system/model/patch variants, writing declarative evaluation specs, aggregating repeated A/A or A/B runs, orchestrating resumable campaigns, or generating human review reports.
---

# Harness RSI Workflow (`dsh-agent-rsi`)

DSH Agent RSI is an **AI-first, agent-native experimental infrastructure for recursive self-improvement**: *Build the experimental infrastructure. Let intelligence discover how to improve.*

Operate in either **Mode A (Agent as Proposer)** inside `dsh-orchestrator` or **Mode B (Agent as Autonomous Researcher)** invoking `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh-orchestrator` directly with your own search algorithms and research workflow. The steps below are **recommended practices**, not a rigid prescribed algorithm — keep final evaluation specs, hidden tests, and Holdout strictly protected.

## 1. Install pinned components

Requires Node.js `>= 22` and Git (plus DeepSeek Harness `dsh` 0.3.x for live `record` / `run` / `compare` calls).

<!-- BEGIN:AUTO:SKILL_INSTALL -->
```bash
npm install -g @dsh-agent-rsi/replay@0.4.0 @dsh-agent-rsi/eval@0.4.0 @dsh-agent-rsi/reader@0.3.0 @dsh-agent-rsi/orchestrator@0.4.0
```
<!-- END:AUTO:SKILL_INSTALL -->

## 2. Verify the toolchain offline first (zero model cost)

Before spending live model credits, verify all four CLIs (`replay`, `eval`, `reader`, `orchestrator`) end to end with the minimal runnable [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) framework (MiniShop SQLite, deterministic seed `20260401`):

```bash
git clone https://github.com/dsh-agent-rsi/demo.git
cd demo
npm ci
npm run doctor -- --json
npm run quick -- --account --json
npm run offline -- --json
npm run export -- --out ./saved-run  # optional: keep portable relative-link reports before reset
npm run reset
```

Confirm `readiness.offline === true`, exit code `0`, `bestCandidateId: "candidate-b-semantic-verify"`, `outcome.overall: "improved"`, `holdout.status: "admitted"`, and check `outcome.selectionReason`, `budgetSummary.costKnown`, and `budgetSummary.billableUsageComplete`. Paid modes (`quick`, `minimal`, `autonomous`) preview by default and require explicit `--live` plus a budget cap (use `npm.cmd` on Windows PowerShell); follow [`demo/AGENTS.md`](https://github.com/dsh-agent-rsi/demo/blob/main/AGENTS.md) and pass `DSH_DEMO_PROPOSER_CMD="<cmd>"` only when explicitly requested and budgeted.

*(Lightweight `eval` + `reader`-only fallback: run `examples/offline-rsi-demo` inside `dsh-agent-rsi.github.io` with `npm install && npm run demo` and confirm `Aggregate verdict : pass`.)*

## 3. Execute the 8-step RSI loop

1. **Record baseline sessions** (inside the root of a small, trusted Git repository; pass `--project <name>` and `--task <id>` to isolate batch recordings, and `--account` if using a saved DeepSeek account):
   ```bash
   dsh-replay record --project bench-a --task task-1 "Your baseline task prompt." > recorded.json
   dsh-replay list --project bench-a
   ```
   Save the returned session `id` (and `store` if overridden).

2. **Inspect checkpoints & discover safe cut boundaries** (read-only, zero model calls):
   ```bash
   dsh-replay inspect --id "$ID" --project bench-a --tree
   dsh-replay replay --id "$ID" --project bench-a --turn 1 --count 2 --text
   dsh-orchestrator discover --project bench-a --strategy auto
   ```
   Choose a boundary sequence number `$CUT` where `hasSnapshot: true`. On multi-agent traces, prefer `before_delegation` or `task_start` over `last_end` so subagent results are not silently inherited.

3. **Propose one focused hypothesis** — e.g. a concise `--system` instruction, steering `--inject`, `--model`, `--reasoning-effort`, or a Cordis `--patch` file. Keep hypotheses minimal so deltas stay attributable.
   - **DSH surface note**: `--system` only appends a `replay:variant-system` section at `order: 10300` (it cannot delete or rewrite built-in DSH instructions). Use a Cordis `--patch` for deeper prompt/tool/context/plugin edits, and declare any non-static assets read via `fs.readFileSync` under `mutation.includeFiles`.

4. **Run repeated, interleaved A/B comparisons** (use A/A with `--repeats N` and no variant first to measure baseline variance if unsure; pass `--max-tree-steps` on multi-agent traces to bound root + in-process subagents):
   ```bash
   dsh-replay compare --id "$ID" --project bench-a --event "$CUT" \
     --name concise \
     --system "Keep tool calls minimal and verify edge cases before finishing." \
     --max-steps 6 --max-tree-steps 12 \
     --repeats 3 > compare.replay.json
   ```
   Limits: `repeats` 1–20, total expanded arms 2–50. `--patch` files are frozen and hashed as `patchSha256`.

5. **Write & validate a declarative `evaluation.yaml` (`version: 1`)**:
   - Hard gates (`required: true`): `metric` (e.g. `status == completed`, `toolErrors <= 0`), `diff` (`allowed_paths` / `forbidden_paths` / `require_changes`), `command` (deterministic test suite with `isolate: true` and optional `overlay`), or `external` (`scope: single` with `min_score`, or blind `scope: pairwise` with `swap_order: true`).
   - Advisory metrics (`required: false`): e.g. `usage.outputTokens` or `resources.tree.steps`.
   ```bash
   dsh-eval validate --spec evaluation.yaml
   dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
   ```

6. **Aggregate across repeats and tasks** (stamp unique `task` IDs on every task entry in multi-task arrays; never duplicate `resultId` across arms; configure `regression_gate`, `allow_mixed_projects: false`, and integrity bounds like `min_strict_pass_rate`, `max_errors`, `max_inconclusive_rate` in `aggregate.yaml`):
   ```bash
   dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
   ```
   For multi-task runs, pass a JSON array of `eval compare` outputs (`[task1, task2, ...]`) with unique non-empty `task` strings.

7. **Generate a human-reviewable report** (XSS-safe single-file HTML or Markdown, including multi-agent DAGs, `project` badges, `err:N`/`inc:N` integrity badges, and conditional `Regression` column):
   ```bash
   dsh-reader compare.replay.json --out replay-compare.html --force
   dsh-reader compare.eval.json --out eval-compare.html --force
   dsh-reader aggregate.eval.json --out eval-aggregate.html --force
   dsh-reader aggregate.eval.json --out eval-aggregate.md --force
   ```

8. **Orchestrate trust-region campaigns & independent holdout verification**: For multi-round campaigns with immutable harness snapshots (`candidates/<id>/harness/`), structural `mutation` budgets, deep `freezeEvalSpecs`, L0 `preflight`, L1 `canary`, sanitized L3 `validation`, Pareto frontier tracking, `--resume` archives, and Fresh-Seed `holdout` verification:
   ```bash
   dsh-orchestrator validate --config campaign.yaml
   dsh-orchestrator run --config campaign.yaml --archive ./archive
   dsh-orchestrator verify --holdout holdout.yaml --archive ./archive  # Host-only
   ```

## 4. Machine protocol & correctness guardrails

- **JSON v1 mode**: All CLIs support structured stdout JSON. `dsh-replay --json`, `dsh-eval --json`, and `dsh-orchestrator --json` read one UTF-8 JSON request from stdin and write one JSON object to stdout (errors return nonzero with `{"schemaVersion":1,"producer":"...","error":{"message":"..."}}`).
- **Distinguish `status` from `verdict.status` & never mask errors**: A replay arm with `status: "completed"` only means the model turn ended cleanly — it does NOT establish task success. Only `dsh-eval` `verdict.status === "pass"` (and `admissionVerdict` when pairwise checks exist) establishes admission. Any `binary.error > 0` forces `error` status; never accept `0% -> 0%` zero-pass admissions or ignore `regression.rate` / `strictRegressionRate`.
- **Token accounting**: Treat the 5 usage fields separately (`inputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, `reasoningTokens`). **Never** add `reasoningTokens` into `outputTokens`. Preserve `null` as unknown/`inconclusive` — never coerce to `0`, and never fall back from `accountingComplete: false` tree metrics to root-only cost.
- **Reproducibility & DSH boundaries**: Always inspect `notRestored` (`["gitignored_files", "env_vars", "external_side_effects"]`), `validity: "conditional_new_turn"`, and (for subagent starts) `validity: "isolated_subagent_start"`. Replay snapshots exclude gitignored files (e.g. `node_modules/`, `.venv/`), submodules, symlinks, processes, and external side effects; sessions with `agentPreset` cannot run in `dsh-replay`. Treat `workspaceAttribution: "ambiguous" | "unknown"` conservatively.
- **Trust region, anti-tampering & holdout isolation**: Respect `mutation` caps and `freezeEvalSpecs` manifests — never bypass `harness_tampered` or `eval_tampered` halts. Keep Search, Validation, and Holdout datasets strictly disjoint by `(project, store, sessionId, checkpoint)`. `orchestrator` sanitizes Validation JSON outputs and hides `internalError` from `run`/`status` by default, but if running an autonomous agent with local shell access on the same host, use OS-level permissions to block reading holdout specs or `archive/`.
- **Statistical power**: Exact one-sided McNemar operates strictly on **task-level paired outcomes** and requires `>= 5` discordant tasks to reach `alpha = 0.05`. Never claim statistical significance when `mcnemar.underpowered === true`.
- **Blind judging**: When using `external` with `scope: "pairwise"`, keep `expose_evaluator_explain: false` (default) and enable `swap_order: true` to guard against position bias.

## 5. Canonical references

- Design Philosophy: `https://dsh-agent-rsi.github.io/introduction/design-philosophy.html`
- Autonomous Researcher Guide: `https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html`
- Orthogonal Research Directions: `https://dsh-agent-rsi.github.io/research/orthogonal-research-directions.html`
- Docs index: `https://dsh-agent-rsi.github.io/llms.txt`
- Full English docs: `https://dsh-agent-rsi.github.io/llms-full.txt`
- Replay JSON v1 protocol: `https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md`
- Eval JSON v1 protocol: `https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md`
- Reader README: `https://github.com/dsh-agent-rsi/reader/blob/main/README.md`
- Orchestrator JSON v1 protocol: `https://github.com/dsh-agent-rsi/orchestrator/blob/main/PROTOCOL.md`
- Demo repository (MiniShop SQLite): `https://github.com/dsh-agent-rsi/demo`
- Demo `AGENTS.md`: `https://github.com/dsh-agent-rsi/demo/blob/main/AGENTS.md`
