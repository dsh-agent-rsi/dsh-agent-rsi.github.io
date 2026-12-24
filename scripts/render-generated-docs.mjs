import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)))
const dataDir = join(rootDir, 'data')

const ecosystemPath = join(dataDir, 'ecosystem.json')
const cliHelpPath = join(dataDir, 'cli-help.json')
const changelogsPath = join(dataDir, 'upstream-changelogs.json')

if (!existsSync(ecosystemPath) || !existsSync(cliHelpPath) || !existsSync(changelogsPath)) {
  throw new Error('Missing data/{ecosystem,cli-help,upstream-changelogs}.json — run `npm run sync:upstream` first.')
}

const ecosystem = JSON.parse(readFileSync(ecosystemPath, 'utf8'))
const cliHelp = JSON.parse(readFileSync(cliHelpPath, 'utf8'))
const changelogs = JSON.parse(readFileSync(changelogsPath, 'utf8'))
const { replay, eval: evalPkg, reader, orchestrator } = ecosystem.packages
const allPkgs = [replay, evalPkg, reader, orchestrator].filter(Boolean)

function replaceBlock(filePath, marker, content) {
  const full = join(rootDir, filePath)
  const begin = `<!-- BEGIN:AUTO:${marker} -->`
  const end = `<!-- END:AUTO:${marker} -->`
  const raw = readFileSync(full, 'utf8')
  const startIdx = raw.indexOf(begin)
  const endIdx = raw.indexOf(end)
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing markers ${begin} ... ${end} in ${filePath}`)
  }
  const next = raw.slice(0, startIdx + begin.length) + '\n' + content.trim() + '\n' + raw.slice(endIdx)
  if (next !== raw) {
    writeFileSync(full, next, 'utf8')
    console.log(`Updated AUTO:${marker} in ${filePath}`)
  }
}

function writeIfChanged(filePath, content) {
  const full = join(rootDir, filePath)
  const prev = existsSync(full) ? readFileSync(full, 'utf8') : null
  if (prev !== content) {
    writeFileSync(full, content, 'utf8')
    console.log(`Wrote ${filePath}`)
  }
}

function statusLabelEn(pkg) {
  return pkg.npmPublished ? `Yes (\`${pkg.npmVersion}\`)` : '**Pending**'
}

function statusLabelZh(pkg) {
  return pkg.npmPublished ? `已发布（\`${pkg.npmVersion}\`）` : '**待发布**'
}

const npmPkgs = allPkgs.filter(p => p.npmPublished)
const gitPkgs = allPkgs.filter(p => !p.npmPublished)
const anyGit = gitPkgs.length > 0

// 1. Installation managed blocks (EN)
const installTableEn = [
  '| Component | Published on npm? | Verified install source |',
  '| --- | --- | --- |',
  ...allPkgs.map(p => `| \`${p.npmName}\` | ${statusLabelEn(p)} | \`${p.installSpec}\` |`)
].join('\n')

const installCmdLinesEn = ['```bash']
if (npmPkgs.length) {
  installCmdLinesEn.push(`# From npm`)
  installCmdLinesEn.push(`npm install -g ${npmPkgs.map(p => p.installSpec).join(' ')}`)
}
if (gitPkgs.length) {
  installCmdLinesEn.push('')
  installCmdLinesEn.push(`# Pinned to verified GitHub commit (npm publish pending)`)
  installCmdLinesEn.push(`npm install -g ${gitPkgs.map(p => p.installSpec).join(' ')}`)
}
installCmdLinesEn.push('```')
if (anyGit) {
  installCmdLinesEn.push(
    '',
    '::: warning npm 12+ requires `--allow-git=all`',
    'Starting with npm 12, fetching Git dependencies is disabled by default (`EALLOWGIT`). If you see `Fetching packages of type "git" have been disabled`, pass `--allow-git=all`:',
    '',
    '```bash',
    `npm install -g --allow-git=all ${gitPkgs.map(p => p.installSpec).join(' ')}`,
    '```',
    ':::'
  )
}

replaceBlock('docs/getting-started/installation.md', 'INSTALL_TABLE', installTableEn)
replaceBlock('docs/getting-started/installation.md', 'INSTALL_COMMANDS', installCmdLinesEn.join('\n'))

// 2. Installation managed blocks (zh-CN)
const installTableZh = [
  '| 组件 | npm 发布状态 | 已核对的安装来源 |',
  '| --- | --- | --- |',
  ...allPkgs.map(p => `| \`${p.npmName}\` | ${statusLabelZh(p)} | \`${p.installSpec}\` |`)
].join('\n')

const installCmdLinesZh = ['```bash']
if (npmPkgs.length) {
  installCmdLinesZh.push(`# 从 npm 安装`)
  installCmdLinesZh.push(`npm install -g ${npmPkgs.map(p => p.installSpec).join(' ')}`)
}
if (gitPkgs.length) {
  installCmdLinesZh.push('')
  installCmdLinesZh.push(`# 尚未发布至 npm，固定安装已核对的 Git 提交`)
  installCmdLinesZh.push(`npm install -g ${gitPkgs.map(p => p.installSpec).join(' ')}`)
}
installCmdLinesZh.push('```')
if (anyGit) {
  installCmdLinesZh.push(
    '',
    '::: warning npm 12+ 需要添加 `--allow-git=all`',
    'npm 12 起默认禁用 Git 依赖拉取（报错 `EALLOWGIT`）。如果遇到 `Fetching packages of type "git" have been disabled`，请显式传入 `--allow-git=all`：',
    '',
    '```bash',
    `npm install -g --allow-git=all ${gitPkgs.map(p => p.installSpec).join(' ')}`,
    '```',
    ':::'
  )
}

replaceBlock('docs/zh-CN/getting-started/installation.md', 'INSTALL_TABLE', installTableZh)
replaceBlock('docs/zh-CN/getting-started/installation.md', 'INSTALL_COMMANDS', installCmdLinesZh.join('\n'))

// 2b. Optional DSH plugin blocks & Reader page blocks
const dshPluginsEn = [
  '### Ambient recording plugin (`replay`)',
  '',
  'If you want recording available whenever you run `dsh headless` directly (it stays idle until `DSH_REPLAY_STORE` is set to an absolute path):',
  '',
  '```bash',
  `dsh plugin --profile headless add ${replay.installSpec}`,
  '```',
  '',
  '### Web/Desktop viewer plugin (`reader`)',
  '',
  'Claims `*.replay.json` and `*.eval.json` files inside the session workspace and adds a **DSH Reader** sidebar tab:',
  '',
  '```bash',
  `dsh plugin --profile web add ${reader.installSpec}`,
  '```'
].join('\n')

const dshPluginsZh = [
  '### 环境录制插件（`replay`）',
  '',
  '如果你希望直接运行 `dsh headless` 时也能随时录制检查点（未设置绝对路径 `DSH_REPLAY_STORE` 时保持静默）：',
  '',
  '```bash',
  `dsh plugin --profile headless add ${replay.installSpec}`,
  '```',
  '',
  '### Web/Desktop 查看器插件（`reader`）',
  '',
  '自动接管会话工作区中的 `*.replay.json` 与 `*.eval.json`，并在右侧边栏提供 **DSH Reader** 标签页：',
  '',
  '```bash',
  `dsh plugin --profile web add ${reader.installSpec}`,
  '```'
].join('\n')

replaceBlock('docs/getting-started/installation.md', 'DSH_PLUGINS', dshPluginsEn)
replaceBlock('docs/zh-CN/getting-started/installation.md', 'DSH_PLUGINS', dshPluginsZh)

const readerInstallNoteEn = reader.npmPublished
  ? `::: info Install note\nInstall from npm: \`npm install -g ${reader.installSpec}\`.\n:::`
  : `::: info Install note\n\`${reader.npmName}\` is not yet published to npm. Pin the verified commit:\n\`${reader.installSpec}\` (pass \`--allow-git=all\` on npm 12+).\n:::`

const readerInstallNoteZh = reader.npmPublished
  ? `::: info 安装提示\n从 npm 安装：\`npm install -g ${reader.installSpec}\`。\n:::`
  : `::: info 安装提示\n\`${reader.npmName}\` 暂未发布至 npm，请固定安装已核对的提交：\n\`${reader.installSpec}\`（npm 12+ 请加 \`--allow-git=all\`）。\n:::`

const readerPluginCmd = ['```bash', `dsh plugin --profile web add ${reader.installSpec}`, '```'].join('\n')

replaceBlock('docs/components/reader.md', 'READER_INSTALL_NOTE', readerInstallNoteEn)
replaceBlock('docs/components/reader.md', 'READER_PLUGIN_CMD', readerPluginCmd)
replaceBlock('docs/zh-CN/components/reader.md', 'READER_INSTALL_NOTE', readerInstallNoteZh)
replaceBlock('docs/zh-CN/components/reader.md', 'READER_PLUGIN_CMD', readerPluginCmd)

// 2c. Offline demo dependency pinning block
const demoDepsMd = [
  `- \`${evalPkg.npmName}\`: \`${evalPkg.npmPublished ? evalPkg.npmVersion : evalPkg.installSpec}\` (${evalPkg.npmPublished ? 'npm' : 'npm publish pending'})`,
  `- \`${reader.npmName}\`: \`${reader.npmPublished ? reader.npmVersion : reader.installSpec}\` (${reader.npmPublished ? 'npm' : 'npm publish pending'})`
].join('\n')
replaceBlock('examples/offline-rsi-demo/README.md', 'DEMO_DEPS', demoDepsMd)

// 3. SKILL.md install block
const skillInstallLines = ['```bash']
if (npmPkgs.length) skillInstallLines.push(`npm install -g ${npmPkgs.map(p => p.installSpec).join(' ')}`)
if (gitPkgs.length) {
  skillInstallLines.push(`# Not yet on npm; pin to the verified commit:`)
  skillInstallLines.push(`npm install -g ${gitPkgs.map(p => p.installSpec).join(' ')}`)
}
skillInstallLines.push('```')
if (anyGit) {
  skillInstallLines.push('', '> On **npm 12+**, `allow-git` defaults to `none`. Pass `--allow-git=all` (or set `npm_config_allow_git=all`) when installing pinned Git dependencies.')
}
replaceBlock('skills/harness-rsi/SKILL.md', 'SKILL_INSTALL', skillInstallLines.join('\n'))

// 4. CLI & Protocol reference managed blocks (EN + zh-CN)
const canonicalTableEn = [
  '| Component | Version / Source | CLI Binaries | Protocol |',
  '| --- | --- | --- | --- |',
  `| \`${replay.npmName}\` | \`${replay.installSpec}\` | \`dsh-replay\`, \`dsh-rsi-replay\` | [PROTOCOL.md (EN)](${replay.protocolUrl}) · [中文](${replay.protocolZhUrl}) |`,
  `| \`${evalPkg.npmName}\` | \`${evalPkg.installSpec}\` | \`dsh-eval\`, \`dsh-rsi-eval\` | [PROTOCOL.md (EN)](${evalPkg.protocolUrl}) · [中文](${evalPkg.protocolZhUrl}) |`,
  `| \`${reader.npmName}\` | \`${reader.installSpec}\` | \`dsh-reader\`, \`dsh-rsi-reader\` | [README.md](${reader.protocolUrl}) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md) |`,
  ...(orchestrator ? [`| \`${orchestrator.npmName}\` | \`${orchestrator.installSpec}\` | \`dsh-orchestrator\`, \`dsh-rsi-orchestrator\` | [PROTOCOL.md (EN)](${orchestrator.protocolUrl}) · [中文](${orchestrator.protocolZhUrl}) |`] : [])
].join('\n')

const canonicalTableZh = [
  '| 组件 | 版本 / 来源 | CLI 命令 | 协议文档 |',
  '| --- | --- | --- | --- |',
  `| \`${replay.npmName}\` | \`${replay.installSpec}\` | \`dsh-replay\`、\`dsh-rsi-replay\` | [中文协议](${replay.protocolZhUrl}) · [EN](${replay.protocolUrl}) |`,
  `| \`${evalPkg.npmName}\` | \`${evalPkg.installSpec}\` | \`dsh-eval\`、\`dsh-rsi-eval\` | [中文协议](${evalPkg.protocolZhUrl}) · [EN](${evalPkg.protocolUrl}) |`,
  `| \`${reader.npmName}\` | \`${reader.installSpec}\` | \`dsh-reader\`、\`dsh-rsi-reader\` | [README](${reader.protocolZhUrl}) · [DESIGN.md](https://github.com/dsh-agent-rsi/reader/blob/main/DESIGN.md) |`,
  ...(orchestrator ? [`| \`${orchestrator.npmName}\` | \`${orchestrator.installSpec}\` | \`dsh-orchestrator\`、\`dsh-rsi-orchestrator\` | [中文协议](${orchestrator.protocolZhUrl}) · [EN](${orchestrator.protocolUrl}) |`] : [])
].join('\n')

const replayCol = `Replay \`${replay.version}\``
const evalCol = `Eval \`${evalPkg.version}\``
const readerCol = reader.npmPublished ? `Reader \`${reader.version}\`` : `Reader (\`${reader.shortCommit}\`)`
const orchCol = orchestrator ? `Orchestrator \`${orchestrator.version}\`` : null

const compatMatrixEn = [
  `| Requirement | ${replayCol} | ${evalCol} | ${readerCol}${orchCol ? ` | ${orchCol}` : ''} |`,
  `| --- | --- | --- | --- |${orchCol ? ' --- |' : ''}`,
  `| Node.js | \`${ecosystem.nodeMinimum}\` | \`${ecosystem.nodeMinimum}\` | \`${ecosystem.nodeMinimum}\`${orchCol ? ` | \`${ecosystem.nodeMinimum}\`` : ''} |`,
  `| Git | Required | Only if no \`workspaceDiff\` | Not required${orchCol ? ' | Via `replay` / `eval`' : ''} |`,
  `| DeepSeek Harness (\`dsh\`) | \`0.3.x\` (\`${ecosystem.dshTestedVersion}\`) for live runs | Not required | Optional (Web/Desktop plugin)${orchCol ? ' | Via `replay` for live runs' : ''} |`,
  `| OS | Linux, macOS, Windows | Linux, macOS, Windows | Linux, macOS, Windows${orchCol ? ' | Linux, macOS, Windows' : ''} |`,
  `| Runtime dependencies | Zero | \`yaml\` (\`^2.8.0\`) | Zero${orchCol ? ' | `yaml` (`^2.8.0`)' : ''} |`,
  `| JSON Schema version | \`schemaVersion: 1\` | \`schemaVersion: 1\` | Reads v1 replay & eval${orchCol ? ' | `schemaVersion: 1`' : ''} |`
].join('\n')

