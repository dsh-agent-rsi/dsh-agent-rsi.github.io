# Upstream Releases & Auto-Sync

This page is **generated automatically** from `data/ecosystem.json`, `data/cli-help.json`, and `data/upstream-changelogs.json`.

- Last semantic sync: `2026-12-22T12:17:44.499Z`
- Tested DeepSeek Harness: `0.3.0-rc.4`
- Node.js requirement: `>= 22`

## Current Pinned Ecosystem

| Package | Channel | Version / Tag | Main Commit | Install Spec |
| --- | --- | --- | --- | --- |
| [`@dsh-agent-rsi/replay`](https://github.com/dsh-agent-rsi/replay) | npm | `0.1.5` (`v0.1.5`) | [`59941d6`](https://github.com/dsh-agent-rsi/replay/commit/59941d62da28e8b07d3371752fe91ee85de1c2c6) | `@dsh-agent-rsi/replay@0.1.5` |
| [`@dsh-agent-rsi/eval`](https://github.com/dsh-agent-rsi/eval) | npm | `0.1.0` (`v0.1.0`) | [`d9c6f6d`](https://github.com/dsh-agent-rsi/eval/commit/d9c6f6de0fa383ccfe95df2288dcccac215db0cd) | `@dsh-agent-rsi/eval@0.1.0` |
| [`@dsh-agent-rsi/reader`](https://github.com/dsh-agent-rsi/reader) | npm | `0.1.0` (`v0.1.0`) | [`35d221e`](https://github.com/dsh-agent-rsi/reader/commit/35d221e7f38b8a98284954b47224f95bac02b5c2) | `@dsh-agent-rsi/reader@0.1.0` |

## How Auto-Sync Works

1. When `replay` or `eval` cuts a release tag, its `release.yml` can dispatch `upstream-release` to `dsh-agent-rsi.github.io` (when `DOCS_SYNC_TOKEN` is configured).
2. A daily scheduled workflow (`sync-docs.yml`) also checks npm and GitHub for new releases as a fallback.
3. `scripts/sync-ecosystem.mjs` updates `data/ecosystem.json`, captures verbatim `--help` outputs, refreshes `examples/offline-rsi-demo` and its HTML reports, and opens/updates a PR **only when semantic data changes** (never empty timestamp-only PRs).

## dsh-agent-rsi/replay (`0.1.5`)

### [0.1.5] - 2026-12-22

#### Added
- Top-level `producer: "dsh-agent-rsi/replay"` identifier on all JSON v1 responses and CLI error envelopes for unambiguous cross-tool detection (e.g. by `@dsh-agent-rsi/reader`).

#### Changed
- Raised `compare --repeats` cap from 10 to 20 (and total expanded arms cap from 10 to 50) and interleaved execution by repeat round (`repeat 1` across variants, then `repeat 2`, etc.) to reduce temporal drift while keeping output `arms` in grouped order.

#### Fixed
- Eliminated `--patch` TOCTOU drift between `variant.patchSha256` and executed patch content by freezing each unique patch file once at experiment start (preserving original directory anchoring for relative `./`/`../` plugin paths) and pre-validating it with boot-free `dsh --profile headless --dump-config --patch` before spending any model credits.
- Preserved completed arm results on mid-batch `compare` failure: the nonzero error JSON now includes `partial: true`, `completedArms`, `failedArm`, `pendingArms`, `timing`, and optional `comparison`, and persists incremental `.replay-progress.json` under `--out` during execution.
- Prevented `ENOBUFS` crashes on >64 MiB diffs by writing `git diff` patch output to a temporary file descriptor and reading only `maxPatchBytes + 1` bytes into memory.
- Fixed `snapshot.ignored` overcounting on nested ignored directories by switching to `git status --porcelain=v1 --ignored=matching --no-renames -z`.
- Reused each arm's computed final Git tree SHA (`workspaceDiff.tree`) in `compareWorkspaces` and `comparison.stability`, avoiding redundant Git tree recomputation across large repeated comparisons.


### [0.1.4] - 2026-12-21

#### Added
- `compare --repeats N` (1–10, capped at 10 total arms) supporting pure A/A variance tests (`compare --id <ID> --turn <T> --repeats 2` with no variant) and repeated multi-arm A/B runs, tagging arms with `group` and `repeat` and reporting per-group `comparison.stability` (`allSameStatus`, `allSameFinalText`, `allSameWorkspace`).
- Snapshot completeness metadata: `snapshot.ignored` counts top-level gitignored entries skipped at capture time (using `git ls-files --directory`), and `fork`/`run`/`compare` declare `notRestored: ["gitignored_files", "env_vars", "external_side_effects"]`.
- Wall-clock phase timing breakdown (`timing`: `{ totalMs }` on `record`; `{ forkMs, runMs, totalMs }` on `run`; `{ forkMs, runMs, diffMs, totalMs }` on `compare`).
- Lightweight provenance fields on `record`, `run`, and `compare` responses: `engineVersion`, `startedAt`, `finishedAt`, and `variant.patchSha256` whenever a Cordis `--patch` file is used.


### [0.1.3] - 2026-12-21

#### Fixed
- Fixed `workspaceDiff` and `compareWorkspaces` misreporting `sameWorkspace: true` when an agent executes `git commit` (or `git commit --amend`) inside a replay branch: `workspaceDiff` now diffs against the immutable checkpoint `snapshot.tree` / `snapshot.commit` (with `snapshots.git/objects` attached via `GIT_ALTERNATE_OBJECT_DIRECTORIES`), and `compareWorkspaces` compares final non-ignored Git trees directly across arms instead of relying on `HEAD`-relative changed-file lists.
- Isolated internal `git diff` calls with `--no-ext-diff --no-color --no-renames` and `-c commit.gpgSign=false` so user global Git settings (`diff.external`, `color.diff=always`, `commit.gpgSign=true`) cannot corrupt replay diffs or break tests.
- Fixed launching Windows Desktop DSH (Electron) and other `.cmd`/`.bat` wrappers installed under paths containing spaces (e.g. `C:\Users\<user>\AppData\Local\Programs\DeepSeek Harness\dsh.cmd`) by wrapping `cmd.exe /d /s /c` invocations with outer quotes and `windowsVerbatimArguments: true`, tightening `parseWin32Shim` to Node/npm/pnpm shims only, and preferring `.exe`/`.cmd`/`.bat` over extensionless POSIX shims when `DSH_BIN` specifies a path.
- Added Windows CI integration coverage for spaced Desktop-style `.cmd` wrappers and unit test isolation from global Git signing/hooks configuration.

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/replay/blob/main/CHANGELOG.md)

## dsh-agent-rsi/eval (`0.1.0`)

### [0.1.0] - 2026-12-22

#### Added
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

## dsh-agent-rsi/reader (`0.1.0`)

### [0.1.0] - 2026-12-22

#### Added
- Zero-dependency ESM core (`src/`, zero `node:*` imports) and dual CLI (`dsh-reader` and `dsh-rsi-reader`) supporting file input, async chunked stdin piping (avoiding non-blocking `EAGAIN`), offline single-file HTML / Markdown output, atomic temp-file writes, and input-overwrite / `--force` protection (including symlink/hardlink checks).
- `@dsh-agent-rsi/replay` JSON v1 views (`compare`, `inspect`, `replay`, `run`, `record`, `fork`, `recorder`, and error envelope):
  - Sequential `Turn -> Step` state-machine timeline preserving exact `seq` order even when events omit `turn`/`step` or start mid-step.
  - 5 strictly separate token fields (`inputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, `reasoningTokens`) with `reasoningTokens` never summed into `outputTokens` and `null` preserved as `N/A`.
  - Side-by-side `finalText` diff, `workspaceDiff` & `crossDiff` unified diff viewers with truncation alerts, and Bash/PowerShell copyable `dsh-replay` commands preserving custom `--store`.
- `@dsh-agent-rsi/eval` JSON v1 views (`validate`, `evaluate`, `compare`, `aggregate`, and error envelope):
  - `compare`: verdict banner, provenance, arms verdicts, treatment comparison matrix (`single` / `pairwise` / `admission` / `gateChange` / `pareto`), `resourceDeltas`, collapsible evaluator evidence, and pairwise `winner` column.
  - `aggregate`: group reliability table (pass rate, strict pass rate, Wilson 95% CI, `flaky` flag, task-level pass rate), task-level exact one-sided McNemar comparisons, collapsible noise/reliability gates, and numeric dispersion stats (`mean`, `median`, `min`, `max`, `sd`, `se`, `mad`, `iqr`).
- DSH Web/Desktop plugin (`@dsh-agent-rsi/reader/client`, `cordis.patch.yml`, `lib/client.js`):
  - Claims dedicated `*.replay.json` / `*.eval.json` workspace files and adds a sidebar Guide tab to drop, pick, or paste any `.json` report.
  - Renders inside `<iframe sandbox="allow-scripts" srcdoc="...">` (strictly omitting `allow-same-origin`) for XSS isolation.
  - Supports both Base64 string (`0.3.0-rc.4`) and `Uint8Array` `workspaceFiles.readBytes` payloads with strict Base64 validation, 2 MiB paged reads stitching multi-byte UTF-8 boundaries, and `workspace-file/too-large` retry.
  - Cross-platform POSIX module ID resolution in `scripts/build-dsh-client.mjs`.
- Security hardening across HTML and Markdown outputs: strict HTML entity escaping, safe JSON-in-`<script>` escaping (`<` → `\u003c`, `\u2028`, `\u2029`), strict CSP (`default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;`), DOM `textContent`-only client script, dynamic backtick fences (`mdFence`), and complete inline/cell/code Markdown escaping (`mdCell`, `mdInline`, `mdCode`).
- Automated GitHub Actions CI (`ci.yml`) on `ubuntu-latest` and `windows-latest`, and tag-driven release workflow (`release.yml`) with `CHANGELOG.md`-driven GitHub Release notes, tarball checksums, and npm OIDC Trusted Publishing with provenance.

[View full CHANGELOG.md](https://github.com/dsh-agent-rsi/reader/blob/main/CHANGELOG.md)
