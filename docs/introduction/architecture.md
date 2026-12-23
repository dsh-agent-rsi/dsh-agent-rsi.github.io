# Architecture & Operating Modes

DSH Agent RSI follows an **AI-first, small-tools, explicit-contract** architecture. Each core tool runs independently over CLI / JSON v1, while composing cleanly into higher-level research loops. For the core principles and boundaries behind this architecture, read [Design Philosophy](/introduction/design-philosophy).

## System Layers

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │            Research Intelligence (Frontier AI Agents)               │
  │  Form hypotheses · Design experiments · Build candidates & methods  │
  │       (Humans define objectives, budgets, boundaries & review)      │
  └────────────────────────┬──────────────────────────┬─────────────────┘
                           │ Mode A                   │ Mode B
                           │ (Agent as Proposer)      │ (Autonomous Researcher)
                           ▼                          │
  ┌──────────────────────────────────────┐            │
  │      @dsh-agent-rsi/orchestrator     │            │
  │  Optional default loop, discovery,   │◄───────────┤  Direct JSON v1 / CLI
  │  snapshots, trust region & archive   │            │  control & custom loops
  └───────────────────┬──────────────────┘            │
                      │ JSON v1                       ▼
                      ▼                 ┌──────────────────────────────┐
  ┌─────────────────────────────────────┴──────────────────────────────┐
  │  @dsh-agent-rsi/replay  —  Controlled forks & counterfactual runs  │
  │  @dsh-agent-rsi/eval    —  Independent gates & statistical rigor   │
  │  @dsh-agent-rsi/reader  —  Shared human/AI review & reports        │
  └────────────────────────────────────────────────────────────────────┘
                      │
                      ▼
        DeepSeek Harness (dsh 0.3.x) + Git worktree
```

## Two Primary AI Operating Modes

### Mode A — Agent as Proposer

An external AI agent plugs into `dsh-orchestrator` as `proposer.command`. Orchestrator manages the experiment loop: checkpoint discovery, L0 `preflight`, L1 `canary`, L2 full search, sanitized L3 `validation`, immutable snapshots, archive state, and Fresh-Seed `holdout` (`verify`).

```text
dsh-orchestrator ──(sanitized Search history JSON)──► AI Proposer CLI
                 ◄──(candidate proposals JSON)───────
                 ──► replay ─► eval ─► reader ─► archive/
```

- **Best for**: Standardized, low-cost, bounded autonomous optimization experiments where strict loop enforcement is desired.
- **Available today**: Supported via `proposer.command` in `campaign.yaml` (demonstrated in `dsh-agent-rsi/demo` `autonomous` mode with `--proposer-cmd` / `DSH_DEMO_PROPOSER_CMD`).

### Mode B — Agent as Autonomous Researcher

An external frontier AI agent operates `dsh-replay`, `dsh-eval`, `dsh-reader`, and `dsh-orchestrator` directly — choosing its own research plan, search algorithm, ablation design, candidate construction, failure analysis, and follow-up experiments.

```text
Frontier AI Agent ──► dsh-replay (list / inspect / replay / fork / compare)
                  ──► dsh-eval   (validate / evaluate / compare / aggregate)
                  ──► dsh-reader (HTML / Markdown snapshots for human review)
                  ──► dsh-orchestrator (optional discover / verify / archive)
                  ──► Custom scripts (own search, bandit, evolution, meta-eval)
```

- **Best for**: Open-ended research, custom search algorithms, Cordis plugin redesign, multi-agent experiments, and meta-optimization (Level 2–3).
- **Available today**: Enabled via CLI `--json` v1 contracts, plain-file archives, and offline inspection tools. See the [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide).
- **Still evolving**: OS-level sandboxing against same-host agents, cross-campaign experiment memory indexes, subagent-to-parent re-injection, and standardized meta-evaluation harnesses remain on the [Roadmap](/research/validity-and-limitations#roadmap).

## Role of Each Module (Research Perspective)

- **[Replay](/components/replay)** — Controlled experimentation and counterfactual branching. Captures Git checkpoints, replays traces offline, forks identical boundaries (`step/start` or `step/end`), and accounts for multi-agent trees. Runtime and `notRestored` validity limits still apply.
- **[Eval](/components/eval)** — Objective experimental feedback and independent verification. Separates quality gains, cost changes, paired regressions, sampling variance, and insufficient evidence (`underpowered`) so agents cannot reward-hack completion status.
- **[Reader](/components/reader)** — Shared review layer for humans and AI. Renders XSS-isolated HTML/Markdown reports, DAGs, and comparison views from JSON v1 artifacts. *Note*: Reader produces human-readable views; machine-readable experimental data comes directly from `replay`, `eval`, and `orchestrator`.
- **[Orchestrator](/components/orchestrator)** — Programmable orchestration, candidate management, and evolutionary execution infrastructure. Built-in strategies (`pareto`, `explore_ucb`, `best`, `latest_admitted`, tiered screening) are **optional defaults and baselines**, not the sole research decision center.

## Core Engineering Guardrails

1. **Counterfactual fairness before statistics**: Branch baseline and treatment arms from the exact same immutable Git tree and history prefix, interleaving repeats to reduce temporal drift.
2. **Trust-region & anti-tampering separation**: Immutable `candidates/<id>/harness/` snapshots (SHA-256 verified before/after each task), structural `mutation` budgets, frozen eval specs/overlays (`freezeEvalSpecs`), and separated Search / sanitized Validation / Fresh-Seed Holdout splits (`holdoutHash`).
3. **Deterministic gates before LLM judges**: Hard gates (`metric`, `diff`, `command`), paired `regression_gate`, and unconditional `binary.error > 0` guards run with zero model SDK dependencies.
4. **Never hide missing data or collapse metrics**: Missing counters stay `null` (`inconclusive`), `reasoningTokens` is never summed into `outputTokens`, and `verdict.score` defaults to `null`.
5. **Zero-trust rendering**: `dsh-reader` treats every JSON string as untrusted text and sandboxes DSH Web/Desktop iframes without `allow-same-origin`.

## Organization Layout

| Repository | Purpose |
| --- | --- |
| `dsh-agent-rsi/.github` | Organization profile README, banners, and community metadata |
| `dsh-agent-rsi/dsh-agent-rsi.github.io` | Official site, bilingual VitePress wiki, static offline demo, auto-sync pipeline, `llms.txt`, and `SKILL.md` |
| `dsh-agent-rsi/replay` | Controlled experimentation & counterfactual branching CLI, multi-agent DAG & tree accounting |
| `dsh-agent-rsi/eval` | Independent evaluation & statistical aggregation engine |
| `dsh-agent-rsi/reader` | Read-only HTML/Markdown viewer, DAG/integrity/regression views, and DSH Web/Desktop plugin |
| `dsh-agent-rsi/orchestrator` | Programmable campaign orchestration, optional default strategies, snapshots, and resumable archive |
| `dsh-agent-rsi/demo` | Minimal runnable MiniShop SQLite entry demo (teaching & reproducibility — not the framework ceiling) |