const compatMatrixZh = [
  `| 项目 | ${replayCol} | ${evalCol} | ${readerCol}${orchCol ? ` | ${orchCol}` : ''} |`,
  `| --- | --- | --- | --- |${orchCol ? ' --- |' : ''}`,
  `| Node.js | \`${ecosystem.nodeMinimum}\` | \`${ecosystem.nodeMinimum}\` | \`${ecosystem.nodeMinimum}\`${orchCol ? ` | \`${ecosystem.nodeMinimum}\`` : ''} |`,
  `| Git | 必需 | 仅缺 \`workspaceDiff\` 时需要 | 不需要${orchCol ? ' | 经由 `replay` / `eval`' : ''} |`,
  `| DeepSeek Harness (\`dsh\`) | 在线运行需 \`0.3.x\`（\`${ecosystem.dshTestedVersion}\`） | 不需要 | 可选（Web/Desktop 插件）${orchCol ? ' | 在线运行经由 `replay`' : ''} |`,
  `| 操作系统 | Linux / macOS / Windows | Linux / macOS / Windows | Linux / macOS / Windows${orchCol ? ' | Linux / macOS / Windows' : ''} |`,
  `| 运行时依赖 | 零 | \`yaml\`（\`^2.8.0\`） | 零${orchCol ? ' | `yaml`（`^2.8.0`）' : ''} |`,
  `| JSON 协议版本 | \`schemaVersion: 1\` | \`schemaVersion: 1\` | 兼容 v1 Replay 与 Eval${orchCol ? ' | `schemaVersion: 1`' : ''} |`
].join('\n')

