import results from '../evalResults.json'

const ROWS = [
  { key: 'deliveryRate', label: 'Delivery rate', type: 'percent' },
  { key: 'commonsenseMicro', label: 'Commonsense pass rate (micro)', type: 'percent' },
  { key: 'commonsenseMacro', label: 'Commonsense pass rate (macro)', type: 'percent' },
  { key: 'hardMicro', label: 'Hard-rule pass rate (micro)', type: 'percent' },
  { key: 'hardMacro', label: 'Hard-rule pass rate (macro)', type: 'percent' },
  { key: 'finalPassRate', label: 'Final pass rate', type: 'percent' },
  { key: 'hallucinationRate', label: 'Hallucination rate (lower is better)', type: 'percent' },
  { key: 'latencyMedianMs', label: 'Median latency', type: 'seconds' },
  { key: 'latencyP95Ms', label: 'p95 latency', type: 'seconds' },
  { key: 'costPer100Usd', label: 'Cost per 100 requests', type: 'dollars' },
  { key: 'avgRepairRounds', label: 'Average repair rounds', type: 'number' },
]

const CHART_METRICS = [
  { key: 'deliveryRate', label: 'Delivery' },
  { key: 'commonsenseMicro', label: 'Commonsense' },
  { key: 'hardMicro', label: 'Hard rules' },
  { key: 'finalPassRate', label: 'Final pass' },
  { key: 'hallucinationRate', label: 'Hallucination' },
]

const CHART_RUNS = [
  { key: 'baseline', label: 'Baseline (Claude alone)', color: '#f47230' },
  { key: 'agent', label: 'Agent (after fix)', color: '#257de0' },
]

function format(value, type) {
  if (type === 'percent') return `${(value * 100).toFixed(1)}%`
  if (type === 'seconds') return `${(value / 1000).toFixed(1)} s`
  if (type === 'dollars') return `$${value.toFixed(2)}`
  return value.toFixed(2)
}

function findRun(key) {
  return results.runs.find((run) => run.key === key)
}

function BarChart() {
  const width = 640
  const height = 260
  const left = 44
  const bottom = 32
  const top = 12
  const plotHeight = height - top - bottom
  const groupWidth = (width - left) / CHART_METRICS.length
  const barWidth = 30
  const y = (value) => top + plotHeight * (1 - value)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label="Baseline vs agent, pass rates in percent">
      {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
        <g key={tick}>
          <line x1={left} x2={width} y1={y(tick)} y2={y(tick)} stroke="#e3e6ea" />
          <text x={left - 6} y={y(tick) + 4} textAnchor="end" className="axis">{tick * 100}%</text>
        </g>
      ))}
      {CHART_METRICS.map((metric, i) => {
        const center = left + groupWidth * i + groupWidth / 2
        return (
          <g key={metric.key}>
            {CHART_RUNS.map((run, j) => {
              const value = findRun(run.key)[metric.key]
              const x = center - barWidth - 1 + j * (barWidth + 2)
              return (
                <rect key={run.key} x={x} y={y(value)} width={barWidth} height={Math.max(plotHeight * value, 1)} rx="3" fill={run.color}>
                  <title>{`${run.label} – ${metric.label}: ${format(value, 'percent')}`}</title>
                </rect>
              )
            })}
            <text x={center} y={height - 10} textAnchor="middle" className="axis">{metric.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

function EvalPage() {
  return (
    <section>
      <h2>Evaluation</h2>
      <p>
        {results.queries} questions from the {results.benchmark}, scored with the official TravelPlanner checks.
        Model: {results.model}. Run date: {results.date}.
      </p>

      <div className="card">
        <h3>Baseline vs agent</h3>
        <div className="legend">
          {CHART_RUNS.map((run) => (
            <span key={run.key}><i style={{ background: run.color }} />{run.label}</span>
          ))}
        </div>
        <BarChart />
      </div>

      <div className="card">
        <h3>All metrics</h3>
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              {results.runs.map((run) => <th key={run.key}>{run.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key}>
                <td>{row.label}</td>
                {results.runs.map((run) => <td key={run.key}>{format(run[row.key], row.type)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default EvalPage
