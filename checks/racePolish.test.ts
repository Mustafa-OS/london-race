import {expect,test} from 'vitest'
import {grid,stageGrid} from '../src/game/pack'
import {gridReveal} from '../src/move/chaseCamera'
import {compose} from '../src/ui/podium'
import {garage} from '../src/game/garage'
import {grade,regrade,northRail} from '../src/world/grade'
import {unpack} from '../src/world/readTile'
import {underfoot} from '../src/world/pavement'
import {readFileSync} from 'node:fs'
import {TileWorld} from '../src/world/tiles'
import {sectors,deltaLabel} from '../src/game/splits'
import {verge} from '../src/world/verge'
import {survey} from '../src/game/rounds'
import {signsFor} from '../src/render/bends'
import {steering} from '../src/move/pedals'

test('the start camera is stationary by the time the player can accelerate',()=>{
 expect(gridReveal(undefined)).toBe(0)
 expect(gridReveal(-3)).toBe(1)
 for(let i=-180;i<=0;i++){
  const step=gridReveal(i/60)-gridReveal((i+1)/60)
  expect(step).toBeGreaterThanOrEqual(0)
  expect(step).toBeLessThan(.013)
 }
 expect(gridReveal(-.35)).toBe(0)
 expect(gridReveal(0)).toBe(0)
})

test('the countdown fits all seven rivals on constrained and wide starts',()=>{
 const s=survey([[0,0],[0,-170]])
 for(const width of [.5,1.2,1.8]){
  const pack=grid(s,'Expert')
  stageGrid(s,pack,x=>Math.abs(x)<=width)
  expect(pack.length).toBe(7)
  for(const a of pack){
   expect(Math.abs(a.x)).toBeLessThanOrEqual(width)
   for(const b of pack){
    if(a===b)continue
    expect(Math.abs(a.x-b.x)>=2.29||Math.abs(a.z-b.z)>=5.26).toBe(true)
   }
  }
 }
})

test('the replacement parapet supersedes the old fence only on the deck',()=>{
 const quay:['railing',number,number,number,number,number]=['railing',3255.5,8.034,-841.25,-1.67,2.53]
 const p=northRail([quay,['railing',3239.66,10.223,-829.6,1.4676,2.537,.189],
  ['railing',3251.05,9.284,-836.38,-1.67,2.523,-.019]])
 expect(p).toHaveLength(2)
 expect(p[0]).toBe(quay)
 expect(p[1][2]).toBeCloseTo(10.265,2)
 expect(p[1][6]).toBeGreaterThan(.04)
})

