# Upstream Releases & Auto-Sync

This page is **generated automatically** from `data/ecosystem.json`, `data/cli-help.json`, and `data/upstream-changelogs.json`.

- Last semantic sync: `2026-12-22T12:06:43.891Z`
- Tested DeepSeek Harness: `0.3.0-rc.4`
- Node.js requirement: `>= 22`

## Current Pinned Ecosystem

| Package | Channel | Version / Tag | Main Commit | Install Spec |
| --- | --- | --- | --- | --- |
| [`@dsh-agent-rsi/replay`](https://github.com/dsh-agent-rsi/replay) | npm | `0.1.5` (`v0.1.5`) | [`461238d`](https://github.com/dsh-agent-rsi/replay/commit/461238d72a53f384e291fb655a4e742ea2c1fc55) | `@dsh-agent-rsi/replay@0.1.5` |
| [`@dsh-agent-rsi/eval`](https://github.com/dsh-agent-rsi/eval) | npm | `0.1.0` (`v0.1.0`) | [`9c8948d`](https://github.com/dsh-agent-rsi/eval/commit/9c8948d6c127ee87785add46edbe508eeddeeac1) | `@dsh-agent-rsi/eval@0.1.0` |
| [`@dsh-agent-rsi/reader`](https://github.com/dsh-agent-rsi/reader) | GitHub commit | `18bce68` | [`18bce68`](https://github.com/dsh-agent-rsi/reader/commit/18bce68bb5bb39a4cd02de5af4e09704ee02ac95) | `git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95` |

## How Auto-Sync Works

1. When `replay` or `eval` cuts a release tag, its `release.yml` can dispatch `upstream-release` to `dsh-agent-rsi.github.io` (when `DOCS_SYNC_TOKEN` is configured).
2. A daily scheduled workflow (`sync-docs.yml`) also checks npm and GitHub for new releases as a fallback.
3. `scripts/sync-ecosystem.mjs` updates `data/ecosystem.json`, captures verbatim `--help` outputs, refreshes `examples/offline-rsi-demo` and its HTML reports, and opens/updates a PR **only when semantic data changes** (never empty timestamp-only PRs).

## dsh-agent-rsi/replay (`0.1.5`)

### [Unreleased]




### [0.1.5] - 2026-12-22

### Added
- Top-level `producer: "dsh-agent-rsi/replay"` identifier on all JSON v1 responses and CLI error envelopes for unambiguous cross-tool detection (e.g. by `@dsh-agent-rsi/reader`).

### Changed
- Raised `compare --repeats` cap from 10 to 20 (and total expanded arms cap from 10 to 50) and interleaved execution by repeat round (`repeat 1` across variants, then `repeat 2`, etc.) to reduce temporal drift while keeping output `arms` in grouped order.

### Fixed
- Eliminated `--patch` TOCTOU drift between `variant.patchSha256` and executed patch content by freezing each unique patch file once at experiment start (preserving original directory anchoring for relative `./`/`../` plugin paths) and pre-validating it with boot-free `dsh --profile headless --dump-config --patch` before spending any model credits.
- Preserved completed arm results on mid-batch `compare` failure: the nonzero error JSON now includes `partial: true`, `completedArms`, `failedArm`, `pendingArms`, `timing`, and optional `comparison`, and persists incremental `.replay-progress.json` under `--out` during execution.
- Prevented `ENOBUFS` crashes on >64 MiB diffs by writing `git diff` patch output to a temporary file descriptor and reading only `maxPatchBytes + 1` bytes into memory.
- Fixed `snapshot.ignored` overcounting on nested ignored directories by switching to `git status --porcelain=v1 --ignored=matching --no-renames -z`.
- Reused each arm's computed final Git tree SHA (`workspaceDiff.tree`) in `compareWorkspaces` and `comparison.stability`, avoiding redundant Git tree recomputation across large repeated comparisons.


### [0.1.4] - 2026-12-21

### Added
- `compare --repeats N` (1–10, capped at 10 total arms) supporting pure A/A variance tests (`compare --id <ID> --turn <T> --repeats 2` with no variant) and repeated multi-arm A/B runs, tagging arms with `group` and `repeat` and reporting per-group `comparison.stability` (`allSameStatus`, `allSameFinalText`, `allSameWorkspace`).
- Snapshot completeness metadata: `snapshot.ignored` counts top-level gitignored entries skipped at capture time (using `git ls-files --directory`), and `fork`/`run`/`compare` declare `notRestored: ["gitignored_files", "env_vars", "external_side_effects"]`.
- Wall-clock phase timing breakdown (`timing`: `{ totalMs }` on `record`; `{ forkMs, runMs, totalMs }` on `run`; `{ forkMs, runMs, diffMs, totalMs }` on `compare`).
- Lightweight provenance fields on `record`, `run`, and `compare` responses: `engineVersion`, `startedAt`, `finishedAt`, and `variant.patchSha256` whenever a Cordis `--patch` file is used.

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/replay/blob/main/CHANGELOG.md)

## dsh-agent-rsi/eval (`0.1.0`)

### [Unreleased]




### [0.1.0] - 2026-12-22

### Added
- Pure-Node cross-platform CLI (`dsh-eval` and `dsh-rsi-eval`) and ESM library (`index.mjs`) with JSON v1 protocol (`schemaVersion: 1`, `producer: "dsh-agent-rsi/eval"`), supporting `validate`, `evaluate`, `compare`, `aggregate`, `--result -` piping, and `--json` stdin mode.
- Declarative YAML/JSON v1 spec validator (`spec.mjs`) with strict schema/key checks, deterministic `specHash`, glob matching, and cross-platform POSIX path validation for command overlays.
- Uniform `{ status, score, explain }` verdicts with strict gate precedence (`error > fail > inconclusive > pass > skipped`) without forcing a composite score across quality, cost, and latency.
- Deterministic built-in evaluators with zero model SDK dependencies:
  - `metric`: prototype-safe dotted path checks (`equals`, `min`, `max`, `exists`) treating missing/null numeric fields as `inconclusive`.
  - `diff`: workspace path constraints (`forbidden_paths`, `allowed_paths`, `required_paths`, `max_files`, `require_changes`) using precomputed `workspaceDiff` or an isolated Git fallback.
  - `command`: test/script runner with optional temporary workspace isolation (`isolate`), file `overlay`, stdout regex checks, and timeouts.
- Extensible `external` stdin/stdout evaluator contract supporting trajectory checks, LLM-as-judge (`specDir`, `workspaceDiff.patch`/`stat`, `min_score`), and blind pairwise comparison:
  - Strict candidate whitelist isolating blind judges from arm identity metadata and stripping evaluator `verdict.explain` by default (opt-in via `expose_evaluator_explain` and `expose_fields`).
  - `swap_order` verification checking winner consistency, verdict status agreement, and `scoreDelta`.
  - `run_if_status` gating and `admissionVerdict` aggregation so required pairwise failures block admission while advisory pairwise errors stay non-blocking.
- Multi-arm comparison (`compare`) with strict explicit `baseline` validation, `gateChange`, `evaluatorDeltas`, `resourceDeltas`, Pareto `relation` + `observedRelation` (returning `incomparable` when missing dimensions prevent dominance claims), and `group`/`repeat`/`resources` pass-through compatible with `@dsh-agent-rsi/replay` v0.1.4+.
- Offline statistical aggregation (`aggregate` + zero-dependency `stats.mjs`) supporting repeat pass-rate & Wilson 95% confidence intervals, numeric dispersion (`mean`, `median`, `sd`, `se`, consistency-scaled `MAD`, `IQR`), task-level paired exact one-sided McNemar tests (preventing repeat pseudo-replication), noise gates (`mad`/`sd`/`se` with `min_delta` floor), reliability gates, and single-group A/A summaries.
- Automated GitHub Actions CI (`ci.yml`) and tag-driven release workflow (`release.yml`) with Ubuntu + Windows verification, `CHANGELOG.md`-driven GitHub Release notes, tarball checksums, and npm OIDC Trusted Publishing with provenance.
- Adaptive light/dark SVG banners (`assets/banner-light.svg`, `assets/banner-dark.svg`) and bilingual documentation (`README.md`, `README.zh-CN.md`, `PROTOCOL.md`, `PROTOCOL.zh-CN.md`).

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/eval/blob/main/CHANGELOG.md)

## dsh-agent-rsi/reader (`#18bce68`)

No `CHANGELOG.md` published yet; pinned to the latest verified `main` commit above.
