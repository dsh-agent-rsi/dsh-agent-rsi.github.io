# Your First RSI Experiment

In 5–10 minutes you will walk through the complete 8-step **DSH Agent RSI** workflow:

```text
① Record ──► ② Inspect ──► ③ Propose a Change ──► ④ Replay & Compare
                                                          │
⑧ Iterate ◄── ⑦ Review (Reader) ◄── ⑥ Aggregate ◄── ⑤ Evaluate
```

Choose either route below:

| Route | Best for | Model cost |
| --- | --- | --- |
| **[Route A: Offline Demo](#route-a-free-offline-demo)** | First-time visitors and verifying tool setup | **Free** (synthetic data bundled) |
| **[Route B: Live Experiment](#route-b-live-experiment)** | Optimizing your own Harness prompts, skills, or patches | Uses your own DSH model credits |

---

## Route A: Free Offline Demo

This route runs `dsh-eval` and `@dsh-agent-rsi/reader` locally against two sanitized, synthetic `replay compare` artifacts (`3` repeats each, `baseline` vs `guided-diff`). All paths and session IDs are synthetic (`/workspace/demo/...`).

### Step 1: Install & run

```bash
git clone https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io.git
cd dsh-agent-rsi.github.io/examples/offline-rsi-demo
npm install
npm run demo
```

### Step 2: Inspect what `run-demo.mjs` executes

1. **Validate spec**: `dsh-eval validate --spec evaluation.yaml` checks schema v1 rules before running anything.
2. **Evaluate both tasks**: `dsh-eval compare` evaluates `data/task-1-greet-empty.replay.json` (`fix-empty-greeting`) and `data/task-2-parse-port.replay.json` (`validate-port-range`) using:
   - `completed-status` (`metric`, required)
   - `no-tool-errors` (`metric`, required)
   - `scope-guard` (`diff`, required — edits must stay under `src/**` or `test/**`)
   - `output-token-budget` (`metric`, advisory — `outputTokens <= 1200`)
   - `patch-check` (`external`, required — deterministic Node judge in `judges/check-patch.mjs`)
3. **Aggregate repeats & tasks**: `dsh-eval aggregate --result out/all-tasks.eval.json --config aggregate.yaml` computes Wilson 95% CIs, flakiness, MAD noise gates, and exact one-sided McNemar.
4. **Render review reports**: `dsh-reader` emits three offline HTML files and one Markdown summary in `./out/`.

### Step 3: Expected output (verified)

```text
1/4 Validating evaluation.yaml...
    valid=true, evaluators=5
2/4 Evaluating task 1 & task 2 replay comparisons...
3/4 Aggregating repeats and tasks...
4/4 Rendering HTML and Markdown reports with dsh-reader...

=== Summary ===
Aggregate verdict : pass — 1/1 treatment group(s) passed aggregate gates (guided-diff).
baseline          : 33.3% (2/6), Wilson95=[0.097, 0.700], flaky=true
guided-diff       : 100.0% (6/6), Wilson95=[0.610, 1.000], flaky=false
McNemar (exact)   : b=2, c=0, p=0.25, underpowered=true, status=inconclusive
Gates             :
  - mcnemar (required=false): inconclusive — One-sided McNemar underpowered (b=2, c=0, discordant=2 < 5 needed for alpha=0.05, p=0.2500).
  - quality-gain (required=true): pass — passRate improved by 0.6667 >= threshold 0.2 (noise=0, mad×2).
  - token-reduction (required=false): pass — resources.usage.outputTokens improved by 275 >= threshold 177.9 (noise=88.96, mad×2).
  - stability (required=true): pass — Reliability satisfied (6/6 passed, wilson95.low=0.610).
```

### Step 4: Interpret the result honestly

Notice two important signals in the output above:
- **Strong repeat reliability & noise clearance**: `guided-diff` passed 6/6 repeats (`flaky=false`, Wilson 95% CI `[0.610, 1.000]`) vs `baseline` 2/6 (`flaky=true`), and cut `outputTokens` by `275` against a MAD×2 noise threshold of `177.9`.
- **Honest power warning**: Exact one-sided **McNemar** returned `underpowered=true` (`b=2, c=0, p=0.2500`). Even with perfect improvement on both tasks, **2 discordant tasks cannot reach `alpha = 0.05`** (you need at least `5` discordant tasks for `0.5^5 = 0.03125 < 0.05`). Add more tasks before making a population-level significance claim!

### Step 5: Open the interactive reports

- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare HTML</a> — side-by-side diffs, token table, and stability matrix
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare HTML</a> — hard gates, `admissionVerdict`, and Pareto relation
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate HTML</a> — Wilson 95% CIs, McNemar, and noise gates

---

## Route B: Live Experiment

Make sure `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh` `0.3.x` are installed (see [Installation](/getting-started/installation)), and start inside the root of a **small, trusted Git repository**.

### ① Record a baseline session

```bash
dsh-replay record "Fix the empty-input bug in src/greet.js and add a unit test." > record.json
# Add --account if using a saved DeepSeek account
```

Extract `id` from `record.json` and save it as `$ID`.

### ② Inspect checkpoints (offline, no model calls)

```bash
dsh-replay inspect --id "$ID"
dsh-replay replay --id "$ID" --turn 1 --count 2 --text
```

Pick a sequence number `$CUT` with `hasSnapshot: true`:
- `step/start` of turn 1 → re-runs the turn from the initial repo state.
- `step/end` of step `k` → branches immediately after an observed tool result.

### ③ Propose a single, testable change

Example hypothesis: adding a concise `--system` instruction reminding the model to check edge cases and minimize tool calls will improve pass rate and lower `outputTokens`.

*(Tip: run an A/A test first with `--repeats 3` and no variant flags if you want to measure raw baseline variance before testing changes.)*

### ④ Replay & compare with interleaved repeats

```bash
dsh-replay compare --id "$ID" --event "$CUT" \
  --name guided-diff \
  --system "Check edge cases and add a minimal focused unit test in test/. Keep tool calls minimal." \
  --max-steps 6 \
  --repeats 3 > compare.replay.json
```

`compare` executes arms interleaved by repeat (`repeat 1` across all variants, then `repeat 2`, etc.) to minimize temporal drift, and attaches `workspaceDiff` + `comparison.deltas` + `comparison.stability`.

### ⑤ Evaluate against declarative gates

Create an `evaluation.yaml` with `version: 1` (see [Eval component guide](/components/eval) for full options, including `command` tests with `isolate: true` and `overlay` for hidden tests):

```bash
dsh-eval validate --spec evaluation.yaml
dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
```

### ⑥ Aggregate reliability & noise gates

```bash
dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
```

To evaluate across multiple tasks, pass a JSON array of `eval compare` outputs (`[task1, task2, ...]`) where every task has a **unique non-empty `task` string** and every arm has a unique `id`.

### ⑦ Review with Reader

```bash
dsh-reader compare.replay.json --out replay-compare.html --force
dsh-reader compare.eval.json --out eval-compare.html --force
dsh-reader aggregate.eval.json --out eval-aggregate.html --force
dsh-reader aggregate.eval.json --out eval-aggregate.md --force
```

### ⑧ Iterate

Keep a change only when:
- Required gates (`required: true`) pass on the treatment group.
- `admissionVerdict` does not regress compared to `baseline`, `binary.error === 0`, and paired `regression` rate stays within `regression_gate`.
- Gains exceed noise thresholds (and McNemar is powered when evaluating multi-task benchmarks).
- You have inspected `notRestored` boundaries and diffs in `dsh-reader`, and (for multi-round campaigns) verified the final candidate via `dsh-orchestrator verify --config holdout.yaml --archive ./archive`.