test('all finish camera angles fit all four corners of each car beside the results',()=>{
 for(const car of garage)for(const yaw of [.692,-.692,.384,-.384,2.61,-2.61,0,Math.PI]){
  for(const aspect of [4/3,16/9,21/9]){
   const {half,offset}=compose(car.w,car.l,yaw,7.77,aspect)
   const c=Math.cos(yaw),s=Math.sin(yaw)
   for(const u of [-car.w,car.w])for(const v of [-car.l,car.l]){
    const projected=((u*c-v*s)/(7.77-u*s-v*c)-offset)/half
    const screen=(1+projected)/2
    expect(screen).toBeGreaterThan(.411)
    expect(screen).toBeLessThan(.964)
   }
  }
 }
})
test('sector comparisons measure each part independently across a retraced circuit',()=>{
 const times=sectors(10,2,[5,6,10,16,19,25])
 const events=[4,6,11,17,21,26]
 for(const [i,gate] of [2,3,5,7,8,10].entries()){
  const current=times.cross(gate,events[i])!
  expect(current.index).toBe(i)
  expect(current.delta).toBe([-1,1,1,0,1,-1][i])
  expect(times.cross(gate,events[i])).toBeUndefined()
 }
 expect(times.parts()).toEqual([4,2,5,6,4,5])
 expect(sectors(5,1).cross(2,6)?.delta).toBeUndefined()
 expect(sectors(5,1,[2,2,4]).cross(2,4)?.delta).toBeUndefined()
 expect(deltaLabel(-.0001)).toBe('Even')
})
test('spectator and parking exclusions include corners, long segments and the finish',()=>{
 const margin=verge([[-34,-102],[-34,28],[15,28],[15,28]])
 expect(margin(-30,0)).toBe(16)
 expect(margin(-37,32)).toBe(25)
 expect(margin(-13,25)).toBe(9)
 expect(margin(18,32)).toBe(25)
 expect(margin(45,-16)).toBe(Infinity)
})
test('surveyed race lines leave Waterloo, Tower Bridge and Piccadilly without steps',()=>{
 const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'))
 for(const id of ['1_-3','2_-3','12_-4','13_-4','-8_-1','-8_-2'])w.loaded.set(id,json('/tiles/'+id+'/collision.bin'))
 const cache=new Map<string,ReturnType<typeof unpack>>()
 for(const [x,z,u,v,ref] of [[486.66,-544.28,.526,.85,8.6],[3245.3,-835.9,-.187,.982,10],[-1979.7,-249.9,.79,-.61,16]]){
  let last=NaN
  for(let k=-12;k<=(x<0?96:16);k++){
   const a=x+u*k/2,b=z+v*k/2
   const level=w.surface(a,b,ref,true).y
   if(Number.isFinite(last))expect(Math.abs(level-last)).toBeLessThan(.114)
   last=level
   if(x>3200&&k>0)continue // The authored approach covers the lower road here.
   const i=Math.floor(a/250),j=Math.floor(b/250),id=i+'_'+j
   if(!cache.has(id)){
    const part=unpack(Uint8Array.from(readFileSync('public/tiles/'+id+'/near.glb')).buffer,'near')
    regrade(i,j,part.positions,part.colors)
    cache.set(id,part)
   }
   const hit=underfoot(cache.get(id)!.floor!,a-i*250,b-j*250,level)!
   expect(Math.abs(hit.y-level)).toBeLessThan(.19)
  }
 }
 expect(grade(-1964.11,-249.88,10.37)).toBe(10.37)
})
test('Westminster Bridge east exit meets both running lanes without a step',async()=>{
 const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 w.update({x:185,z:-10},{x:0,z:0});await w.settled()
 for(const z of [-14.65,-6]){
  let y=w.heightAt(174,z)
  for(let i=1;i<=75;i++){
   const x=174+i*.25,next=w.heightAt(x,z)
   expect(Math.abs(y-next)).toBeLessThan(.1)
   y=next
  }
 }
})
test('outside markers face approaching traffic and point into each bend',()=>{
 for(const side of [-1,1]){
  const s=survey([[0,0],[0,-58],[side*75,-58]])
  const signs=signsFor(s)
  expect(signs).toHaveLength(1)
  const sign=signs[0]
  expect(sign.side).toBe(side)
  expect(Math.cos(sign.angle)).toBeGreaterThan(.75)
  for(const marker of sign.candidates){
   expect(marker.x*side).toBeLessThan(-3)
   expect(marker.z).toBeLessThan(-58)
  }
 }
 expect(signsFor(survey([[0,0],[100,0],[140,10]]))).toHaveLength(0)
})
test('separate fingers can steer and boost, slide, brake, release and pause without stuck input',()=>{
 const held=steering()
 const base=()=>({throttle:0,steer:0,brake:0,handbrake:false,boost:false})
 held.press(3,'left');held.press(1,'boost')
 expect(held.read(base())).toMatchObject({steer:-1,boost:true,throttle:1})
 held.press(3,'right');held.press(4,'drift')
 expect(held.read(base())).toMatchObject({steer:1,boost:true,handbrake:true})
 held.press(1,'brake');held.release(4)
 expect(held.read(base())).toEqual({...base(),steer:1,brake:1})
 held.clear()
 expect(held.read(base())).toEqual(base())
})
