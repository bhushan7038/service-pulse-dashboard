import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clean,totals,change} from './public/data.js'

const {rows,issues} = clean(JSON.parse(readFileSync('usage.json')))
const days = [...new Set(rows.map(r=>r.date))].sort()

test('snapshot has unique service days and preserves the gateway gap',()=>{
  assert.equal(rows.length,239)
  assert.equal(new Set(rows.map(r=>r.service+r.date)).size,239)
  assert.equal(issues.length,6)
  assert.equal(rows.filter(r=>r.p95_ms==null).length,2)
  assert.equal(rows.find(r=>r.date==='2026-10-19' && r.service==='payments-api').requests,95398)
  assert.ok(!rows.some(r=>r.date==='2026-10-19' && r.service==='web-gateway'))
})

test('invalid price does not discard traffic or imply free usage',()=>{
  const day = totals(rows.filter(r=>r.service==='search' && r.date==='2026-10-09'))
  assert.equal(day.spend,null)
  assert.equal(day.requests,273809)
  assert.equal(totals(rows).spend,16713.25)
})

test('rate is weighted by requests',()=>{
  assert.equal(totals([{errors:1,requests:1},{errors:0,requests:99}]).rate,1)
  assert.equal(totals([]).rate,null)
})

test('search deteriorates and incomplete windows are skipped',()=>{
  const search = rows.filter(r=>r.service==='search')
  assert.ok(change(search,days).delta>1)
  assert.equal(change(search,days.slice(-13)),null)
  assert.equal(change(rows.filter(r=>r.service==='web-gateway'),days),null)
})

test('usage endpoint returns cleaned JSON over HTTP', async t => {
  const {createServer} = await import('node:http')
  const {default:usage} = await import('./api/usage.js')
  const server = createServer(usage)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/usage')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^application\/json/)
  assert.deepEqual(await response.json(), {rows, issues})
})
