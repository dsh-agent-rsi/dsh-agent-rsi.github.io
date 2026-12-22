# Validity, Known Limitations & Roadmap

Honest engineering requires documenting what a toolkit **cannot** prove, not only what it can.

## Evaluation Validity Principles

1. **Counterfactual, not full runtime reproduction**: Forking closes open turns and starts a **new turn conditioned on recorded history** (`validity: "conditional_new_turn"`). It controls repo state and prompt prefix, not in-memory runtime caches or provider-side batching.
2. **Task success ≠ turn completion**: `status: "completed"` only means the model turn ended without hitting `step_limit` or crashing. Always gate admission on `dsh-eval` evaluators (`command`, `diff`, `metric`, or audited `external` checks).
3. **Separate quality from cost**: `dsh-eval` defaults `verdict.score` to `null` and leaves resource metrics in `resourceDeltas`. A cheaper patch that fails a required test gate is still rejected.
4. **Statistical power matters**:
   - Repeat runs (`--repeats N`) measure **within-task variance** and flakiness.
   - Exact one-sided **McNemar** measures **across-task paired flips**. With fewer than `5` discordant tasks (`b + c < 5`), even a 100% directional win cannot reach `alpha = 0.05` (`0.5^4 = 0.0625`).
   - Treat single-task or 2-task experiments as directional smoke tests, not population-level proof.

## Known Reproducibility Limitations

From `dsh-replay` (`0.1.5`) and `dsh-eval` (`0.1.0`):

- **Environment boundaries (`notRestored`)**: Git snapshots restore tracked files (including unstaged edits) and non-ignored untracked files (`scope: "worktree-non-ignored"`). They do **not** restore:
  - `gitignored_files` (e.g. `node_modules/`, `.env`, build caches)
  - `env_vars`
  - `external_side_effects` (APIs, databases, remote pushes, background processes)
- **Git worktree constraints**: Submodules, symlinks, and merge conflicts are rejected. Git filters/attributes can affect checkout. Use small repositories without concurrent writers.
- **No OS sandbox**: Separate working directories do not isolate credentials, network access, absolute paths, or external services.
- **Step limits**: `--max-steps` applies to the **root agent only**, and a single step may include retries and multiple tool calls.
- **Token accounting**: `usage.inputTokens` excludes cache reads and writes. `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, and `reasoningTokens` are separate fields. Missing counters or incomplete attempt totals are `null` — never coerced to `0`.
- **Distribution status**: `@dsh-agent-rsi/reader` is not yet published on npm and must be installed via pinned commit (`git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95`). On npm 12+, pass `--allow-git=all`.
- **Partial compare failures**: A mid-batch failure after preflight writes `.replay-progress.json` under `--out` if specified, and leaves already-created branch directories/sessions on disk for inspection.

## Roadmap

| Priority | Item | Status |
| --- | --- | --- |
| P0 | Organization profile (`.github`) & bilingual VitePress wiki (`docs`) | Ready |
| P0 | Self-contained offline demo + live Reader HTML reports | Ready |
| P1 | AI agent entrypoints (`llms.txt`, `llms-full.txt`, `SKILL.md`) | Ready |
| P1 | Publish `@dsh-agent-rsi/reader` to npm with trusted publishing | Planned |
| P1 | Static drag-and-drop web build of Reader on GitHub Pages | Planned |
| P2 | Standard multi-task `benchmarks` repository (`>= 10` paired tasks for powered McNemar) | Planned |
| P2 | Applied tutorials (reproducing failures, skill evaluation, plugin A/B, token reduction) | Planned |
