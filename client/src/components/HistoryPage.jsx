import { useEffect, useState } from 'react'
import { getPlan, getPlans } from '../api.js'
import PlanView from './PlanView.jsx'

function HistoryPage() {
  const [page, setPage] = useState(1)
  const [list, setList] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getPlans(page).then(setList).catch(setError)
  }, [page])

  async function openPlan(id) {
    setError(null)
    try {
      setSelected(await getPlan(id))
    } catch (err) {
      setError(err)
    }
  }

  if (error) return <div className="error"><p>{error.message}</p></div>

  if (selected) {
    return (
      <section>
        <button className="tab" onClick={() => setSelected(null)}>← Back to history</button>
        <PlanView plan={selected} />
      </section>
    )
  }

  if (!list) return <p>Loading saved plans…</p>
  if (list.total === 0) return <p>No saved plans yet. Plan a trip first.</p>

  const lastPage = Math.ceil(list.total / list.limit)

  return (
    <section>
      <h2>Saved plans</h2>
      <p>{list.total} plans saved. Click a plan to see it day by day.</p>
      <table className="history">
        <thead>
          <tr>
            <th>Date</th>
            <th>Trip</th>
            <th>Days</th>
            <th>People</th>
            <th>Total / budget</th>
            <th>Planner</th>
          </tr>
        </thead>
        <tbody>
          {list.items.map((item) => (
            <tr key={item._id} onClick={() => openPlan(item._id)}>
              <td>{new Date(item.createdAt).toLocaleDateString()}</td>
              <td>{item.request.origin} → {item.request.destination}</td>
              <td>{item.request.days}</td>
              <td>{item.request.people}</td>
              <td className={item.withinBudget ? '' : 'over'}>${item.totals.total} / ${item.request.budget}</td>
              <td>{item.planner.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pager">
        <button className="tab" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {lastPage}</span>
        <button className="tab" disabled={page === lastPage} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </section>
  )
}

export default HistoryPage
