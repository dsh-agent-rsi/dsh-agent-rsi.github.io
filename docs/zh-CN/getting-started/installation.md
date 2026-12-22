# 安装指南

DSH Agent RSI 三个核心包均要求 **Node.js >= 22**。

<!-- BEGIN:AUTO:INSTALL_TABLE -->
| 组件 | npm 发布状态 | 已核对的安装来源 |
| --- | --- | --- |
| `@dsh-agent-rsi/replay` | 已发布（`0.1.5`） | `@dsh-agent-rsi/replay@0.1.5` |
| `@dsh-agent-rsi/eval` | 已发布（`0.1.0`） | `@dsh-agent-rsi/eval@0.1.0` |
| `@dsh-agent-rsi/reader` | **待发布** | `git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95` |
<!-- END:AUTO:INSTALL_TABLE -->

## 前置依赖

- **所有场景**：Node.js `>= 22` 与 Git。
- **在线 Replay（`record`、`run`、`compare`）**：[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`dsh` `0.3.x`，已在 `0.3.0-rc.4` 验证），以及 API 凭证或已保存的 DeepSeek 账号（`--account`）。
- **仅离线演示 / Eval / Reader**：**不需要**安装 DeepSeek Harness。

## 安装独立 CLI

<!-- BEGIN:AUTO:INSTALL_COMMANDS -->
```bash
# 从 npm 安装
npm install -g @dsh-agent-rsi/replay@0.1.5 @dsh-agent-rsi/eval@0.1.0

# 尚未发布至 npm，固定安装已核对的 Git 提交
npm install -g git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```

::: warning npm 12+ 需要添加 `--allow-git=all`
npm 12 起默认禁用 Git 依赖拉取（报错 `EALLOWGIT`）。如果遇到 `Fetching packages of type "git" have been disabled`，请显式传入 `--allow-git=all`：

```bash
npm install -g --allow-git=all git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```
:::
<!-- END:AUTO:INSTALL_COMMANDS -->

验证安装：

```bash
dsh-replay --version
dsh-eval --version
dsh-reader --version
```

每个 CLI 同时提供别名（`dsh-rsi-replay`、`dsh-rsi-eval`、`dsh-rsi-reader`）。

## 可选：安装为 DeepSeek Harness 插件

### 环境录制插件（`replay`）

如果你希望直接运行 `dsh headless` 时也能随时录制检查点（未设置绝对路径 `DSH_REPLAY_STORE` 时保持静默）：

```bash
dsh plugin --profile headless add @dsh-agent-rsi/replay@0.1.5
```

### Web/Desktop 查看器插件（`reader`）

自动接管会话工作区中的 `*.replay.json` 与 `*.eval.json`，并在右侧边栏提供 **DSH Reader** 标签页：

```bash
dsh plugin --profile web add git+https://github.com/dsh-agent-rsi/reader.git#18bce68bb5bb39a4cd02de5af4e09704ee02ac95
```

## 我应该安装哪几个组件？

- **首次体验 / 零成本了解**：运行[离线演示](/zh-CN/getting-started/quick-start)（仅本地安装 `eval` 与固定提交的 `reader`）。
- **只评测已有 JSON 产物**：安装 `eval` + `reader`。
- **实际运行 Harness 优化实验**：安装全部三个组件 + `dsh` `0.3.x`。
