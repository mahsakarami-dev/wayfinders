// Wayfinders front end (Checkpoint 1): the trip form and what happens when it is sent.
import { useState } from 'react'
import { createPlan } from './api.js'
import PlanView from './components/PlanView.jsx'

// Starting values for the form (these cities exist in the sample data).
const EMPTY_FORM = {
  origin: 'Seattle',
  destination: 'Denver',
  startDate: '2022-03-15',
  days: 3,
  people: 2,
  budget: 1900,
}

function App() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [plan, setPlan] = useState(null) // the plan from the server
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null) // { message, details }

  // Updates one field when the user types.
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  // Sends the form to the server without reloading the page.
  async function handleSubmit(event) {
    event.preventDefault() // stop the browser's normal full-page submit
    setLoading(true)
    setError(null)
    setPlan(null)

    try {
      // The server wants whole numbers, but form inputs are text, so convert them.
      const newPlan = await createPlan({
        ...form,
        days: Number(form.days),
        people: Number(form.people),
        budget: Number(form.budget),
      })
      setPlan(newPlan)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <h1>Wayfinders</h1>
      <p>Plan a trip. Dates must be in 2022 (the TravelPlanner data).</p>

      <form onSubmit={handleSubmit}>
        <label>From <input name="origin" value={form.origin} onChange={handleChange} required /></label>
        <label>To <input name="destination" value={form.destination} onChange={handleChange} required /></label>
        <label>Start date <input type="date" name="startDate" value={form.startDate} onChange={handleChange} required /></label>
        <label>Days <input type="number" name="days" min="1" max="7" value={form.days} onChange={handleChange} required /></label>
        <label>People <input type="number" name="people" min="1" max="8" value={form.people} onChange={handleChange} required /></label>
        <label>Budget ($) <input type="number" name="budget" min="1" step="1" value={form.budget} onChange={handleChange} required /></label>
        <button type="submit" disabled={loading}>{loading ? 'Planning…' : 'Plan my trip'}</button>
      </form>

      {error && (
        <div className="error">
          <p>{error.message}</p>
          <ul>{error.details.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      )}

      {plan && <PlanView plan={plan} />}
    </main>
  )
}

export default App
