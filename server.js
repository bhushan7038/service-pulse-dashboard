import {createServer} from 'node:http'
import {readFileSync, existsSync} from 'node:fs'
import {clean} from './public/data.js'

const read = path => readFileSync(new URL(path, import.meta.url))
const data = JSON.stringify(clean(JSON.parse(read(existsSync(new URL('./usage.json', import.meta.url)) ? './usage.json' : './demo.json'))))
const routes = new Map([
  ['/api/usage', ['application/json', data]],
  ['/', ['text/html', read('./public/index.html')]],
  ['/style.css', ['text/css', read('./public/style.css')]],
  ['/app.js', ['text/javascript', read('./public/app.js')]],
  ['/data.js', ['text/javascript', read('./public/data.js')]]
])
const port = Number(process.env.PORT || 3000)
createServer((req,res) => {
  const route = routes.get(req.url.split('?')[0])
  if (!route) return res.writeHead(404).end('Not found')
  res.writeHead(200, {'Content-Type':route[0] + '; charset=utf-8'})
  res.end(route[1])
}).listen(port,'127.0.0.1', () => console.log('http://127.0.0.1:' + port))

