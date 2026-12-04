import { useState } from 'react'
import { createPlan } from './api.js'
import PlanView from './components/PlanView.jsx'
import EvalPage from './components/EvalPage.jsx'
import HistoryPage from './components/HistoryPage.jsx'
import SAMPLES from './samples.js'

const EMPTY_FORM = {
  origin: 'Seattle',
  destination: 'Denver',
  startDate: '2022-03-15',
  days: 3,
  people: 2,
  budget: 1900,
}

const PAGES = [
  { key: 'plan', label: 'Plan a trip' },
  { key: 'history', label: 'History' },
  { key: 'eval', label: 'Evaluation' },
]

function describeRules(constraints) {
  const rules = []
  if (constraints.roomType) rules.push(`room: ${constraints.roomType}`)
  if (constraints.houseRule) rules.push(`must allow ${constraints.houseRule}`)
  if (constraints.transportation) rules.push(constraints.transportation)
  if (constraints.cuisines) rules.push(`cuisines: ${constraints.cuisines.join(', ')}`)
  return rules.join(' · ')
}

function App() {
  const [page, setPage] = useState('plan')
  const [form, setForm] = useState(EMPTY_FORM)
  const [sample, setSample] = useState(null)
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function handleSample(event) {
    const chosen = SAMPLES[event.target.value] || null
    setSample(chosen)
    if (chosen) {
      const { origin, destination, startDate, days, people, budget } = chosen
      setForm({ origin, destination, startDate, days, people, budget })
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setPlan(null)

    if (form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase()) {
      setError({ message: 'From and To must be different cities.', details: [] })
      return
    }

    setLoading(true)
    try {
      const newPlan = await createPlan({
        ...form,
        days: Number(form.days),
        people: Number(form.people),
        budget: Number(form.budget),
        ...(sample && { query: sample.query }),
        ...(sample && sample.constraints && { constraints: sample.constraints }),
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
        {PAGES.map((p) => (
          <button key={p.key} className={page === p.key ? 'tab active' : 'tab'} onClick={() => setPage(p.key)}>
            {p.label}
          </button>
        ))}
      </nav>

      {page === 'eval' && <EvalPage />}
      {page === 'history' && <HistoryPage />}

      {page === 'plan' && (
        <>
          <label className="sample">
            Try a sample trip
            <select onChange={handleSample} defaultValue="">
              <option value="">Choose your own trip</option>
              {SAMPLES.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
            </select>
          </label>
          {sample && (
            <p className="note">
              {sample.query}
              {sample.constraints && <><br />Rules: {describeRules(sample.constraints)}</>}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <label>From <input name="origin" value={form.origin} onChange={handleChange} required /></label>
            <label>To <input name="destination" value={form.destination} onChange={handleChange} required /></label>
            <label>Start date <input type="date" name="startDate" value={form.startDate} onChange={handleChange} required /></label>
            <label>Days <input type="number" name="days" min="1" max="7" value={form.days} onChange={handleChange} required /></label>
            <label>People <input type="number" name="people" min="1" max="8" value={form.people} onChange={handleChange} required /></label>
            <label>Budget ($) <input type="number" name="budget" min="1" step="1" value={form.budget} onChange={handleChange} required /></label>
            <button type="submit" disabled={loading}>{loading ? 'Planning… this can take up to a minute' : 'Plan my trip'}</button>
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
