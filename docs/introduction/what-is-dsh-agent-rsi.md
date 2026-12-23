# What is DSH Agent RSI?

> DSH Agent RSI is an AI-first, agent-native experimental infrastructure for recursive self-improvement. It provides frontier AI agents with the tools to autonomously investigate, modify, evaluate, and improve agent harnesses, including the methods they use to discover improvements.

**Build the experimental infrastructure. Let intelligence discover how to improve.**

## Why an Experimental Infrastructure?

Modifying an agent's **harness** — prompts, steering instructions, skills, tool policies, context management, model routing, reasoning effort, or Cordis plugin code — often fails to scale when judged by ad-hoc runs:
- One manual run cannot separate real improvements from model sampling variance.
- Re-running whole sessions wastes budget and lets early drift confound late-step comparisons.
- Mixing candidate generation with final evaluation invites reward hacking and overfitting.
- Raw logs support scripts, while humans need concise views for supervision and auditing.

DSH Agent RSI solves this with **four small, composable CLIs over JSON v1** designed primarily for autonomous AI agents (and fully usable by humans for objective-setting, boundaries, and review):

| Component | Research Role | Offline? |
| --- | --- | --- |
| **[`replay`](/components/replay)** | Controlled experimentation & counterfactual branching across root and subagent trees | `list`, `inspect`, `replay`, `fork` offline; `record`/`run`/`compare` call DSH |
| **[`eval`](/components/eval)** | Objective feedback & independent verification (gates, regressions, noise, power) | Built-in `metric`, `diff`, `command`, and `aggregate` are deterministic |
| **[`reader`](/components/reader)** | Shared human/AI review layer (XSS-isolated HTML/Markdown reports & DAGs) | Always strictly read-only and offline |
| **[`orchestrator`](/components/orchestrator)** | Programmable orchestration & evolutionary execution (built-in strategies are optional defaults) | `validate`, `status`, `report` offline; `discover`/`run` invoke sibling CLIs |

## Humans & AI Working Together

**Humans define the objectives and experimental boundaries. AI agents discover how to improve.**

- **Frontier AI agents** act as the primary researcher: inspecting traces, forming hypotheses, proposing harness changes, running controlled experiments, and even inventing custom search algorithms (in **Mode A** as a Proposer or **Mode B** as an Autonomous Researcher).
- **Humans** stay in control of research goals, budgets, OS-level security boundaries, independent evaluation criteria, and final adoption decisions.

## What DSH Agent RSI is *not*

- It is **not** tied to a single optimization algorithm, model, or vendor. Built-in strategies (Pareto, UCB, static batches, tiered screening) are baselines and defaults — not the framework's ceiling.
- It is **not** a claim that autonomous search is already proven to beat hand-crafted methods. That is an explicit **research hypothesis** this infrastructure is built to test.
- It is **not** an OS sandbox. `replay` isolates Git worktrees (`worktree-non-ignored`), not credentials, network access, processes, or external side effects.

## Where to Go Next

- Read [Design Philosophy](/introduction/design-philosophy) for the five core principles and capability levels (L1 / L2 / L3).
- Read [Architecture & Operating Modes](/introduction/architecture) to compare **Mode A (Proposer)** and **Mode B (Autonomous Researcher)**.
- Read the [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide) if you are an AI agent operating this toolkit.
- Try [Your First RSI Experiment](/getting-started/first-rsi-experiment) using the minimal runnable [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) framework (free in `offline` mode).
