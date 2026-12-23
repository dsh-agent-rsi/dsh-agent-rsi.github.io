# DSH Agent RSI Website & Docs

Official website, bilingual (English / 简体中文) VitePress documentation, runnable demos, automated upstream sync pipeline, and AI agent instructions for [DSH Agent RSI](https://github.com/dsh-agent-rsi) — an **AI-first, agent-native experimental infrastructure for recursive self-improvement**.

- **Live site (EN)**: https://dsh-agent-rsi.github.io/
- **在线官网（中文）**: https://dsh-agent-rsi.github.io/zh-CN/
- **Core guides**: [Design Philosophy](https://dsh-agent-rsi.github.io/introduction/design-philosophy.html) · [Autonomous Researcher Guide](https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html)
- **AI index**: [`llms.txt`](https://dsh-agent-rsi.github.io/llms.txt) · [`llms-full.txt`](https://dsh-agent-rsi.github.io/llms-full.txt) · [`skills/harness-rsi/SKILL.md`](https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md)
- **Interactive runnable demo**: [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) (MiniShop SQLite: `offline`, `quick`, `minimal`, `autonomous`)
- **Static offline demo**: [`examples/offline-rsi-demo/`](examples/offline-rsi-demo/)

## Local development

```bash
npm install
npm run docs:dev
```

## Sync upstream releases

```bash
npm run sync:upstream
```

Refreshes `data/{ecosystem,cli-help,upstream-changelogs}.json` for `replay`, `eval`, `reader`, and `orchestrator`, updates auto-managed blocks and `reference/releases.md` (EN + zh-CN), re-runs the offline demo, and keeps `syncedAt` and demo HTML unchanged when upstream releases have not changed.

## Build & verify

```bash
npm run docs:build
npm run verify:links
```

`npm run docs:build` automatically runs `scripts/render-generated-docs.mjs` and `scripts/sync-public-assets.mjs` before building VitePress.

## 中文说明

本仓库维护 DSH Agent RSI 官方首页、中英文 VitePress 文档站（GitHub Pages）、轻量静态离线示例（`examples/offline-rsi-demo/`，并与独立交互式 Demo 仓库 [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) 联动）、覆盖 `replay` / `eval` / `reader` / `orchestrator` 的上游版本自动同步脚本（`npm run sync:upstream`），以及面向外部 AI Agent 的 `llms.txt`、`llms-full.txt` 与 `skills/harness-rsi/SKILL.md`。
