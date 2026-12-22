
/**
 * @file ai.controller.js
 * @description HTTP controllers for AI journey planning.
 */

import {
    planAIJourney
  } from '../services/ai-planner.service.js'
  
  /**
   * Processes a validated natural-language journey request.
   *
   * @param {object} req - Express request.
   * @param {object} res - Express response.
   */
  export async function planAIController(req, res) {
  
    const result = await planAIJourney(
      req.validatedBody
    )
  
    return res.status(200).json(result)
  }