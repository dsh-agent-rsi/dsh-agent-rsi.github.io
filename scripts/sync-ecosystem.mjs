import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)))
const dataDir = join(rootDir, 'data')
const demoDir = join(rootDir, 'examples', 'offline-rsi-demo')
const publicDemoDir = join(rootDir, 'docs', 'public', 'demos')

const PACKAGE_DEFS = [
  { key: 'replay', repo: 'replay', npmName: '@dsh-agent-rsi/replay', bin: 'dsh-replay', cliFile: 'cli.mjs' },
  { key: 'eval', repo: 'eval', npmName: '@dsh-agent-rsi/eval', bin: 'dsh-eval', cliFile: 'cli.mjs' },
  { key: 'reader', repo: 'reader', npmName: '@dsh-agent-rsi/reader', bin: 'dsh-reader', cliFile: 'bin/cli.mjs' },
  { key: 'orchestrator', repo: 'orchestrator', npmName: '@dsh-agent-rsi/orchestrator', bin: 'dsh-orchestrator', cliFile: 'cli.mjs' }
]

const authToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
const githubHeaders = {
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'dsh-agent-rsi-docs-sync',
  ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}: ${await res.text()}`)
  return res.json()
}

async function fetchText(url, headers = {}) {
  const res = await fetch(url, { headers })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}: ${await res.text()}`)
  return res.text()
}

