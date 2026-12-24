// Private, short-lived rooms. Only an opaque membership token can update
// that driver's inputs, and credentials are never part of public rosters.
import {randomBytes,randomInt} from 'node:crypto'
import {readFileSync} from 'node:fs'
import type {IncomingMessage,ServerResponse} from 'node:http'
import {Roads} from '../game/places'
import {rounds,survey,coursePath,racePath,type Survey} from '../game/rounds'
import {marshal} from '../game/progress'
import cars from '../game/chassis.json'
import {endpoint,skies,type Meeting,type Pose,type Entrant,type Snapshot} from './types'

type Member={id:number,seen:number,token:string,away:number}
type Room={state:Meeting,members:Member[],next:number,scored:number,updated:number,created:number}
type Payload=Record<string,unknown>
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const clean=(v:unknown)=>typeof v==='string'?v.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,12):''
const integer=(n:unknown,max:number):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<max
function makeEntry(id:number,q:Payload):Entrant{
 if(!integer(q.car,cars.length))throw Error('Choose a car first')
 return {id,car:q.car,name:clean(q.name)||'Driver '+id,
  paint:typeof q.paint==='string'&&/^[a-f0-9]{6}$/i.test(q.paint)?q.paint:cars[q.car].paint,
  wins:0,ready:false,loaded:false,out:false,stamp:0}
}
const layouts=new Map<number,{line:Survey,gates:number[]}>()
function layout(index:number,roadsPath:string){
 const existing=layouts.get(index)
 if(existing)return existing
 const roads=new Roads(JSON.parse(readFileSync(roadsPath,'utf8'))).surface()
 const r=rounds[index],line=survey(racePath(coursePath(roads,r),r.laps))
 const result={line,gates:marshal(line,r.laps).gates}
 layouts.set(index,result)
 return result
}
function receive(room:Meeting,d:Entrant,member:Member,value:unknown,now:number,roadsPath:string){
 if(d.time!==undefined||d.out||!value||typeof value!=='object')return
 const {x,y,z,angle,speed,steer,brake,boost,paused,index,metres,passed,finished}=value as Pose
 if(![x,y,z,angle,speed,steer,metres].every(Number.isFinite)||Math.abs(x)>7000||Math.abs(z)>7000||
  Math.abs(y)>500||speed>30.001||speed< -7.001||Math.abs(steer)>1.01)return
 const {line,gates}=layout(room.track,roadsPath)
 const elapsed=(now-room.start)/1000
 if(!integer(index,line.points.length)||!integer(passed,gates.length+1)||Math.abs(line.metres[index]-metres)>1.1)return
 if(metres>Math.max(0,elapsed)*32+65||index>(gates[passed]??line.last)+1)return
 const step=Math.max(0,now-d.stamp)*.001
 if(d.pose&&metres>d.pose.metres+15+35*step+member.away)return
 const [u,v]=line.at(index)
 if((!d.pose||index>d.pose.index)&&Math.hypot(x-u,z-v)>14)return
 member.away=d.pose&&index===d.pose.index&&Math.hypot(x-u,z-v)>8.5?Math.min(150,member.away+Math.abs(speed)*step):0
 if(finished&&elapsed>0&&index===line.last&&passed===gates.length&&Math.hypot(x-u,z-v)<=10)
  d.time=elapsed
 d.pose={x,y,z,angle,speed:paused?0:speed,steer,brake:!!paused||!!brake,boost:!paused&&!!boost,paused:!!paused,metres,index,passed,finished:d.time!==undefined}
 d.stamp=now
}
export function rooms(clock=Date.now,roadsPath='public/map/roads.json'){
 const list=new Map<string,Room>()
 function settle(r:Room,now:number){
  const s=r.state
  if(!r.members.length){list.delete(s.code);return}
  if(!r.members.some(m=>m.id===s.host))s.host=r.members[0].id
  if(s.phase==='lobby')s.drivers=s.drivers.filter(d=>!d.out)
  if(s.phase==='loading'&&s.drivers.every(d=>d.loaded||d.out)){
   s.phase='race';s.start=now+3400
  }
  // Both ends see the same standings, independent of which client's
  // packet arrived last. Bound extrapolation to one network tick and
  // keep finished and disconnected cars out of the prediction.
  if(s.phase==='race'&&now-r.scored>=100){
   r.scored=now
   for(const a of s.drivers){
    const p=a.pose
    if(!p)continue
    const dt=a.time||a.out?0:Math.min(.05,Math.max(0,now-a.stamp)*.001)
    a.score=Math.max(0,Math.round(p.metres+dt*p.speed))
   }
  }
  if(s.phase==='race'&&s.drivers.every(d=>d.out||d.time!==undefined)){
   s.phase='results'
   const first=s.drivers.filter(d=>d.time!==undefined).sort((a,b)=>a.time!-b.time!||a.id-b.id)[0]
   if(first)first.wins++
  }
 }
 function remove(r:Room,m:Member,now:number){
  const d=r.state.drivers.find(d=>d.id===m.id)!
  d.out=true
  r.members.splice(r.members.indexOf(m),1)
  settle(r,now)
 }
 function sweep(now:number){
  for(const [code,r] of list){
   if(now-r.updated>90000||now-r.created>7200000){list.delete(code);continue}
   for(const m of [...r.members]){
    const driver=r.state.drivers.find(d=>d.id===m.id)!
    if(now-m.seen>(r.state.phase==='loading'?75000:25000)||
      r.state.phase==='loading'&&!driver.loaded&&now-r.state.start>90000)remove(r,m,now)
   }
  }
 }
 function exchange(q:Payload):Snapshot{
  const now=clock(),action=q.action
  sweep(now)
  let code=String(q.code??'').toUpperCase()
  if(action==='create'){
   if(list.size>=64)throw Error('All rooms are busy. Try again shortly.')
   if(!integer(q.track,rounds.length)||typeof q.weather!=='string'||!skies.includes(q.weather))throw Error('Choose a track and weather')
   makeEntry(1,q)
   layout(q.track,roadsPath)
   do{code=Array.from({length:7},()=>alphabet[randomInt(alphabet.length)]).join('')}while(list.has(code))
   list.set(code,{members:[],scored:0,updated:now,created:now,next:1,
    state:{code,track:q.track,weather:q.weather,host:1,drivers:[],phase:'lobby',start:0,heat:1}})
  }
  const r=list.get(code)
  if(!r)throw Error('Room unavailable. Check your code or start another race.')
  const s=r.state
  if(action==='create'||action==='join'){
   if(s.phase!=='lobby')throw Error('Race already started')
   if(s.drivers.length>=8)throw Error('Room full. Eight drivers have joined.')
   const d=makeEntry(r.next,q)
   if(s.drivers.some(f=>f.name.toLowerCase()===d.name.toLowerCase()))d.name=d.name.slice(0,8)+' '+d.id
   const token=randomBytes(24).toString('hex')
   d.ready=action==='create'
   r.members.push({token,id:d.id,seen:now,away:0});r.next++;r.updated=now;s.drivers.push(d)
   return {room:s,now,id:d.id,token}
  }
  const m=r.members.find(a=>a.token===q.token)
  if(!m)throw Error('You disconnected from this race')
  const d=s.drivers.find(d=>d.id===m.id)!
  r.updated=m.seen=now
  if(action==='leave')remove(r,m,now)
  if(action==='car'){
   if(s.phase!=='lobby'||q.heat!==s.heat||d.ready&&m.id!==s.host)throw Error('Cancel ready before changing cars')
   const next=makeEntry(m.id,q)
   d.paint=next.paint;d.car=next.car
  }
  if(action==='configure'){
   if(m.id!==s.host||s.phase!=='lobby'||q.heat!==s.heat)throw Error('Only the host can change this race in the lobby')
   if(!integer(q.track,rounds.length)||typeof q.weather!=='string'||!skies.includes(q.weather))throw Error('Choose a track and weather')
   if(s.track!==q.track||s.weather!==q.weather){
    layout(q.track,roadsPath)
    s.track=q.track;s.weather=q.weather
    for(const driver of s.drivers)driver.ready=driver.id===s.host
   }
  }
  if(action==='ready'&&s.phase==='lobby'){
   if(q.ready&&(q.heat!==undefined&&q.heat!==s.heat||q.track!==undefined&&q.track!==s.track||q.weather!==undefined&&q.weather!==s.weather))
    throw Error('Race changed. Check the new track before readying up.')
   d.ready=q.ready===true
  }
  if(action==='start'){
   if(m.id!==s.host||s.phase!=='lobby'||s.drivers.length<2||!s.drivers.every(a=>a.ready||a.id===s.host))throw Error('Wait for all drivers to ready up')
   s.phase='loading';s.start=now
  }
  if(action==='loaded'&&s.phase==='loading'&&q.heat===s.heat)d.loaded=true
  if(action==='frame'&&s.phase==='race'&&q.heat===s.heat&&now>=s.start)receive(s,d,m,q.pose,now,roadsPath)
  if(action==='rematch'&&s.phase==='results'&&s.host===m.id){
   s.drivers=s.drivers.filter(a=>!a.out)
   if(s.drivers.length>1)s.drivers.push(s.drivers.shift()!)
   for(const a of s.drivers){
    a.ready=a.id===s.host;a.loaded=false;a.stamp=0;delete a.pose;delete a.time;delete a.score
   }
   for(const a of r.members)a.away=0
   s.heat++;s.phase='lobby';s.start=0
  }
  settle(r,now)
  return {room:s,id:m.id,now}
 }
 return {exchange}
}

export function racingService(roadsPath='public/map/roads.json'){
 const store=rooms(Date.now,roadsPath)
 return async(req:IncomingMessage,res:ServerResponse,next:()=>void)=>{
  if(req.url!==endpoint)return next()
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  try{
   if(req.method!=='POST'||req.headers['content-type']!=='application/json'||
      (req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))throw Error('Local game requests only')
   const chunks:Buffer[]=[]
   let size=0
   for await(const chunk of req){
    if((size+=chunk.length)>2048)throw Error('Invalid update')
    chunks.push(chunk)
   }
   const q=JSON.parse(Buffer.concat(chunks).toString('utf8'))
   if(!q||typeof q!=='object'||Array.isArray(q))throw Error('Invalid request')
   res.end(JSON.stringify(store.exchange(q)))
  }catch(e){
   res.statusCode=400
   res.end(JSON.stringify({error:e instanceof Error&&e.message.length<90?e.message:'Could not process this update'}))
  }
 }
}
