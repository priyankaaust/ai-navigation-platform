
import {
    planAIJourney
  } from '../services/ai-planner.service.js'
  
  import {
    attachPlanId
  } from '../services/plan-store.service.js'
  
  export async function planAIController(req, res) {
    const result = await planAIJourney(
      req.validatedBody
    )
  
    const response = attachPlanId(
      req.sessionId,
      result,
      'ai'
    )
  
    res.set('Cache-Control', 'no-store')
  
    return res.status(200).json(response)
  }