import {expect,it} from 'vitest'
import {readFileSync} from 'node:fs'
import {rooms} from '../src/online/rooms'
import {rounds,coursePath,survey} from '../src/game/rounds'
import {Roads} from '../src/game/places'
import {marshal} from '../src/game/progress'

function meeting(count:number){
 let now=100000
 const {exchange}=rooms(()=>now)
 const host=exchange({action:'create',name:'Jill',track:0,weather:'sunset',car:1})
 const code=host.room.code
 const roster=[host]
 for(let j=1;j<count;j++)roster.push(exchange({action:'join',code,name:'Driver '+j,car:j}))
 const run=(k:number,action:string,payload={})=>exchange({action,code,heat:1,token:roster[k].token,...payload})
 function begin(){
  for(let i=1;i<count;i++)run(i,'ready',{ready:true})
  run(0,'start')
  for(let i=0;i<count;i++)run(i,'loaded')
 }
 return {exchange,run,roster,code,begin,tick(dt:number){now+=dt}}
}
it('keeps credentials private and restricts launches to the host and eight ready drivers',()=>{
 const {exchange,run,roster,code}=meeting(8)
 expect(new Set(roster.map(a=>a.token)).size).toBe(8)
 for(const a of roster)expect(JSON.stringify(run(1,'poll'))).not.toContain(a.token)
 expect(()=>exchange({action:'join',code,car:0})).toThrow(/full/)
 expect(()=>exchange({action:'start',code})).toThrow()
 expect(()=>run(0,'start')).toThrow()
 for(let i=1;i<8;i++)run(i,'ready',{ready:true})
 expect(()=>run(7,'start')).toThrow()
 expect(run(0,'start').room.phase).toBe('loading')
 for(let i=1;i<8;i++)expect(run(i,'loaded').room.phase).toBe('loading')
 const room=run(0,'loaded').room
 expect(room.phase).toBe('race')
 expect(room.start).toBe(103400)
 for(let i=1;i<8;i++)expect(run(i,'poll').room.start).toBe(room.start)
 expect(()=>exchange({code,action:'join',car:1})).toThrow(/started/)
})
it('shares finishes, rejects teleports and rotates the grid for a rematch',()=>{
 const {begin,tick,run}=meeting(2)
 const s=survey(coursePath(new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface(),rounds[0]))
 const gates=marshal(s,1).gates
 function pose(index:number){
  const [x,z]=s.at(index)
  return {x,z,y:12,steer:0,angle:1,speed:25,index,passed:gates.filter(i=>i<=index).length,metres:s.metres[index],finished:index===s.last}
 }
 begin()
 tick(3401)
 expect(run(0,'frame',{pose:pose(s.last)}).room.drivers[0].time).toBeUndefined()
 for(let i=0;i<s.last;i+=5){
  tick(200)
  run(0,'frame',{pose:pose(i)})
  run(1,'frame',{pose:pose(i)})
 }
 tick(200)
 const finish=pose(s.last)
 run(1,'frame',{pose:finish})
 tick(120)
 const result=run(0,'frame',{pose:finish})
 expect(result.room.phase).toBe('results')
 expect(result.room.drivers[1].time).toBeLessThan(result.room.drivers[0].time!)
 expect(result.room.drivers.map(d=>d.wins)).toEqual([0,1])
 expect(run(0,'poll').room.drivers.map(d=>d.wins)).toEqual([0,1])
 const again=run(0,'rematch')
 expect(again.room.drivers.map(d=>d.wins)).toEqual([1,0])
 expect(again.room.drivers.map(a=>a.id)).toEqual([2,1])
 expect(again.room.heat).toBe(2)
 expect(again.room.phase).toBe('lobby')
 expect(again.room.drivers.some(d=>d.pose||d.time)).toBe(false)
})
it('retires disconnected players, preserves active rooms and transfers hosting',()=>{
 const {run,tick,exchange,code}=meeting(3)
 run(0,'leave')
 expect(run(1,'poll').room.host).toBe(2)
 tick(20000);run(2,'poll')
 tick(6000)
 expect(run(2,'poll').room.drivers).toHaveLength(1)
 expect(()=>run(1,'poll')).toThrow()
 run(2,'leave')
 expect(()=>exchange({action:'join',code,car:0})).toThrow(/unavailable/)
})
it('escapes roster text and refuses invalid selections',()=>{
 const {exchange,code}=meeting(1)
 const room=exchange({action:'join',code,name:'<a&>!',car:4,paint:'no'}).room
 expect(room.drivers[1].name).toBe('a')
 expect(room.drivers[1].paint).toMatch(/^[a-f0-9]{6}$/i)
 expect(()=>exchange({action:'join',code,car:12})).toThrow()
 expect(()=>exchange({action:'create',track:12,weather:'sunset',car:0})).toThrow()
})

