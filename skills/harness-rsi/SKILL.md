---
name: harness-rsi
description: Run controlled, measurable Harness Recursive Self-Improvement (RSI) experiments with dsh-replay, dsh-eval, and dsh-reader. Use when recording DeepSeek Harness sessions, comparing prompt/system/model/patch variants, writing declarative evaluation specs, aggregating repeated A/A or A/B runs, or generating human review reports.
---

# Harness RSI Workflow (`dsh-agent-rsi`)

Follow this procedure when optimizing a DeepSeek Harness (`dsh`) prompt, system instruction, skill, model setting, or Cordis patch using `dsh-agent-rsi`.

## 1. Install pinned components

Requires Node.js `>= 22` and Git (plus DeepSeek Harness `dsh` 0.3.x for live `record` / `run` / `compare` calls).

<!-- BEGIN:AUTO:SKILL_INSTALL -->
```bash
npm install -g @dsh-agent-rsi/replay@0.1.5 @dsh-agent-rsi/eval@0.1.0
# Not yet on npm; pin to the verified commit:
npm install -g git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```

> On **npm 12+**, `allow-git` defaults to `none`. Pass `--allow-git=all` (or set `npm_config_allow_git=all`) when installing pinned Git dependencies.
<!-- END:AUTO:SKILL_INSTALL -->

## 2. Verify the toolchain offline first (zero model cost)

Before spending live model credits, verify `dsh-eval` and `dsh-reader` against the bundled offline demo:

```bash
git clone https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io.git
cd dsh-agent-rsi.github.io/examples/offline-rsi-demo
npm install   # npm 12+: npm install --allow-git=all
npm run demo
```

Confirm exit code `0`, `Aggregate verdict : pass`, and generated files under `./out/`.

## 3. Execute the 8-step RSI loop

1. **Record a baseline session** (inside the root of a small, trusted Git repository; pass `--account` if using a saved DeepSeek account):
   ```bash
   dsh-replay record "Your baseline task prompt."
   ```
   Save the returned session `id` (and `store` if overridden).

2. **Inspect checkpoints** (read-only, zero model calls):
   ```bash
   dsh-replay inspect --id "$ID"
   dsh-replay replay --id "$ID" --turn 1 --count 2 --text
   ```
   Choose a boundary sequence number `$CUT` where `hasSnapshot: true` (`step/start` to re-run a turn, or `step/end` to branch after an observation).

3. **Propose one focused hypothesis** — e.g. a concise `--system` instruction, steering `--inject`, `--model`, `--reasoning-effort`, or a Cordis `--patch` file. Keep hypotheses minimal so deltas stay attributable.

4. **Run repeated, interleaved A/B comparisons** (use A/A with `--repeats N` and no variant first to measure baseline variance if unsure):
   ```bash
   dsh-replay compare --id "$ID" --event "$CUT" \
     --name concise \
     --system "Keep tool calls minimal and verify edge cases before finishing." \
     --max-steps 6 \
     --repeats 3 > compare.replay.json
   ```
   Limits: `repeats` 1–20, total expanded arms 2–50. `--patch` files are frozen and hashed as `patchSha256`.

5. **Write & validate a declarative `evaluation.yaml` (`version: 1`)**:
   - Hard gates (`required: true`): `metric` (e.g. `status == completed`, `toolErrors <= 0`), `diff` (`allowed_paths` / `forbidden_paths` / `require_changes`), `command` (deterministic test suite with `isolate: true` and optional `overlay`), or `external` (`scope: single` with `min_score`, or blind `scope: pairwise` with `swap_order: true`).
   - Advisory metrics (`required: false`): e.g. `usage.outputTokens`.
   ```bash
   dsh-eval validate --spec evaluation.yaml
   dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
   ```

6. **Aggregate across repeats and tasks** (stamp unique `task` IDs on every task entry in multi-task arrays; never duplicate `resultId` across arms):
   ```bash
   dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
   ```
   For multi-task runs, pass a JSON array of `eval compare` outputs (`[task1, task2, ...]`) with unique non-empty `task` strings.

7. **Generate a human-reviewable report** (XSS-safe single-file HTML or Markdown):
   ```bash
   dsh-reader compare.replay.json --out replay-compare.html --force
   dsh-reader compare.eval.json --out eval-compare.html --force
   dsh-reader aggregate.eval.json --out eval-aggregate.html --force
   dsh-reader aggregate.eval.json --out eval-aggregate.md --force
   ```

8. **Iterate or accept** only when required gates pass and statistical evidence supports the change.

## 4. Machine protocol & correctness guardrails

- **JSON v1 mode**: All CLIs support structured stdout JSON. `dsh-replay --json` and `dsh-eval --json` read one UTF-8 JSON request from stdin and write one JSON object to stdout (errors return nonzero with `{"schemaVersion":1,"producer":"...","error":{"message":"..."}}`).
- **Distinguish `status` from `verdict.status`**: A replay arm with `status: "completed"` only means the model turn ended cleanly — it does NOT establish task success. Only `dsh-eval` `verdict.status === "pass"` (and `admissionVerdict` when pairwise checks exist) establishes task admission.
- **Token accounting**: Treat the 5 usage fields separately (`inputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, `reasoningTokens`). **Never** add `reasoningTokens` into `outputTokens`. Preserve `null` as unknown/`inconclusive` — never coerce to `0`.
- **Reproducibility boundaries**: Always inspect `notRestored` (`["gitignored_files", "env_vars", "external_side_effects"]`) and `validity: "conditional_new_turn"`. Replay snapshots exclude gitignored files, submodules, symlinks, processes, and external side effects.
- **Statistical power**: Exact one-sided McNemar operates strictly on **task-level paired outcomes** and requires `>= 5` discordant tasks to reach `alpha = 0.05`. Never claim statistical significance when `mcnemar.underpowered === true`.
- **Blind judging**: When using `external` with `scope: "pairwise"`, keep `expose_evaluator_explain: false` (default) and enable `swap_order: true` to guard against position bias.

## 5. Canonical references

- Docs index: `https://dsh-agent-rsi.github.io/llms.txt`
- Full English docs: `https://dsh-agent-rsi.github.io/llms-full.txt`
- Replay JSON v1 protocol: `https://github.com/dsh-agent-rsi/replay/blob/main/PROTOCOL.md`
- Eval JSON v1 protocol: `https://github.com/dsh-agent-rsi/eval/blob/main/PROTOCOL.md`
- Reader README: `https://github.com/dsh-agent-rsi/reader/blob/main/README.md`
