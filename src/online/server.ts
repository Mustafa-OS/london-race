// Standalone game server for the compiled release. Only the built game
// directory is visible. The room service stays in the same Node process.
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {createReadStream,readdirSync} from 'node:fs'
import {extname,join,relative} from 'node:path'
import {racingService} from './rooms'
const root=fileURLToPath(new URL('./game/',import.meta.url))
const types=new Map(Object.entries({
 '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8',
 '.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.wav':'audio/wav',
 '.bin':'application/octet-stream','.hdr':'application/octet-stream','.gz':'application/gzip'
}))
const paths=new Map<string,string>()
for(const file of readdirSync(root,{recursive:true,withFileTypes:true})){
 if(file.isSymbolicLink())throw Error('Unexpected link in game')
 if(!file.isFile())continue
 const path=join(file.parentPath,file.name)
 const name='/'+relative(root,path).replaceAll('\\','/')
 if(!/^\/(assets\/|map\/|art\/|tiles\/|materials\/|start\.json$|credits\.txt$|index\.html$)/.test(name))continue
 if(types.has(extname(path)))paths.set(name,path)
}
const api=racingService(join(root,'map','roads.json'))
const server=createServer((req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 void api(req,res,()=>{
  const pathname=req.url?.split('?')[0]
  const file=paths.get(pathname==='/'?'/index.html':pathname??'')
  if(!file||!['GET','HEAD'].includes(req.method??'')){
   res.writeHead(404);res.end();return
  }
  res.setHeader('Content-Type',types.get(extname(file))!)
  res.setHeader('Cache-Control',pathname?.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache')
  if(req.method==='HEAD'){res.end();return}
  const source=createReadStream(file)
  source.on('error',()=>{res.statusCode=500;res.end()})
  source.pipe(res)
 })
})
const port=Number(process.env.PORT??5265),host=process.env.GAME_HOST??'127.0.0.1'
server.listen(port,host,()=>console.log('London Race running at http://'+host+':'+port+'/'))
