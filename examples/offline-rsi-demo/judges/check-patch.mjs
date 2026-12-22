// Deterministic offline judge for the DSH Agent RSI demo.
// Reads the dsh-eval external single-arm JSON payload from stdin and writes one verdict JSON object.
let raw = ''
for await (const chunk of process.stdin) {
  raw += typeof chunk === 'string' ? chunk : chunk.toString('utf8')
}

const payload = JSON.parse(raw.replace(/^\uFEFF/, ''))
const patch = payload.workspaceDiff?.patch ?? ''
const task = payload.task && payload.task !== 'offline-rsi-demo'
  ? payload.task
  : patch.includes('src/greet.js')
    ? 'fix-empty-greeting'
    : patch.includes('src/port.js')
      ? 'validate-port-range'
      : ''
const addedLines = patch
  .split('\n')
  .filter(line => line.startsWith('+') && !line.startsWith('+++'))
  .join('\n')

let passed = false
let explain = `No judge rule matched task "${task || 'unknown'}".`

if (task === 'fix-empty-greeting') {
  const handlesNullish = /\?\?|\|\s*['"]world['"]|===\s*null|==\s*null/.test(addedLines)
  const handlesTrim = /\.trim\(/.test(addedLines)
  const hasTest = patch.includes('test/greet.test.js')
  passed = handlesNullish && handlesTrim && hasTest
  explain = passed
    ? 'Handles nullish and whitespace-only names and adds a unit test.'
    : `Missing invariant(s): nullish=${handlesNullish}, trim=${handlesTrim}, test=${hasTest}.`
} else if (task === 'validate-port-range') {
  const checksInteger = /isInteger/.test(addedLines)
  const checksLower = />\s*0|>=\s*1|<\s*1|<=\s*0/.test(addedLines)
  const checksUpper = /<=\s*65535|>\s*65535|<\s*65536/.test(addedLines)
  const hasTest = patch.includes('test/port.test.js')
  passed = checksInteger && checksLower && checksUpper && hasTest
  explain = passed
    ? 'Validates integer type and 1..65535 bounds and adds a unit test.'
    : `Missing invariant(s): isInteger=${checksInteger}, lower=${checksLower}, upper=${checksUpper}, test=${hasTest}.`
} else {
  process.stdout.write(JSON.stringify({
    status: 'inconclusive',
    score: null,
    explain
  }) + '\n')
  process.exit(0)
}

process.stdout.write(JSON.stringify({
  status: passed ? 'pass' : 'fail',
  score: passed ? 1 : 0,
  explain,
  evidence: { task, patchBytes: Buffer.byteLength(patch, 'utf8') }
}) + '\n')
