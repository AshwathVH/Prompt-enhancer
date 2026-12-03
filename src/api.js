const pageHost = window.location.hostname
const configuredApiUrl = import.meta.env.VITE_API_BASE_URL
const apiUrl = new URL(
  configuredApiUrl || `${window.location.protocol}//${pageHost}:8000`,
)

if (
  ['localhost', '127.0.0.1'].includes(apiUrl.hostname) &&
  !['localhost', '127.0.0.1'].includes(pageHost)
) {
  apiUrl.hostname = pageHost
}

const API_BASE_URL = apiUrl.toString().replace(/\/$/, '')

async function readJson(response) {
  try {
    return await response.json()
  } catch {
    throw new Error('The local API returned an unreadable response.')
  }
}

async function request(path, options) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch {
    const error = new Error(
      'Could not reach the Prompt Enhancer API. Check that FastAPI is running at the configured address.',
    )
    error.status = 0
    throw error
  }

  const data = await readJson(response)
  if (!response.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : ''
    const error = new Error(detail || `The local API returned HTTP ${response.status}.`)
    error.status = response.status
    throw error
  }

  return data
}

export async function enhancePrompt(prompt) {
  const data = await request('/enhance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  })

  if (
    typeof data?.original_prompt !== 'string' ||
    typeof data?.enhanced_prompt !== 'string' ||
    !data.enhanced_prompt.trim()
  ) {
    throw new Error('The local API returned an invalid enhancement response.')
  }

  return {
    original_prompt: data.original_prompt,
    enhanced_prompt: data.enhanced_prompt,
  }
}

export async function analyzePrompt(enhancedPrompt) {
  const data = await request('/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enhanced_prompt: enhancedPrompt }),
  })

  if (
    typeof data?.enhanced_prompt !== 'string' ||
    !Array.isArray(data?.nlp?.entities) ||
    typeof data?.nlp?.key_values !== 'object' ||
    data.nlp.key_values === null
  ) {
    throw new Error('The local API returned an invalid analysis response.')
  }

  return data
}

export function getHealth() {
  return request('/health', { method: 'GET' })
}