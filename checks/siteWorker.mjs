// Run after checks/webBuild.mjs in an opened Sites release checkout.
import {build,createServer} from 'vite'
import {readFile,writeFile,mkdir,realpath,rename,appendFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'

const base=resolve('checks/out'),site=join(base,'racing-release-web'),dist=join(site,'dist')
for(const path of [base,site,dist])assert.equal(await realpath(path),path)
const read=p=>readFile(join(site,p),'utf8')
async function save(p,data){
 const path=join(site,p)
 await mkdir(resolve(path,'..'),{recursive:true})
 await writeFile(path,data)
}
const {project_id}=JSON.parse(await read('.openai/hosting.json'))
assert(project_id)
const manifest=JSON.stringify({project_id,d1:'DB',r2:null},null,2)+'\n'
if(existsSync(join(dist,'index.html'))){
 const stage=join(base,'client-'+Date.now())
 await rename(dist,stage)
 await mkdir(dist)
 await rename(stage,join(dist,'client'))
}
const html=await read('dist/client/index.html')
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
let paths
try{
 const {Roads}=await server.ssrLoadModule('/src/game/places.ts')
 const {rounds,racePath,coursePath}=await server.ssrLoadModule('/src/game/rounds.ts')
 const roads=new Roads(JSON.parse(await read('dist/client/map/roads.json'))).surface()
 paths=rounds.map(r=>racePath(coursePath(roads,r),r.laps))
}finally{await server.close()}
await build({configFile:false,publicDir:false,define:{__LINES__:JSON.stringify(paths),__HTML__:JSON.stringify(html)},
 build:{ssr:'src/online/cloud.ts',outDir:join(dist,'server'),emptyOutDir:false,sourcemap:false,minify:true,
 rollupOptions:{output:{entryFileNames:'index.js'}}}})
for(const path of ['.openai/hosting.json','dist/.openai/hosting.json'])await save(path,manifest)
await save('drizzle/0000_race_rooms.sql','CREATE TABLE IF NOT EXISTS race_rooms (code TEXT PRIMARY KEY,revision INTEGER NOT NULL,updated INTEGER NOT NULL,created INTEGER NOT NULL,data TEXT NOT NULL);\n')
await save('drizzle/meta/_journal.json',JSON.stringify({version:'7',dialect:'sqlite',entries:[
 {idx:0,version:'6',when:1798153920000,tag:'0000_race_rooms',breakpoints:true}]})+'\n')
if(!(await read('.gitignore')).includes('dist/client/tiles/'))
 await appendFile(join(site,'.gitignore'),'\ndist/client/tiles/\ndist/client/art/\ndist/client/materials/\n')
await save('inventory.mjs',(await read('inventory.mjs')).replace("const root='dist/'+directory","const root=(fs.existsSync('dist/client/index.html')?'dist/client/':'dist/')+directory"))
execFileSync(process.execPath,['inventory.mjs','--generate'],{cwd:site,stdio:'inherit'})
