# Architecture & Design Philosophy

DSH Agent RSI follows a **small-tools, explicit-contract** architecture. Each repository can be installed and tested independently, yet all four compose smoothly through Unix pipes or stdin/stdout JSON v1 payloads.

## System Architecture

```text
  DeepSeek Harness (dsh 0.3.x) + Git worktree
                     │
                     ▼
        ┌────────────────────────────────┐
        │   @dsh-agent-rsi/orchestrator  │   Discovers safe checkpoints (--strategy)
        │       (dsh-orchestrator)       │   Manages lineage, Pareto, resume archive
        └────────────┬───────────────────┘
                     │  JSON v1 (discover / run / resume / report)
                     ▼
        ┌────────────────────────────────┐
        │      @dsh-agent-rsi/replay     │   Checkpoints, forks, A/A & A/B runs
        │          (dsh-replay)          │   Full-tree DAG, subagent attribution
        └────────────┬───────────────────┘
                     │  JSON v1 (replay / compare / run / inspect / fork)
                     ▼
        ┌────────────────────────────────┐
        │       @dsh-agent-rsi/eval      │   Validates YAML/JSON specs (version: 1)
        │           (dsh-eval)           │   Gates, tree deltas, Wilson/MAD/McNemar
        └────────────┬───────────────────┘
                     │  JSON v1 (validate / evaluate / compare / aggregate)
                     ▼
        ┌────────────────────────────────┐
        │      @dsh-agent-rsi/reader     │   Read-only HTML & Markdown reports
        │          (dsh-reader)          │   DAG views & sandboxed iframe plugin
        └────────────────────────────────┘
```

## Core Design Principles

1. **Counterfactual fairness before statistics**: Branch baseline and treatment arms from the **exact same immutable Git tree and history prefix**, interleaving repeat execution (`repeat 1` across all variants, then `repeat 2`, etc.) to reduce temporal drift.
2. **Deterministic gates before LLM judges**: Hard constraints (`status == completed`, `toolErrors == 0`, allowed/forbidden diff paths, unit tests via `command`) run without model SDKs. External LLM judges or blind pairwise checks plug in cleanly via stdin/stdout JSON (`scope: "pairwise"`, `swap_order: true`).
3. **Never hide missing data or collapse metrics**: Missing token counters stay `null` (rendered as `N/A`, never coerced to `0`). `reasoningTokens` is **never** summed into `outputTokens`. Top-level `verdict.score` defaults to `null`. Partial multi-agent tree metrics (`accountingComplete: false`) never fall back to root-only cost.
4. **Separate exploration from infrastructure**: DSH Agent RSI provides reliable instrumentation, evaluation, orchestration, and review — leaving hypothesis generation to **any** human or external AI agent.
5. **Dual human + machine interfaces**: Every CLI provides human-readable reports (`dsh-reader`) alongside strict JSON v1 contracts (`--json` mode) plus [`llms.txt`](/agent-integration/overview) and `skills/harness-rsi/SKILL.md`.
6. **Zero-trust rendering**: `dsh-reader` treats every string inside a JSON artifact (`finalText`, diffs, prompts, errors, file paths) as untrusted text, escaping HTML/Markdown and sandboxing DSH Web/Desktop iframes without `allow-same-origin`.

## Organization Layout

| Repository | Purpose |
| --- | --- |
| `dsh-agent-rsi/.github` | Organization profile README, banners, and shared community metadata |
| `dsh-agent-rsi/dsh-agent-rsi.github.io` | Official website, bilingual VitePress wiki, offline demo, auto-sync pipeline, `llms.txt`, and `harness-rsi` skill |
| `dsh-agent-rsi/replay` | Checkpoint recorder, multi-agent DAG & full-tree accounting, isolated subagent replay, workspace attribution |
| `dsh-agent-rsi/eval` | Declarative evaluation engine, tree/subagent resource deltas, Pareto/admission logic, statistical aggregator |
| `dsh-agent-rsi/reader` | Read-only HTML/Markdown viewer, multi-agent DAG views, and DSH Web/Desktop plugin |
| `dsh-agent-rsi/orchestrator` | Evolutionary RSI orchestrator, `discover` checkpoint strategies, Pareto frontier, and resumable filesystem archive |
