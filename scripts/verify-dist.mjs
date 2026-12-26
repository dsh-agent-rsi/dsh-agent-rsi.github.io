import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)))
const distDir = join(rootDir, 'docs', '.vitepress', 'dist')

const expected = [
  'index.html',
  'zh-CN/index.html',
  'introduction/what-is-dsh-agent-rsi.html',
  'introduction/design-philosophy.html',
  'introduction/architecture.html',
  'getting-started/installation.html',
  'getting-started/quick-start.html',
  'getting-started/first-rsi-experiment.html',
  'concepts/core-concepts.html',
  'components/replay.html',
  'components/eval.html',
  'components/reader.html',
  'components/orchestrator.html',
  'agent-integration/overview.html',
  'agent-integration/autonomous-researcher-guide.html',
  'research/validity-and-limitations.html',
  'research/orthogonal-research-directions.html',
  'reference/cli-and-protocol.html',
  'reference/releases.html',
  'zh-CN/introduction/what-is-dsh-agent-rsi.html',
  'zh-CN/introduction/design-philosophy.html',
  'zh-CN/introduction/architecture.html',
  'zh-CN/getting-started/installation.html',
  'zh-CN/getting-started/quick-start.html',
  'zh-CN/getting-started/first-rsi-experiment.html',
  'zh-CN/concepts/core-concepts.html',
  'zh-CN/components/replay.html',
  'zh-CN/components/eval.html',
  'zh-CN/components/reader.html',
  'zh-CN/components/orchestrator.html',
  'zh-CN/agent-integration/overview.html',
  'zh-CN/agent-integration/autonomous-researcher-guide.html',
  'zh-CN/research/validity-and-limitations.html',
  'zh-CN/research/orthogonal-research-directions.html',
  'zh-CN/reference/cli-and-protocol.html',
  'zh-CN/reference/releases.html',
  'llms.txt',
  'llms-full.txt',
  'skills/harness-rsi/SKILL.md',
  'demos/replay-compare.html',
  'demos/eval-compare.html',
  'demos/eval-aggregate.html',
  'assets/banner-light.svg',
  'assets/banner-dark.svg',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png'
]

const missing = expected.filter(rel => !existsSync(join(distDir, rel)))
if (missing.length) {
  console.error('Missing built outputs:\n' + missing.map(m => `  - ${m}`).join('\n'))
  process.exit(1)
}
console.log(`Verified ${expected.length} built site artifacts in docs/.vitepress/dist/.`)
