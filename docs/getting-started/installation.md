# Installation

All four DSH Agent RSI packages require **Node.js >= 22**.

<!-- BEGIN:AUTO:INSTALL_TABLE -->
| Component | Published on npm? | Verified install source |
| --- | --- | --- |
| `@dsh-agent-rsi/replay` | Yes (`0.2.1`) | `@dsh-agent-rsi/replay@0.2.1` |
| `@dsh-agent-rsi/eval` | Yes (`0.3.0`) | `@dsh-agent-rsi/eval@0.3.0` |
| `@dsh-agent-rsi/reader` | Yes (`0.3.0`) | `@dsh-agent-rsi/reader@0.3.0` |
| `@dsh-agent-rsi/orchestrator` | Yes (`0.3.2`) | `@dsh-agent-rsi/orchestrator@0.3.2` |
<!-- END:AUTO:INSTALL_TABLE -->

## Prerequisites

- **All workflows**: Node.js `>= 22` and Git.
- **Live Replay (`record`, `run`, `compare`)**: [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh` `0.3.x`, tested with `0.3.0-rc.5`) and either API credentials or a saved DeepSeek account (`--account`).
- **Offline demo / Eval / Reader only**: DeepSeek Harness is **not** required.

## Install Standalone CLIs

<!-- BEGIN:AUTO:INSTALL_COMMANDS -->
```bash
# From npm
npm install -g @dsh-agent-rsi/replay@0.2.1 @dsh-agent-rsi/eval@0.3.0 @dsh-agent-rsi/reader@0.3.0 @dsh-agent-rsi/orchestrator@0.3.2
```
<!-- END:AUTO:INSTALL_COMMANDS -->

Verify installation:

```bash
dsh-replay --version
dsh-eval --version
dsh-reader --version
dsh-orchestrator --version
```

Each CLI also installs an alias (`dsh-rsi-replay`, `dsh-rsi-eval`, `dsh-rsi-reader`, `dsh-rsi-orchestrator`).

## Optional: Install as DeepSeek Harness Plugins

<!-- BEGIN:AUTO:DSH_PLUGINS -->
### Ambient recording plugin (`replay`)

If you want recording available whenever you run `dsh headless` directly (it stays idle until `DSH_REPLAY_STORE` is set to an absolute path):

```bash
dsh plugin --profile headless add @dsh-agent-rsi/replay@0.2.1
```

### Web/Desktop viewer plugin (`reader`)

Claims `*.replay.json` and `*.eval.json` files inside the session workspace and adds a **DSH Reader** sidebar tab:

```bash
dsh plugin --profile web add @dsh-agent-rsi/reader@0.3.0
```
<!-- END:AUTO:DSH_PLUGINS -->

## Choose What to Install

- **Just exploring / zero cost**: Clone [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) and run `npm ci && npm run offline` (installs all four core tools locally with zero global install), or run the lightweight static `examples/offline-rsi-demo` (`eval` + `reader` only) — see [Quick Start](/getting-started/quick-start).
- **Evaluating existing JSON artifacts**: Install `eval` + `reader`.
- **Running live Harness experiments**: Install all four (`replay`, `eval`, `reader`, `orchestrator`) plus `dsh` `0.3.x`.
