
/**
 * @file test-ai-generation.js
 * @description Verifies Gemini structured JSON generation,
 * model availability, response latency and basic intent extraction.
 */

import 'dotenv/config'
import assert from 'node:assert/strict'
import { GoogleGenAI } from '@google/genai'
import { performance } from 'node:perf_hooks'

/**
 * Tests structured trip intent generation.
 */
async function testGeneration() {

  const apiKey = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_MODEL

  assert.ok(apiKey, 'Gemini API key is missing')
  assert.ok(model, 'Gemini model is missing')

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 10000
    }
  })

  const prompt = `
    Extract the travel intent from this request:

    "Take me to Avalon Mall, stop for gas and coffee,
    and arrive within 30 minutes."

    Return only structured travel intent.
    Do not generate coordinates, distances or travel times.
    Preserve the requested stop order.
  `

  console.log('Testing model:', model)

  const startedAt = performance.now()

  const response = await ai.models.generateContent({
    model,
    contents: prompt,

    config: {
      temperature: 0,
      responseMimeType: 'application/json',

      responseJsonSchema: {
        type: 'object',

        properties: {
          destination: {
            type: 'string'
          },

          stops: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['gas', 'coffee', 'pharmacy']
            }
          },

          maxTotalMinutes: {
            type: 'integer'
          }
        },

        required: [
          'destination',
          'stops',
          'maxTotalMinutes'
        ]
      }
    }
  })

  const elapsedMs = Math.round(
    performance.now() - startedAt
  )

  assert.ok(response.text, 'Empty model response')

  const result = JSON.parse(response.text)

  console.log('\nStructured response:')
  console.dir(result, { depth: null })

  assert.equal(result.destination, 'Avalon Mall')
  assert.deepEqual(result.stops, ['gas', 'coffee'])
  assert.equal(result.maxTotalMinutes, 30)

  console.log('\nResponse latency:', elapsedMs, 'ms')

  console.log(
    'Within 10-second target:',
    elapsedMs <= 10000
  )

  console.log(
    'Token usage:',
    response.usageMetadata ?? 'Unavailable'
  )

  console.log('\nPASS: Structured AI generation')
}

testGeneration().catch(error => {
  console.error('\nFAIL: Structured AI generation')
  console.error('Error type:', error.name)
  console.error('HTTP status:', error.status ?? 'Unavailable')
  console.error(
    'Error message:',
    String(error.message ?? 'Unknown error')
      .replaceAll(process.env.GEMINI_API_KEY || '__NO_KEY__', '[REDACTED]')
  )

  if (error instanceof assert.AssertionError) {
    console.error('Assertion:', error.message)
  }

  process.exitCode = 1
})