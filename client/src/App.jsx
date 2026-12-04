
import { useState } from 'react'
import { createPlan } from './api.js'
import PlanView from './components/PlanView.jsx'
import EvalPage from './components/EvalPage.jsx'


const EMPTY_FORM = {
  origin: 'Seattle',
  destination: 'Denver',
  startDate: '2022-03-15',
  days: 3,
  people: 2,
  budget: 1900,
}

function App() {
  const [page, setPage] = useState('plan')
  const [form, setForm] = useState(EMPTY_FORM)
  const [plan, setPlan] = useState(null) 
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null) 

  
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }


  async function handleSubmit(event) {
    event.preventDefault() 
    setLoading(true)
    setError(null)
    setPlan(null)

    try {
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

      <nav>
        <button className={page === 'plan' ? 'tab active' : 'tab'} onClick={() => setPage('plan')}>Plan a trip</button>
        <button className={page === 'eval' ? 'tab active' : 'tab'} onClick={() => setPage('eval')}>Evaluation</button>
      </nav>

      {page === 'eval' && <EvalPage />}

      {page === 'plan' && (
        <>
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
        </>
      )}
    </main>
  )
}

export default App
