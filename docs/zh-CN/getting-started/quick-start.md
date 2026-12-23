# 快速开始

想在 2 分钟内、**零 API 费用**跑通完整的 `eval → aggregate → reader` 流程吗？

## 1. 运行离线演示

需要 Node.js `>= 22` 和 Git：

```bash
git clone https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io.git
cd dsh-agent-rsi.github.io/examples/offline-rsi-demo
npm install
npm run demo
```

脚本会校验 `evaluation.yaml`，评测 2 个脱敏合成任务 × 3 次重复（`baseline` 对比 `guided-diff`），完成可靠性与噪声门禁聚合，并在 `./out/` 生成 HTML 与 Markdown 报告。

## 2. 查看报告

直接用浏览器打开 `./out/eval-aggregate.html`，也可以在线查看预先生成的同款报告：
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
dsh-orchestrator verify --config holdout.yaml --archive ./archive
```

继续阅读完整的[第一次 RSI 实验教程](/zh-CN/getting-started/first-rsi-experiment)。
