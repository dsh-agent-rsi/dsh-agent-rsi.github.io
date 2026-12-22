import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const demoDir = dirname(fileURLToPath(import.meta.url))
const outDir = join(demoDir, 'out')
const evalBin = join(demoDir, 'node_modules', '@dsh-agent-rsi', 'eval', 'cli.mjs')
const readerBin = join(demoDir, 'node_modules', '@dsh-agent-rsi', 'reader', 'bin', 'cli.mjs')

mkdirSync(outDir, { recursive: true })

function runNode(scriptPath, args) {
  return execFileSync(process.execPath, [scriptPath, ...args], {
    cwd: demoDir,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024
  })
}

console.log('1/4 Validating evaluation.yaml...')
const validated = JSON.parse(runNode(evalBin, ['validate', '--spec', 'evaluation.yaml']))
console.log(`    valid=${validated.valid}, evaluators=${validated.evaluatorCount}`)

console.log('2/4 Evaluating task 1 & task 2 replay comparisons...')
const task1Raw = runNode(evalBin, ['compare', '--result', 'data/task-1-greet-empty.replay.json', '--spec', 'evaluation.yaml'])
const task2Raw = runNode(evalBin, ['compare', '--result', 'data/task-2-parse-port.replay.json', '--spec', 'evaluation.yaml'])

const task1 = { ...JSON.parse(task1Raw), task: 'fix-empty-greeting' }
const task2 = { ...JSON.parse(task2Raw), task: 'validate-port-range' }

writeFileSync(join(outDir, 'task-1.eval.json'), JSON.stringify(task1, null, 2) + '\n', 'utf8')
writeFileSync(join(outDir, 'task-2.eval.json'), JSON.stringify(task2, null, 2) + '\n', 'utf8')
writeFileSync(join(outDir, 'all-tasks.eval.json'), JSON.stringify([task1, task2], null, 2) + '\n', 'utf8')

console.log('3/4 Aggregating repeats and tasks...')
const aggRaw = runNode(evalBin, ['aggregate', '--result', 'out/all-tasks.eval.json', '--config', 'aggregate.yaml'])
const agg = JSON.parse(aggRaw)
writeFileSync(join(outDir, 'aggregate.eval.json'), JSON.stringify(agg, null, 2) + '\n', 'utf8')

console.log('4/4 Rendering HTML and Markdown reports with dsh-reader...')
runNode(readerBin, ['data/task-1-greet-empty.replay.json', '--force', '--title', 'Offline Demo · Replay Compare (fix-empty-greeting)', '--out', 'out/replay-compare.html'])
runNode(readerBin, ['out/task-1.eval.json', '--force', '--title', 'Offline Demo · Eval Compare (fix-empty-greeting)', '--out', 'out/eval-compare.html'])
runNode(readerBin, ['out/aggregate.eval.json', '--force', '--title', 'Offline Demo · Eval Aggregate (2 tasks × 3 repeats)', '--out', 'out/eval-aggregate.html'])
runNode(readerBin, ['out/aggregate.eval.json', '--force', '--out', 'out/eval-aggregate.md'])

const base = agg.groups.baseline.binary
const treat = agg.groups['guided-diff'].binary
const cmp = agg.comparisons[0]
const mc = cmp.mcnemar

console.log('\n=== Summary ===')
console.log(`Aggregate verdict : ${agg.verdict.status} — ${agg.verdict.explain}`)
console.log(`baseline          : ${(base.passRate * 100).toFixed(1)}% (${base.pass}/${base.decisive}), Wilson95=[${base.wilson95.low.toFixed(3)}, ${base.wilson95.high.toFixed(3)}], flaky=${base.flaky}`)
console.log(`guided-diff       : ${(treat.passRate * 100).toFixed(1)}% (${treat.pass}/${treat.decisive}), Wilson95=[${treat.wilson95.low.toFixed(3)}, ${treat.wilson95.high.toFixed(3)}], flaky=${treat.flaky}`)
console.log(`McNemar (exact)   : b=${mc.b}, c=${mc.c}, p=${mc.pValue ?? 'N/A'}, underpowered=${mc.underpowered}, status=${mc.status}`)
console.log('Gates             :')
for (const g of cmp.gates) {
  console.log(`  - ${g.id} (required=${g.required}): ${g.verdict.status} — ${g.verdict.explain}`)
}
console.log('\nGenerated reports in ./out/:')
for (const f of ['replay-compare.html', 'eval-compare.html', 'eval-aggregate.html', 'eval-aggregate.md']) {
  const bytes = readFileSync(join(outDir, f)).length
  console.log(`  - out/${f} (${bytes} bytes)`)
}
