# Architecture & Operating Modes

DSH Agent RSI follows an **AI-first, small-tools, explicit-contract** architecture designed as a **Programmable Agent RSI Lab Environment**. Each core tool runs independently over CLI / JSON v1, while composing cleanly into higher-level research loops. For the core principles and boundaries behind this architecture, read [Design Philosophy](/introduction/design-philosophy).

## Three Charter Principles (`v0.4`)

1. **Maximize research freedom**: Infrastructure does not hardcode complex evolutionary optimizers, reflection templates, or research-note directory layouts. Frontier agents can write their own search algorithms, ablation scripts, SQLite indices, and multi-parent crossover workflows inside a persistent Git `research-workspace`.
2. **Maximize experimental observability**: Within the authorized `search` split, agents can query graded, secret-redacted diagnostic traces (`summary | diagnostic | detailed`), tool inputs/outputs, candidate snapshot diffs, and per-task evaluator failure indices on demand.
3. **Preserve the independence of evidence**: Exploration policy (AI-controlled) is strictly separated from evidence policy (infrastructure-controlled) through a four-role sandbox topology, two-phase `Reserve -> Settle` hard budgets, dataset-bound `(project, validationDatasetHash)` Validation quotas, explicit `evaluationContext` comparability grades, and host-only Fresh-Seed Holdout verification.

## System & Four-Role Security Topology

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │        ① Research Intelligence (Frontier AI Agents / Proposer)      │
  │   RW: research-workspace/ · RO: archive/public/ · Allowlisted RPC   │
  │       (Humans define objectives, budgets, boundaries & review)      │
  └────────────────────────┬──────────────────────────┬─────────────────┘
                           │ Mode A                   │ Mode B
                           │ (Agent as Proposer)      │ (Autonomous Researcher)
                           ▼                          ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │              ② @dsh-agent-rsi/orchestrator (Controller)             │
  │  Append-only v2 ledger (vault/ + public/), atomic lab API (init /   │
  │  register / eval-step / query / serve / agent-exec), optional run   │
  └───────────────────────────────────┬─────────────────────────────────┘
                                      │ JSON v1
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │  ③ @dsh-agent-rsi/replay — Candidate sandbox (bwrap) & trace slices │
  │  ④ @dsh-agent-rsi/eval   — Trusted evaluator, coalescing & cost     │
  │    @dsh-agent-rsi/reader — Zero-trust HTML/Markdown human/AI views  │
  └───────────────────────────────────┬─────────────────────────────────┘
                                      ▼
                        DeepSeek Harness (dsh 0.3.x) + Git worktree
```

## Two Primary AI Operating Modes

### Mode A — Agent as Proposer

An external AI agent plugs into `dsh-orchestrator run` as `proposer.command`. Orchestrator manages the default experiment loop: checkpoint discovery, L0 `preflight`, L1 `canary`, L2 full search (with per-task Search failure summaries), sanitized L3 `validation`, immutable snapshots, archive state, and Fresh-Seed `holdout` (`verify`).

```text
dsh-orchestrator ──(sanitized Search history + per-task outcomes JSON)──► AI Proposer CLI
                 ◄──(candidate proposals JSON)──────────────────────────
                 ──► replay ─► eval ─► reader ─► archive/
```

- **Best for**: Standardized, low-cost, bounded autonomous optimization experiments where strict loop enforcement is desired.
- **Available today**: Supported via `proposer.command` in `campaign.yaml` (demonstrated in `dsh-agent-rsi/demo` `autonomous` mode with `--proposer-cmd` / `DSH_DEMO_PROPOSER_CMD` and `--workspace-mode ephemeral|persistent`).

### Mode B — Agent as Autonomous Researcher

An external frontier AI agent operates the atomic lab actions (`init`, `register`, `eval-step`, `query`, `diff-candidates`, `serve`, `agent-exec`) alongside `dsh-replay`, `dsh-eval`, and `dsh-reader` — choosing its own research plan, A/A noise calibration, search algorithm, subset ablation design, multi-parent candidate synthesis, and follow-up experiments.

```text
Frontier AI Agent ──► dsh-orchestrator (register / eval-step / query / diff-candidates)
                  ──► dsh-replay       (inspect --detail diagnostic|detailed / replay / compare)
                  ──► dsh-eval         (validate / evaluate / compare / aggregate)
                  ──► dsh-reader       (HTML / Markdown snapshots for human review)
                  ──► research-workspace/ (own search algorithms, notes, SQLite & custom tools)
