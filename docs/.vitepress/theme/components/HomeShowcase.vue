<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ecosystem from '../../../../data/ecosystem.json'

const props = withDefaults(defineProps<{ lang?: 'en' | 'zh-CN' }>(), {
  lang: 'en'
})

const isZh = computed(() => props.lang === 'zh-CN')
const prefix = computed(() => (isZh.value ? '/zh-CN' : ''))

const replayPkg = ecosystem.packages.replay
const evalPkg = ecosystem.packages.eval
const readerPkg = ecosystem.packages.reader
const orchPkg = (ecosystem.packages as Record<string, any>).orchestrator
const demo = ecosystem.demo

const baselinePct = computed(() => (demo.baseline.passRate * 100).toFixed(1))
const treatmentPct = computed(() => (demo.treatment.passRate * 100).toFixed(1))
const baseWilson = computed(() => `[${demo.baseline.wilson95.low.toFixed(3)}, ${demo.baseline.wilson95.high.toFixed(3)}]`)
const treatWilson = computed(() => `[${demo.treatment.wilson95.low.toFixed(3)}, ${demo.treatment.wilson95.high.toFixed(3)}]`)
const tokenGate = computed(() => demo.gates.find((g: any) => g.id === 'token-reduction'))
const tokenImprovement = computed(() => Math.round(tokenGate.value?.evidence?.improvement ?? 0))
const tokenThreshold = computed(() => Number(tokenGate.value?.evidence?.threshold ?? 0).toFixed(1))
const qualityGate = computed(() => demo.gates.find((g: any) => g.id === 'quality-gain'))

const heroInstallCmd = computed(() => {
  const list = [replayPkg, evalPkg, readerPkg, orchPkg].filter(Boolean)
  const npmSpecs = list.filter(p => p.npmPublished).map(p => p.installSpec)
  const gitSpecs = list.filter(p => !p.npmPublished).map(p => p.installSpec)
  const lines = [`npm install -g ${npmSpecs.join(' ')}`]
  if (gitSpecs.length) lines.push(`npm install -g --allow-git=all ${gitSpecs.join(' ')}`)
  return lines.join('\n')
})

const aiPrompt = computed(() =>
  isZh.value
    ? `请阅读 https://dsh-agent-rsi.github.io/llms.txt、https://dsh-agent-rsi.github.io/introduction/design-philosophy.html 和 https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html。\n先克隆 https://github.com/dsh-agent-rsi/demo 离线验证工具链（npm ci && npm run offline），再在可信边界内（冻结最终评测规则与 Holdout）自主选择 Mode A（接入 Orchestrator 作为 Proposer）或 Mode B（直接操控 Replay/Eval/Reader 与自定义搜索算法）开展受控实验，并诚实汇报统计效力与边界。`
    : `Read https://dsh-agent-rsi.github.io/llms.txt, https://dsh-agent-rsi.github.io/introduction/design-philosophy.html, and https://dsh-agent-rsi.github.io/agent-integration/autonomous-researcher-guide.html.\nVerify the toolchain offline with https://github.com/dsh-agent-rsi/demo (npm ci && npm run offline) first, then operate within trustworthy boundaries (frozen final eval specs & Holdout) in either Mode A (proposer for Orchestrator) or Mode B (direct Replay/Eval/Reader control with your own search algorithm), reporting evidence and limits honestly.`
)

interface LoopStep {
  id: string
  num: string
  label: string
  owner: string
  tone: 'blue' | 'cyan' | 'emerald' | 'indigo' | 'slate'
  summary: string
  cmd: string
  output: string
}

