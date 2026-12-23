/**
 * @file gemini.adapter.js
 * @description Converts natural-language navigation requests
 * into validated structured trip intents using Gemini.
 *
 * Supports bounded model fallback, response validation,
 * shared timeout management and dependency injection.
 */

import 'dotenv/config'

import { GoogleGenAI } from '@google/genai'
import { performance } from 'node:perf_hooks'

import {
  tripPlanSchema,
  tripPlanJsonSchema
} from './trip-plan.schema.js'

import {
  PROMPT_VERSION,
  TRIP_PLANNER_SYSTEM_PROMPT
} from './prompts.js'


/**
 * Represents a controlled AI provider or validation failure.
 */
export class AIProviderError extends Error {

  constructor(message, statusCode = 502) {

    super(message)

    this.name = 'AIProviderError'
    this.statusCode = statusCode
  }
}


/**
 * Creates a configured Gemini client.
 *
 * @param {number} timeoutMs - Request timeout.
 * @returns {GoogleGenAI} Configured Gemini client.
 */
function createClient(timeoutMs) {

  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey) {

    throw new AIProviderError(
      'AI provider is not configured',
      503
    )
  }

  return new GoogleGenAI({

    apiKey,

    httpOptions: {
      timeout: timeoutMs
    }
  })
}


/**
 * Extracts and validates a structured travel intent
 * using one specified Gemini model.
 *
 * @param {string} request - Natural-language travel request.
 * @param {string} model - Gemini model identifier.
 * @param {number} timeoutMs - Maximum attempt duration.
 * @returns {Promise<object>} Validated plan and AI metadata.
 */
async function generateWithModel(
  request,
  model,
  timeoutMs
) {

  if (
    typeof request !== 'string' ||
    !request.trim() ||
    request.length > 2000
  ) {

    throw new AIProviderError(
      'Invalid travel request',
      400
    )
  }

  if (!model) {

    throw new AIProviderError(
      'AI model is not configured',
      503
    )
  }

  const ai = createClient(timeoutMs)

  const startedAt = performance.now()

  let response

  try {

    response = await ai.models.generateContent({

      model,

      contents: request.trim(),

      config: {

        abortSignal: AbortSignal.timeout(timeoutMs),

        systemInstruction:
          TRIP_PLANNER_SYSTEM_PROMPT,

        temperature: 0,

        responseMimeType: 'application/json',

        responseJsonSchema: tripPlanJsonSchema
      }
    })

  } catch (error) {

    const status = Number(error.status)

    console.error('AI provider request failed:', {

      type: error.name,

      status: Number.isFinite(status)
        ? status
        : null
    })

    if (
      error.name === 'TimeoutError' ||
      error.name === 'AbortError' ||
      status === 408 ||
      status === 504
    ) {

      throw new AIProviderError(
        'AI request timed out',
        504
      )
    }

    if (
      [401, 403, 404, 429, 503].includes(status)
    ) {

      throw new AIProviderError(
        'AI provider is temporarily unavailable',
        503
      )
    }

    throw new AIProviderError(
      'Unable to generate travel intent',
      502
    )
  }

  let parsed

  try {

    parsed = JSON.parse(response.text)

  } catch {

    throw new AIProviderError(
      'AI returned an invalid JSON response',
      502
    )
  }

  const validated =
    tripPlanSchema.safeParse(parsed)

  if (!validated.success) {

    throw new AIProviderError(
      'AI returned an invalid trip plan',
      502
    )
  }

  return {

    plan: validated.data,

    metadata: {

      provider: 'gemini',

      model,

      promptVersion: PROMPT_VERSION,

      latencyMs: Math.round(
        performance.now() - startedAt
      ),

      inputTokens:
        response.usageMetadata?.promptTokenCount ??
        null,

      outputTokens:
        response.usageMetadata?.candidatesTokenCount ??
        null,

      totalTokens:
        response.usageMetadata?.totalTokenCount ??
        null
    }
  }
}


/**
 * Generates a validated trip intent using a primary model
 * and at most one fallback model within a shared time budget.
 *
 * Dependencies can be injected for deterministic testing
 * without making external API requests.
 *
 * @param {string} request - Natural-language travel request.
 * @param {object} dependencies - Optional injected dependencies.
 * @returns {Promise<object>} Validated intent and metadata.
 */
export async function generateTripIntent(

  request,

  {
    generateModel = generateWithModel,
    now = () => performance.now(),
    primaryModel = process.env.GEMINI_MODEL,
    fallbackModel = process.env.GEMINI_FALLBACK_MODEL
  } = {}

) {

  if (
    typeof request !== 'string' ||
    !request.trim() ||
    request.length > 2000
  ) {

    throw new AIProviderError(
      'Invalid travel request',
      400
    )
  }

  const totalBudgetMs = 10000

  const startedAt = now()

  if (!primaryModel) {

    throw new AIProviderError(
      'AI model is not configured',
      503
    )
  }

  // Prevent duplicate attempts against the same model.

  const models = [...new Set(

    [primaryModel, fallbackModel].filter(Boolean)

  )]

  const attempts = []

  let lastError

  for (let index = 0; index < models.length; index++) {

    const remainingMs = Math.floor(

      totalBudgetMs - (now() - startedAt)

    )

    // Do not start another attempt if the budget is exhausted.

    if (remainingMs <= 0) {

      break
    }

    const model = models[index]

    // Reserve time for fallback when another model is available.

    const timeoutMs =
      index === 0 && models.length > 1

        ? Math.min(5000, remainingMs)

        : remainingMs

    const attemptStartedAt = now()

    try {

      const result = await generateModel(

        request,

        model,

        timeoutMs

      )

      // Reject responses arriving outside the shared budget.

      if (now() - startedAt >= totalBudgetMs) {

        throw new AIProviderError(

          'AI response exceeded the total time budget',

          504
        )
      }

      attempts.push({

        model,

        status: 'success',

        latencyMs: Math.round(
          now() - attemptStartedAt
        )
      })

      return {

        ...result,

        metadata: {

          ...result.metadata,

          fallbackUsed: index > 0,

          totalLatencyMs: Math.round(
            now() - startedAt
          ),

          attempts
        }
      }

    } catch (error) {

      lastError = error

      attempts.push({

        model,

        status: 'failed',

        statusCode: error.statusCode ?? null,

        latencyMs: Math.round(
          now() - attemptStartedAt
        )
      })

      // Only retry controlled provider failures.

      if (
        !(error instanceof AIProviderError) ||
        ![502, 503, 504].includes(error.statusCode)
      ) {

        throw error
      }

      console.warn('AI model attempt failed:', {

        model,

        statusCode: error.statusCode
      })
    }
  }

  const budgetExhausted =
    now() - startedAt >= totalBudgetMs

  const error = new AIProviderError(

    budgetExhausted

      ? 'AI planning exceeded the total time budget'

      : 'AI planning is temporarily unavailable',

    budgetExhausted

      ? 504

      : lastError?.statusCode ?? 504
  )

  error.attempts = attempts

  throw error
}