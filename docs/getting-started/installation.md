# Installation

All three DSH Agent RSI packages require **Node.js >= 22**.

<!-- BEGIN:AUTO:INSTALL_TABLE -->
| Component | Published on npm? | Verified install source |
| --- | --- | --- |
| `@dsh-agent-rsi/replay` | Yes (`0.1.5`) | `@dsh-agent-rsi/replay@0.1.5` |
| `@dsh-agent-rsi/eval` | Yes (`0.1.0`) | `@dsh-agent-rsi/eval@0.1.0` |
| `@dsh-agent-rsi/reader` | **Pending** | `git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95` |
<!-- END:AUTO:INSTALL_TABLE -->

## Prerequisites

- **All workflows**: Node.js `>= 22` and Git.
- **Live Replay (`record`, `run`, `compare`)**: [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh` `0.3.x`, tested with `0.3.0-rc.4`) and either API credentials or a saved DeepSeek account (`--account`).
- **Offline demo / Eval / Reader only**: DeepSeek Harness is **not** required.

## Install Standalone CLIs

<!-- BEGIN:AUTO:INSTALL_COMMANDS -->
```bash
# From npm
npm install -g @dsh-agent-rsi/replay@0.1.5 @dsh-agent-rsi/eval@0.1.0

# Pinned to verified GitHub commit (npm publish pending)
npm install -g git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```

::: warning npm 12+ requires `--allow-git=all`
Starting with npm 12, fetching Git dependencies is disabled by default (`EALLOWGIT`). If you see `Fetching packages of type "git" have been disabled`, pass `--allow-git=all`:

```bash
npm install -g --allow-git=all git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```
:::
<!-- END:AUTO:INSTALL_COMMANDS -->

Verify installation:

```bash
dsh-replay --version
dsh-eval --version
dsh-reader --version
```

Each CLI also installs an alias (`dsh-rsi-replay`, `dsh-rsi-eval`, `dsh-rsi-reader`).

## Optional: Install as DeepSeek Harness Plugins

### Ambient recording plugin (`replay`)

If you want recording available whenever you run `dsh headless` directly (it stays idle until `DSH_REPLAY_STORE` is set to an absolute path):

```bash
dsh plugin --profile headless add @dsh-agent-rsi/replay@0.1.5
```

### Web/Desktop viewer plugin (`reader`)

Claims `*.replay.json` and `*.eval.json` files inside the session workspace and adds a **DSH Reader** sidebar tab:

```bash
dsh plugin --profile web add git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```

## Choose What to Install

- **Just exploring / zero cost**: Run the [offline demo](/getting-started/quick-start) (installs only `eval` + pinned `reader` locally).
- **Evaluating existing JSON artifacts**: Install `eval` + `reader`.
- **Running live Harness experiments**: Install all three (`replay`, `eval`, `reader`) plus `dsh` `0.3.x`.
