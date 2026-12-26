# Your First RSI Experiment

In 5–10 minutes you will walk through the complete 8-step **DSH Agent RSI** workflow:

```text
① Record ──► ② Inspect ──► ③ Propose a Change ──► ④ Replay & Compare
                                                          │
⑧ Iterate ◄── ⑦ Review (Reader) ◄── ⑥ Aggregate ◄── ⑤ Evaluate
```

Choose one of the three routes below:

| Route | Best for | Model cost |
| --- | --- | --- |
| **[Route A: Minimal Runnable RSI Framework](#route-a-minimal-runnable-rsi-framework)** *(Recommended)* | First-time visitors who want a complete, working `replay → eval → reader → orchestrator` loop on real SQLite data | **Free** in `offline` mode; optional live `quick` / `minimal` / `autonomous` modes |
| **[Route B: Lightweight Static Offline Demo](#route-b-lightweight-static-offline-demo)** | Quick verification of `eval` + `reader` on pre-recorded synthetic JSON fixtures | **Free** (synthetic data bundled) |
| **[Route C: Custom Live Experiment](#route-c-custom-live-experiment)** | Optimizing Harness prompts, skills, or patches in your own Git repository | Uses your own DSH model credits |

---

## Route A: Minimal Runnable RSI Framework

[`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) is a self-contained, cross-platform (**Linux / macOS / Windows**) starter framework built on the deterministic **MiniShop SQLite** dataset (seed `20260401`, zero external downloads or sensitive data). It wires together all four core CLIs (`replay`, `eval`, `reader`, `orchestrator`) over JSON v1 with:

- **Deterministic local dataset**: 7 tables (`customers`, `products`, `inventory`, `orders`, `order_items`, `payments`, `refunds`) and 12 SQL tasks (**3 Easy / 5 Medium / 4 Hard**) split **6 Search / 3 Validation / 3 Holdout**.
- **Read-only SQLite guard**: Every task queries `data/minishop.sqlite` strictly through `harness/tools/readonly-sql.mjs` (`readOnly: true`, `PRAGMA query_only = ON`, comment/literal-aware statement checks, and forbidden write-keyword blocking).
- **Isolated frozen grader**: `evaluators/answers.json` and `evaluators/sql-result.mjs` are never copied into `.demo/agent-workspace/`, and are hash-locked by `dsh-orchestrator`'s `freezeEvalSpecs` alongside `mutation.extraFrozenFiles`.
- **Full governance loop**: Trust-region `mutation` caps, L0 `preflight`, Search/Validation gating, and Fresh-Seed Holdout verification (`dsh-orchestrator verify`).

Requires **Node.js `>= 22`** (uses built-in `node:sqlite`, zero native C++ builds) and **Git**.

| Mode | Max task execs | Optimization tier | Cost | Goal |
| --- | --- | --- | --- | --- |
| `offline` | 42 arms (simulated) | **L1** (preset selection) | **Free** | Verify the full `orchestrator → eval → reader` loop with zero API keys |
| `quick` | **12** (no Canary) | **L1** (preset selection) | Very low (preview by default; pass `--live`) | Lowest-cost first live Harness RSI check (2 Search / 1 Val / 1 Holdout) |
| `minimal` | **54** (Canary enabled) | **L1** (preset selection) | Low (preview by default; pass `--live`) | Full MiniShop live RSI experiment with built-in deterministic proposer |
| `autonomous` | **126** (Canary enabled) | **L2** (external CLI in isolated temp cwd) | Controlled (preview by default; pass `--live`) | Dynamic prompt generation via external CLI optimizer |

*(Note: L3 structural/tool/multi-agent harness rewriting is out of scope for this starter demo. `demo`'s preset strategies, simulated model, and 12-task MiniShop split exist for teaching, reproducibility, and low-cost verification — they do **not** represent the capability ceiling or final research paradigm of DSH Agent RSI. See [Design Philosophy](/introduction/design-philosophy).)*

### Step 1: Clone, install & run environment check (`doctor`)

```bash
git clone https://github.com/dsh-agent-rsi/demo.git
cd demo
npm ci
npm run doctor
```

Expected output (verified):

```text
DSH Agent RSI Demo — Environment Doctor
  Platform     : linux (x64)
  Node.js      : v22.23.5 [OK]
  node:sqlite  : DatabaseSync available [OK]
  git          : git version 2.56.1 [OK]
  dsh-replay   : 0.4.0 [OK]
  dsh-eval     : 0.4.1 [OK]
  dsh-reader   : 0.3.0 [OK]
  dsh-orchestrator: 0.4.1 [OK]
  dsh          : not installed (required for quick/minimal/autonomous only)
  Cred hints   : (none detected; pass --account if logged into DSH)
  Auth check   : not_checked (mode=not_checked)
  Proposer env : not set (required for autonomous mode)
  Detected CLI : (none detected)

  Mode         | Runtime | CredHint | Auth         | Proposer | Ready
  ------------ | ------- | -------- | ------------ | -------- | -----
  offline      | YES     | YES      | not_required | YES      | YES
  quick        | NO      | NO       | not_checked  | YES      | NO
  minimal      | NO      | NO       | not_checked  | YES      | NO
  autonomous   | NO      | NO       | not_checked  | NO       | NO

  Note: Doctor checks local existence only and makes no paid API calls; --verify-auth probes `dsh --help` only.
```

*(Note: `dsh-agent-rsi/demo` installs all four `@dsh-agent-rsi/*` CLIs locally via `npm ci`, so no global install is needed. `@dsh-agent-rsi/demo` is not published to npm yet; install by cloning the repository.)*

### Step 2: Run the complete RSI loop offline (zero API keys)

```bash
npm run offline
npm run report
```

Verified output (local workspace paths shown relative to `./`):

```text
DSH Agent RSI — Offline Experiment (simulated model, real SQLite DB)

[1/6] Preparing environment
  SQLite database generated (seed=20260401, sha256=e61d4eabf925)
  Read-only policy verified (160 orders readable, DELETE blocked)
  12 tasks loaded (6 search / 3 validation / 3 holdout)

[2/6] Recording baseline
  Search pass rate: 3/6

[3/6] Analyzing failures
  Detected missing_refund_filter (2 task(s))
  Detected wrong_join_fanout (1 task(s))

[4/6] Proposing improvements (L1 presets)
  candidate-a-schema-first: Inspect schema and distinct status/flag values before querying to eliminate wrong column assumptions and missing status filters.
  candidate-b-semantic-verify: Pre-aggregate child tables per key in CTEs and subtract approved refunds from captured payments to prevent JOIN fan-out and refund leakage.

[5/6] Evaluating candidates (with Canary fast-fail when enabled)
  candidate-a-schema-first: Search 4/6 | Val: 2/3 — admitted
  candidate-b-semantic-verify: Search 5/6 | Val: 3/3 — admitted

[6/6] Holdout verification & integrity check
  Baseline (Fresh Seed): 1/3
  Candidate (candidate-b-semantic-verify): 2/3 — improved
  Verdict: improved — Admitted "candidate-b-semantic-verify" (50.0% -> 83.3% on Search); Holdout verdict: improved (33.3% -> 66.7%).
  DB integrity: verified (e61d4eabf925)
  Arms: 42 | Model calls: 159
  Reports generated:
    - ./.demo/runs/offline/<runId>/reports/demo-summary.html
    - ./.demo/runs/offline/<runId>/reports/demo-summary.md
    - ./.demo/runs/offline/<runId>/archive/summary.md
```

And `npm run report` prints the `Run ID`, stage-level verdicts, and portable relative artifact paths:

```text
DSH Agent RSI Demo — Latest Report (OFFLINE)
  Run ID     : <runId>
  Verdict    : improved
  Search     : improved
  Validation : admitted
  Holdout    : improved
  Headline   : Admitted "candidate-b-semantic-verify" (50.0% -> 83.3% on Search); Holdout verdict: improved (33.3% -> 66.7%).
  Best       : candidate-b-semantic-verify
  DB Hash    : verified
  Files      :
    - ./.demo/runs/offline/<runId>/reports/demo-summary.html
    - ./.demo/runs/offline/<runId>/reports/demo-summary.md
    - ./.demo/runs/offline/<runId>/archive/summary.md
    - ./.demo/runs/offline/<runId>/archive/candidates/candidate-b-semantic-verify/reports/aggregate.html
    - ./.demo/runs/offline/<runId>/archive/candidates/candidate-b-semantic-verify/reports/aggregate.md
```

Open `./.demo/runs/offline/<runId>/reports/demo-summary.html` (CSP-isolated summary) and `./.demo/runs/offline/<runId>/archive/candidates/candidate-b-semantic-verify/reports/aggregate.html` (`dsh-reader` report) in your browser. Notice how the framework progressed **Search `3/6 → 4/6 (candidate-a-schema-first) → 5/6 (candidate-b-semantic-verify)`**, surfaced both compound failure root causes (`missing_refund_filter`, `wrong_join_fanout`), checked Validation (`2/3` and `3/3`), verified generalization on Fresh-Seed Holdout (**`1/3 → 2/3`, `improved`**), and verified the SQLite SHA-256 hash remained unchanged.

### Step 3: Preview costs & switch to real models (`quick`, `minimal`, `autonomous`)

All paid modes (`quick`, `minimal`, `autonomous`) **preview execution counts and estimated cost by default** — zero model calls are made unless you explicitly pass `--live`.

```bash
# Safe preview (zero API cost) — prints stage counts, call ceiling & estimated USD range
npm run quick -- --account
```

Verified preview output (`--account`, `deepseek-flash` built-in rate card):

```text
  TOTAL (min .. max)   : 7 .. 12
  Model calls ceiling  : <= 72 (incl. 0 proposer call(s))
  Est. cost (off-peak) : $0.0261 – $0.0594
  Est. cost (peak)     : $0.0522 – $0.1188
```

Once `dsh` `0.3.x` is installed and authenticated (`modes.<mode>.readyToExecute === true` in `npm run doctor -- --json`), explicitly pass `--live` and a budget guard:

```bash
# Quick mode (12 max execs, L1 preset selection)
npm run quick -- --live --account --max-total-model-calls 60

# Minimal mode (54 max execs, Canary enabled, L1 preset selection)
npm run minimal -- --live --account --max-cost-usd 0.50

# Autonomous mode (126 max execs, Canary enabled, L2 external CLI in isolated temp cwd)
DSH_DEMO_PROPOSER_CMD="claude -p" npm run autonomous -- --live --account --max-total-model-calls 300
```

::: tip Windows PowerShell flag forwarding (`npm.ps1`)
In Windows PowerShell, `npm run ... -- --flag` can silently drop forwarded `--` arguments. Always use `npm.cmd` or invoke Node directly:

```powershell
npm.cmd run quick -- --live --account --max-total-model-calls 60
# or cross-platform:
node --disable-warning=ExperimentalWarning scripts/run.mjs quick --live --account --max-total-model-calls 60
```

Because paid modes now default to preview-only without `--live`, dropped arguments will never trigger accidental billing.
:::

Useful flags include `--live`, `--dry-run`, `--quick`, `--provider`, `--model`, `--reasoning-effort`, `--repeats`, `--max-steps`, `--max-rounds`, `--max-candidates`, `--max-replay-calls`, `--max-total-model-calls`, `--max-cost-usd`, `--input-price-per-1m`, `--output-price-per-1m`, `--proposer-cmd`, `--no-early-stop`, `--run-id`, `--mode`, `--out`, `--force`, `--resume`, and `--json`.

::: warning Honest verdicts, budget guards & model alignment
- **Five honest outcome verdicts + selection/skip reasons**: Every run reports `overall` (`improved` / `cost_improved` / `maintained` / `regressed` / `inconclusive`) alongside separate `search`, `validation`, and `holdout` verdicts, plus `validationPassedCandidates`, `admittedCandidates`, `selectedCandidateId`, `selectionReason`, and `holdoutSkipReason`. When a validation-passing candidate ties `seed` and `seed` wins Occam tie-breaking, the report records `overall: "maintained"`, `selectionReason: "seed_preferred_over_admitted"`, and `holdoutSkipReason: "seed_preferred"` instead of "no candidate passed".
- **Hard limits, per-candidate budget recalculation & early stop**: `maxSteps` (on `compare`/`run` branches only; `dsh-replay record` ignores `--max-steps`), `maxRounds`, `maxCandidates`, and `maxReplayCalls` are enforced strictly. Between rounds, `demo` recomputes per-candidate replay requirements (`computeCandidateReplayRequirements`: Search, canary reuse, Validation, Holdout reserve) and checks `orchestrator`'s `budgetExhaustedDimension === "maxReplayCalls"` so multi-candidate runs do not stop prematurely when call budget remains. The built-in proposer only triggers 100% Search pass-rate early stop for eligible, validation-passing candidates; pass `--no-early-stop` for efficiency experiments.
- **Estimated/soft budget guards & telemetry separation**: `--max-total-model-calls` and `--max-cost-usd` are estimated/soft checkpoints checked between tasks and candidates (note: call upper-bound estimates assume `maxSteps` on record arms even though `dsh-replay record` ignores `--max-steps`). Usage totals track per-field `usageMissingCounts`, keep all-`null` optional fields (like unreported `reasoningTokens: null`) as `null` — never `0` — and separate `billableUsageComplete` from `telemetryComplete` / `usageComplete` (unreported optional telemetry does not imply extra billing). Missing billable usage or unmetered proposer calls set `budgetSummary.costKnown: false` (`estimatedCostUsd: null`), never `$0`.
- **Model provenance & alignment**: `--provider`, `--model`, and `--reasoning-effort` are forwarded natively to `dsh-replay record` (`replay >= 0.4.0`, with graceful fallback on older `0.2.1` installs). `models` separates runtime-observed `arm.model` from config-inferred `arm.variant.model` (`recordSource` / `evaluateSource`: `"observed" | "inferred" | "unknown"`), scans Holdout `replay-compare.json` artifacts, labels inferred entries explicitly, and returns `aligned: null` unless both sides are observed.
- **No guaranteed improvement & McNemar power**: On live runs, every candidate may be rejected or inconclusive. Holdout sessions are recorded lazily only when a non-seed candidate is admitted and budget remains. Because MiniShop uses small splits (**6 Search / 3 Validation / 3 Holdout**), exact one-sided McNemar is configured with `required: false` (`alpha = 0.05` requires at least `5` discordant tasks).
:::

### Step 4: Export portable reports, reset & AI agent entry

Because each run writes to `.demo/runs/<mode>/<runId>/` with relative POSIX links, you can save a portable copy of `reports/`, `archive/` (excluding `wt/`), and metadata **before** resetting so links keep working after cleanup:

```bash
npm run export -- --out ./saved-run
```

Both initialization (e.g., custom `DSH_DEMO_HOME`) and `reset` verify a valid `.dsh-demo-root` marker and refuse non-empty unmarked directories. When you are finished, safely restore read-only permissions on frozen harness snapshots and remove known demo artifacts (skipping unrelated files):

```bash
npm run reset
```

Operating via Codex, Claude Code, or another coding agent? Point it straight to [`dsh-agent-rsi/demo` `AGENTS.md`](https://github.com/dsh-agent-rsi/demo/blob/main/AGENTS.md), which defines the exact safe workflow (`doctor --json` → `quick --account --json` preview → `offline --json` → budgeted `--live` runs → `export` → `reset`) and anti-tampering boundaries.

### Optional: Real Engineering Benchmark with Terminal-Bench `v4.1.0` (Fresh-Episode via Harbor)

When MiniShop is already saturated by your base model, [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) also includes a **Terminal-Bench `v4.1.0`** P0 integration (`harbor-framework/terminal-bench`, pinned commit `4070d6cef56a7d20cb5dc98d5e10ada88a6b9440`) using a **Node.js Adapter + optional Harbor CLI (`>=0.31.0`) + local Docker** architecture that keeps all four core `@dsh-agent-rsi/*` packages pure Node.js:

- **Fresh-Episode semantics**: Every arm runs from a fresh Docker container with official `separate`-mode verifiers (`executionMode: "fresh_episode"`, `validity: "fresh_episode"`, `0` record arms) rather than forking a recorded Git checkpoint.
- **P0 `smoke` split (`2/1/1`, single-service 2 CPU / 4 GB)**: Search (`bun-sourcemap-leak`, `session-window-debug`), Validation (`risk-scorer-replay`), Holdout (`mvcc-lsm-compaction`). Multi-service (`payments-pipeline-fix`, `nextjs-performance`, `legacy-utility-triage`) and high-resource tasks are excluded from the lightweight smoke split.
- **Host Vault & API-key-only isolation**: Tasks are sparse-checked-out on demand into `.demo/vault/benchmarks/terminal-bench-4.1/` (`0700`); only Search `instruction.md` files are projected into `<runDir>/public-search-tasks/`. Terminal-Bench **refuses `--account`** (never mounting host `~/.dsh` into containers) and requires an API key env var (`--api-key-name` supported) or a trusted `--base-url` proxy.

```bash
# 1. Sparse-checkout pinned v4.1.0 tasks & check Docker / Harbor CLI / Vault integrity
npm run tbench:fetch
npm run tbench:doctor

# 2. Zero-API-cost Oracle + NOP Docker verifier self-check
npm run tbench:doctor -- --verify-oracle --task bun-sourcemap-leak

# 3. Safe dry-run preview (0 paid calls)
npm run tbench:smoke -- --model deepseek-flash

# 4. Live P0 smoke run (API key or --base-url proxy ONLY; explicit --live required)
DEEPSEEK_API_KEY="sk-..." npm run tbench:smoke -- --live --model deepseek-flash --max-steps 30 --max-total-model-calls 240 --max-cost-usd 1.00

# 5. Autonomous L2 prompt search on isolated Search-only instructions
DEEPSEEK_API_KEY="sk-..." DSH_DEMO_PROPOSER_CMD="<cmd>" npm run tbench:autonomous -- --live --model deepseek-flash --max-steps 30 --max-total-model-calls 450 --max-cost-usd 2.00
```

---

## Route B: Lightweight Static Offline Demo

If you only want to verify `dsh-eval` and `@dsh-agent-rsi/reader` without running SQLite or `dsh-orchestrator`, this route evaluates two sanitized, synthetic `replay compare` artifacts (`3` repeats each, `baseline` vs `guided-diff`). All paths and session IDs are synthetic (`/workspace/demo/...`).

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

## Route C: Custom Live Experiment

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
- You have inspected `notRestored` boundaries and diffs in `dsh-reader`, and (for multi-round campaigns) had the host verify the final candidate via `dsh-orchestrator verify --holdout holdout.yaml --archive ./archive`.
