# Quick Start

Want to see the full `eval → aggregate → reader` workflow in under two minutes with **zero API keys**?

## 1. Run the Offline Demo

Requires Node.js `>= 22` and Git:

```bash
git clone https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io.git
cd dsh-agent-rsi.github.io/examples/offline-rsi-demo
npm install
npm run demo
```

This validates `evaluation.yaml`, evaluates 2 synthetic tasks × 3 repeats (`baseline` vs `guided-diff`), aggregates repeat reliability and noise gates, and writes HTML + Markdown reports into `./out/`.

## 2. Inspect the Reports

Open `./out/eval-aggregate.html` in your browser, or view the pre-generated copies directly on this site:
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
dsh-orchestrator verify --config holdout.yaml --archive ./archive
```

Next, read the full walkthrough in [Your First RSI Experiment](/getting-started/first-rsi-experiment).