const steps = computed<LoopStep[]>(() => isZh.value ? [
  {
    id: 'record', num: '01', label: 'Record', owner: 'Replay', tone: 'blue',
    summary: '在小型受信任 Git 仓库内录制基线会话，自动捕获每个轮次首步与 step/end 工作区快照。',
    cmd: 'dsh-replay record "Fix the empty-input bug in src/greet.js and add a test."',
    output: '{\n  "action": "record",\n  "id": "session-baseline-demo",\n  "checkpoints": [{ "seq": 5, "type": "step/end", "hasSnapshot": true }]\n}'
  },
  {
    id: 'inspect', num: '02', label: 'Inspect', owner: 'Replay', tone: 'blue',
    summary: '完全离线查看事件轨迹与可用检查点，挑选 hasSnapshot: true 的分叉序号（支持 --tree 多代理树视图）。',
    cmd: 'dsh-replay inspect --id "$ID" --tree',
    output: 'seq=0 turn/start\nseq=1 step/start  [hasSnapshot: true]\nseq=5 step/end    [hasSnapshot: true]  <-- fork boundary'
  },
  {
    id: 'propose', num: '03', label: 'Propose', owner: 'Human / AI', tone: 'slate',
    summary: '只提出一个单一、可证伪的 Harness 改动（--system / --inject / --model / --patch），保证收益可归因。',
    cmd: '# Hypothesis: concise edge-case checklist reduces retries & outputTokens',
    output: 'variant: guided-diff\nsystem: "Check edge cases and add a minimal focused unit test in test/."'
  },
  {
    id: 'compare', num: '04', label: 'Compare', owner: 'Replay', tone: 'blue',
    summary: '从同一不可变检查点按 repeat 交错运行基线与变体，降低时间漂移并生成 crossDiff。',
    cmd: 'dsh-replay compare --id "$ID" --event "$CUT" \\\n  --name guided-diff --system "..." --max-steps 6 --repeats 3 > compare.replay.json',
    output: '{\n  "action": "compare",\n  "repeats": 3,\n  "notRestored": ["gitignored_files", "env_vars", "external_side_effects"],\n  "comparison": { "stability": [{ "group": "guided-diff", "allSameWorkspace": true }] }\n}'
  },
  {
    id: 'evaluate', num: '05', label: 'Evaluate', owner: 'Eval', tone: 'cyan',
    summary: '用声明式 YAML 规则校验确定性硬门禁（metric / diff / command）与可选盲评裁判。',
    cmd: 'dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json',
    output: 'completed-status (required): pass\nno-tool-errors   (required): pass\nscope-guard      (required): pass\npatch-check      (required): pass  (score=1)'
  },
  {
    id: 'aggregate', num: '06', label: 'Aggregate', owner: 'Eval', tone: 'cyan',
    summary: '聚合多重复与跨任务统计：Wilson 95% 置信区间、flaky 标记、MAD 噪声门槛与精确单侧 McNemar。',
    cmd: 'dsh-eval aggregate --result out/all-tasks.eval.json --config aggregate.yaml',
    output: `baseline    : ${baselinePct.value}% (${demo.baseline.pass}/${demo.baseline.decisive}) Wilson95=${baseWilson.value} flaky=${demo.baseline.flaky}\nguided-diff : ${treatmentPct.value}% (${demo.treatment.pass}/${demo.treatment.decisive}) Wilson95=${treatWilson.value} flaky=${demo.treatment.flaky}\nmcnemar     : b=${demo.mcnemar.b}, c=${demo.mcnemar.c}, p=${demo.mcnemar.pValue} (underpowered=${demo.mcnemar.underpowered})`
  },
  {
    id: 'review', num: '07', label: 'Review', owner: 'Reader', tone: 'emerald',
    summary: '零运行时依赖渲染 XSS 隔离的单文件 HTML 或 Markdown 报告（含多代理 DAG 与全树指标）。',
    cmd: 'dsh-reader aggregate.eval.json --out eval-aggregate.html --force',
    output: 'Wrote html report to ./out/eval-aggregate.html\nCSP: default-src \'none\'; (strictly read-only, zero network calls)'
  },
  {
    id: 'iterate', num: '08', label: 'Iterate', owner: 'Orchestrator', tone: 'indigo',
    summary: '通过 dsh-orchestrator 编排多轮候选演化、Pareto 前沿追踪、准入门禁与断点续跑归档。',
    cmd: 'dsh-orchestrator run --config campaign.yaml --archive ./archive',
    output: 'Decision: admit only when required gates pass & candidate stays Pareto non-dominated.'
  }
] : [
  {
    id: 'record', num: '01', label: 'Record', owner: 'Replay', tone: 'blue',
    summary: 'Record a baseline session inside a small, trusted Git repository. Checkpoints save automatically at each turn start and step/end.',
    cmd: 'dsh-replay record "Fix the empty-input bug in src/greet.js and add a test."',
    output: '{\n  "action": "record",\n  "id": "session-baseline-demo",\n  "checkpoints": [{ "seq": 5, "type": "step/end", "hasSnapshot": true }]\n}'
  },
  {
    id: 'inspect', num: '02', label: 'Inspect', owner: 'Replay', tone: 'blue',
    summary: 'Inspect recorded history completely offline and pick a valid fork sequence marked hasSnapshot: true (add --tree for multi-agent DAGs).',
    cmd: 'dsh-replay inspect --id "$ID" --tree',
    output: 'seq=0 turn/start\nseq=1 step/start  [hasSnapshot: true]\nseq=5 step/end    [hasSnapshot: true]  <-- fork boundary'
  },
  {
    id: 'propose', num: '03', label: 'Propose', owner: 'Human / AI', tone: 'slate',
    summary: 'Propose one focused, falsifiable Harness change (--system, --inject, --model, or --patch) so deltas remain attributable.',
    cmd: '# Hypothesis: concise edge-case checklist reduces retries & outputTokens',
    output: 'variant: guided-diff\nsystem: "Check edge cases and add a minimal focused unit test in test/."'
  },
  {
    id: 'compare', num: '04', label: 'Compare', owner: 'Replay', tone: 'blue',
    summary: 'Fork baseline and variant arms from the exact same immutable tree, interleaving repeats to reduce temporal drift.',
    cmd: 'dsh-replay compare --id "$ID" --event "$CUT" \\\n  --name guided-diff --system "..." --max-steps 6 --repeats 3 > compare.replay.json',
    output: '{\n  "action": "compare",\n  "repeats": 3,\n  "notRestored": ["gitignored_files", "env_vars", "external_side_effects"],\n  "comparison": { "stability": [{ "group": "guided-diff", "allSameWorkspace": true }] }\n}'
  },
  {
    id: 'evaluate', num: '05', label: 'Evaluate', owner: 'Eval', tone: 'cyan',
    summary: 'Enforce declarative YAML hard gates (metric, diff, command) plus optional external or blind pairwise judges.',
    cmd: 'dsh-eval compare --result compare.replay.json --spec evaluation.yaml > compare.eval.json',
    output: 'completed-status (required): pass\nno-tool-errors   (required): pass\nscope-guard      (required): pass\npatch-check      (required): pass  (score=1)'
  },
  {
    id: 'aggregate', num: '06', label: 'Aggregate', owner: 'Eval', tone: 'cyan',
    summary: 'Aggregate repeats and paired tasks with Wilson 95% CIs, flakiness flags, MAD/SD/SE noise gates, and exact one-sided McNemar.',
    cmd: 'dsh-eval aggregate --result out/all-tasks.eval.json --config aggregate.yaml',
    output: `baseline    : ${baselinePct.value}% (${demo.baseline.pass}/${demo.baseline.decisive}) Wilson95=${baseWilson.value} flaky=${demo.baseline.flaky}\nguided-diff : ${treatmentPct.value}% (${demo.treatment.pass}/${demo.treatment.decisive}) Wilson95=${treatWilson.value} flaky=${demo.treatment.flaky}\nmcnemar     : b=${demo.mcnemar.b}, c=${demo.mcnemar.c}, p=${demo.mcnemar.pValue} (underpowered=${demo.mcnemar.underpowered})`
  },
  {
    id: 'review', num: '07', label: 'Review', owner: 'Reader', tone: 'emerald',
    summary: 'Render any replay or eval JSON v1 artifact — including multi-agent DAGs — into XSS-isolated, offline single-file HTML or Markdown reports.',
    cmd: 'dsh-reader aggregate.eval.json --out eval-aggregate.html --force',
    output: 'Wrote html report to ./out/eval-aggregate.html\nCSP: default-src \'none\'; (strictly read-only, zero network calls)'
  },
  {
    id: 'iterate', num: '08', label: 'Iterate', owner: 'Orchestrator', tone: 'indigo',
    summary: 'Orchestrate multi-round candidate evolution, Pareto frontier tracking, admission gates, and resumable archiving with dsh-orchestrator.',
    cmd: 'dsh-orchestrator run --config campaign.yaml --archive ./archive',
    output: 'Decision: admit only when required gates pass & candidate stays Pareto non-dominated.'
  }
])

