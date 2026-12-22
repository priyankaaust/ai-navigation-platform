
/**
 * @file error-handler.js
 * @description Centralized Express error-handling middleware
 * for application, request parsing, and external provider errors.
 */

import {
  AIProviderError
} from '../ai/gemini.adapter.js'
import { ProviderError } from '../utils/provider-client.js'

/**
 * Handles application errors and returns safe,
 * consistent HTTP error responses.
 *
 * @param {Error} err - Error encountered during request processing.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Next middleware.
 * @returns {void}
 */
export function errorHandler(err, req, res, next) {

  if (res.headersSent) {
    return next(err)
  }


if (err instanceof AIProviderError) {

  const allowedStatuses = [400, 502, 503, 504]

  const status = allowedStatuses.includes(
    err.statusCode
  )
    ? err.statusCode
    : 502

  const codes = {
    400: 'INVALID_AI_REQUEST',
    502: 'AI_PROVIDER_ERROR',
    503: 'AI_PROVIDER_UNAVAILABLE',
    504: 'AI_PROVIDER_TIMEOUT'
  }

  console.error('AI request failed:', {
    status,
    type: err.name
  })

  return res.status(status).json({
    error: err.message,
    code: codes[status]
  })
  }

  if (err instanceof ProviderError) {

    const supportedStatuses = [400, 502, 503, 504]

    const statusCode = supportedStatuses.includes(err.statusCode)
      ? err.statusCode
      : 502

    const errorCodes = {
      400: 'INVALID_REQUEST',
      502: 'PROVIDER_ERROR',
      503: 'PROVIDER_UNAVAILABLE',
      504: 'PROVIDER_TIMEOUT'
    }

    console.error('Provider request failed:', {
      type: err.name,
      statusCode
    })

    return res.status(statusCode).json({
      error: err.message,
      code: errorCodes[statusCode]
    })
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON request body',
      code: 'INVALID_JSON'
    })
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request body exceeds the allowed size',
      code: 'PAYLOAD_TOO_LARGE'
    })
  }

  if (err.status === 400 || err.statusCode === 400) {
    return res.status(400).json({
      error: 'Invalid request',
      code: 'INVALID_REQUEST'
    })
  }

  console.error('Unexpected request failure:', {
    type: err.name
  })

  return res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR'
  })
}