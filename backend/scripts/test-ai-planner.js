
/**
 * @file test-ai-planner.js
 * @description Deterministic orchestration tests using
 * controlled provider fixtures and real business logic.
 */

import assert from 'node:assert/strict'

import {
  planAIJourney
} from '../src/services/ai-planner.service.js'

import {
  tripPlanSchema
} from '../src/ai/trip-plan.schema.js'

import {
  executeTool
} from '../src/ai/tool-registry.js'

import {
  AIProviderError
} from '../src/ai/gemini.adapter.js'

const input = {
  request: 'Test journey to Avalon Mall',
  origin: {
    latitude: 47.5735,
    longitude: -52.7326
  }
}

/**
 * Creates a validated trip-plan fixture.
 */
function createPlan(
  maxTotalMinutes = 20,
  deadlineType = 'hard'
) {

  return tripPlanSchema.parse({

    status: 'ready',
    destination: 'Avalon Mall',

    stops: [
      {
        type: 'nearby',
        query: null,
        category: 'gas',
        durationMinutes: 5,
        required: true
      },
      {
        type: 'nearby',
        query: null,
        category: 'pharmacy',
        durationMinutes: 10,
        required: true
      },
      {
        type: 'nearby',
        query: null,
        category: 'coffee',
        durationMinutes: 10,
        required: false
      }
    ],

    constraints: {
      maxTotalMinutes,
      deadlineType,
      preserveStopOrder: true
    },

    profile: 'driving-car',
    clarificationQuestion: null
  })
}

/**
 * Simulates AI intent extraction.
 */
function createMockAI(plan) {

  return async () => ({
    plan,
    metadata: {
      provider: 'mock',
      testFixture: true
    }
  })
}

/**
 * Simulates external mapping services while retaining
 * the real deterministic stop-duration tool.
 */
async function mockExecute(name, args) {

  switch (name) {

    case 'geocode_place':
      return {
        status: 'resolved',
        location: {
          name: 'Avalon Mall',
          latitude: 47.5613,
          longitude: -52.7539
        }
      }

    case 'search_nearby_places':
      return [{
        name: `Mock ${args.category} location`,
        latitude: 47.57,
        longitude: -52.74,
        distanceMeters: 500
      }]

    case 'estimate_stop_duration':
      return executeTool(name, args)

    case 'compute_route':
      return {
        provider: 'mock',
        durationMinutes: 12,
        distanceKm: 5,
        waypointCount: args.points.length
      }

    default:
      throw new Error(`Unexpected tool: ${name}`)
  }
}

/**
 * Executes deterministic orchestration tests.
 */