function readJsonIfExists(path) {
  if (!existsSync(path)) return null
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeIfChanged(path, nextContent) {
  const prevContent = existsSync(path) ? readFileSync(path, 'utf8') : null
  if (prevContent === nextContent) return false
  writeFileSync(path, nextContent, 'utf8')
  return true
}

function extractRecentChangelog(markdown, maxSections = 3) {
  if (!markdown) return []
  const sections = []
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let current = null
  const flushCurrent = () => {
    if (!current) return
    const body = current.bodyLines
      .map(line => (line.startsWith('### ') ? `#${line}` : line))
      .join('\n')
      .trim()
    if (body) {
      sections.push({ heading: current.heading, body })
    }
    current = null
  }
  for (const line of lines) {
    if (line.startsWith('## ')) {
      flushCurrent()
      if (sections.length >= maxSections) break
      current = { heading: line.slice(3).trim(), bodyLines: [] }
    } else if (current) {
      current.bodyLines.push(line)
    }
  }
  if (sections.length < maxSections) flushCurrent()
  return sections
}

async function fetchGitHubJson(path) {
  if (authToken) {
    try {
      return await fetchJson(`https://api.github.com/${path}`, githubHeaders)
    } catch (err) {
      if (!String(err.message).includes('HTTP 403')) throw err
    }
  }
  try {
    const out = execFileSync('gh', ['api', path], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return JSON.parse(out)
  } catch {
    return fetchJson(`https://api.github.com/${path}`, githubHeaders)
  }
}

async function fetchPackageInfo(def) {
  const encodedNpm = encodeURIComponent(def.npmName)
  const [npmLatest, commitData, tagsData] = await Promise.all([
    fetchJson(`https://registry.npmjs.org/${encodedNpm}/latest`),
    fetchGitHubJson(`repos/dsh-agent-rsi/${def.repo}/commits/main`),
    fetchGitHubJson(`repos/dsh-agent-rsi/${def.repo}/tags?per_page=1`)
  ])

  if (!commitData?.sha) {
    throw new Error(`Could not resolve main commit SHA for dsh-agent-rsi/${def.repo}`)
  }

  const commit = commitData.sha
  const shortCommit = commit.slice(0, 7)
  const latestTag = Array.isArray(tagsData) && tagsData[0]?.name ? tagsData[0].name : null
  const npmPublished = Boolean(npmLatest?.version)
  const version = npmPublished ? npmLatest.version : (latestTag ? latestTag.replace(/^v/, '') : shortCommit)
  const installSpec = npmPublished
    ? `${def.npmName}@${npmLatest.version}`
    : `git+https://github.com/dsh-agent-rsi/${def.repo}.git#${commit}`

  const rawChangelog = await fetchText(
    `https://raw.githubusercontent.com/dsh-agent-rsi/${def.repo}/main/CHANGELOG.md`
  )

  return {
    info: {
      repo: `dsh-agent-rsi/${def.repo}`,
      npmName: def.npmName,
      bin: def.bin,
      npmPublished,
      npmVersion: npmPublished ? npmLatest.version : null,
      version,
      latestTag,
      commit,
      shortCommit,
      commitDate: commitData.commit?.committer?.date ?? null,
      installSpec,
      requiresAllowGit: !npmPublished,
      protocolUrl: def.key === 'reader'
        ? `https://github.com/dsh-agent-rsi/${def.repo}/blob/main/README.md`
        : `https://github.com/dsh-agent-rsi/${def.repo}/blob/main/PROTOCOL.md`,
      protocolZhUrl: def.key === 'reader'
        ? `https://github.com/dsh-agent-rsi/${def.repo}/blob/main/README.zh-CN.md`
        : `https://github.com/dsh-agent-rsi/${def.repo}/blob/main/PROTOCOL.zh-CN.md`,
      changelogUrl: rawChangelog
        ? `https://github.com/dsh-agent-rsi/${def.repo}/blob/main/CHANGELOG.md`
        : null,
      repoUrl: `https://github.com/dsh-agent-rsi/${def.repo}`
    },
    changelog: extractRecentChangelog(rawChangelog, 3)
  }
}

function captureCliHelp(packages) {
  const workDir = mkdtempSync(join(tmpdir(), 'dsh-help-sync-'))
  try {
    const deps = {}
    for (const def of PACKAGE_DEFS) {
      const pkg = packages[def.key]
      deps[def.npmName] = pkg.npmPublished ? pkg.npmVersion : pkg.installSpec
    }
    writeFileSync(join(workDir, 'package.json'), JSON.stringify({
      name: 'dsh-help-capture',
      private: true,
      type: 'module',
      dependencies: deps
    }, null, 2) + '\n', 'utf8')

    execFileSync('npm', ['install', '--no-audit', '--no-fund'], {
      cwd: workDir,
      stdio: 'pipe',
      env: { ...process.env, npm_config_allow_git: 'all' }
    })

    const helpMap = {}
    for (const def of PACKAGE_DEFS) {
      const binScript = join(workDir, 'node_modules', ...def.npmName.split('/'), def.cliFile)
      const output = execFileSync(process.execPath, [binScript, '--help'], {
        cwd: workDir,
        encoding: 'utf8'
      }).replace(/\r\n/g, '\n').trim()
      helpMap[def.key] = {
        bin: def.bin,
        version: packages[def.key].version,
        installSpec: packages[def.key].installSpec,
        help: output
      }
    }
    return helpMap
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
}

function refreshDemoAndReports(packages) {
  const demoPkgPath = join(demoDir, 'package.json')
  const demoPkg = JSON.parse(readFileSync(demoPkgPath, 'utf8'))
  demoPkg.dependencies = {
    '@dsh-agent-rsi/eval': packages.eval.npmPublished ? packages.eval.npmVersion : packages.eval.installSpec,
    '@dsh-agent-rsi/reader': packages.reader.npmPublished ? packages.reader.npmVersion : packages.reader.installSpec
  }
  const demoPkgChanged = writeIfChanged(demoPkgPath, JSON.stringify(demoPkg, null, 2) + '\n')

  const tempDemo = mkdtempSync(join(tmpdir(), 'dsh-demo-sync-'))
  try {
    cpSync(demoDir, tempDemo, {
      recursive: true,
      filter: src => !src.includes(`${join('offline-rsi-demo', 'node_modules')}`) && !src.includes(`${join('offline-rsi-demo', 'out')}`)
    })
    execFileSync('npm', ['install', '--no-audit', '--no-fund'], {
      cwd: tempDemo,
      stdio: 'pipe',
      env: { ...process.env, npm_config_allow_git: 'all' }
    })
    execFileSync('npm', ['run', 'demo'], {
      cwd: tempDemo,
      stdio: 'pipe',
      env: { ...process.env, npm_config_allow_git: 'all' }
    })

    const renderedHtmlFiles = {}
    for (const file of ['replay-compare.html', 'eval-compare.html', 'eval-aggregate.html']) {
      renderedHtmlFiles[file] = readFileSync(join(tempDemo, 'out', file), 'utf8')
        .replaceAll(tempDemo + '/', '/workspace/demo/')
        .replaceAll(tempDemo, '/workspace/demo')
    }

    const agg = JSON.parse(readFileSync(join(tempDemo, 'out', 'aggregate.eval.json'), 'utf8'))
    return { demoPkgChanged, renderedHtmlFiles, aggregateSummary: {
      verdict: agg.verdict,
      baseline: agg.groups.baseline.binary,
      treatment: agg.groups['guided-diff'].binary,
      mcnemar: agg.comparisons[0].mcnemar,
      gates: agg.comparisons[0].gates
    } }
  } finally {
    rmSync(tempDemo, { recursive: true, force: true })
  }
}

async function main() {
  mkdirSync(dataDir, { recursive: true })
  console.log('1/4 Fetching upstream npm registry & GitHub metadata...')
  const packages = {}
  const changelogs = {}
  for (const def of PACKAGE_DEFS) {
    const { info, changelog } = await fetchPackageInfo(def)
    packages[def.key] = info
    changelogs[def.key] = changelog
    console.log(`    ${def.npmName}: ${info.npmPublished ? `npm ${info.npmVersion}` : `git #${info.shortCommit}`}`)
  }

  console.log('2/4 Capturing live CLI --help outputs...')
  const cliHelp = captureCliHelp(packages)

  console.log('3/4 Refreshing offline RSI demo & Reader HTML reports...')
  const missingDemoHtml = ['replay-compare.html', 'eval-compare.html', 'eval-aggregate.html']
    .some(file => !existsSync(join(publicDemoDir, file)))
  const { demoPkgChanged, renderedHtmlFiles, aggregateSummary } = refreshDemoAndReports(packages)

  const ecosystemPath = join(dataDir, 'ecosystem.json')
  const cliHelpPath = join(dataDir, 'cli-help.json')
  const changelogsPath = join(dataDir, 'upstream-changelogs.json')

  const nextSemantic = {
    schemaVersion: 1,
    dshTestedVersion: '0.3.0-rc.5',
    nodeMinimum: '>= 22',
    packages,
    demo: aggregateSummary
  }

  const prevEcosystem = readJsonIfExists(ecosystemPath)
  const prevSemantic = prevEcosystem ? { ...prevEcosystem } : null
  if (prevSemantic) delete prevSemantic.syncedAt

  const cliHelpChanged = writeIfChanged(cliHelpPath, JSON.stringify(cliHelp, null, 2) + '\n')
  const changelogsChanged = writeIfChanged(changelogsPath, JSON.stringify(changelogs, null, 2) + '\n')
  const semanticChanged = JSON.stringify(prevSemantic) !== JSON.stringify(nextSemantic)
  const shouldBump = semanticChanged || cliHelpChanged || changelogsChanged || demoPkgChanged || missingDemoHtml || !prevEcosystem

  let htmlChanged = false
  let ecosystemChanged = false
  if (shouldBump) {
    mkdirSync(publicDemoDir, { recursive: true })
    for (const [file, content] of Object.entries(renderedHtmlFiles)) {
      if (writeIfChanged(join(publicDemoDir, file), content)) htmlChanged = true
    }
    const nextEcosystem = {
      ...nextSemantic,
      syncedAt: new Date().toISOString()
    }
    ecosystemChanged = writeIfChanged(ecosystemPath, JSON.stringify(nextEcosystem, null, 2) + '\n')
  }

  console.log(`    Changes: ecosystem=${ecosystemChanged}, cliHelp=${cliHelpChanged}, changelogs=${changelogsChanged}, demoPkg=${demoPkgChanged}, demoHtml=${htmlChanged}`)
  if (!shouldBump) {
    console.log('    Upstream unchanged — kept existing syncedAt and demo HTML to avoid noisy PRs.')
  }

  console.log('4/4 Rendering managed doc blocks, release pages, and AI bundles...')
  execFileSync(process.execPath, [join(rootDir, 'scripts', 'render-generated-docs.mjs')], {
    cwd: rootDir,
    stdio: 'inherit'
  })
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
