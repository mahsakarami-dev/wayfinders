// '' = same site as the page (on EC2 the server sends the website too)
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

const MESSAGES = {
  400: 'Some trip details are not valid.',
  404: 'That plan could not be found.',
  413: 'The request is too large.',
  415: 'The request was not sent as JSON.',
  500: 'Something went wrong on the server. Please try again.',
  502: 'The trip planner could not make a plan this time. Please try again.',
  503: 'The server is not ready right now. Please try again in a minute.',
}

async function send(path, options) {
  let response
  try {
    response = await fetch(API_URL + path, options)
  } catch {
    throw { message: 'Could not reach the server. Is it running?', details: [] }
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = response.status === 429 ? data.error : MESSAGES[response.status] || data.error
    throw { message: message || `Request failed (${response.status}).`, details: data.details || [] }
  }
  return data
}

export function createPlan(trip) {
  return send('/api/plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(trip),
  })
}

export function getPlans(page) {
  return send(`/api/plans?page=${page}&limit=10`)
}

export function getPlan(id) {
  return send(`/api/plans/${id}`, { headers: { Accept: 'application/json' } })
}

export async function getEvalRuns() {
  const data = await send('/api/eval')
  return data.items
}
