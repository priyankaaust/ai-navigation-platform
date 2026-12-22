export class ProviderError extends Error {
    constructor(message, statusCode = 502) {
      super(message)
  
      this.name = 'ProviderError'
      this.statusCode = statusCode
    }
  }
  
  export async function fetchProviderJson(
    url,
    options = {}
  ) {
    let response
  
    try {
      response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(10000)
      })
    } catch (error) {
      console.error('Mapping provider request failed:', {
        provider: new URL(url).hostname,
        errorType: error.name,
        causeCode: error.cause?.code ?? null
      })
      if (
        error.name === 'TimeoutError' ||
        error.name === 'AbortError'
      ) {
        throw new ProviderError(
          'Mapping provider request timed out',
          504
        )
      }
  
      throw new ProviderError(
        'Unable to connect to mapping provider'
      )
    }
  
    if (response.status === 429) {
      throw new ProviderError(
        'Mapping provider rate limit exceeded',
        503
      )
    }
  
    if (!response.ok) {
      throw new ProviderError(
        `Mapping provider returned HTTP ${response.status}`
      )
    }
  
    try {
      return await response.json()
    } catch {
      throw new ProviderError(
        'Invalid mapping provider response'
      )
    }
  }