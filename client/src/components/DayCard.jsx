function Item({ label, item }) {
  return (
    <li>
      <strong>{label}:</strong> {item ? `${item.name} ($${item.cost})` : '–'}
    </li>
  )
}

function DayCard({ day }) {
  const t = day.transportation
  const attractions = day.attractions || []
  return (
    <div className="card">
      <h3>Day {day.day}: {day.currentCity}</h3>
      <ul>
        <li>
          <strong>Travel:</strong> {t ? `${t.mode} from ${t.from} to ${t.to} ($${t.cost})` : '–'}
        </li>
        <Item label="Breakfast" item={day.breakfast} />
        <Item label="Lunch" item={day.lunch} />
        <Item label="Dinner" item={day.dinner} />
        <li>
          <strong>Attractions:</strong>{' '}
          {attractions.length > 0 ? attractions.map((a) => a.name).join(', ') : '–'}
        </li>
        <Item label="Stay" item={day.accommodation} />
      </ul>
    </div>
  )
}

export default DayCard
