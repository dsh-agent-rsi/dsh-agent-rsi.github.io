---
layout: home

hero:
  name: DSH Agent RSI
  text: 可度量的 Harness 优化工具链
  tagline: 通过受控检查点分叉、硬门禁评测、统计可靠性分析与 XSS 安全的离线报告，让 DeepSeek Harness 的每次优化都有据可依。
  image:
    light: /assets/banner-light.svg
    dark: /assets/banner-dark.svg
    alt: DSH Agent RSI — Replay, Eval, Reader
  actions:
    - theme: brand
      text: 第一次 RSI 实验教程
      link: /zh-CN/getting-started/first-rsi-experiment
    - theme: alt
      text: 快速开始（离线演示）
      link: /zh-CN/getting-started/quick-start
    - theme: alt
      text: 面向 AI Agent
      link: /zh-CN/agent-integration/overview

features:
  - title: 受控重放 (Replay)
    details: 记录 Git 工作区检查点，从完全相同的 step 边界分叉运行 A/A 与 A/B 变体，不污染原始会话。
    link: /zh-CN/components/replay
  - title: 声明式评测 (Eval)
    details: 将确定性的 metric、diff、command 门禁与外部/盲评裁判结合，内置 Wilson 95% 置信区间、MAD 噪声门禁与精确单侧 McNemar 检验。
    link: /zh-CN/components/eval
  - title: 只读审阅报告 (Reader)
    details: 零运行时依赖，将 Replay / Eval JSON v1 产物渲染为 XSS 隔离的单文件 HTML 或 Markdown 报告，也支持 DSH Web/Desktop 插件。
    link: /zh-CN/components/reader
  - title: 同时面向人类与 AI
    details: 所有 CLI 均支持 JSON v1 协议，并提供 llms.txt、llms-full.txt 与 harness-rsi SKILL.md，方便 Codex、Claude Code 或自定义 Agent 直接调用。
    link: /zh-CN/agent-integration/overview
---

## 8 步 Harness RSI 闭环

```text
① Record ──► ② Inspect ──► ③ 提出假设改动 ──► ④ Replay & Compare (A/A 或 A/B)
                                                            │
⑧ 迭代 ◄── ⑦ Review (Reader) ◄── ⑥ Aggregate ◄── ⑤ Evaluate (Eval)
```

立即通过 [2 任务 × 3 重复离线演示](/zh-CN/getting-started/first-rsi-experiment#路线-a-免费离线演示) 零成本体验，或直接查看由 `dsh-reader` 生成的交互式报告：
- <a href="/docs/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare 对比报告 (HTML)</a>
- <a href="/docs/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare 评测报告 (HTML)</a>
- <a href="/docs/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate 聚合报告 (HTML)</a>
