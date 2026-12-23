import {expect,test} from 'vitest'
import {Journey,aisle,doorway,escalator,onPlatform} from '../src/game/journey'
import {exchange,exchangeDoors} from '../src/game/passengerFlow'
import type {CrowdMember} from '../src/render/crowd'
import {itineraries,lines} from '../src/game/transit'
import {entrances,exitFor} from '../src/world/stations'
import type {DriveInput} from '../src/move/input'
import type {Point} from '../src/world/tiles'

const idle:DriveInput={throttle:0,brake:0,steer:0,handbrake:false}
const coords=(n:string):Point=>[lines[0].stops.indexOf(n)*830,lines[1].stops.indexOf(n)*963]
const ride=()=>new Journey('Westminster',itineraries('Westminster')[1],coords)
function until(j:Journey,done:()=>boolean,limit=50){
 for(let i=0;i<limit*30&&!done();i++)j.update(1/30,idle)
 expect(done(),JSON.stringify(j)).toBe(true)
}

test('a guided ride walks both hallways and crosses the synchronized sills twice',()=>{
 const j=ride(),stages=new Set<string>()
 let rides=0
 while(!j.street&&j.time<80){
  const {x,aboard,moving}=j
  j.update(1/60,idle)
  expect(Math.abs(x-j.x)).toBeLessThan(.08)
  if(aboard!==j.aboard)expect(j.door).toBeGreaterThan(.91)
  if(j.moving&&!moving){j.request();rides++}
  if(j.x>10&&j.x<22)stages.add(j.out?'ascending':'descending')
  if(j.moving)stages.add('riding')
 }
 expect([...stages]).toEqual(['descending','riding','ascending'])
 expect(rides).toBe(1);expect(j.station).toBe('Waterloo')
 expect(j.street).toBe(true)
 expect(j.time).toBeLessThan(64)
})
test('walking freely can miss one train, board the next, sit and stand',()=>{
 const j=ride();j.guided=false
 j.update(3,{...idle,throttle:1})
 expect(j.x).toBeLessThan(31)
 j.update(25,idle)
 expect(j.phase).toBe('leaving')
 expect(j.aboard).toBe(false)
 j.request()
 until(j,()=>j.moving)
 j.toggleSeat();j.update(2,idle)
 expect(j.seat).toBe(1)
 expect(j.height).toBeCloseTo(1.24)
 j.toggleSeat();j.update(1,idle)
 expect(j.seat).toBe(0)
 j.request();j.request()
 expect(j.exit).toBe(false)
 until(j,()=>j.station==='Waterloo')
 until(j,()=>j.moving)
 j.request();until(j,()=>j.street)
 expect(j.station).toBe('Southwark')
})
test('every itinerary can reach its terminus and the correct street',()=>{
 for(const stop of new Set(lines.flatMap(l=>l.stops))){
  for(const trip of itineraries(stop)){
   const j=new Journey(stop,trip,coords)
   until(j,()=>j.street,180)
   expect(j.station).toBe(trip.stops.at(-1))
   expect(exitFor(j.station).name).toBe(j.station)
  }
 }
})
test('gates, moving stairs, platform edge and train walls constrain movement',()=>{
 expect(onPlatform(29,1)).toBe(false)
 expect(onPlatform(29,2)).toBe(true)
 expect(onPlatform(14,3)).toBe(false)
 expect(onPlatform(14,2)).toBe(true)
 expect(escalator(8)).toBe(0);expect(escalator(18)).toBeCloseTo(5.4);expect(escalator(27)).toBe(9)
 const j=ride()
 j.x=2.22;j.guided=false
 j.update(3,{...idle,throttle:1})
 expect(j.x).toBeGreaterThanOrEqual(1.7)
 expect(j.aboard).toBe(false)
 j.phase='open';j.left=.25;j.x=1.43;j.update(.8,idle)
 expect(j.door).toBe(1)
 j.update(.7,{...idle,throttle:1})
 expect(j.aboard).toBe(true)
 j.update(7,{...idle,throttle:1})
 expect(j.x).toBeGreaterThanOrEqual(-.33)
 j.update(1.8,{...idle,brake:1})
 expect(j.x).toBeLessThanOrEqual(.33)
})
test('all twenty doors are reachable and return the player to the same platform',()=>{
 for(let k=-2;k<=2;k++)for(const offset of [-6,-2,2,6]){
  const j=ride(),z=k*19+offset
  expect(doorway(z+.33)).toBe(z)
  expect(aisle(z)).toBe(k*19)
  j.x=2.08;j.z=z;j.guided=false;j.phase='open';j.left=5
  j.update(1.2,{...idle,throttle:1})
  expect(j.aboard).toBe(true)
  j.leave();until(j,()=>j.street)
  expect(j.station).toBe('Westminster')
 }
})
test('the same local datum places the approach, paved lip and stair footprint',()=>{
 for(const {pt,at} of entrances){
  expect(at(0,0)).toEqual(pt)
  const [x,z]=at(0,1.5)
  expect(Math.hypot(x-pt[0],z-pt[1])).toBeCloseTo(1.5)
 }
})

