// The whole plan: total vs budget, any notes, and one card per day.
import DayCard from './DayCard.jsx'

function PlanView({ plan }) {
  return (
    <section>
      <h2>Your plan</h2>
      <p>
        Total: <strong>${plan.totals.total}</strong> of ${plan.request.budget} budget{' '}
        {plan.withinBudget ? '(within budget)' : '(over budget!)'}
      </p>
      {plan.notes.map((note) => <p key={note} className="note">{note}</p>)}
      {plan.days.map((day) => <DayCard key={day.day} day={day} />)}
    </section>
  )
}

export default PlanView