it('gives both drivers identical rankings when their wheels are level',async()=>{
 const {sharedOrder}=await import('../src/ui/tower')
 const {begin,run,tick}=meeting(2)
 const {grid}=await import('../src/game/pack')
 const s=survey(coursePath(new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface(),rounds[0]))
 const pack=grid(s,'Club').slice(0,1)
 begin();tick(3500)
 const [x,z]=s.at(0)
 const pose={x,z,y:12,steer:0,angle:1,speed:0,index:0,passed:0,metres:0,finished:false}
 run(0,'frame',{pose})
 run(1,'frame',{pose})
 tick(120)
 const snap=run(1,'poll')
 const order=(i:number)=>sharedOrder(pack,12,{id:i,room:snap.room}).map(d=>d.id)
 expect(order(1)).toEqual([1,2])
 expect(order(2)).toEqual(order(1))
 tick(600)
 const [u,v]=s.at(10)
 run(1,'frame',{pose:{...pose,x:u,z:v,index:10,metres:s.metres[10]}})
 expect(order(1)).toEqual([2,1])
 expect(order(2)).toEqual(order(1))
})

it('resumes reporting progress after an honest lateral detour and clears the allowance on return',()=>{
 const {begin,tick,run}=meeting(2)
 const s=survey(coursePath(new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface(),rounds[0]))
 begin();tick(3900)
 const update=(index:number,pos=index,delta=0)=>{
  const [x,z]=s.at(pos)
  const pose={x,y:8,z:z+delta,angle:0,speed:20,steer:0,index,passed:0,metres:s.metres[index],finished:false}
  tick(50)
  return run(0,'frame',{pose}).room.drivers[0].pose?.index
 }
 expect(update(0)).toBe(0)
 for(let i=1;i<=65;i++)expect(update(0,i,12)).toBe(0)
 expect(update(65)).toBe(65)
 expect(update(98)).toBe(65)
})

it('keeps a room together when the host changes the event and clears stale readiness',()=>{
 const {run}=meeting(3)
 run(1,'ready',{ready:true});run(2,'ready',{ready:true})
 expect(()=>run(1,'configure',{track:2,weather:'shower'})).toThrow(/host/)
 expect(()=>run(0,'configure',{track:12,weather:'shower'})).toThrow()
 const change=run(0,'configure',{track:1,weather:'clear'}).room
 expect(change.drivers.map(a=>a.ready)).toEqual([true,false,false])
 expect(change.track).toBe(1)
 expect(change.weather).toBe('clear')
 expect(()=>run(2,'ready',{ready:true,track:0,weather:'sunset'})).toThrow(/changed/)
 expect(()=>run(0,'start')).toThrow()
 run(1,'ready',{ready:true});run(2,'ready',{ready:true})
 expect(run(0,'start').room.phase).toBe('loading')
 expect(()=>run(0,'configure',{track:2,weather:'shower'})).toThrow()
})

it('changes only your own car while unready and locks it on the grid',()=>{
 const {run}=meeting(2)
 const change={car:5,paint:'ffa120'}
 const room=run(1,'car',change).room
 expect(room.drivers[0].car).toBe(1)
 expect(room.drivers[1]).toMatchObject({...change,id:2,name:'Driver 1'})
 expect(()=>run(0,'car',{car:40})).toThrow()
 run(1,'ready',{ready:true})
 expect(()=>run(1,'car',change)).toThrow()
 run(0,'car',{car:8})
 run(0,'start')
 expect(()=>run(0,'car',change)).toThrow()
})

it('stops predicting motion and boost while a friend has paused',()=>{
 const {begin,run,tick}=meeting(2)
 const [x,z]=rounds[0].start
 begin();tick(4200)
 const pose={x,y:10,z,index:0,angle:0,speed:23,steer:0,boost:true,metres:0,passed:0,paused:true}
 const driver=run(1,'frame',{pose}).room.drivers[1]
 expect(driver.pose).toMatchObject({paused:true,boost:false,brake:true,speed:0})
 tick(3500)
 expect(run(1,'frame',{pose:{...pose,paused:false}}).room.drivers[1].pose).toMatchObject({speed:23,boost:true,paused:false})
})