const activeIndex = ref(3) // Default to Compare step (rich static preview)
const activeStep = computed(() => steps.value[activeIndex.value])
const tabRefs = ref<(HTMLButtonElement | null)[]>([])

// Explicit user-controlled walkthrough playback (defaults to static per accessibility best practice)
const isPlaying = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

function stopPlayback() {
  isPlaying.value = false
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function togglePlayback() {
  if (isPlaying.value) {
    stopPlayback()
    return
  }
  isPlaying.value = true
  timer = setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % steps.value.length
  }, 3200)
}

function selectTab(idx: number, focus = false) {
  stopPlayback()
  activeIndex.value = idx
  if (focus) tabRefs.value[idx]?.focus()
}

function onTabKeydown(e: KeyboardEvent, idx: number) {
  const len = steps.value.length
  let next = -1
  if (e.key === 'ArrowRight') next = (idx + 1) % len
  else if (e.key === 'ArrowLeft') next = (idx - 1 + len) % len
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = len - 1
  if (next >= 0) {
    e.preventDefault()
    selectTab(next, true)
  }
}

const copiedKey = ref<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | null = null

async function copyText(key: string, text: string) {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copiedKey.value = null }, 2000)
  } catch {
    // ignore clipboard rejection silently
  }
}

const reducedMotion = ref(false)
onMounted(() => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
})

onBeforeUnmount(() => {
  stopPlayback()
  if (copyTimer) clearTimeout(copyTimer)
})

