# 安装指南

DSH Agent RSI 四个核心包均要求 **Node.js >= 22**。

<!-- BEGIN:AUTO:INSTALL_TABLE -->
| 组件 | npm 发布状态 | 已核对的安装来源 |
| --- | --- | --- |
| `@dsh-agent-rsi/replay` | 已发布（`0.4.0`） | `@dsh-agent-rsi/replay@0.4.0` |
| `@dsh-agent-rsi/eval` | 已发布（`0.4.1`） | `@dsh-agent-rsi/eval@0.4.1` |
| `@dsh-agent-rsi/reader` | 已发布（`0.3.0`） | `@dsh-agent-rsi/reader@0.3.0` |
| `@dsh-agent-rsi/orchestrator` | 已发布（`0.4.1`） | `@dsh-agent-rsi/orchestrator@0.4.1` |
<!-- END:AUTO:INSTALL_TABLE -->

## 前置依赖

- **所有场景**：Node.js `>= 22` 与 Git。
- **在线 Replay（`record`、`run`、`compare`）**：[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`dsh` `0.3.x`，已在 `0.3.0-rc.5` 验证），以及 API 凭证或已保存的 DeepSeek 账号（`--account`）。
- **仅离线演示 / Eval / Reader**：**不需要**安装 DeepSeek Harness。

## 安装独立 CLI

<!-- BEGIN:AUTO:INSTALL_COMMANDS -->
```bash
# 从 npm 安装
npm install -g @dsh-agent-rsi/replay@0.4.0 @dsh-agent-rsi/eval@0.4.1 @dsh-agent-rsi/reader@0.3.0 @dsh-agent-rsi/orchestrator@0.4.1
```
<!-- END:AUTO:INSTALL_COMMANDS -->

验证安装：

```bash
dsh-replay --version
dsh-eval --version
dsh-reader --version
dsh-orchestrator --version
```

每个 CLI 同时提供别名（`dsh-rsi-replay`、`dsh-rsi-eval`、`dsh-rsi-reader`、`dsh-rsi-orchestrator`）。

## 可选：安装为 DeepSeek Harness 插件

<!-- BEGIN:AUTO:DSH_PLUGINS -->
### 环境录制插件（`replay`）

如果你希望直接运行 `dsh headless` 时也能随时录制检查点（未设置绝对路径 `DSH_REPLAY_STORE` 时保持静默）：

```bash
dsh plugin --profile headless add @dsh-agent-rsi/replay@0.4.0
```

### Web/Desktop 查看器插件（`reader`）

自动接管会话工作区中的 `*.replay.json` 与 `*.eval.json`，并在右侧边栏提供 **DSH Reader** 标签页：

```bash
dsh plugin --profile web add @dsh-agent-rsi/reader@0.3.0
```
<!-- END:AUTO:DSH_PLUGINS -->

## 我应该安装哪几个组件？

- **首次体验 / 零成本了解**：克隆 [`dsh-agent-rsi/demo`](https://github.com/dsh-agent-rsi/demo) 并运行 `npm ci && npm run offline`（本地自动安装全部四个核心工具，无需全局安装），或运行轻量静态 `examples/offline-rsi-demo`（仅 `eval` + `reader`），详见[快速开始](/zh-CN/getting-started/quick-start)。
- **只评测已有 JSON 产物**：安装 `eval` + `reader`。
- **实际运行 Harness 优化实验**：安装全部四个组件（`replay`、`eval`、`reader`、`orchestrator`）+ `dsh` `0.3.x`。
