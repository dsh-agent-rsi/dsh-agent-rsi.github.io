# Design Philosophy

> DSH Agent RSI is an AI-first, agent-native experimental infrastructure for recursive self-improvement. It provides frontier AI agents with the tools to autonomously investigate, modify, evaluate, and improve agent harnesses, including the methods they use to discover improvements.

**Build the experimental infrastructure. Let intelligence discover how to improve.**

**Humans define the objectives and experimental boundaries. AI agents discover how to improve.**

## Primary Operator & Division of Responsibilities

The primary operator of DSH Agent RSI is a frontier AI agent capable of autonomous research, reasoning, coding, and tool use. Humans remain a first-class, fully supported user group — their core role shifts toward defining research objectives, managing compute and API budgets, setting security and trust boundaries, supervising experiments, and auditing findings.

| Responsibility | AI Agent (Primary Researcher) | Human (Objective & Boundary Owner) |
| --- | --- | --- |
| Research direction & bounds | Propose hypotheses, design experiments, iterate methods | Define goals, budgets, acceptable risk, and task scope |
| Execution & exploration | Invoke CLIs, inspect traces, build candidates, write optimizers | Approve live spend, OS isolation, and repository permissions |
| Independent verification | Read structured feedback, run ablations, judge evidence honestly | Maintain final evaluation specs, hidden tests, and Holdout |
| Oversight & synthesis | Record lineage, artifacts, and machine-readable logs | Review HTML/Markdown reports, audit validity, decide adoption |

## Five Core Design Principles

### 1. AI-First / Agent-Native

Every tool in the ecosystem is designed first for autonomous operation by AI agents:

- **CLI-first & composable tools**: Four small CLIs (`dsh-replay`, `dsh-eval`, `dsh-reader`, `dsh-orchestrator`) compose through Unix pipes or subprocess calls without requiring a GUI or hidden daemon state.
- **Machine-readable JSON v1 contracts**: Every control action accepts and emits versioned JSON (`--json` mode) with structured nonzero error envelopes.
- **Explicit state & artifacts**: Snapshots, diffs, evaluation results, candidate lineage, and campaign archives live as plain files on disk (`state.json`, `events.jsonl`, `*.replay.json`, `*.eval.json`).
- **Reproducible experiments & programmatic inspection**: Checkpoints anchor counterfactual forks to the exact same Git tree (`worktree-non-ignored`), while `inspect`, `replay`, `list`, and `status` run offline.
- **Structured feedback & resumable campaigns**: Evaluators return typed verdicts (`pass` / `fail` / `inconclusive` / `error`) and separated resource deltas; `orchestrator` archives resume safely via `--resume`.
- **Agent-readable documentation**: Entrypoints such as [`llms.txt`](/llms.txt), [`llms-full.txt`](/llms-full.txt), [`SKILL.md`](https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md), and the [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide) let zero-context agents discover contracts without chat history.

Human-readable HTML, Markdown, DAG visualizations, and sidebar plugins exist primarily for **supervision, review, debugging, and understanding research outcomes**. Designing AI-first never removes human usability, nor should UI ergonomics limit what autonomous agents can do.

### 2. Infrastructure Over Prescribed Algorithms

DSH Agent RSI prioritizes **general-purpose experimental infrastructure** over hard-coding any single optimization algorithm.

Built-in strategies — Pareto frontier selection, `explore_ucb`, static candidate batches, tiered `preflight`/`canary` screening, and `mutation` trust-region budgets — are **reliable defaults, reference implementations, and experimental baselines**. They do **not** define the ceiling of what the project can accomplish.

An external AI agent is free to decide and iterate on:

- How to diagnose failures and synthesize trace evidence
- How to formulate falsifiable hypotheses and design ablations
- How to generate candidates and choose parent harnesses
- How to allocate budgets across exploration and exploitation
- How to invent, combine, and replace search algorithms or mutation operators
- How to organize, inherit, query, revise, or discard research memory and research tools inside `research-workspace/`
- How to rewrite harness structure, plugins, and coordination policies
- How to refine its own research workflow and optimization methodology

Agents are encouraged to write, test, and iterate on their own optimization algorithms and research memory mechanisms inside controlled experimental boundaries.

To keep research both reproducible and open-ended, DSH separates **immutable experimental records** (`archive/public/`, maintained by infrastructure) from **revisable research cognition** (`research-workspace/`, owned by the AI agent). Within those records, **raw measured facts** (metrics, traces, `evaluationContext`, `comparability`) remain distinct from **researcher-supplied hypotheses** and **evolving interpretations** — interpretations may coexist in contradiction under different conditions, and may be revised, rebuilt, or discarded at any time. Core infrastructure does not prescribe a fixed memory schema, directory layout, summarization cadence, or injection workflow; new core primitives are considered only when empirical evidence demonstrates a cross-method infrastructure need that general-purpose filesystems and Git cannot cleanly address.