const components = computed(() => [
  {
    key: 'replay',
    name: 'Replay',
    badge: replayPkg.npmPublished ? `npm v${replayPkg.npmVersion}` : `#${replayPkg.shortCommit}`,
    tone: 'blue',
    desc: isZh.value
      ? '面向 AI Agent 的受控实验与反事实分支工具：Git 检查点、离线回放、隔离分叉与多代理全树计账。'
      : 'Controlled experimentation & counterfactual branching for AI agents: checkpoints, offline replay, forks & tree accounting.',
    install: `npm install -g ${replayPkg.installSpec}`,
    docLink: `${prefix.value}/components/replay.html`,
    repoUrl: replayPkg.repoUrl
  },
  {
    key: 'eval',
    name: 'Eval',
    badge: evalPkg.npmPublished ? `npm v${evalPkg.npmVersion}` : `#${evalPkg.shortCommit}`,
    tone: 'cyan',
    desc: isZh.value
      ? '客观反馈与独立验证引擎：确定性硬门禁、防奖励投机、配对退化检查与 Wilson / MAD / McNemar 统计。'
      : 'Objective feedback & independent verification: deterministic gates, regression checks & Wilson/MAD/McNemar statistics.',
    install: `npm install -g ${evalPkg.installSpec}`,
    docLink: `${prefix.value}/components/eval.html`,
    repoUrl: evalPkg.repoUrl
  },
  {
    key: 'reader',
    name: 'Reader',
    badge: readerPkg.npmPublished ? `npm v${readerPkg.npmVersion}` : `pin #${readerPkg.shortCommit}`,
    tone: 'emerald',
    desc: isZh.value
      ? '人类与 AI 共享的只读审查层：零依赖生成 XSS 隔离 HTML/Markdown 报告与多代理 DAG 可视化。'
      : 'Shared human/AI read-only review layer: zero-dependency XSS-safe HTML/Markdown reports & multi-agent DAG views.',
    install: readerPkg.requiresAllowGit
      ? `npm install -g --allow-git=all ${readerPkg.installSpec}`
      : `npm install -g ${readerPkg.installSpec}`,
    docLink: `${prefix.value}/components/reader.html`,
    repoUrl: readerPkg.repoUrl
  },
  ...(orchPkg ? [{
    key: 'orchestrator',
    name: 'Orchestrator',
    badge: orchPkg.npmPublished ? `npm v${orchPkg.npmVersion}` : `#${orchPkg.shortCommit}`,
    tone: 'indigo',
    desc: isZh.value
      ? '可编程实验编排与进化基础设施：可选默认策略（Pareto / UCB）、快照信赖域与可续跑归档。'
      : 'Programmable orchestration & evolution infrastructure: optional default strategies (Pareto/UCB), snapshots & archive.',
    install: `npm install -g ${orchPkg.installSpec}`,
    docLink: `${prefix.value}/components/orchestrator.html`,
    repoUrl: orchPkg.repoUrl
  }] : [])
])
</script>

