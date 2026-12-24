import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const live=process.argv.includes('--live')
const origin=live?'https://london-race-apex.captivatingcrumb128.chatgpt.site':'http://127.0.0.1'
let send=req=>fetch(req)
if(!live){
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(':memory:')
 const dir='checks/out/racing-release-web/'
 db.exec(await readFile(dir+'drizzle/0000_race_rooms.sql','utf8'))
 const {default:worker}=await import('../'+dir+'dist/server/index.js')
 const DB={prepare(sql){
  const statement=db.prepare(sql)
  return {bind(...args){return {first:async()=>statement.get(...args),run:async()=>({meta:statement.run(...args)})}}}
 }}
 send=req=>worker.fetch(req,{DB})
}
async function call(body,status=200){
 const res=await send(new Request(origin+'/api/london-race/room',{method:'POST',
  headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)}))
 if(res.status!==status)throw Error(body.action+' '+res.status+' '+(await res.text()).slice(0,150))
 const reply=await res.json()
 if(status===200)assert(!JSON.stringify(reply.room).includes('token'))
 return reply
}
const host=await call({action:'create',car:0,track:0,weather:'clear',name:'Release A'})
const code=host.room.code
const player=(driver,action,extra={})=>call({code,token:driver.token,action,heat:1,...extra})
let guest
try{
 guest=await call({action:'join',code,car:1,name:'Release B'})
 assert.equal(guest.room.drivers.length,2)
 assert.notEqual(host.token,guest.token)
 await call({action:'start',code,token:'invalid'},400)
 await player(guest,'ready',{ready:true})
 assert.equal((await player(host,'start')).room.phase,'loading')
 await Promise.all([host,guest].map(d=>player(d,'loaded')))
 const [a,b]=await Promise.all([host,guest].map(d=>player(d,'poll')))
 assert.equal(a.room.phase,'race')
 assert.equal(a.room.start,b.room.start)
 console.log('Two drivers joined and synchronised',origin)
}finally{
 if(guest)await player(guest,'leave')
 await player(host,'leave')
}
await call({action:'join',code,car:0},400)
