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

<!-- BEGIN:AUTO:DEMO_DEPS -->
- `@dsh-agent-rsi/eval`: `0.4.0` (npm)
- `@dsh-agent-rsi/reader`: `0.3.0` (npm)
<!-- END:AUTO:DEMO_DEPS -->

## Run in 2 commands

Requires Node.js >= 22.

```bash
npm install
npm run demo
```

Outputs are written to `./out/`:
- `out/task-1.eval.json`, `out/task-2.eval.json`, `out/all-tasks.eval.json`
- `out/aggregate.eval.json`
- `out/replay-compare.html`
- `out/eval-compare.html`
- `out/eval-aggregate.html`
- `out/eval-aggregate.md`
