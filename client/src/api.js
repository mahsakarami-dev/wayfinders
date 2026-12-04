
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'


export async function createPlan(trip) {
  let response
  try {
    response = await fetch(API_URL + '/api/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(trip),
    })
  } catch {
    throw { message: 'Could not reach the server. Is it running?', details: [] }
  }

  const data = await response.json()
  if (!response.ok) {
    throw { message: data.error, details: data.details || [] }
  }
  return data
}

export async function getEvalRuns() {
  let response
  try {
    response = await fetch(API_URL + '/api/eval')
  } catch {
    throw { message: 'Could not reach the server. Is it running?', details: [] }
  }

  const data = await response.json()
  if (!response.ok) {
    throw { message: data.error, details: data.details || [] }
  }
  return data.items
}