### 3. Frontier-Model Scalable

The infrastructure is intentionally **model-agnostic** and **algorithm-replaceable**. As frontier foundation models improve at long-horizon planning, autonomous coding, scientific reasoning, tool use, and multi-agent collaboration, the same experimental primitives should allow them to exercise higher levels of research autonomy without locking today's model limitations into permanent architecture.

> **Important epistemic boundary**: The claim that stronger autonomous research agents will discover better harnesses or search methods than fixed hand-crafted algorithms is a **design goal and testable research hypothesis** — not an empirically proven result.

### 4. Maximum Research Freedom Within Trustworthy Boundaries

Autonomy is only scientifically useful when the verification layer stays trustworthy. DSH Agent RSI draws a strict line between the **evolvable research surface** and **protected trustworthy infrastructure**:

| Evolvable Research Surface (High AI Freedom) | Protected Trustworthy Infrastructure (Independent) |
| --- | --- |
| System prompts, steering instructions, and skills | Final evaluation criteria & admission rules (`evaluation.yaml`, `aggregate.yaml`) |
| Tool-use policies, context management & memory mechanisms | Hidden tests, reference answers & overlays |
| Planning, verification & delegation strategies | Independent Fresh-Seed Holdout splits & `holdoutHash` |
| Multi-agent coordination & subagent topology | Snapshot integrity & anti-tampering (`freezeEvalSpecs`, SHA-256) |
| Harness plugins and code (e.g., Cordis `--patch`) | Permission modes & OS-level security isolation |
| Search algorithms, mutation operators & proposers | Hard resource, step, and cost caps |
| Research workflows & meta-optimization strategies | Traceable, append-only experiment records (`events.jsonl`, archives) |

AI agents **may** propose new auxiliary or diagnostic evaluators to understand failures, but they **must never** edit or bypass the final evaluation rules, hidden tests, or Holdout split to manufacture illusory gains.

*Note on current enforcement*: `dsh-orchestrator` provides hash locking (`freezeEvalSpecs`, immutable `candidates/<id>/harness/` snapshots), sanitized Validation feedback, and cross-split identity checks, **not** an OS-level sandbox. When running autonomous agents with local shell access, enforce filesystem and credential isolation at the OS/container level.

### 5. Open-Ended Self-Improvement

The long-term research direction is open-ended recursive self-improvement — optimizing not only task performance, but also the ability to discover, verify, and accumulate improvements over time:

| Level | Description | Current Status |
| --- | --- | --- |
| **Level 1 — Harness Optimization** | AI optimizes prompts, skills, tool policies, context management, and execution strategies | **Implemented** (`replay` `--system`/`--inject`/`--model`/`--reasoning-effort`/`--patch`, `eval`, `orchestrator`, `demo` L1 presets) |
| **Level 2 — Autonomous Agent Design** | AI autonomously designs and modifies agent architecture, code, workflows, and multi-agent coordination | **Partially extensible today** (Cordis `--patch`, multi-agent DAG accounting, isolated subagent replay, `demo` `autonomous` L2 prompt generation); subagent re-injection and full live validation remain ongoing work |
| **Level 3 — Recursive Meta-Improvement** | AI improves the research methods, optimizers, search strategies, and experimental workflows that produce future improvements — and validates higher research efficiency | **Long-term research vision** (enabled experimentally via replaceable `proposer.command` and direct Mode B CLI control; standardized meta-evaluation harness not yet built) |

We explicitly distinguish what is **implemented today**, what is **extensible through existing interfaces**, and what remains a **long-term research vision**. Unvalidated autonomous evolution is never described as solved.

## Where to Go Next

- [Architecture & Operating Modes](/introduction/architecture) — Compare **Mode A (Agent as Proposer)** and **Mode B (Agent as Autonomous Researcher)** with system diagrams.
- [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide) — Practical capability reference for frontier AI agents conducting independent research.
- [Validity, Known Limitations & Roadmap](/research/validity-and-limitations) — Exact reproducibility boundaries, statistical power limits, and architectural gaps still limiting autonomous AI research.
- [Orthogonal Research Directions & Optional Patterns](/research/orthogonal-research-directions) — Optional ideas intentionally kept outside core infrastructure and `demo`.
