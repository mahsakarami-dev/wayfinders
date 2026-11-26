// All calls from the front end to our server live in this file.

// Where the server is. Set VITE_API_URL to use the EC2 server instead of your own computer.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

// Sends a trip request to POST /api/plans and returns the saved plan.
// If something goes wrong, it throws an error with a readable message and a
// list of details (for example the 400 validation messages).
export async function createPlan(trip) {
  let response
  try {
    response = await fetch(API_URL + '/api/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(trip),
    })
  } catch {
    // fetch itself failed: the server is off or unreachable.
    throw { message: 'Could not reach the server. Is it running?', details: [] }
  }

  const data = await response.json()
  if (!response.ok) {
    // e.g. 400: { error: "Invalid trip request", details: [...] }
    throw { message: data.error, details: data.details || [] }
  }
  return data
}