<template>
  <div class="rsi-home">
    <!-- Subtle ambient background -->
    <div class="rsi-bg" aria-hidden="true"></div>

    <!-- HERO -->
    <section class="rsi-section rsi-hero">
      <div class="rsi-hero-grid">
        <div class="rsi-hero-copy">
          <a :href="`${prefix}/reference/releases.html`" class="rsi-pill">
            <span class="rsi-pill-dot" aria-hidden="true"></span>
            <span>
              Replay v{{ replayPkg.version }} · Eval v{{ evalPkg.version }} · Reader {{ readerPkg.npmPublished ? `v${readerPkg.version}` : `#${readerPkg.shortCommit}` }}<template v-if="orchPkg"> · Orchestrator v{{ orchPkg.version }}</template>
            </span>
            <span class="rsi-pill-tag">JSON v1</span>
          </a>

          <h1 class="rsi-title">
            <span class="rsi-title-main">DSH Agent</span>
            <span class="rsi-title-grad">RSI</span>
          </h1>

          <p class="rsi-tagline">
            {{ isZh
              ? 'AI-first、Agent-native 的递归自我改进实验基础设施。构建可信的实验基础设施，让智能自主发现如何改进。'
              : 'AI-first, agent-native experimental infrastructure for recursive self-improvement. Build the experimental infrastructure. Let intelligence discover how to improve.'
            }}
          </p>

          <div class="rsi-actions">
            <a :href="`${prefix}/getting-started/first-rsi-experiment.html`" class="rsi-btn rsi-btn-primary">
              {{ isZh ? '开始第一次 RSI 实验' : 'Start First Experiment' }}
            </a>
            <a :href="`${prefix}/introduction/design-philosophy.html`" class="rsi-btn rsi-btn-secondary">
              {{ isZh ? '阅读设计理念' : 'Design Philosophy' }}
            </a>
            <a :href="`${prefix}/agent-integration/autonomous-researcher-guide.html`" class="rsi-btn rsi-btn-ghost">
              {{ isZh ? '面向自主 AI 研究者' : 'For AI Researchers' }}
            </a>
          </div>
        </div>

        <div class="rsi-terminal">
          <div class="rsi-terminal-head">
            <div class="rsi-dots" aria-hidden="true">
              <span></span><span></span><span></span>
            </div>
            <span class="rsi-terminal-title">install · node &gt;= 22</span>
            <button
              type="button"
              class="rsi-copy-btn"
              @click="copyText('hero-install', heroInstallCmd)"
            >
              {{ copiedKey === 'hero-install' ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制' : 'Copy') }}
            </button>
          </div>
          <pre class="rsi-terminal-body"><code>{{ heroInstallCmd }}

# {{ isZh ? '零成本运行 MiniShop SQLite 完整闭环演示' : 'Run the free MiniShop SQLite RSI loop offline' }}
git clone https://github.com/dsh-agent-rsi/demo.git
cd demo && npm ci && npm run offline</code></pre>
        </div>
      </div>
    </section>

    <!-- INTERACTIVE 8-STEP LOOP EXPLORER -->
    <section class="rsi-section">
      <div class="rsi-sec-head">
        <div>
          <h2 class="rsi-h2">{{ isZh ? '8 步 Harness RSI 闭环' : 'The 8-Step Harness RSI Loop' }}</h2>
          <p class="rsi-sub">
            {{ isZh
              ? '使用方向键或点击任意步骤，查看每阶段的真实 CLI 命令与输出契约。'
              : 'Click any step or use arrow keys to inspect each stage’s command and JSON v1 contract.'
            }}
          </p>
        </div>
        <button
          v-if="!reducedMotion"
          type="button"
          class="rsi-play-btn"
          @click="togglePlayback"
        >
          {{ isPlaying ? (isZh ? '⏸ 暂停演示' : '⏸ Pause tour') : (isZh ? '▶ 逐步演示' : '▶ Play tour') }}
        </button>
      </div>

      <div class="rsi-tabs-wrap">
        <div
          class="rsi-tablist"
          role="tablist"
          :aria-label="isZh ? '8 步 RSI 闭环' : '8-step RSI workflow'"
        >
          <button
            v-for="(step, idx) in steps"
            :key="step.id"
            :ref="el => (tabRefs[idx] = el as HTMLButtonElement | null)"
            :id="`tab-${step.id}`"
            type="button"
            role="tab"
            class="rsi-tab"
            :aria-selected="activeIndex === idx ? 'true' : 'false'"
            :tabindex="activeIndex === idx ? 0 : -1"
            @click="selectTab(idx)"
            @keydown="onTabKeydown($event, idx)"
          >
            <span class="rsi-tab-num">{{ step.num }}</span>
            <span>{{ step.label }}</span>
          </button>
        </div>

        <div
          role="tabpanel"
          :aria-labelledby="`tab-${activeStep.id}`"
          tabindex="0"
          class="rsi-tabpanel"
        >
          <div class="rsi-panel-inner">
            <div class="rsi-panel-meta">
              <span class="rsi-badge" :class="`tone-${activeStep.tone}`">{{ activeStep.owner }}</span>
              <h3 class="rsi-panel-title">{{ activeStep.num }} · {{ activeStep.label }}</h3>
              <p class="rsi-panel-desc">{{ activeStep.summary }}</p>
            </div>
            <div class="rsi-panel-code">
              <div class="rsi-code-label">{{ isZh ? '命令' : 'Command' }}</div>
              <pre><code>{{ activeStep.cmd }}</code></pre>
              <div class="rsi-code-label">{{ isZh ? '预期输出' : 'Output' }}</div>
              <pre class="rsi-out"><code>{{ activeStep.output }}</code></pre>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- LIVE OFFLINE DEMO TELEMETRY BENTO -->
    <section class="rsi-section">
      <div class="rsi-sec-head">
        <div>
          <h2 class="rsi-h2">{{ isZh ? '实测离线演示指标' : 'Verified Offline Demo Telemetry' }}</h2>
          <p class="rsi-sub">
            {{ isZh
              ? '以下数字直接读取自 data/ecosystem.json，由 CI 每次同步自动重跑生成。'
              : 'Live numbers loaded straight from data/ecosystem.json — automatically refreshed by CI.'
            }}
          </p>
        </div>
      </div>

      <div class="rsi-bento">
        <article class="rsi-card rsi-card-wide">
          <div class="rsi-card-eyebrow">{{ isZh ? '重复通过率 · WILSON 95% CI' : 'REPEAT PASS RATE · WILSON 95% CI' }}</div>
          <div class="rsi-bars">
            <div class="rsi-bar-row">
              <div class="rsi-bar-label">
                <span>baseline</span>
                <span class="rsi-mono">{{ baselinePct }}% ({{ demo.baseline.pass }}/{{ demo.baseline.decisive }}) · <em class="is-flaky">flaky</em></span>
              </div>
              <div class="rsi-bar-track">
                <div class="rsi-bar-fill is-base" :style="{ width: `${baselinePct}%` }"></div>
              </div>
              <div class="rsi-bar-ci">Wilson 95%: {{ baseWilson }}</div>
            </div>

            <div class="rsi-bar-row">
              <div class="rsi-bar-label">
                <span>guided-diff</span>
                <span class="rsi-mono">{{ treatmentPct }}% ({{ demo.treatment.pass }}/{{ demo.treatment.decisive }}) · <em class="is-pass">stable</em></span>
              </div>
              <div class="rsi-bar-track">
                <div class="rsi-bar-fill is-treat" :style="{ width: `${treatmentPct}%` }"></div>
              </div>
              <div class="rsi-bar-ci">Wilson 95%: {{ treatWilson }}</div>
            </div>
          </div>
          <p class="rsi-card-foot">{{ qualityGate?.verdict?.explain }}</p>
        </article>

        <article class="rsi-card">
          <div class="rsi-card-eyebrow">{{ isZh ? 'TOKEN 噪声门槛' : 'OUTPUT TOKEN GATE' }}</div>
          <div class="rsi-kpi">−{{ tokenImprovement }}</div>
          <p class="rsi-card-body">
            {{ isZh
              ? `outputTokens 平均降低 ${tokenImprovement}（高于 MAD×2 阈值 ${tokenThreshold}）；reasoningTokens 单独列示，绝不混入。`
              : `outputTokens reduced by ${tokenImprovement} (clears MAD×2 threshold ${tokenThreshold}). reasoningTokens stays tracked separately.`
            }}
          </p>
          <span class="rsi-status is-pass">{{ tokenGate?.verdict?.status ?? 'pass' }}</span>
        </article>

        <article class="rsi-card">
          <div class="rsi-card-eyebrow">{{ isZh ? '诚实统计效力警告' : 'HONEST MCNEMAR POWER' }}</div>
          <div class="rsi-kpi is-warn">p = {{ demo.mcnemar.pValue?.toFixed(2) }}</div>
          <p class="rsi-card-body">
            {{ isZh
              ? `b=${demo.mcnemar.b}, c=${demo.mcnemar.c}。仅 2 个不一致任务无法达到 α=0.05（至少需 5 个），因此工具明确标记为 underpowered。`
              : `b=${demo.mcnemar.b}, c=${demo.mcnemar.c}. Two discordant tasks cannot reach α=0.05 (5 needed), so Eval explicitly flags underpowered.`
            }}
          </p>
          <span class="rsi-status is-warn">underpowered</span>
        </article>
      </div>

      <div class="rsi-demo-links">
        <a href="/demos/replay-compare.html" target="_blank" rel="noopener" class="rsi-demo-chip">Replay Compare HTML ↗</a>
        <a href="/demos/eval-compare.html" target="_blank" rel="noopener" class="rsi-demo-chip">Eval Compare HTML ↗</a>
        <a href="/demos/eval-aggregate.html" target="_blank" rel="noopener" class="rsi-demo-chip">Eval Aggregate HTML ↗</a>
      </div>
    </section>

    <!-- FOUR COMPONENTS -->
    <section class="rsi-section">
      <h2 class="rsi-h2">{{ isZh ? '四个可组合核心组件' : 'Four Composable Components' }}</h2>
      <div class="rsi-comp-grid">
        <article v-for="comp in components" :key="comp.key" class="rsi-card rsi-comp-card">
          <div class="rsi-comp-head">
            <h3 class="rsi-comp-title">{{ comp.name }}</h3>
            <span class="rsi-badge" :class="`tone-${comp.tone}`">{{ comp.badge }}</span>
          </div>
          <p class="rsi-card-body">{{ comp.desc }}</p>
          <div class="rsi-inline-cmd">
            <code>{{ comp.install }}</code>
            <button type="button" class="rsi-mini-copy" @click="copyText(comp.key, comp.install)">
              {{ copiedKey === comp.key ? '✓' : (isZh ? '复制' : 'Copy') }}
            </button>
          </div>
          <div class="rsi-comp-links">
            <a :href="comp.docLink">{{ isZh ? '查看文档 →' : 'Read docs →' }}</a>
            <a :href="comp.repoUrl" target="_blank" rel="noopener">GitHub ↗</a>
          </div>
        </article>
      </div>
    </section>

    <!-- AI AGENT CALLOUT -->
    <section class="rsi-section">
      <div class="rsi-ai-box">
        <div class="rsi-ai-copy">
          <div class="rsi-card-eyebrow">{{ isZh ? 'AI-FIRST 研究智能入口' : 'AI-FIRST RESEARCH ENTRYPOINT' }}</div>
          <h2 class="rsi-h2">{{ isZh ? '面向前沿 AI Agent 的自主研究环境' : 'Built for autonomous frontier AI researchers' }}</h2>
          <p class="rsi-sub">
            {{ isZh
              ? '人类定义研究目标与实验边界，AI 自主发现改进方法。复制提示词交给任意带终端权限的 Agent，即可在 Mode A 或 Mode B 下开展实验。'
              : 'Humans define objectives and boundaries. AI agents discover how to improve — in Mode A (Proposer) or Mode B (Autonomous Researcher).'
            }}
          </p>
          <div class="rsi-demo-links">
            <a :href="`${prefix}/introduction/design-philosophy.html`" class="rsi-demo-chip">{{ isZh ? '设计理念' : 'Design Philosophy' }}</a>
            <a :href="`${prefix}/agent-integration/autonomous-researcher-guide.html`" class="rsi-demo-chip">{{ isZh ? '研究者指南' : 'Researcher Guide' }}</a>
            <a href="/llms.txt" target="_blank" rel="noopener" class="rsi-demo-chip">llms.txt</a>
            <a href="/llms-full.txt" target="_blank" rel="noopener" class="rsi-demo-chip">llms-full.txt</a>
            <a href="/skills/harness-rsi/SKILL.md" target="_blank" rel="noopener" class="rsi-demo-chip">SKILL.md</a>
          </div>
        </div>
        <div class="rsi-ai-prompt">
          <div class="rsi-terminal-head">
            <span class="rsi-terminal-title">prompt</span>
            <button type="button" class="rsi-copy-btn" @click="copyText('ai-prompt', aiPrompt)">
              {{ copiedKey === 'ai-prompt' ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制提示词' : 'Copy prompt') }}
            </button>
          </div>
          <pre class="rsi-terminal-body"><code>{{ aiPrompt }}</code></pre>
        </div>
      </div>
    </section>

    <!-- Accessible live region for copy confirmations -->
    <div class="sr-only" aria-live="polite">
      {{ copiedKey ? (isZh ? '已复制到剪贴板' : 'Copied to clipboard') : '' }}
    </div>
  </div>
</template>

<style scoped>
.rsi-home {
  position: relative;
  overflow-x: clip;
  padding-bottom: 5rem;
}

.rsi-bg {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(60rem 28rem at 15% -6%, rgba(77, 107, 254, 0.14), transparent 60%),
    radial-gradient(50rem 26rem at 88% 4%, rgba(6, 182, 212, 0.12), transparent 60%),
    radial-gradient(40rem 22rem at 55% 48%, rgba(16, 185, 129, 0.06), transparent 65%);
}

.rsi-section {
  position: relative;
  z-index: 1;
  max-width: 1152px;
  margin: 0 auto;
  padding: 2.75rem 1.5rem 0;
}

.rsi-hero {
  padding-top: 3.5rem;
}

.rsi-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  gap: 2.25rem;
  align-items: center;
}

.rsi-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.32rem 0.8rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  text-decoration: none;
  margin-bottom: 1.25rem;
  transition: border-color 0.2s ease;
}

.rsi-pill:hover {
  border-color: var(--vp-c-brand-1);
}

.rsi-pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #10b981;
}

.rsi-pill-tag {
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.7rem;
}

.rsi-title {
  margin: 0 0 1rem;
  font-size: clamp(2.4rem, 5vw, 4rem);
  line-height: 1.04;
  letter-spacing: -0.035em;
  font-weight: 800;
}

.rsi-title-main {
  color: var(--vp-c-text-1);
  margin-right: 0.25em;
}

.rsi-title-grad {
  background: linear-gradient(120deg, #3b5bff 10%, #06b6d4 58%, #10b981 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.rsi-tagline {
  margin: 0 0 1.6rem;
  font-size: 1.08rem;
  line-height: 1.65;
  color: var(--vp-c-text-2);
  max-width: 52ch;
}

.rsi-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
}

.rsi-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.65rem 1.25rem;
  border-radius: 999px;
  font-size: 0.92rem;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid transparent;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.rsi-btn-primary {
  background: var(--vp-c-brand-1);
  color: #fff;
}

.rsi-btn-primary:hover {
  background: var(--vp-c-brand-2);
}

.rsi-btn-secondary {
  background: var(--vp-c-bg-soft);
  border-color: var(--vp-c-divider);
  color: var(--vp-c-text-1);
}

.rsi-btn-secondary:hover,
.rsi-btn-ghost:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.rsi-btn-ghost {
  background: transparent;
  border-color: var(--vp-c-divider);
  color: var(--vp-c-text-2);
}

.rsi-terminal,
.rsi-ai-prompt {
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-code-block-bg);
}

