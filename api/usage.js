import {readFileSync} from 'node:fs'
import {clean} from '../public/data.js'

const snapshot = readFileSync(new URL('../usage.json', import.meta.url), 'utf8')
const data = JSON.stringify(clean(JSON.parse(snapshot)))

export default function usage(req, res) {
  res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'})
  res.end(data)
}
