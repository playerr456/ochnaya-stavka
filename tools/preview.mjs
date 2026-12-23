import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const types = {
  '.html': 'text/html;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.js': 'text/javascript;charset=utf-8',
  '.json': 'application/json;charset=utf-8',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg'
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const showSource = url.pathname === '/source'
    const file = showSource ? 'websim/index.html' : decodeURIComponent(url.pathname).slice(1) || 'index.html'
    const target = path.resolve(root, file)
    const relative = path.relative(root, target)
    if (!relative || path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) {
      res.writeHead(403).end()
      return
    }
    const data = await readFile(target)
    res.writeHead(200, {
      'Content-Type': showSource ? 'text/plain;charset=utf-8' : types[path.extname(target)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    })
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(4198, '127.0.0.1', () => console.log('http://127.0.0.1:4198'))
