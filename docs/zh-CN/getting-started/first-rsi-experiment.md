# 第一次 RSI 实验教程

在 5～10 分钟内，你将完整走完 **DSH Agent RSI** 的 8 步闭环：

```text
① Record ──► ② Inspect ──► ③ 提出假设改动 ──► ④ Replay & Compare
                                                       │
⑧ 迭代 ◄── ⑦ Review (Reader) ◄── ⑥ Aggregate ◄── ⑤ Evaluate
```

你可以根据目标选择下面三条路线之一：

| 路线 | 适用人群 | 模型费用 |
| --- | --- | --- |
| **[路线 A：最小可运行 RSI 框架](#路线-a-最小可运行-rsi-框架)** *（推荐）* | 首次上手，希望在真实 SQLite 数据集上完整跑通 `replay → eval → reader → orchestrator` 闭环 | `offline` **免费**；可选真实 `quick` / `minimal` / `autonomous` 模式 |
| **[路线 B：轻量静态离线演示](#路线-b-轻量静态离线演示)** | 仅想快速验证 `eval` 与 `reader`（基于预录制脱敏 JSON 产物） | **免费**（内置脱敏合成数据） |
| **[路线 C：自有仓库在线实验](#路线-c-自有仓库在线实验)** | 希望在自己的 Git 仓库里实际优化 Harness 提示词、Skill 或补丁 | 使用自己的 DSH 模型额度 |

---

## 路线 A：最小可运行 RSI 框架

[`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) 是一个自包含、跨平台（**Linux / macOS / Windows**）的最小可运行 **Agent Harness RSI** 实验框架，基于确定性本地生成的 **MiniShop SQLite** 数据集（随机种子 `20260401`，无需下载外部数据库或真实隐私数据）。它通过 JSON v1 协议将四个核心工具（`replay`、`eval`、`reader`、`orchestrator`）完整串接在一起：

- **确定性本地数据集**：7 张业务表（`customers`、`products`、`inventory`、`orders`、`order_items`、`payments`、`refunds`）和 12 道 SQL 任务（**Easy 3 / Medium 5 / Hard 4**），切分为 **Search 6 / Validation 3 / Holdout 3**。
- **多层只读 SQLite 护栏**：所有任务仅通过 `harness/tools/readonly-sql.mjs` 访问 `data/minishop.sqlite`（启用 `readOnly: true`、`PRAGMA query_only = ON`、注释/字面量感知的语句校验与写关键字拦截）。
- **物理与哈希隔离评分器**：`evaluators/answers.json` 与 `evaluators/sql-result.mjs` 不会被复制到 `.demo/agent-workspace/`，并由 `dsh-orchestrator` 的 `freezeEvalSpecs` 与 `mutation.extraFrozenFiles` 全程校验哈希。
- **完整治理闭环**：包含变更信赖域（`mutation` 上限）、L0 `preflight` 预检、Search/Validation 门禁与 Fresh-Seed Holdout 独立验证（`dsh-orchestrator verify`）。

环境要求：**Node.js `>= 22`**（内置 `node:sqlite`，零原生 C++ 编译依赖）与 **Git**。

| 模式 | 最大任务执行次数 | 优化层级 | 成本 | 目标 |
| --- | --- | --- | --- | --- |
| `offline` | 42 次（模拟） | **L1**（预设选择） | **免费** | 无 API Key 验证完整 `orchestrator → eval → reader` 工具链 |
| `quick` | **12**（无 Canary） | **L1**（预设选择） | 极低（默认仅预览，需 `--live`） | 最低成本的首次真实 Harness RSI 体验（2 Search / 1 Val / 1 Holdout） |
| `minimal` | **54**（启用 Canary） | **L1**（预设选择） | 较低（默认仅预览，需 `--live`） | 使用内置确定性优化器完成完整 MiniShop 真实实验 |
| `autonomous` | **126**（启用 Canary） | **L2**（独立临时目录外部 CLI） | 可控（默认仅预览，需 `--live`） | 通过外部 CLI 优化器动态生成系统提示词 |

*（注：L3 结构化/工具/多代理 Harness 重写不在本入门 Demo 的覆盖范围内。`demo` 中的预置策略、模拟模型与 12 任务 MiniShop 切分仅用于教学、可复现性与低成本验证，**不**代表整个框架的能力上限或最终研究范式。详见[设计理念](/zh-CN/introduction/design-philosophy)。）*

### 第一步：克隆、安装并运行环境检查（`doctor`）

```bash
git clone https://github.com/dsh-agent-rsi/demo.git
cd demo
npm ci
npm run doctor
```

预期输出（已实测）：

```text
DSH Agent RSI Demo — Environment Doctor
  Platform     : linux (x64)
  Node.js      : v22.23.5 [OK]
  node:sqlite  : DatabaseSync available [OK]
  git          : git version 2.56.1 [OK]
  dsh-replay   : 0.4.0 [OK]
  dsh-eval     : 0.4.1 [OK]
  dsh-reader   : 0.3.0 [OK]
  dsh-orchestrator: 0.4.1 [OK]
  dsh          : not installed (required for quick/minimal/autonomous only)
  Cred hints   : (none detected; pass --account if logged into DSH)
  Auth check   : not_checked (mode=not_checked)
  Proposer env : not set (required for autonomous mode)
  Detected CLI : (none detected)

  Mode         | Runtime | CredHint | Auth         | Proposer | Ready
  ------------ | ------- | -------- | ------------ | -------- | -----
  offline      | YES     | YES      | not_required | YES      | YES
  quick        | NO      | NO       | not_checked  | YES      | NO
  minimal      | NO      | NO       | not_checked  | YES      | NO
  autonomous   | NO      | NO       | not_checked  | NO       | NO

  Note: Doctor checks local existence only and makes no paid API calls; --verify-auth probes `dsh --help` only.
```

*（提示：`npm ci` 会直接在本地安装全部 4 个 `@dsh-agent-rsi/*` CLI，无需全局安装。`@dsh-agent-rsi/demo` 目前尚未发布至 npm，请通过克隆仓库使用。）*

### 第二步：零费用离线跑通完整 RSI 闭环

```bash
npm run offline
npm run report
```

已实测输出（本机路径已脱敏为 `./`）：

```text
DSH Agent RSI — Offline Experiment (simulated model, real SQLite DB)

[1/6] Preparing environment
  SQLite database generated (seed=20260401, sha256=e61d4eabf925)
  Read-only policy verified (160 orders readable, DELETE blocked)
  12 tasks loaded (6 search / 3 validation / 3 holdout)

[2/6] Recording baseline
  Search pass rate: 3/6

[3/6] Analyzing failures
  Detected missing_refund_filter (2 task(s))
  Detected wrong_join_fanout (1 task(s))

[4/6] Proposing improvements (L1 presets)
  candidate-a-schema-first: Inspect schema and distinct status/flag values before querying to eliminate wrong column assumptions and missing status filters.
  candidate-b-semantic-verify: Pre-aggregate child tables per key in CTEs and subtract approved refunds from captured payments to prevent JOIN fan-out and refund leakage.

[5/6] Evaluating candidates (with Canary fast-fail when enabled)
  candidate-a-schema-first: Search 4/6 | Val: 2/3 — admitted
  candidate-b-semantic-verify: Search 5/6 | Val: 3/3 — admitted

[6/6] Holdout verification & integrity check
  Baseline (Fresh Seed): 1/3
  Candidate (candidate-b-semantic-verify): 2/3 — improved
  Verdict: improved — Admitted "candidate-b-semantic-verify" (50.0% -> 83.3% on Search); Holdout verdict: improved (33.3% -> 66.7%).
  DB integrity: verified (e61d4eabf925)
  Arms: 42 | Model calls: 159
  Reports generated:
    - ./.demo/runs/offline/<runId>/reports/demo-summary.html
    - ./.demo/runs/offline/<runId>/reports/demo-summary.md
    - ./.demo/runs/offline/<runId>/archive/summary.md
```

运行 `npm run report` 会打印 `Run ID`、分阶段结论与使用相对路径的报告链接：

```text
DSH Agent RSI Demo — Latest Report (OFFLINE)
  Run ID     : <runId>
  Verdict    : improved
  Search     : improved
  Validation : admitted
  Holdout    : improved
  Headline   : Admitted "candidate-b-semantic-verify" (50.0% -> 83.3% on Search); Holdout verdict: improved (33.3% -> 66.7%).
  Best       : candidate-b-semantic-verify
  DB Hash    : verified
  Files      :
    - ./.demo/runs/offline/<runId>/reports/demo-summary.html
    - ./.demo/runs/offline/<runId>/reports/demo-summary.md
    - ./.demo/runs/offline/<runId>/archive/summary.md
    - ./.demo/runs/offline/<runId>/archive/candidates/candidate-b-semantic-verify/reports/aggregate.html
    - ./.demo/runs/offline/<runId>/archive/candidates/candidate-b-semantic-verify/reports/aggregate.md
```

用浏览器打开 `./.demo/runs/offline/<runId>/reports/demo-summary.html`（含 CSP 隔离的总览报告）与 `./.demo/runs/offline/<runId>/archive/candidates/candidate-b-semantic-verify/reports/aggregate.html`（`dsh-reader` 统计报告）。可以看到整个流程完整演示了：**Search `3/6 → 4/6 (candidate-a-schema-first) → 5/6 (candidate-b-semantic-verify)`**，自动归类出两类复合根因（`missing_refund_filter`、`wrong_join_fanout`），通过 Validation 检查（`2/3` 与 `3/3`），最终在 Fresh-Seed Holdout 上完成泛化验收（**`1/3 → 2/3`，`improved`**），并确认 SQLite 哈希全程一致。

### 第三步：先预览成本，再切换到真实模型（`quick` / `minimal` / `autonomous`）

所有付费模式（`quick`、`minimal`、`autonomous`）**默认仅输出执行预览与费用估算**——除非显式传入 `--live`，否则不会触发任何付费模型调用。

```bash
# 安全预览（零 API 费用）—— 打印分阶段任务数、调用上界与预估费用区间
npm run quick -- --account
```

已实测预览输出（`--account`，使用内置 `deepseek-flash` 价格模型）：

```text
  TOTAL (min .. max)   : 7 .. 12
  Model calls ceiling  : <= 72 (incl. 0 proposer call(s))
  Est. cost (off-peak) : $0.0261 – $0.0594
  Est. cost (peak)       : $0.0522 – $0.1188
```

确认已安装并登录 `dsh` `0.3.x`（`npm run doctor -- --json` 中 `modes.<mode>.readyToExecute === true`）后，显式传入 `--live` 与预算护栏：

```bash
# Quick 模式（最多 12 次任务执行，L1 预设选择）
npm run quick -- --live --account --max-total-model-calls 60

# Minimal 模式（最多 54 次任务执行，启用 Canary，L1 预设选择）
npm run minimal -- --live --account --max-cost-usd 0.50

# Autonomous 模式（最多 126 次任务执行，启用 Canary，独立临时目录运行外部 CLI 优化器）
DSH_DEMO_PROPOSER_CMD="claude -p" npm run autonomous -- --live --account --max-total-model-calls 300
```

::: tip Windows PowerShell 参数传递提示（`npm.ps1`）
在 Windows PowerShell 下，`npm run ... -- --flag` 可能因 `npm.ps1` 解析问题导致 `--` 后的参数丢失。请始终改用 `npm.cmd` 或直接调用 `node`：

```powershell
npm.cmd run quick -- --live --account --max-total-model-calls 60
# 或跨平台直接调用：
node --disable-warning=ExperimentalWarning scripts/run.mjs quick --live --account --max-total-model-calls 60
```

由于付费模式默认仅预览、必须显式传入 `--live`，即使参数传递异常也不会意外消耗模型额度。
:::

常用参数包括 `--live`、`--dry-run`、`--quick`、`--provider`、`--model`、`--reasoning-effort`、`--repeats`、`--max-steps`、`--max-rounds`、`--max-candidates`、`--max-replay-calls`、`--max-total-model-calls`、`--max-cost-usd`、`--input-price-per-1m`、`--output-price-per-1m`、`--proposer-cmd`、`--no-early-stop`、`--run-id`、`--mode`、`--out`、`--force`、`--resume` 与 `--json`。

::: warning 诚实结论、预算护栏与模型一致性
- **五档诚实结论 + 选择/跳过原因明细**：每次实验同时输出 `overall`（`improved` / `cost_improved` / `maintained` / `regressed` / `inconclusive`）、独立的 `search` / `validation` / `holdout` 状态，以及 `validationPassedCandidates`、`admittedCandidates`、`selectedCandidateId`、`selectionReason` 与 `holdoutSkipReason`。当有候选通过验证但与 `seed` 同分并被奥卡姆规则保留 `seed` 时，明确报告 `overall: "maintained"`、`selectionReason: "seed_preferred_over_admitted"` 与 `holdoutSkipReason: "seed_preferred"`，而不再误报“无候选通过”。
- **硬上限、逐候选预算重算与早停控制**：`maxSteps`（仅作用于 `compare`/`run` 分支；`dsh-replay record` 忽略 `--max-steps`）、`maxRounds`、`maxCandidates` 与 `maxReplayCalls` 为严格硬上限。轮次之间 `demo` 会基于已用量、Search、Canary 能否复用、Validation 与 Holdout 预留重新计算（`computeCandidateReplayRequirements`），并检查 `orchestrator` 的 `budgetExhaustedDimension === "maxReplayCalls"`，避免多候选在预算充足时误停。内置提案器仅允许具备资格且通过验证的候选触发 100% 搜索满分早停；如需继续优化效率，可传入 `--no-early-stop`。
- **估算/软检查点与遥测完整度分离**：`--max-total-model-calls` 与 `--max-cost-usd` 为任务间/候选间软检查点（注意：调用数上界估算按 `maxSteps` 计算录制臂，但 `dsh-replay record` 忽略 `--max-steps`）。用量汇总分字段记录 `usageMissingCounts`，全为 `null` 的可选字段（如未上报的 `reasoningTokens: null`）保持 `null`（绝不强转为 `0`），并区分 `billableUsageComplete` 与 `telemetryComplete` / `usageComplete`（缺失可选遥测不代表额外计费）；缺失计费必需用量或存在未计量 Proposer 调用时标记 `budgetSummary.costKnown: false`（`estimatedCostUsd: null`），绝不伪造为 `$0`。
- **模型来源与对齐校验**：`--provider`、`--model` 与 `--reasoning-effort` 在 `replay >= 0.4.0` 上原生透传给 `dsh-replay record`（兼容回退旧版 `0.2.1`）。`models` 严格区分运行时实测的 `arm.model` 与配置推断的 `arm.variant.model`（`recordSource` / `evaluateSource`：`"observed" | "inferred" | "unknown"`），并纳入 Holdout `replay-compare.json`；仅两侧均为实测值时计算 `aligned`，否则返回 `aligned: null` 并标注 `(inferred)`。
- **结果不保证与统计效力**：真实实验中候选完全可能全部被拒绝或存疑；Holdout 仅在存在准入的非 seed 候选且预算充足时按需录制。MiniShop 为控制耗时采用小样本切分（**6 Search / 3 Validation / 3 Holdout**），因此精确单侧 McNemar 默认设置为 `required: false`（`alpha = 0.05` 至少需要 `5` 个不一致任务）。
:::

### 第四步：导出便携报告、清理环境与 AI Agent 入口

由于每次运行都独立写入 `.demo/runs/<mode>/<runId>/` 并使用相对 POSIX 链接，在执行 `npm run reset` 前可先导出 `reports/`、`archive/`（排除 `wt/`）及元数据，确保清理后链接仍可访问：

```bash
npm run export -- --out ./saved-run
```

初始化（包括自定义 `DSH_DEMO_HOME`）和 `reset` 都会校验 `.dsh-demo-root` 标记，拒绝操作非空且未标记的目录。实验完成后，可自动恢复冻结快照的只读权限并安全删除已知 Demo 产物（自动跳过无关文件）：

```bash
npm run reset
```

如果由 Codex、Claude Code 或其他编程 Agent 代为操作，请直接让它阅读 [`dsh-agent-rsi/demo` 的 `AGENTS.md`](https://github.com/dsh-agent-rsi/demo/blob/main/AGENTS.md)，其中定义了安全执行顺序（`doctor --json` → `quick --account --json` 预览 → `offline --json` → 限预算 `--live` 实验 → `export` → `reset`）与防篡改红线。

### 进阶：基于 Terminal-Bench `v4.1.0` 的真实工程基准（Harbor Fresh-Episode Docker）

当基础模型在 MiniShop 上已经接近饱和时，[`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) 同时提供 **Terminal-Bench `v4.1.0`** P0 集成（`harbor-framework/terminal-bench`，固定 commit `4070d6cef56a7d20cb5dc98d5e10ada88a6b9440`），采用 **Node.js Adapter + 可选 Harbor CLI（`>=0.31.0`）+ 本地 Docker** 混合架构，同时保持四个核心 `@dsh-agent-rsi/*` 包的纯 Node.js 独立性：

- **Fresh-Episode 语义**：每次执行都在全新 Docker 容器与官方 `separate` 模式 Verifier 中从头运行（`executionMode: "fresh_episode"`、`validity: "fresh_episode"`、`0` 录制臂），不伪造 Checkpoint 分叉复现能力。
- **P0 `smoke` 切分（`2/1/1`，单服务 2 CPU / 4 GB）**：Search（`bun-sourcemap-leak`、`session-window-debug`）、Validation（`risk-scorer-replay`）、Holdout（`mvcc-lsm-compaction`）；多服务（`payments-pipeline-fix`、`nextjs-performance`、`legacy-utility-triage`）及高资源题目已从轻量 smoke 切分中显式排除。
- **Host Vault 与仅 API Key 隔离**：题目按需 sparse-checkout 到 `.demo/vault/benchmarks/terminal-bench-4.1/`（权限 `0700`），仅将 Search 的 `instruction.md` 投影到 `<runDir>/public-search-tasks/`；Terminal-Bench **拒绝 `--account`**（绝不把宿主机 `~/.dsh` 挂载进容器），仅接受 API Key 环境变量（支持 `--api-key-name`）或可信 `--base-url` 推理代理。

```bash
# 1. 按需拉取固定版 v4.1.0 题目并检查 Docker / Harbor CLI / Vault 完整性
npm run tbench:fetch
npm run tbench:doctor

# 2. 零 API 费用的 Oracle + NOP Docker Verifier 自检
npm run tbench:doctor -- --verify-oracle --task bun-sourcemap-leak

# 3. 安全预览 Fresh-Episode 执行次数与成本区间（0 付费调用）
npm run tbench:smoke -- --model deepseek-flash

# 4. 运行真实 P0 smoke 实验（仅允许 API Key 或 --base-url，需显式 --live）
DEEPSEEK_API_KEY="sk-..." npm run tbench:smoke -- --live --model deepseek-flash --max-steps 30 --max-total-model-calls 240 --max-cost-usd 1.00

# 5. 基于隔离 Search 题目的外部 CLI L2 自主提示词优化
DEEPSEEK_API_KEY="sk-..." DSH_DEMO_PROPOSER_CMD="<cmd>" npm run tbench:autonomous -- --live --model deepseek-flash --max-steps 30 --max-total-model-calls 450 --max-cost-usd 2.00
```

---

## 路线 B：轻量静态离线演示

如果你只想验证 `dsh-eval` 与 `@dsh-agent-rsi/reader`（不运行 SQLite 与 `dsh-orchestrator`），该路线会在本地评测两份脱敏合成的 `replay compare` 产物（每任务 3 次重复，`baseline` vs `guided-diff`），所有路径和会话 ID 均为虚构值（`/workspace/demo/...`）。

### 第一步：安装并运行

```bash
git clone https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io.git
cd dsh-agent-rsi.github.io/examples/offline-rsi-demo
npm install
npm run demo
```

### 第二步：脚本执行的 4 个阶段

1. **校验规则**：`dsh-eval validate --spec evaluation.yaml` 在执行前校验 schema v1。
2. **评测两个任务**：`dsh-eval compare` 分别评测 `data/task-1-greet-empty.replay.json`（`fix-empty-greeting`）与 `data/task-2-parse-port.replay.json`（`validate-port-range`），包含：
   - `completed-status`（`metric`，必需）
   - `no-tool-errors`（`metric`，必需）
   - `scope-guard`（`diff`，必需——修改必须限制在 `src/**` 或 `test/**`）
   - `output-token-budget`（`metric`，建议项——`outputTokens <= 1200`）
   - `patch-check`（`external`，必需——`judges/check-patch.mjs` 确定性本地裁判）
3. **聚合重复与跨任务统计**：`dsh-eval aggregate --result out/all-tasks.eval.json --config aggregate.yaml` 计算 Wilson 95% 置信区间、flaky 状态、MAD 噪声门禁与精确单侧 McNemar。
4. **渲染审阅报告**：`dsh-reader` 在 `./out/` 输出 3 份单文件 HTML 报告与 1 份 Markdown 摘要。

### 第三步：预期输出（已实测）

```text
1/4 Validating evaluation.yaml...
    valid=true, evaluators=5
2/4 Evaluating task 1 & task 2 replay comparisons...
3/4 Aggregating repeats and tasks...
4/4 Rendering HTML and Markdown reports with dsh-reader...

=== Summary ===
Aggregate verdict : pass — 1/1 treatment group(s) passed aggregate gates (guided-diff).
baseline          : 33.3% (2/6), Wilson95=[0.097, 0.700], flaky=true
guided-diff       : 100.0% (6/6), Wilson95=[0.610, 1.000], flaky=false
McNemar (exact)   : b=2, c=0, p=0.25, underpowered=true, status=inconclusive
Gates             :
  - mcnemar (required=false): inconclusive — One-sided McNemar underpowered (b=2, c=0, discordant=2 < 5 needed for alpha=0.05, p=0.2500).
  - quality-gain (required=true): pass — passRate improved by 0.6667 >= threshold 0.2 (noise=0, mad×2).
  - token-reduction (required=false): pass — resources.usage.outputTokens improved by 275 >= threshold 177.9 (noise=88.96, mad×2).
  - stability (required=true): pass — Reliability satisfied (6/6 passed, wilson95.low=0.610).
```

### 第四步：正确解读结论

请特别关注输出中的两个关键信号：
- **重复稳定性与噪声门槛均通过**：`guided-diff` 通过率 6/6（`flaky=false`，Wilson 95% CI `[0.610, 1.000]`），高于 `baseline` 的 2/6（`flaky=true`），且 `outputTokens` 降低 `275`（超过 MAD×2 阈值 `177.9`）。
- **诚实的统计效力提示**：精确单侧 **McNemar** 返回 `underpowered=true`（`b=2, c=0, p=0.2500`）。即使两个任务全部由失败转为通过，**仅 2 个不一致任务在数学上也无法达到 `alpha = 0.05`**（至少需要 `5` 个不一致任务才能满足 `0.5^5 = 0.03125 < 0.05`）。要做跨任务显著性结论，必须扩大任务集。

### 第五步：打开交互式报告

- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare HTML</a> —— 并排 diff、Token 对比表与稳定性矩阵
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare HTML</a> —— 硬门禁结果、`admissionVerdict` 与 Pareto 关系
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate HTML</a> —— Wilson 95% CI、McNemar 与噪声门禁

---

## 路线 C：自有仓库在线实验

请先完成[安装指南](/zh-CN/getting-started/installation)（需要 `dsh` `0.3.x`），并进入一个**小型、受信任的 Git 仓库根目录**。

### ① 录制基线会话

```bash
dsh-replay record "Fix the empty-input bug in src/greet.js and add a unit test." > record.json
# 若使用已保存的 DeepSeek 账号，请添加 --account
```

记录返回的 `id`，保存为环境变量 `$ID`。

### ② 检查可用检查点（离线，无模型调用）

```bash
dsh-replay inspect --id "$ID"
dsh-replay replay --id "$ID" --turn 1 --count 2 --text
```

选择一个 `hasSnapshot: true` 的事件序号 `$CUT`：
- 第 1 轮的 `step/start` → 从初始仓库状态重跑整轮。
- 某一步的 `step/end` → 在已有工具结果之后分叉继续。

### ③ 提出单一、可证伪的假设

例如：添加一段简短的 `--system` 指示，提醒模型检查边界条件并减少不必要的工具调用，预期能提高通过率并降低 `outputTokens`。

*（提示：若想先衡量基线自身的随机波动，可先不传任何变体参数运行一次 `--repeats 3` 的 A/A 测试。）*

### ④ 执行交错重复的 A/B 对比

```bash
dsh-replay compare --id "$ID" --event "$CUT" \
  --name guided-diff \
  --system "Check edge cases and add a minimal focused unit test in test/. Keep tool calls minimal." \
  --max-steps 6 \
  --repeats 3 > compare.replay.json
```

`compare` 会按 repeat 交错执行（先跑所有变体的第 1 轮，再跑第 2 轮），减少时间漂移，并自动附上 `workspaceDiff`、`comparison.deltas` 和 `comparison.stability`。

### ⑤ 使用声明式规则评测

编写 `evaluation.yaml`（`version: 1`，详见 [Eval 组件文档](/zh-CN/components/eval)）：

```bash
dsh-eval validate --spec evaluation.yaml
dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
```

### ⑥ 聚合可靠性与噪声门禁

```bash
dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
```

多任务聚合时请传入 `eval compare` 对象数组（`[task1, task2, ...]`），并确保每项都有**唯一且非空的 `task` 字段**、每个 arm 的 `id` 全局唯一。

### ⑦ 使用 Reader 生成审阅报告

```bash
dsh-reader compare.replay.json --out replay-compare.html --force
dsh-reader compare.eval.json --out eval-compare.html --force
dsh-reader aggregate.eval.json --out eval-aggregate.html --force
dsh-reader aggregate.eval.json --out eval-aggregate.md --force
```

### ⑧ 迭代决策

仅当满足以下条件时才保留改动：
- 必需门禁（`required: true`）通过；
- `admissionVerdict` 相对 `baseline` 没有回归，`binary.error === 0`，且配对退化率满足 `regression_gate`；
- 收益超过噪声阈值（多任务结论需检查 McNemar 是否满足统计效力）；
- 已在 `dsh-reader` 中审阅 diff 与 `notRestored` 边界（多轮活动请由宿主机通过 `dsh-orchestrator verify --holdout holdout.yaml --archive ./archive` 做 Fresh-Seed Holdout 验收）。
