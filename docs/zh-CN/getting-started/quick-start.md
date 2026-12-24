# 快速开始

想在 2 分钟内、**零 API 费用**跑通完整的 `replay → eval → reader → orchestrator` 闭环吗？

## 1. 运行最小可运行 RSI 框架（`dsh-agent-rsi/demo`）

需要 Node.js `>= 22` 和 Git：

```bash
git clone https://github.com/dsh-agent-rsi/demo.git
cd demo
npm ci
npm run doctor
npm run offline
npm run report
```

脚本会在本地确定性生成 **MiniShop SQLite** 数据集（随机种子 `20260401`，6 Search / 3 Validation / 3 Holdout），通过只读数据库与隔离评分器完整跑通离线 `orchestrator → eval → reader` 闭环与 Fresh-Seed Holdout 验收，并在 `./.demo/runs/offline/<runId>/` 生成使用相对链接的 HTML 与 Markdown 报告。

所有付费模式默认仅预览调用量与预估费用（`npm run quick -- --account`），零费用。安装并登录 `dsh` `0.3.x` 后，需显式传入 `--live` 才会执行真实模型实验：`npm run quick -- --live --account --max-total-model-calls 60`、`npm run minimal -- --live --account --max-cost-usd 0.50` 或 `DSH_DEMO_PROPOSER_CMD="claude -p" npm run autonomous -- --live --account --max-total-model-calls 300`（Windows PowerShell 请将 `npm` 替换为 `npm.cmd`）；需要保留报告时可先执行 `npm run export -- --out ./saved-run`，结束后使用 `npm run reset` 安全清理。

## 2. 在线预览交互式报告

也可以直接浏览由轻量静态 [`examples/offline-rsi-demo`](https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io/tree/main/examples/offline-rsi-demo)（2 个脱敏合成任务 × 3 次重复，`eval` + `reader`）预先生成的报告：
- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare 报告 (HTML)</a>
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare 报告 (HTML)</a>
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate 报告 (HTML)</a>

## 3. 在线流程速查命令

安装好 `dsh-replay`、`dsh-eval`、`dsh-reader` 与 `dsh` `0.3.x` 后：

```bash
# 录制基线会话（可选 --project 分组）
dsh-replay record --project bench-a --task greet-bug "Fix the empty-input bug in src/greet.js and add a test." > recorded.json

# 查看录制索引、可用检查点与多代理执行树（离线）
dsh-replay list --project bench-a
dsh-replay inspect --id "$ID" --project bench-a --tree

# 从检查点 $CUT 执行 3 次交错重复 A/B 对比
dsh-replay compare --id "$ID" --project bench-a --event "$CUT" \
  --name guided-diff \
  --system "Check edge cases and add a minimal focused unit test." \
  --max-steps 6 --repeats 3 > compare.replay.json

# 评测、聚合并生成 HTML 报告
dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json
dsh-eval aggregate --result compare.eval.json --config aggregate.yaml > aggregate.eval.json
dsh-reader aggregate.eval.json --out eval-aggregate.html --force

# 或使用 Orchestrator 编排可续跑的 L0/L1/L2/L3/Holdout 实验活动
dsh-orchestrator discover --project bench-a --strategy auto
dsh-orchestrator run --config campaign.yaml --archive ./archive
dsh-orchestrator verify --holdout holdout.yaml --archive ./archive  # 仅宿主机
```

## 4. 两种 AI 操作模式

- **Mode A — Agent as Proposer**：将外部 AI 作为 `proposer.command` 接入 `dsh-orchestrator`，适用于标准化、受控的自动优化循环。
- **Mode B — Agent as Autonomous Researcher**：由前沿 AI Agent 直接操控 `dsh-replay`、`dsh-eval`、`dsh-reader` 与 `dsh-orchestrator`，自主设计搜索算法与研究流程。

接下来可阅读[设计理念](/zh-CN/introduction/design-philosophy)、[架构与操作模式](/zh-CN/introduction/architecture)、[自主研究智能体指南](/zh-CN/agent-integration/autonomous-researcher-guide)或完整的[第一次 RSI 实验教程](/zh-CN/getting-started/first-rsi-experiment)。
