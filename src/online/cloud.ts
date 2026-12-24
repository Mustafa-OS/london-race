import {rounds,survey} from '../game/rounds'
import {marshal} from '../game/progress'
import {makeRooms,type Room} from './roomCore'
import {endpoint} from './types'

declare const __LINES__:[number,number][][]
declare const __HTML__:string
interface Statement {
 bind(...values:(number|string)[]):Statement
 first():Promise<{revision:number,data:string}|null>
 run():Promise<{meta:{changes:number}}>
}
type Env={DB:{prepare:(sql:string)=>Statement},ASSETS?:{fetch:(req:Request)=>Promise<Response>}}
const paths=__LINES__
function course(index:number){
 const line=survey(paths[index])
 return {line,gates:marshal(line,rounds[index].laps).gates}
}
const layouts=new Map<number,ReturnType<typeof course>>()
function layout(index:number){
 if(!layouts.has(index))layouts.set(index,course(index))
 return layouts.get(index)!
}
const random=(max:number)=>crypto.getRandomValues(new Uint32Array(1))[0]%max
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('')
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})

async function exchange(db:Env['DB'],q:Record<string,unknown>){
 const create=q.action==='create',key=String(q.code??'').toUpperCase()
 if(create)await db.prepare('DELETE FROM race_rooms WHERE updated < ? OR created < ?').bind(Date.now()-90000,Date.now()-7200000).run()
 // Only write against the revision read. Concurrent frames reapply to the latest roster.
 for(let attempt=0;attempt<8;attempt++){
  const rooms=new Map<string,Room>()
  const row=create?null:await db.prepare('SELECT revision,data FROM race_rooms WHERE code=?').bind(key).first()
  if(row)rooms.set(key,JSON.parse(row.data))
  const game=makeRooms(Date.now,layout,random,token,rooms)
  let result
  try{result=game.exchange(q)}
  catch(e){return json({error:e instanceof Error?e.message:'Invalid request'},400)}
  const code=result.room.code,r=rooms.get(code)
  const write=create&&r
   ?db.prepare('INSERT OR IGNORE INTO race_rooms(code,revision,updated,created,data) SELECT ?,1,?,?,? WHERE (SELECT COUNT(*) FROM race_rooms)<64')
    .bind(code,r.updated,r.created,JSON.stringify(r))
   :r?db.prepare('UPDATE race_rooms SET revision=revision+1,updated=?,data=? WHERE code=? AND revision=?')
    .bind(r.updated,JSON.stringify(r),code,row!.revision)
   :db.prepare('DELETE FROM race_rooms WHERE code=? AND revision=?').bind(code,row!.revision)
  if((await write.run()).meta.changes===1)return json(result)
 }
 return json({error:'Room busy. Try again shortly.'},503)
}

export default {
 async fetch(req:Request,env:Env){
  const url=new URL(req.url)
  if(url.pathname!==endpoint){
   if(url.pathname==='/'||url.pathname==='/index.html')
    return new Response(__HTML__,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-cache'}})
   return env.ASSETS?.fetch(req)??new Response('Not found',{status:404})
  }
  const origin=req.headers.get('Origin')
  if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||(origin&&origin!==url.origin))
   return json({error:'Game requests only'},403)
  let q
  try{
   const reader=req.body!.getReader(),decoder=new TextDecoder()
   let size=0,text=''
   for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if((size+=value.length)>2048){await reader.cancel();return json({error:'Invalid update'},413)}
    text+=decoder.decode(value,{stream:true})
   }
   q=JSON.parse(text+decoder.decode())
   if(!q||typeof q!=='object'||Array.isArray(q))throw Error()
  }catch{return json({error:'Invalid request'},400)}
  try{return await exchange(env.DB,q)}
  catch{return json({error:'Race service temporarily unavailable'},503)}
 }
}
