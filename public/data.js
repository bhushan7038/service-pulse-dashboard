export function clean(input) {
  const seen = new Set()
  const rows = [], issues = []
  for (const raw of input) {
    const {date, service} = raw
    const flag = message => issues.push({date, service:service.toLowerCase(), message})
    const key = JSON.stringify(raw, Object.keys(raw).sort())
    if (seen.has(key)) {
      flag('Exact duplicate removed')
      continue
    }
    seen.add(key)
    if (service !== service.toLowerCase()) {
      flag('Unexpected service spelling ' + service + ' • row excluded pending review')
      continue
    }
    const row = {...raw}
    if (row.cost_usd < 0) {
      flag('Negative cost excluded from spend')
      row.cost_usd = null
    }
    if (row.p95_ms == null) flag('Latency unavailable')
    rows.push(row)
  }
  const dates = new Set(rows.map(r => r.date))
  for (const service of new Set(rows.map(r => r.service))) {
    for (const date of dates) {
      if (!rows.some(r => r.date === date && r.service === service))
        issues.push({date, service, message:'Missing day • no values inferred'})
    }
  }
  return {rows, issues}
}

export function totals(rows) {
  let requests = 0, errors = 0, cents = 0, costs = 0
  for (const r of rows) {
    requests += r.requests
    errors += r.errors
    if (r.cost_usd != null) {
      cents += Math.round(r.cost_usd * 100)
      costs++
    }
  }
  return {requests, errors, rate:requests ? 100 * errors / requests : null,
    spend:costs ? cents / 100 : null, costs}
}

// Compare only complete weeks so gaps cannot distort the ranking.
export function change(rows, days) {
  if (days.length < 14) return null
  const week = dates => {
    const sample = rows.filter(r => dates.includes(r.date))
    return new Set(sample.map(r => r.date)).size === 7 ? totals(sample).rate : null
  }
  const before = week(days.slice(-14,-7)), after = week(days.slice(-7))
  return before == null || after == null ? null : {before, after, delta:after-before}
}
