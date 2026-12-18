import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import usage from './api/usage.js'

const read = path => readFileSync(new URL(path, import.meta.url))
const routes = new Map([
  ['/', ['text/html', read('./public/index.html')]],
  ['/style.css', ['text/css', read('./public/style.css')]],
  ['/app.js', ['text/javascript', read('./public/app.js')]],
  ['/data.js', ['text/javascript', read('./public/data.js')]]
])
const port = Number(process.env.PORT || 3000)
createServer((req,res) => {
  const path = req.url.split('?')[0]
  if (path === '/api/usage') return usage(req, res)
  const route = routes.get(path)
  if (!route) return res.writeHead(404).end('Not found')
  res.writeHead(200, {'Content-Type':route[0] + '; charset=utf-8'})
  res.end(route[1])
}).listen(port,'127.0.0.1', () => console.log('http://127.0.0.1:' + port))
