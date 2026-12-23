# Reader (`@dsh-agent-rsi/reader`)

[代码仓库](https://github.com/dsh-agent-rsi/reader) · [README](https://github.com/dsh-agent-rsi/reader/blob/main/README.zh-CN.md) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md)

`dsh-reader`（别名 `dsh-rsi-reader`）是**AI 与人类共享的实验结果审查层**——一个零运行时依赖、严格只读的报告器，可将 `dsh-agent-rsi/replay` 与 `dsh-agent-rsi/eval` 的 JSON v1 产物渲染为单文件 HTML/Markdown、DAG 执行树与对比视图。Reader 主要服务于人类监督、调试与结果理解，而**机器可读原始实验数据**由 `replay`、`eval` 与 `orchestrator` 直接提供（详见[设计理念](/zh-CN/introduction/design-philosophy)）。

<!-- BEGIN:AUTO:READER_INSTALL_NOTE -->
::: info 安装提示
从 npm 安装：`npm install -g @dsh-agent-rsi/reader@0.3.0`。
:::
<!-- END:AUTO:READER_INSTALL_NOTE -->

## CLI 用法

```bash
# 生成离线单文件 HTML 报告
dsh-reader compare.replay.json --out replay-compare.html --force

# 直接接收 dsh-replay 管道输出
dsh-replay compare --id "$ID" --event "$CUT" --name concise --inject "Be concise." \
  | dsh-reader --out compare.html --force

# 生成 Markdown 摘要（自动识别 .md 后缀或 --format md）
dsh-reader aggregate.eval.json --out eval-aggregate.md --force

# 自定义报告标题
dsh-reader compare.eval.json --title "Sprint 12 Gate Check" --out eval-compare.html --force
```

输出安全保护：
- 拒绝覆盖输入文件（即使传入 `--force`，也会检测符号链接与硬链接别名）。
- 覆盖已有 `--out` 文件时必须显式传入 `--force` / `-f`。
- 通过同目录临时文件原子写入。

## 在线示例报告

以下报告直接由 [`examples/offline-rsi-demo/`](https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io/tree/main/examples/offline-rsi-demo) 运行生成：
- <a href="/demos/replay-compare.html" target="_blank" rel="noopener">Replay Compare 报告 (HTML)</a>
- <a href="/demos/eval-compare.html" target="_blank" rel="noopener">Eval Compare 报告 (HTML)</a>
- <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener">Eval Aggregate 报告 (HTML)</a>

## DSH Web/Desktop 插件

<!-- BEGIN:AUTO:READER_PLUGIN_CMD -->
```bash
dsh plugin --profile web add @dsh-agent-rsi/reader@0.3.0
```
<!-- END:AUTO:READER_PLUGIN_CMD -->

- 自动接管会话工作区中的 `*.replay.json` 与 `*.eval.json`（不劫持普通 `*.json`）。
- 在右侧边栏提供 **DSH Reader** 引导卡片，支持拖拽、选择或粘贴任意 `.json` 产物。

## 多代理、项目与完整性视图（`v0.2.0`–`v0.3.0`）

- 在离线 HTML、Markdown 与 DSH Web/Desktop 插件（`lib/client.js`）中统一渲染执行 **DAG 图**、**全树指标及差值**以及 **`subagentCheckpoints`** 表格。
- 在 `eval compare` 报告中展示 `resourceDeltas.tree` 与 `subagentCount`；单代理报告会自动隐藏空的多代理区块以保持界面简洁。
- **`project` 与 `task` 徽标（`v0.2.1+`）**：严格转义并展示 `project`、混跑 `eval aggregate` 的 `projects[]` / `untaggedTaskCount` 以及 `record` 的 `task` 标签。
- **聚合完整性与退化列（`v0.3.0+`）**：在 `Group Reliability` 表展示 `err:N` / `inc:N` 完整性徽标，并条件显示转义的 `Regression` 列（配对退化率/计数、不同值时的 `strictRegressionRate` 及 `regressedTaskIds`）。

## 安全模型

JSON 产物中的全部文本（`finalText`、事件、diff、变体提示词、错误、路径、ID）均按不可信输入处理：
- HTML 严格实体转义 + `<script>` 内 JSON 安全转义（`<` → `\u003c`、`\u2028`、`\u2029`）。
- 严格 CSP（`default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;`）。
- DSH 插件使用不含 `allow-same-origin` 的 `<iframe sandbox="allow-scripts" srcdoc="...">`。
- Markdown 渲染使用动态反引号围栏并转义表格管道符与换行。
- 5 个 Token 字段分列展示，`null` 始终显示为 `N/A`。
