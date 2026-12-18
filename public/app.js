import {totals, change} from './data.js'

const get = id => document.getElementById(id)
const [service, query, start, end, content, filters] =
  ['service','query','start','end','content','filters'].map(get)
const num = n => n.toLocaleString('en-US')
const percent = n => n == null ? '—' : n.toFixed(2)+'%'
const money = n => n == null ? '—' : n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const date = d => new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const card = (label,value,note) => `<article>${label}<strong>${value}</strong>${note}</article>`

function chart(rows, days) {
  const values = days.map(d => totals(rows.filter(r => r.date === d)).rate)
  const max = Math.max(.1, Math.ceil(Math.max(...values)*10)/10)
  const width = Math.max(240,content.clientWidth-48)
  const x = i => days.length === 1 ? width/2 : 48+i*(width-74)/(days.length-1)
  const y = v => 169-155*v/max
  let svg = ''
  for(let i=0;i<=4;i++){
    const v = max*i/4
    svg += `<path d="M48 ${y(v)}H${width-26}" stroke="#e4eaf2"/>
      <text x="0" y="${y(v)+4}">${percent(v)}</text>`
  }
  const step = Math.ceil(days.length/Math.max(2,Math.floor(width/90)))
  values.forEach((v,i) => {
    if(i===days.length-1 || (i%step===0 && days.length-1-i>=step))
      svg += `<text x="${x(i)}" y="196" text-anchor="middle">${date(days[i])}</text>`
    if(v==null) return
    if(values[i-1]!=null)
      svg += `<path d="M${x(i-1)} ${y(values[i-1])}L${x(i)} ${y(v)}" stroke="#2865de" stroke-width="3"/>`
    svg += `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="#2865de" stroke="white"><title>${date(days[i])} · ${percent(v)}</title></circle>`
  })
  return `<svg class="chart" role="img" aria-label="Daily error rates" viewBox="0 0 ${width} 205">${svg}</svg>`
}

function init({rows,issues}) {
  const names = [...new Set(rows.map(r=>r.service))].sort()
  const dates = [...new Set(rows.map(r=>r.date))].sort()
  names.forEach(name => service.add(new Option(name,name)))
  for(const field of [start,end]){
    field.min = dates[0]
    field.max = dates.at(-1)
  }
  start.defaultValue = start.min
  end.defaultValue = end.max
  get('snapshot').textContent = 'Data through '+date(end.max)+', '+end.max.slice(0,4)

  function render(){
    if(!start.value || !end.value || !filters.checkValidity() || start.value>end.value){
      content.textContent = 'Choose a valid range within '+start.min+' to '+end.max+'.'
      return
    }
    const days = dates.filter(d=>d>=start.value && d<=end.value)
    const selected = names.filter(n=>(!service.value || service.value===n) &&
      n.includes(query.value.trim().toLowerCase()))
    const matches = r => days.includes(r.date) && selected.includes(r.service)
    const sample = rows.filter(matches)
    const notes = issues.filter(matches)
    const details = `<details><summary>Data notes (${notes.length})</summary>
      ${notes.map(r=>`<p>${date(r.date)} · ${r.service} · ${r.message}</p>`).join('')}
      Error rate uses total errors divided by total requests. Missing values are never filled with zero.</details>`
    if(!sample.length){
      content.innerHTML = '<section>No records match these filters.</section>'+details
      return
    }
    const total = totals(sample)
    const groups = selected.map(name=>{
      const part = sample.filter(r=>r.service===name)
      const latency = part.map(r=>r.p95_ms).filter(v=>v!=null)
      return {name,...totals(part),weekly:change(part,days),count:part.length,
        peak:latency.length ? num(Math.max(...latency))+' ms':'—'}
    }).sort((a,b)=>(b.rate??-1)-(a.rate??-1))
    const worst = groups.filter(g=>g.weekly?.delta>=0.1)
      .sort((a,b)=>b.weekly.delta-a.weekly.delta)[0]
    content.innerHTML = `<div class="cards">
      ${card('Requests',num(total.requests),sample.length+' of '+days.length*selected.length+' service days')}
      ${card('Error rate',percent(total.rate),num(total.errors)+' errors')}
      ${card('Recorded spend',money(total.spend),total.costs+' of '+sample.length+' records priced')}
      </div>
      ${worst ? `<aside><b>Investigate ${worst.name}</b>
        Error rate rose from ${percent(worst.weekly.before)} to ${percent(worst.weekly.after)} in the last 7 days vs. the prior 7.
        ${service.value?'':`<button data-name="${worst.name}">View service →</button>`}</aside>`:''}
      <section><div class="heading"><h2>Daily error rate</h2><span>${date(start.value)} – ${date(end.value)} · ${selected.length} selected</span></div>
      ${chart(sample,days)}</section>
      <section><div class="heading"><h2>Services</h2><span>Highest error rate first · Change in percentage points</span></div>
      <div class="scroll"><table><thead><tr><th>Service</th><th>Days</th><th>Requests</th><th>Errors</th><th>Error rate</th><th>7d change</th><th>Peak daily p95</th><th>Spend</th></tr></thead>
      <tbody>${groups.map(g=>`<tr><td><button data-name="${g.name}">${g.name}</button></td>
        <td>${g.count}/${days.length}</td><td>${g.count?num(g.requests):'—'}</td><td>${g.count?num(g.errors):'—'}</td>
        <td>${percent(g.rate)}</td><td class="${g.weekly?.delta>=.1?'up':''}">${g.weekly?(g.weekly.delta>0?'+':'')+g.weekly.delta.toFixed(2)+' pp':'—'}</td>
        <td>${g.peak}</td><td>${money(g.spend)}</td></tr>`).join('')}</tbody></table></div></section>${details}`
  }
  filters.oninput = render
  filters.onsubmit = e => e.preventDefault()
  filters.onreset = () => setTimeout(render)
  content.onclick = e => {
    if(e.target.dataset.name){
      service.value = e.target.dataset.name
      render()
      window.scrollTo(0,0)
    }
  }
  window.onresize = render
  render()
}

fetch('/api/usage').then(r=>r.json()).then(init).catch(error=>{
  console.error(error)
  content.textContent = 'Unable to load usage. Refresh to retry.'
})