.rsi-terminal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.6rem 0.9rem;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}

.rsi-dots {
  display: inline-flex;
  gap: 0.35rem;
}

.rsi-dots span {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--vp-c-divider);
}

.rsi-terminal-title {
  font-family: var(--vp-font-family-mono);
  font-size: 0.74rem;
  color: var(--vp-c-text-2);
  margin-right: auto;
}

.rsi-copy-btn,
.rsi-mini-copy,
.rsi-play-btn {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.65rem;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  cursor: pointer;
}

.rsi-copy-btn:hover,
.rsi-mini-copy:hover,
.rsi-play-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.rsi-terminal-body {
  margin: 0;
  padding: 1rem 1.1rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  line-height: 1.65;
  color: var(--vp-c-text-1);
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.rsi-sec-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.rsi-h2 {
  margin: 0 0 0.35rem;
  font-size: clamp(1.45rem, 2.6vw, 1.9rem);
  letter-spacing: -0.025em;
  font-weight: 750;
  color: var(--vp-c-text-1);
  border: none;
  padding: 0;
}

.rsi-sub {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.96rem;
}

/* Accessible Tabs */
.rsi-tabs-wrap {
  border-radius: 16px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  overflow: hidden;
}

.rsi-tablist {
  display: flex;
  overflow-x: auto;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 0 0.5rem;
  gap: 0.25rem;
}

.rsi-tab {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.85rem 0.95rem;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  cursor: pointer;
}

.rsi-tab-num {
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  opacity: 0.72;
}

.rsi-tab[aria-selected="true"] {
  color: var(--vp-c-brand-1);
}

.rsi-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  inset: auto 0.35rem 0;
  border-block-end: 3px solid var(--vp-c-brand-1);
}