function buildCliHelpBlock(headingLevel = '###') {
  return ['replay', 'eval', 'reader', 'orchestrator'].filter(key => cliHelp[key]).map(key => {
    const entry = cliHelp[key]
    return `${headingLevel} \`${entry.bin} --help\` (\`${entry.version}\`)\n\n\`\`\`text\n${entry.help}\n\`\`\``
  }).join('\n\n')
}

replaceBlock('docs/reference/cli-and-protocol.md', 'CANONICAL_SPECS', canonicalTableEn)
replaceBlock('docs/reference/cli-and-protocol.md', 'COMPAT_MATRIX', compatMatrixEn)
replaceBlock('docs/reference/cli-and-protocol.md', 'CLI_HELP', buildCliHelpBlock('###'))
replaceBlock('docs/zh-CN/reference/cli-and-protocol.md', 'CANONICAL_SPECS', canonicalTableZh)
replaceBlock('docs/zh-CN/reference/cli-and-protocol.md', 'COMPAT_MATRIX', compatMatrixZh)
replaceBlock('docs/zh-CN/reference/cli-and-protocol.md', 'CLI_HELP', buildCliHelpBlock('###'))

// 5. Generate full Upstream Releases & Sync pages (EN + zh-CN)
function formatChangelogSection(key, pkg, emptyNote) {
  const entries = changelogs[key] || []
  const lines = [`## ${pkg.repo} (\`${pkg.npmPublished ? pkg.npmVersion : `#${pkg.shortCommit}`}\`)`]
  if (!entries.length) {
    lines.push('', emptyNote, '')
    return lines.join('\n')
  }
  for (const item of entries) {
    lines.push('', `### ${item.heading}`, '', item.body, '')
  }
  if (pkg.changelogUrl) {
    lines.push(`[View full CHANGELOG.md](${pkg.changelogUrl})`, '')
  }
  return lines.join('\n')
}

const releasesEn = [
  '# Upstream Releases & Auto-Sync',
  '',
  'This page is **generated automatically** from `data/ecosystem.json`, `data/cli-help.json`, and `data/upstream-changelogs.json`.',
  '',
  `- Last semantic sync: \`${ecosystem.syncedAt}\``,
  `- Tested DeepSeek Harness: \`${ecosystem.dshTestedVersion}\``,
  `- Node.js requirement: \`${ecosystem.nodeMinimum}\``,
  '',
  '## Current Pinned Ecosystem',
  '',
  '| Package | Channel | Version / Tag | Main Commit | Install Spec |',
  '| --- | --- | --- | --- | --- |',
  ...allPkgs.map(p =>
    `| [\`${p.npmName}\`](${p.repoUrl}) | ${p.npmPublished ? 'npm' : 'GitHub commit'} | \`${p.version}\`${p.latestTag ? ` (\`${p.latestTag}\`)` : ''} | [\`${p.shortCommit}\`](${p.repoUrl}/commit/${p.commit}) | \`${p.installSpec}\` |`
  ),
  '',
  '## How Auto-Sync Works',
  '',
  '1. When `replay`, `eval`, `reader`, or `orchestrator` cuts a release tag, its `release.yml` can dispatch `upstream-release` to `dsh-agent-rsi.github.io` (when `DOCS_SYNC_TOKEN` is configured).',
  '2. A daily scheduled workflow (`sync-docs.yml`) also checks npm and GitHub for new releases as a fallback.',
  '3. `scripts/sync-ecosystem.mjs` updates `data/ecosystem.json`, captures verbatim `--help` outputs, refreshes `examples/offline-rsi-demo` and its HTML reports, verifies the VitePress build and links, and commits + deploys to GitHub Pages **only when semantic data changes** (never empty timestamp-only commits).',
  '',
  formatChangelogSection('replay', replay, 'No CHANGELOG.md published yet.'),
  formatChangelogSection('eval', evalPkg, 'No CHANGELOG.md published yet.'),
  formatChangelogSection('reader', reader, reader.npmPublished ? 'No `CHANGELOG.md` published yet.' : 'No `CHANGELOG.md` published yet; pinned to the latest verified `main` commit above.'),
  ...(orchestrator ? [formatChangelogSection('orchestrator', orchestrator, 'No CHANGELOG.md published yet.')] : [])
].join('\n').trim() + '\n'

const releasesZh = [
  '# 版本动态与自动同步',
  '',
  '本页面由 `data/ecosystem.json`、`data/cli-help.json` 与 `data/upstream-changelogs.json` **自动生成**，请勿手动编辑。',
  '',
  `- 最近一次语义同步：\`${ecosystem.syncedAt}\``,
  `- 已验证 DeepSeek Harness：\`${ecosystem.dshTestedVersion}\``,
  `- Node.js 要求：\`${ecosystem.nodeMinimum}\``,
  '',
  '## 当前固定版本清单',
  '',
  '| 包名 | 分发渠道 | 版本 / Tag | Main 提交 | 安装命令 |',
  '| --- | --- | --- | --- | --- |',
  ...allPkgs.map(p =>
    `| [\`${p.npmName}\`](${p.repoUrl}) | ${p.npmPublished ? 'npm' : 'GitHub 提交'} | \`${p.version}\`${p.latestTag ? ` (\`${p.latestTag}\`)` : ''} | [\`${p.shortCommit}\`](${p.repoUrl}/commit/${p.commit}) | \`${p.installSpec}\` |`
  ),
  '',
  '## 自动同步机制',
  '',
  '1. 当 `replay`、`eval`、`reader` 或 `orchestrator` 打 tag 发版时，`release.yml` 在配置了 `DOCS_SYNC_TOKEN` 的情况下会向官网仓库发送 `upstream-release` 事件。',
  '2. 每日定时任务（`sync-docs.yml`）作为兜底巡检，定期查询 npm registry 与 GitHub 最新提交/tag。',
  '3. `scripts/sync-ecosystem.mjs` 更新 `data/ecosystem.json`、抓取真实 `--help` 输出、重跑离线 Demo 并刷新 Reader HTML 报告；校验 VitePress 构建与链接通过后，**仅当实质内容发生变化时**才会提交到 `main` 并部署到 GitHub Pages（不会产生无意义的纯时间戳提交）。',
  '',
  formatChangelogSection('replay', replay, '暂未发布 `CHANGELOG.md`。'),
  formatChangelogSection('eval', evalPkg, '暂未发布 `CHANGELOG.md`。'),
  formatChangelogSection('reader', reader, reader.npmPublished ? '暂未发布 `CHANGELOG.md`。' : '暂未发布 `CHANGELOG.md`，当前固定到上方已核对的 `main` 提交。'),
  ...(orchestrator ? [formatChangelogSection('orchestrator', orchestrator, '暂未发布 `CHANGELOG.md`。')] : [])
].join('\n').trim() + '\n'

writeIfChanged('docs/reference/releases.md', releasesEn)
writeIfChanged('docs/zh-CN/reference/releases.md', releasesZh)

// 6. Sync public AI bundles (llms.txt, llms-full.txt, SKILL.md)
execFileSync(process.execPath, [join(rootDir, 'scripts', 'sync-public-assets.mjs')], {
  cwd: rootDir,
  stdio: 'inherit'
})