```

- **Best for**: Open-ended research, custom search algorithms, Cordis plugin redesign, multi-agent experiments, and meta-optimization (Level 2–3).
- **Available today**: Supported via `v0.4` dual-view `archiveVersion: 2` ledgers, Linux `bwrap` four-role isolation (`agent-exec`), and JSON v1 contracts. See the [Autonomous Researcher Guide](/agent-integration/autonomous-researcher-guide) and [Roadmap](/research/validity-and-limitations#roadmap).

## Role of Each Module (Research Perspective)

- **[Replay](/components/replay)** — Controlled experimentation, counterfactual branching, and graded diagnostic observability (`summary | diagnostic | detailed` with automatic secret redaction, content-addressed oversized payload blobs, and step/tool/failure slice filtering).
- **[Eval](/components/eval)** — Objective experimental feedback and independent verification. Supports incremental multi-batch coalescing (`merge_task_batches`), per-task `failedEvaluators` indices, four-bucket honest cost accounting, and Linux `bwrap` / `clean_env` `command` sandboxing.
- **[Reader](/components/reader)** — Shared review layer for humans and AI. Renders XSS-isolated HTML/Markdown reports, DAGs, and comparison views from JSON v1 artifacts.
- **[Orchestrator](/components/orchestrator)** — Programmable experiment ledger, privilege-isolated controller (`serve` / `agent-exec`), and optional reference evolutionary loop (`run`).

## Core Engineering Guardrails

1. **Counterfactual fairness before statistics**: Branch baseline and treatment arms from the exact same immutable Git tree and history prefix, interleaving repeats to reduce temporal drift.
2. **Append-only four-entity ledger & comparability**: Separate `Candidate`, `Experiment`, `Run`, and `Artifact` identities so incremental `eval-step` batches never overwrite prior evidence. Only `canonical_full` Search evaluations (that have not failed `validation`) can enter global `frontierIds` or `bestCandidateId`.
3. **Trust-region & anti-tampering separation**: Immutable `candidates/<id>/harness/` snapshots (SHA-256 verified before/after each task, confined to `research-workspace/` on the Agent RPC channel), structural `mutation` budgets, frozen eval specs/overlays (`freezeEvalSpecs`), and separated Search / quota-metered sanitized Validation / Fresh-Seed Holdout splits (`holdoutHash`).
4. **Deterministic gates before LLM judges**: Hard gates (`metric`, `diff`, sandboxed `command`), paired `regression_gate`, and unconditional `binary.error > 0` guards run with zero model SDK dependencies.
5. **Never hide missing data or collapse metrics**: Missing counters stay `null` (`inconclusive`), `reasoningTokens` is never summed into `outputTokens`, and incomplete/untracked cost sources keep `cost.accountingComplete: false` and `totalEstimatedUsd: null` (reporting partial known spend separately as `observedFloorUsd`).
6. **Zero-trust rendering**: `dsh-reader` treats every JSON string as untrusted text and sandboxes DSH Web/Desktop iframes without `allow-same-origin`.

## Organization Layout

| Repository | Purpose |
| --- | --- |
| `dsh-agent-rsi/.github` | Organization profile README, banners, and shared community metadata |
| `dsh-agent-rsi/dsh-agent-rsi.github.io` | Official site, bilingual VitePress wiki, static offline demo, auto-sync pipeline, `llms.txt`, and `SKILL.md` |
| `dsh-agent-rsi/replay` | Controlled counterfactual branching CLI, graded secret-redacted diagnostic traces, multi-agent DAG & tree accounting |
| `dsh-agent-rsi/eval` | Declarative evaluation engine, multi-batch run coalescing, 4-bucket cost accounting, sandboxed `command` gates & statistical aggregator |
| `dsh-agent-rsi/reader` | Read-only HTML/Markdown viewer, DAG/integrity/regression views, and DSH Web/Desktop plugin |
| `dsh-agent-rsi/orchestrator` | Programmable RSI lab controller (`init / register / eval-step / query / serve / agent-exec`) + optional reference loop (`run`) |
| `dsh-agent-rsi/demo` | Reproducible MiniShop SQLite RSI benchmark supporting offline verification, L1 presets, and L2 ephemeral/persistent workspaces |