.rsi-panel-inner {
  padding: 1.4rem;
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 1.5rem;
  align-items: start;
}

.rsi-panel-title {
  margin: 0.6rem 0 0.4rem;
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.rsi-panel-desc {
  margin: 0;
  color: var(--vp-c-text-2);
  line-height: 1.6;
  font-size: 0.94rem;
}

.rsi-panel-code pre {
  margin: 0.25rem 0 0.85rem;
  padding: 0.85rem 1rem;
  border-radius: 10px;
  background: var(--vp-code-block-bg);
  border: 1px solid var(--vp-c-divider);
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  line-height: 1.55;
  overflow-x: auto;
}

.rsi-panel-code pre.rsi-out {
  margin-bottom: 0;
}

.rsi-code-label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-c-text-3);
}

/* Badges & Cards */
.rsi-badge {
  display: inline-block;
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
}

.tone-blue { color: #3b5bff; background: rgba(77, 107, 254, 0.12); border-color: rgba(77, 107, 254, 0.3); }
.tone-cyan { color: #0891b2; background: rgba(6, 182, 212, 0.12); border-color: rgba(6, 182, 212, 0.3); }
.tone-emerald { color: #059669; background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.3); }
.tone-indigo { color: #4338ca; background: rgba(99, 102, 241, 0.12); border-color: rgba(99, 102, 241, 0.32); }
.tone-slate { color: var(--vp-c-text-2); background: var(--vp-c-bg); }

.dark .tone-blue { color: #93c5fd; }
.dark .tone-cyan { color: #67e8f9; }
.dark .tone-emerald { color: #6ee7b7; }
.dark .tone-indigo { color: #c7d2fe; }

.rsi-bento {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
}

.rsi-card {
  padding: 1.35rem;
  border-radius: 16px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.rsi-card-eyebrow {
  font-family: var(--vp-font-family-mono);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  color: var(--vp-c-text-3);
}

.rsi-kpi {
  font-size: 2.15rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--vp-c-text-1);
  line-height: 1.1;
}

.rsi-kpi.is-warn {
  color: #d97706;
}
.dark .rsi-kpi.is-warn {
  color: #fbbf24;
}

.rsi-card-body,
.rsi-card-foot {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}

.rsi-card-foot {
  font-size: 0.8rem;
  color: var(--vp-c-text-3);
  margin-top: auto;
}

.rsi-bars {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.rsi-bar-label {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
}

.rsi-mono { font-family: var(--vp-font-family-mono); font-size: 0.78rem; color: var(--vp-c-text-2); }
.is-flaky { font-style: normal; color: #dc2626; }
.dark .is-flaky { color: #f87171; }
.is-pass { font-style: normal; color: #059669; }
.dark .is-pass { color: #34d399; }

.rsi-bar-track {
  height: 10px;
  border-radius: 999px;
  background: var(--vp-c-divider);
  overflow: hidden;
}

.rsi-bar-fill {
  height: 100%;
  border-radius: 999px;
}
.rsi-bar-fill.is-base { background: #94a3b8; }
.rsi-bar-fill.is-treat { background: linear-gradient(90deg, #4d6bfe, #06b6d4, #10b981); }

.rsi-bar-ci {
  margin-top: 0.28rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  color: var(--vp-c-text-3);
}

.rsi-status {
  align-self: flex-start;
  margin-top: auto;
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.16rem 0.55rem;
  border-radius: 999px;
  text-transform: uppercase;
}
.rsi-status.is-pass { background: rgba(16, 185, 129, 0.14); color: #059669; }
.dark .rsi-status.is-pass { color: #34d399; }
.rsi-status.is-warn { background: rgba(245, 158, 11, 0.14); color: #b45309; }
.dark .rsi-status.is-warn { color: #fbbf24; }

.rsi-demo-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1rem;
}

.rsi-demo-chip {
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.rsi-demo-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.rsi-comp-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.rsi-comp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.rsi-comp-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 750;
}

.rsi-inline-cmd {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.6rem;
  border-radius: 8px;
  background: var(--vp-code-block-bg);
  border: 1px solid var(--vp-c-divider);
}

.rsi-inline-cmd code {
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.rsi-comp-links {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  font-size: 0.86rem;
  font-weight: 600;
}

.rsi-comp-links a {
  text-decoration: none;
  color: var(--vp-c-brand-1);
}

.rsi-ai-box {
  padding: 1.75rem;
  border-radius: 20px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: 1.75rem;
  align-items: center;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Reduced-motion safe entry transitions */
@media (prefers-reduced-motion: no-preference) {
  .rsi-panel-inner {
    animation: rsi-fade 0.22s ease-out;
  }
}

@keyframes rsi-fade {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Responsive */
@media (max-width: 960px) {
  .rsi-hero-grid,
  .rsi-panel-inner,
  .rsi-bento,
  .rsi-comp-grid,
  .rsi-ai-box {
    grid-template-columns: minmax(0, 1fr);
  }
  .rsi-sec-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
