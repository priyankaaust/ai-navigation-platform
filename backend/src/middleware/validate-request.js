
/**
 * @file validate-request.js
 * @description Reusable Express middleware for validating
 * incoming request bodies using Zod schemas.
 */

/**
 * Creates middleware that validates an incoming request body
 * against the supplied Zod schema.
 *
 * @param {import('zod').ZodType} schema - Request validation schema.
 * @returns {import('express').RequestHandler} Validation middleware.
 */
export function validateRequest(schema) {
    return (req, res, next) => {
      const result = schema.safeParse(req.body)
  
      if (!result.success) {
        return res.status(400).json({
          error: 'Request validation failed',
          code: 'VALIDATION_ERROR',
          details: result.error.issues.map(issue => ({
            field: issue.path.join('.') || 'body',
            message: issue.message
          }))
        })
      }
  
      req.validatedBody = result.data
  
      next()
    }
  }