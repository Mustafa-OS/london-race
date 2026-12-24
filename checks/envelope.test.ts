import {test,expect} from 'vitest'
import {planner,restrictions} from '../src/world/lanes'
import {lane as L} from '../src/world/laneGraph'
test('cached traffic plans exactly preserve signal decisions and braking speeds',()=>{
 const p=new Float32Array(257*L.stride),closure=new Uint8Array(257)
 for(let i=1;i<257;i++){
  const j=i*L.stride
  p[j+L.length]=.462+(i*59%23)*.205
  p[j+L.next]=i===256?0:j+L.stride
  p[j+L.dx]=Math.cos(Math.floor(i/8)*.86)
  p[j+L.dz]=Math.sin(Math.floor(i/8)*.86)
  p[j+L.cap]=i%31?13.4:3.1
  p[j+L.rank]=i%5?3:1
  p[j+L.offset]=i%11?-1:i%40
  p[j+L.stop]=1.62
  if(i%51===0)closure[i]=1
 }
 const plan=planner(p)
 let peak=0
 for(const mode of ['taxi','van','bus','bike','sport'] as const){
  const a={at:0,mode,speed:0,along:0}
  for(let i=1;i<=256;i++)for(const closed of [closure,undefined]){
   a.at=i*L.stride
   for(let n=0;n<7;n++){
    const t=(i+n)*7.036
    a.along=n*p[a.at+L.length]/7
    a.speed=2.157*n
    const x=restrictions(p,a.at,a.along,t,mode,a.speed,closed),y=plan(a,t,closed)
    if(x.red!==y.red)peak=Math.max(peak,Math.abs(x.red-y.red))
    peak=Math.max(peak,Math.abs(x.limit-y.limit),Math.abs(x.decel-y.decel))
   }
  }
 }
 expect(peak).toBeLessThan(1e-9)
})
