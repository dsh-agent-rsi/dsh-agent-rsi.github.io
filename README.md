# DSH Agent RSI Docs

Bilingual (English / 简体中文) documentation, runnable offline demo, and AI agent instructions for [DSH Agent RSI](https://github.com/dsh-agent-rsi).

- **Live site (EN)**: https://dsh-agent-rsi.github.io/docs/
- **在线文档（中文）**: https://dsh-agent-rsi.github.io/docs/zh-CN/
- **AI index**: [`llms.txt`](https://dsh-agent-rsi.github.io/docs/llms.txt) · [`llms-full.txt`](https://dsh-agent-rsi.github.io/docs/llms-full.txt) · [`skills/harness-rsi/SKILL.md`](https://dsh-agent-rsi.github.io/docs/skills/harness-rsi/SKILL.md)
- **Offline demo**: [`examples/offline-rsi-demo/`](examples/offline-rsi-demo/)

## Local development

```bash
npm install
npm run docs:dev
```

## Build & verify

```bash
npm run docs:build
npm run verify:links
```

`npm run docs:build` automatically syncs `llms.txt`, `skills/harness-rsi/SKILL.md`, and regenerates `llms-full.txt` before building VitePress.

## 中文说明

本仓库维护 DSH Agent RSI 组织级双语文档站（VitePress + GitHub Pages）、离线可运行示例（`examples/offline-rsi-demo/`）以及面向外部 AI Agent 的 `llms.txt`、`llms-full.txt` 与 `skills/harness-rsi/SKILL.md`。
