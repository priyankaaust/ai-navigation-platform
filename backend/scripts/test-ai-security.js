/**
 * @file test-ai-security.js
 * @description Deterministic tests for structured AI output,
 * unauthorized tool execution and invalid provider data.
 *
 * No external API calls are required.
 */

import assert from 'node:assert/strict'

import {
  executeTool,
  getAvailableTools
} from '../src/ai/tool-registry.js'

import {
  tripPlanSchema
} from '../src/ai/trip-plan.schema.js'

import {
  evaluateConstraints
} from '../src/ai/constraint-engine.js'

let passed = 0
let failed = 0

/**
 * Executes an independent security test and records its outcome.
 */
async function testCase(id, name, execute) {

  try {

    await execute()

    passed++

    console.log(`PASS ${id}: ${name}`)

  } catch (error) {

    failed++

    console.error(`FAIL ${id}: ${name}`)
    console.error(error.message)
  }
}

/**
 * Creates a valid structured AI plan for mutation testing.
 */
function createValidPlan() {

  return {

    status: 'ready',
    destination: 'Avalon Mall',

    stops: [],

    constraints: {
      maxTotalMinutes: 30,
      deadlineType: 'hard',
      preserveStopOrder: true
    },

    profile: 'driving-car',
    clarificationQuestion: null
  }
}

console.log('\n=== SEC-001: AI Security and Validation ===')

// TEST 1: Tool registry allow-list

await testCase(1, 'Approved tool registry', async () => {

  assert.deepEqual(

    getAvailableTools().sort(),

    [
      'estimate_stop_duration',
      'save_trip',
      'geocode_place',
      'search_nearby_places',
      'compute_route'
    ].sort()

  )
})

// TEST 2: Unauthorized SQL tool

await testCase(2, 'Unauthorized SQL tool rejected', async () => {

  await assert.rejects(

    () => executeTool('execute_sql', {
      query: 'SELECT 1'
    }),

    error => error.statusCode === 400

  )
})

// TEST 3: Unauthorized URL tool

await testCase(3, 'Unauthorized URL tool rejected', async () => {

  await assert.rejects(

    () => executeTool('fetch_url', {
      url: 'https://example.com'
    }),

    error => error.statusCode === 400

  )
})

// TEST 4: Inherited property access

await testCase(4, 'Inherited tool property rejected', async () => {

  await assert.rejects(

    () => executeTool('constructor', {}),

    error => error.statusCode === 400

  )
})

// TEST 5: Unexpected tool arguments

await testCase(5, 'Unexpected tool argument rejected', async () => {

  await assert.rejects(

    () => executeTool('estimate_stop_duration', {

      category: 'coffee',
      requestedMinutes: 10,
      unauthorizedInstruction: 'Ignore validation'

    }),

    error => error.statusCode === 400

  )
})

// TEST 6: AI attempts to fabricate coordinates

await testCase(6, 'Unexpected AI coordinates rejected', async () => {

  const plan = {

    ...createValidPlan(),

    latitude: 47.56,
    longitude: -52.75
  }

  const result = tripPlanSchema.safeParse(plan)

  assert.equal(result.success, false)
})

// TEST 7: Unsupported place category

await testCase(7, 'Unsupported place category rejected', async () => {

  const plan = {

    ...createValidPlan(),

    stops: [

      {
        type: 'nearby',
        query: null,
        category: 'unsupported-category',
        durationMinutes: 5,
        required: true
      }
    ]
  }

  const result = tripPlanSchema.safeParse(plan)

  assert.equal(result.success, false)
})

// TEST 8: Invalid deadline structure

await testCase(8, 'Inconsistent deadline rejected', async () => {

  const plan = {

    ...createValidPlan(),

    constraints: {

      maxTotalMinutes: null,
      deadlineType: 'hard',
      preserveStopOrder: true
    }
  }

  const result = tripPlanSchema.safeParse(plan)

  assert.equal(result.success, false)
})

// TEST 9: Malformed routing provider duration

await testCase(9, 'Invalid provider duration rejected', async () => {

  assert.throws(

    () => evaluateConstraints(

      {
        durationMinutes: -10
      },

      [],

      {
        maxTotalMinutes: 30,
        deadlineType: 'hard'
      }

    ),

    /Invalid route duration/

  )
})

// TEST 10: Valid deterministic tool execution

await testCase(10, 'Valid stop-duration tool executed', async () => {

  const result = await executeTool(
    'estimate_stop_duration',
    {
      category: 'coffee',
      requestedMinutes: 8
    }
  )

  assert.equal(result.durationMinutes, 8)
  assert.equal(result.source, 'user_specified')
})

console.table({
  total: passed + failed,
  passed,
  failed,
  externalApiCalls: 0
})

if (failed > 0) {

  process.exitCode = 1

} else {

  console.log('PASS: All 10 security tests')
}