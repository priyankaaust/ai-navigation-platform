/**
 * @file run-evaluation.js
 * @description Central evaluation runner for deterministic
 * regression tests and optional live integration tests.
 */

import { spawnSync } from 'node:child_process'
import { performance } from 'node:perf_hooks'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const backendDirectory = fileURLToPath(
  new URL('../', import.meta.url)
)

const integrationMode =
  process.argv.includes('--integration')

/**
 * Deterministic tests use controlled fixtures.
 */
const deterministicSuites = [

  {
    id: 'EVAL-AI-001',
    name: 'AI orchestration',
    script: 'scripts/test-ai-planner.js',
    expectedCases: 10
  },

  {
    id: 'EVAL-SEC-001',
    name: 'AI security and validation',
    script: 'scripts/test-ai-security.js',
    expectedCases: 10
  },

  {
    id: 'EVAL-AI-002',
    name: 'Advanced AI evaluation',
    script: 'scripts/test-ai-advanced.js',
    expectedCases: 8
  }
]

/**
 * Integration tests depend on live services or the database.
 */
const integrationSuites = [

  {
    name: 'Gemini generation',
    script: 'scripts/test-ai-generation.js'
  },

  {
    name: 'Geocoding service',
    script: 'scripts/test-geoapify-service.js'
  },

  {
    name: 'Routing service',
    script: 'scripts/test-routing-service.js'
  },

  {
    name: 'Multi-stop routing',
    script: 'scripts/test-multi-stop.js'
  },

  {
    name: 'Navigation service',
    script: 'scripts/test-navigation-service.js'
  },

  {
    name: 'Navigation REST API',
    script: 'scripts/test-navigation-api.js'
  },

  {
    name: 'Trip repository',
    script: 'scripts/test-trip-repository.js'
  }
]

const suites = integrationMode
  ? integrationSuites
  : deterministicSuites

const results = []

/**
 * Executes a test suite in an isolated Node.js process.
 */
function runSuite(suite) {

  console.log(`\n=== ${suite.name} ===`)

  const startedAt = performance.now()

  const child = spawnSync(

    process.execPath,

    [suite.script],

    {
      cwd: backendDirectory,
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024
    }

  )

  const latencyMs = Math.round(
    performance.now() - startedAt
  )

  const output = child.stdout || ''

  // Extract only explicit numbered case results.
  const caseResults = [
    ...output.matchAll(
      /^PASS (\d+): (.+)$/gm
    )
  ].map(match => ({

    caseId: Number(match[1]),
    scenario: match[2].trim(),
    actualOutcome: 'Assertions passed',
    status: 'PASS'

  }))

  const processPassed =
    child.status === 0 && !child.error

  const expectedCasesPassed =
    suite.expectedCases === undefined ||
    caseResults.length === suite.expectedCases

  const status =
    processPassed && expectedCasesPassed
      ? 'PASS'
      : 'FAIL'

  // Keep deterministic debugging output in the terminal.
  // Raw provider responses are not saved in the report.
  if (!integrationMode) {

    if (output) console.log(output)

    if (child.stderr) console.error(child.stderr)
  }

  return {

    id: suite.id ?? suite.name,
    suite: suite.name,
    script: suite.script,
    status,
    latencyMs,
    exitCode: child.status,
    errorType: child.error?.code ?? null,
    expectedCases: suite.expectedCases ?? null,
    passedCases: caseResults.length,
    caseResults
  }
}

console.log('\n=== NavPilot AI Evaluation Runner ===')

console.log(
  'Mode:',
  integrationMode
    ? 'Live integration'
    : 'Deterministic regression'
)

for (const suite of suites) {

  results.push(runSuite(suite))
}

const passedSuites = results.filter(
  result => result.status === 'PASS'
).length

const failedSuites = results.length - passedSuites

const report = {

  project: 'NavPilot AI',

  mode: integrationMode
    ? 'integration'
    : 'deterministic',

  executedAt: new Date().toISOString(),

  totalSuites: results.length,
  passedSuites,
  failedSuites,

  suitePassRatePercent: Number(
    (passedSuites / results.length * 100).toFixed(2)
  ),

  expectedDeterministicCases: integrationMode
    ? null
    : suites.reduce(
        (total, suite) => total + suite.expectedCases,
        0
      ),

  passedDeterministicCases: integrationMode
    ? null
    : results.reduce(
        (total, result) => total + result.passedCases,
        0
      ),

  totalExecutionMs: results.reduce(
    (total, result) => total + result.latencyMs,
    0
  ),

  results
}

console.log('\n=== Evaluation Summary ===')

console.table(

  results.map(result => ({

    suite: result.suite,
    status: result.status,
    latency_ms: result.latencyMs

  }))

)

console.table({

  totalSuites: report.totalSuites,
  passedSuites: report.passedSuites,
  failedSuites: report.failedSuites,
  suitePassRate: `${report.suitePassRatePercent}%`,
  totalExecutionMs: report.totalExecutionMs

})

const reportDirectory = path.resolve(
  backendDirectory,
  '../docs'
)

mkdirSync(reportDirectory, {
  recursive: true
})

const reportPath = path.join(

  reportDirectory,

  integrationMode
    ? 'integration-results.generated.json'
    : 'evaluation-results.generated.json'
)

writeFileSync(
  reportPath,
  JSON.stringify(report, null, 2)
)

console.log('\nEvaluation report saved:')
console.log(reportPath)

if (failedSuites > 0) {

  process.exitCode = 1
}