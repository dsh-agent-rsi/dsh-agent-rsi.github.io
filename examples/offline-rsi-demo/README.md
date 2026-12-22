# Offline RSI Demo

A self-contained, zero-API-key demonstration of the **DSH Agent RSI** evaluation and review pipeline (`dsh-eval` + `dsh-reader`).

## What it includes

- `data/task-1-greet-empty.replay.json` — synthetic `replay compare` output (`3` repeats: `baseline` vs `guided-diff`) on `fix-empty-greeting`
- `data/task-2-parse-port.replay.json` — synthetic `replay compare` output (`3` repeats: `baseline` vs `guided-diff`) on `validate-port-range`
- `evaluation.yaml` — declarative spec combining `metric`, `diff`, and deterministic `external` (`judges/check-patch.mjs`) evaluators
- `aggregate.yaml` — repeat reliability, Wilson 95% CI, MAD noise gates, and advisory exact one-sided McNemar config
- `run-demo.mjs` — runs `validate → compare → aggregate → reader` and prints a concise summary

All paths and session IDs are purely synthetic (`/workspace/demo/...`). No model calls or DeepSeek Harness installation are required.

## Dependency pinning

- `@dsh-agent-rsi/eval`: `0.1.0` (npm)
- `@dsh-agent-rsi/reader`: `git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95` (npm publish pending)

## Run in 2 commands

Requires Node.js >= 22 (and Git so `npm` can fetch the pinned `reader` commit).

```bash
npm install   # On npm 12+, pass: npm install --allow-git=all
npm run demo
```

Outputs are written to `./out/`:
- `out/task-1.eval.json`, `out/task-2.eval.json`, `out/all-tasks.eval.json`
- `out/aggregate.eval.json`
- `out/replay-compare.html`
- `out/eval-compare.html`
- `out/eval-aggregate.html`
- `out/eval-aggregate.md`