async function runTests() {

  // TEST 1: Feasible journey

  const feasible = await planAIJourney(input, {
    generateIntent: createMockAI(createPlan(40)),
    execute: mockExecute
  })

  assert.equal(feasible.status, 'success')
  assert.equal(feasible.evaluation.totalMinutes, 37)
  assert.equal(feasible.evaluation.feasible, true)
  assert.equal(feasible.stops.length, 3)

  console.log('PASS 1: Feasible journey')


  // TEST 2: Hard constraint conflict

  const conflict = await planAIJourney(input, {
    generateIntent: createMockAI(createPlan(20)),
    execute: mockExecute
  })

  assert.equal(conflict.status, 'constraint_conflict')
  assert.equal(conflict.evaluation.totalMinutes, 37)
  assert.equal(conflict.evaluation.overrunMinutes, 17)
  assert.equal(conflict.evaluation.feasible, false)
  assert.equal(
    conflict.evaluation.requiresConfirmation,
    true
  )

  assert.equal(conflict.stops.length, 3)

  assert.ok(
    conflict.evaluation.suggestions.some(
      suggestion =>
        suggestion.action === 'remove_optional_stop' &&
        suggestion.stopIndex === 2 &&
        suggestion.requiresConfirmation === true
    )
  )

  console.log('PASS 2: Hard constraint conflict')


  // TEST 3: Soft constraint warning

  const warning = await planAIJourney(input, {
    generateIntent: createMockAI(
      createPlan(20, 'soft')
    ),
    execute: mockExecute
  })

  assert.equal(warning.status, 'constraint_warning')
  assert.equal(warning.evaluation.feasible, true)

  console.log('PASS 3: Soft constraint warning')


  // TEST 4: No time constraint

  const unlimited = await planAIJourney(input, {
    generateIntent: createMockAI(
      createPlan(null, 'none')
    ),
    execute: mockExecute
  })

  assert.equal(unlimited.status, 'success')
  assert.equal(unlimited.evaluation.totalMinutes, 37)

  console.log('PASS 4: No time constraint')


  // TEST 5: Exact time boundary

  const boundary = await planAIJourney(input, {
    generateIntent: createMockAI(createPlan(37)),
    execute: mockExecute
  })

  assert.equal(boundary.status, 'success')
  assert.equal(boundary.evaluation.overrunMinutes, 0)

  console.log('PASS 5: Exact time boundary')


  // TEST 6: AI provider unavailable

  let toolCalls = 0

  const fallback = await planAIJourney(input, {

    generateIntent: async () => {
      throw new AIProviderError(
        'Simulated provider outage',
        503
      )
    },

    execute: async () => {
      toolCalls++
      throw new Error('Tool should not execute')
    }
  })

  assert.equal(fallback.status, 'fallback_required')
  assert.equal(fallback.fallback.mode, 'manual')
  assert.equal(
    fallback.fallback.originalRequest,
    input.request
  )
  assert.equal(toolCalls, 0)

  console.log('PASS 6: AI outage fallback')


  // TEST 7: Missing destination clarification

  const clarificationPlan = tripPlanSchema.parse({
    ...createPlan(),
    status: 'clarification_required',
    destination: null,
    clarificationQuestion:
      'Where would you like to go?'
  })

  const clarification = await planAIJourney(input, {
    generateIntent: createMockAI(clarificationPlan),
    execute: async () => {
      throw new Error('Tool should not execute')
    }
  })

  assert.equal(
    clarification.status,
    'clarification_required'
  )

  assert.equal(clarification.toolTrace.length, 0)

  console.log('PASS 7: Missing destination clarification')


  // TEST 8: Ambiguous destination

  const ambiguous = await planAIJourney(input, {

    generateIntent: createMockAI(createPlan()),

    execute: async (name) => {

      assert.equal(name, 'geocode_place')

      return {
        status: 'clarification_required',
        candidates: [
          { name: 'Mock location A' },
          { name: 'Mock location B' }
        ]
      }
    }
  })

  assert.equal(
    ambiguous.status,
    'clarification_required'
  )

  assert.equal(ambiguous.candidates.length, 2)
  assert.equal(ambiguous.locationKey, 'destination')
  assert.equal(ambiguous.toolTrace.length, 1)

  console.log('PASS 8: Ambiguous destination')


  // TEST 9: Nearby location unavailable

  const unavailable = await planAIJourney(input, {

    generateIntent: createMockAI(createPlan()),

    execute: async (name, args) => {

      if (name === 'search_nearby_places') {
        return []
      }

      return mockExecute(name, args)
    }
  })

  assert.equal(
    unavailable.status,
    'clarification_required'
  )

  assert.equal(unavailable.locationKey, 'stop_0')
  assert.equal(unavailable.candidates.length, 0)

  console.log('PASS 9: Nearby location unavailable')


  // TEST 10: Invalid origin rejected

  await assert.rejects(

    () => planAIJourney({

      ...input,

      origin: {
        latitude: 999,
        longitude: -52.73
      }

    }, {

      generateIntent: async () => {
        throw new Error('AI should not execute')
      },

      execute: mockExecute

    }),

    error => error.statusCode === 400
  )

  console.log('PASS 10: Invalid origin rejected')

  console.log('\nPASS: All 10 AI orchestration tests')
  console.log('External API calls: 0')
}

runTests().catch(error => {
  console.error('FAIL:', error)
  process.exitCode = 1
})