test('a stop request keeps the passenger seated until the train actually stops',()=>{
 const j=ride()
 until(j,()=>j.moving)
 j.toggleSeat()
 until(j,()=>j.seat===1)
 j.request()
 expect(j.exit).toBe(true)
 j.update(2,idle)
 expect(j.moving).toBe(true)
 expect(j.seated).toBe(true)
 expect(j.seat).toBe(1)
 until(j,()=>!j.moving)
 expect(j.station).toBe('Waterloo')
 expect(j.seated).toBe(false)
 until(j,()=>j.out)
 expect(j.seat).toBe(0)
})
test('a change of line walks back to the ticket hall and waits for the next choice',()=>{
 const start='Piccadilly Circus'
 const j=new Journey(start,itineraries(start)[0],coords)
 until(j,()=>j.moving)
 j.change()
 expect(j.changing).toBe(false)
 j.request()
 until(j,()=>j.out)
 expect(j.station).toBe('Green Park')
 j.change()
 expect(j.chooseLine).toBe(false)
 until(j,()=>j.chooseLine)
 expect(j.x).toBeGreaterThanOrEqual(26.58)
 expect(j.x).toBeLessThan(26.62)
 expect(j.street).toBe(false)
 const before=j.time
 j.update(5,idle)
 expect(j.time).toBe(before)
 expect(itineraries(j.station)).toHaveLength(3)
 j.leave()
 until(j,()=>j.street)
 expect(j.station).toBe('Green Park')
})

test('the nearest usable seat in each saloon determines both the view and facing direction',()=>{
 for(let car=-2;car<=2;car++)for(const bay of [-4,0,4]){
  const j=ride()
  j.aboard=true;j.x=.23;j.z=car*19+bay*1.41
  j.toggleSeat()
  until(j,()=>j.seat===1,4)
  expect(j.sittingAt).toBe(car*19+bay)
  expect(j.seatSide).toBe(bay===0?-1:1)
  expect(Math.sin(j.yaw)).toBeCloseTo(j.seatSide)
  j.update(.9,{...idle,throttle:.75})
  expect(j.seat).toBe(0)
  expect(j.guided).toBe(false)
 }
})
test('alighters clear the threshold before boarding and stay on the platform',()=>{
 const j=ride(),actors:CrowdMember[]=[]
 until(j,()=>j.phase==='opening')
 const doorwayStyles=new Set<number>()
 for(let i=0;i<540;i++){
  exchange(j,actors)
  for(const p of actors){
   if(p.x>.5&&p.x<1.67){
    expect(j.door).toBeGreaterThan(.97)
    expect(exchangeDoors.some(n=>Math.abs(p.z-n)<.12)).toBe(true)
    doorwayStyles.add(p.style)
   }
   if(j.stopTime>6)expect(p.x<=-.7||p.x>=4.59).toBe(true)
   for(const q of actors)if(p!==q&&p.x<3.1&&q.x<3.1){
    expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(.56)
   }
  }
  j.update(1/60,idle)
 }
 expect(doorwayStyles.size).toBeGreaterThan(9)
 until(j,()=>j.moving)
 exchange(j,actors)
 const riders=actors.filter(p=>p.x<0).map(p=>p.style)
 expect(riders.length).toBeGreaterThan(4)
 until(j,()=>j.station==='Waterloo')
 exchange(j,actors)
 expect(actors.filter(p=>p.x<0).map(p=>p.style)).toEqual(riders)
})
