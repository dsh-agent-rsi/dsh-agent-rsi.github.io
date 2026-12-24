import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)))
const docsDir = join(rootDir, 'docs')
const publicDir = join(docsDir, 'public')
const publicSkillDir = join(publicDir, 'skills', 'harness-rsi')
const publicDemoDir = join(publicDir, 'demos')

const fullDocSources = [
  { title: 'Skill: harness-rsi', path: 'skills/harness-rsi/SKILL.md', url: 'https://dsh-agent-rsi.github.io/skills/harness-rsi/SKILL.md' },
  { title: 'What is DSH Agent RSI?', path: 'docs/introduction/what-is-dsh-agent-rsi.md', url: 'https://dsh-agent-rsi.github.io/introduction/what-is-dsh-agent-rsi.html' },
  { title: 'Design Philosophy', path: 'docs/introduction/design-philosophy.md', url: 'https://dsh-agent-rsi.github.io/introduction/design-philosophy.html' },
  { title: 'Architecture & Operating Modes', path: 'docs/introduction/architecture.md', url: 'https://dsh-agent-rsi.github.io/introduction/architecture.html' },
  { title: 'Installation', path: 'docs/getting-started/installation.md', url: 'https://dsh-agent-rsi.github.io/getting-started/installation.html' },
  { title: 'Quick Start', path: 'docs/getting-started/quick-start.md', url: 'https://dsh-agent-rsi.github.io/getting-started/quick-start.html' },
  { title: 'Your First RSI Experiment', path: 'docs/getting-started/first-rsi-experiment.md', url: 'https://dsh-agent-rsi.github.io/getting-started/first-rsi-experiment.html' },
  { title: 'Core Concepts', path: 'docs/concepts/core-concepts.md', url: 'https://dsh-agent-rsi.github.io/concepts/core-concepts.html' },
  { title: 'Component: Replay', path: 'docs/components/replay.md', url: 'https://dsh-agent-rsi.github.io/components/replay.html' },
  { title: 'Component: Eval', path: 'docs/components/eval.md', url: 'https://dsh-agent-rsi.github.io/components/eval.html' },
  { title: 'Component: Reader', path: 'docs/components/reader.md', url: 'https://dsh-agent-rsi.github.io/components/reader.html' },
  { title: 'Component: Orchestrator', path: 'docs/components/orchestrator.md', url: 'https://dsh-agent-rsi.github.io/components/orchestrator.html' },
  { title: 'Agent Integration', path: 'docs/agent-integration/overview.md', url: 'https://dsh-agent-rsi.github.io/agent-integration/overview.html' },
  { title: 'Autonomous Researcher Guide', path: 'docs/agent-integration/autonomous-researcher-guide.md', url: 'https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html' },
  { title: 'Evaluation Validity & Known Limitations', path: 'docs/research/validity-and-limitations.md', url: 'https://dsh-agent-rsi.github.io/research/validity-and-limitations.html' },
  { title: 'Orthogonal Research Directions & Optional Patterns', path: 'docs/research/orthogonal-research-directions.md', url: 'https://dsh-agent-rsi.github.io/research/orthogonal-research-directions.html' },
  { title: 'CLI & Protocol Reference', path: 'docs/reference/cli-and-protocol.md', url: 'https://dsh-agent-rsi.github.io/reference/cli-and-protocol.html' },
  { title: 'Upstream Releases & Sync', path: 'docs/reference/releases.md', url: 'https://dsh-agent-rsi.github.io/reference/releases.html' }
]

const requiredDemos = ['replay-compare.html', 'eval-compare.html', 'eval-aggregate.html']
for (const demoFile of requiredDemos) {
  const full = join(publicDemoDir, demoFile)
  if (!existsSync(full)) {
    throw new Error(`Missing required demo HTML report: ${full}`)
  }
}

mkdirSync(publicDir, { recursive: true })
mkdirSync(publicSkillDir, { recursive: true })

copyFileSync(join(rootDir, 'llms.txt'), join(publicDir, 'llms.txt'))
copyFileSync(join(rootDir, 'skills', 'harness-rsi', 'SKILL.md'), join(publicSkillDir, 'SKILL.md'))

const sections = [
  '# DSH Agent RSI — Full English Documentation Bundle',
  '',
  'Generated automatically from dsh-agent-rsi/dsh-agent-rsi.github.io.',
  'Index: https://dsh-agent-rsi.github.io/llms.txt',
  ''
]

for (const src of fullDocSources) {
  const abs = join(rootDir, src.path)
  if (!existsSync(abs)) {
    throw new Error(`Missing documentation source: ${abs}`)
  }
  const body = readFileSync(abs, 'utf8').trim()
  sections.push('---', '', `<!-- Source: ${src.url} -->`, `# ${src.title}`, '', body, '')
}

const bundle = sections.join('\n')
writeFileSync(join(rootDir, 'llms-full.txt'), bundle, 'utf8')
writeFileSync(join(publicDir, 'llms-full.txt'), bundle, 'utf8')
console.log(`Synced llms.txt, SKILL.md, and llms-full.txt (${Buffer.byteLength(bundle, 'utf8')} bytes).`)
