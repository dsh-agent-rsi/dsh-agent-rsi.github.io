# What is DSH Agent RSI?

**DSH Agent RSI** is a composable toolkit for **measurable Harness Recursive Self-Improvement (RSI)** on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

When you optimize a coding agent, you rarely change model weights — you change the **harness**: system prompts, steering instructions, skills, tool policies, model routing, reasoning effort, or Cordis plugin patches.

## Why Harness RSI?

Most harness changes today are judged by gut feeling:
- You tweak a prompt, re-run one task, and hope it got better.
- Even when it passes, you do not know whether the gain came from your change or from model sampling variance.
- Re-running an entire multi-turn session wastes tokens and lets early trajectory drift confound late-step comparisons.
- Raw JSON transcripts are great for automation but exhausting for humans to audit.

**DSH Agent RSI** fixes these four gaps with four focused, independently usable CLI tools connected by a single **JSON v1 contract** (supporting both single-agent and multi-agent execution trees):

| Component | Question it answers | Runs offline? |
| --- | --- | --- |
| **[`replay`](/components/replay)** | *What happened across the root and subagents, and what changes when I fork the exact same checkpoint with a variant?* | `inspect`, `replay`, `fork` are offline; `record`, `run`, `compare` invoke DSH |
| **[`eval`](/components/eval)** | *Did the branch actually pass required gates, avoid regressions, and clear sampling noise?* | Built-in `metric`, `diff`, `command`, and `aggregate` are deterministic |
| **[`reader`](/components/reader)** | *How can a human inspect DAGs, diffs, verdicts, token counts, and confidence intervals safely in one view?* | Always strictly read-only and offline |
| **[`orchestrator`](/components/orchestrator)** | *How do I discover safe checkpoints, run evolutionary batches, track the Pareto frontier, and resume campaigns?* | `validate`, `status`, `report` are offline; `discover`/`run` invoke sibling CLIs |

## What DSH Agent RSI is *not*

- It is **not** a closed optimization agent or proprietary benchmark harness. Any human or external model (Codex, Claude Code, DeepSeek Harness, or a custom script) owns hypothesis generation.
- It is **not** a composite leaderboard score. `dsh-eval` keeps `score: null` by default so quality, cost, and safety gates remain separate and transparent.
- It is **not** a full VM or OS sandbox. `replay` isolates Git working trees (`worktree-non-ignored`), not credentials, network access, processes, or external side effects.

## Where to go next

- Read [Architecture & Philosophy](/introduction/architecture) to see how the four components compose.
- Follow [Installation](/getting-started/installation) to pin exact verified versions.
- Complete [Your First RSI Experiment](/getting-started/first-rsi-experiment) in 5–10 minutes (with a zero-API-key offline demo).
