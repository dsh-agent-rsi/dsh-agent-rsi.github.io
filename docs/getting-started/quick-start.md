# Quick Start

Want to see the full `replay → eval → reader → orchestrator` loop in under two minutes with **zero API keys**?

## 1. Run the Minimal RSI Framework (`dsh-agent-rsi/demo`)

Requires Node.js `>= 22` and Git:

```bash
git clone https://github.com/dsh-agent-rsi/demo.git
cd demo
npm ci
npm run doctor
npm run offline
npm run report
```

This generates the deterministic **MiniShop SQLite** dataset (seed `20260401`, 6 Search / 3 Validation / 3 Holdout tasks), runs a full offline `orchestrator → eval → reader` loop with isolated read-only grading, verifies Fresh-Seed Holdout generalization, and writes HTML + Markdown reports (using portable relative links) into `./.demo/runs/offline/<runId>/`.

Paid modes preview counts and cost by default with zero billing (`npm run quick -- --account`). When you are ready to spend live model credits with `dsh` `0.3.x`, explicitly pass `--live` (`npm run quick -- --live --account --max-total-model-calls 60`, `npm run minimal -- --live --account --max-cost-usd 0.50`, or `DSH_DEMO_PROPOSER_CMD="claude -p" npm run autonomous -- --live --account --max-total-model-calls 300`; on Windows PowerShell use `npm.cmd` instead of `npm`). Save a portable copy with `npm run export -- --out ./saved-run` if needed, then clean up afterward with `npm run reset`.

## 2. Preview Pre-Generated Interactive Reports

You can also browse pre-generated reports from the lightweight static [`examples/offline-rsi-demo`](https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io/tree/main/examples/offline-rsi-demo) (`eval` + `reader` on 2 synthetic tasks × 3 repeats) directly on this site:
- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare (HTML)</a>
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare (HTML)</a>
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate (HTML)</a>

## 3. Command Cheatsheet (Live Pipeline)

Once you have `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh` `0.3.x` installed:

```bash
# Record a baseline session (optionally grouped under --project)
dsh-replay record --project bench-a --task greet-bug "Fix the empty-input bug in src/greet.js and add a test." > recorded.json

# Inspect recorded checkpoints & multi-agent DAG tree (offline)
dsh-replay list --project bench-a
dsh-replay inspect --id "$ID" --project bench-a --tree

# Run a 3-repeat interleaved A/B comparison from checkpoint $CUT
dsh-replay compare --id "$ID" --project bench-a --event "$CUT" \
  --name guided-diff \
  --system "Check edge cases and add a minimal focused unit test." \
  --max-steps 6 --repeats 3 > compare.replay.json

# Evaluate and render reports
dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
dsh-reader aggregate.eval.json --out eval-aggregate.html --force

# Or run a resumable L0/L1/L2/L3/Holdout campaign via Orchestrator
dsh-orchestrator discover --project bench-a --strategy auto
dsh-orchestrator run --config campaign.yaml --archive ./archive
dsh-orchestrator verify --holdout holdout.yaml --archive ./archive  # Host-only
```

## 4. Two AI Operating Modes

- **Mode A — Agent as Proposer**: Plug an external AI into `dsh-orchestrator` (`proposer.command`) for bounded, standardized loops.
- **Mode B — Agent as Autonomous Researcher**: Let a frontier AI agent call `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh-orchestrator` directly with its own search algorithm and research workflow.

Next: read [Design Philosophy](/introduction/design-philosophy), [Architecture & Operating Modes](/introduction/architecture), the [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide), or the full walkthrough in [Your First RSI Experiment](/getting-started/first-rsi-experiment).
