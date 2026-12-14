import http from 'node:http'
import { readFile,realpath } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
const root = await realpath('.')
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml' }
const port = Number(process.env.PORT || 3000)
http.createServer(async (req,res)=>{
  try {
    const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file = await realpath(resolve(root, '.' + (path==='/'?'/index.html':path)))
    if(!file.startsWith(root+sep)) throw Error()
    const rel=file.slice(root.length+1).split(sep)
    if(rel.some(part=>part.startsWith('.')))throw Error()
    if(!['index.html','style.css','Open The House.html','The House.html','Sculptures.png'].includes(rel.join('/'))&&
       !['assets','src','vendor','views'].includes(rel[0]))throw Error()
    const bytes = await readFile(file)
    res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream','Cache-Control':'no-cache'})
    res.end(bytes)
  } catch { res.writeHead(404).end() }
}).listen(port,'127.0.0.1',()=>console.log('The House · http://127.0.0.1:'+port))
