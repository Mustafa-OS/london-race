import * as T from 'three/webgpu'
import {inside,type Point,type TileWorld} from './tiles'
import {shipClearance} from './moored'
import {pierDistance} from './crossings'
import {riverFleet} from '../render/riverFleet'

const {sin,cos,hypot,abs,PI}=Math
const {clamp,smoothstep,damp}=T.MathUtils

// Midstream survey stations (X, Z, half separation). The extended reaches
// at both ends of the map put the circulation seam beyond the river mist.
// Each direction keeps to starboard. Use two separate Westminster arches,
// then converge into the central opening between the Tower Bridge caissons.
const reaches=[
 [-423,1570,28],[-252,1260,30],[-129,942,30],[-88,537,31],[-57,226,34],
 [-37,65,35.71],[-35,-12,35.71],[-33,-79,35.71],[-25,-260,27],
 [3,-447,27],[68,-600,29],[146,-738,28],[265,-846,28],[436,-945,31],
 [633,-994,32],[832,-1018,31],[1101,-1027,29],[1346,-1034,28],
 [1554,-1037,27],[1725,-1008,28],[1901,-947,26],[2094,-880,25],
 [2268,-855,25],[2389,-845,25],[2595,-814,26],[2809,-762,26],
 [3010,-679,21],[3105,-642,14],[3173.07,-615.04,13],[3260,-581,14],
 [3404,-519,22],[3602,-392,28],[3804,-318,30],[4034,-237,28],
 [4271,-226,27],[4450,-267,27],[4650,-439,29],[4888,-661,29]
]
export type ChannelSample={x:number,z:number,fx:number,fz:number,lane:number,limit:number}
function samplePoint():ChannelSample{return {x:0,z:0,fx:0,fz:0,lane:0,limit:0}}

export function fairway(){
 const spline=new T.CatmullRomCurve3(reaches.map(([x,z,lane])=>new T.Vector3(x,lane,z)))
 const nodes=spline.getPoints(1500)
 const cum=[0]
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i]
  cum.push(cum[i-1]+hypot(b.x-a.x,b.z-a.z))
 }
 const length=cum[cum.length-1],count=Math.ceil(length/4)
 // Even spacing allows a pair of reads per sample including curved wakes.
 const points:ChannelSample[]=[]
 for(let i=0,j=1;i<=count;i++){
  const d=length*i/count
  while(j<nodes.length-1&&cum[j]<d)j++
  const {x,z,y:lane}=nodes[j-1].clone().lerp(nodes[j],(d-cum[j-1])/(cum[j]-cum[j-1]))
  const nearWest=x<200?smoothstep(abs(z+12),35,116):1
  const limit=Math.min(3+13*nearWest,lane-7)
  points.push({x,z,fx:0,fz:0,lane,limit})
 }
 for(let i=0;i<=count;i++){
  const a=points[Math.max(0,i-2)],b=points[Math.min(count,i+2)]
  const ds=hypot(b.x-a.x,b.z-a.z)
  points[i].fx=(b.x-a.x)/ds;points[i].fz=(b.z-a.z)/ds
 }
 // Limit avoidance manoeuvres near bridge piers. Begin tapering well
 // before reaching a caisson so that ferries hold a smooth heading.
 for(const p of points){
  for(const sign of [-1,1]){
   const x=p.x-p.fz*p.lane*sign,z=p.z+p.fx*p.lane*sign
   const distance=Math.min(pierDistance(x,z),shipClearance(x,z))
   p.limit=Math.min(p.limit,Math.max(0,(distance-4.6)*.46))
  }
 }
 function sample(d:number,dir:number,shift=0,out=samplePoint()){
  const t=clamp(d*count/length,0,count)
  const i=Math.min(count-1,Math.floor(t)),a=points[i],b=points[i+1],f=t-i
  const fx=out.fx=dir*(a.fx+f*(b.fx-a.fx))
  const fz=out.fz=dir*(a.fz+f*(b.fz-a.fz))
  const limit=out.limit=a.limit+f*(b.limit-a.limit)
  const lane=out.lane=a.lane+f*(b.lane-a.lane)
  const across=lane+clamp(shift,-limit,limit)
  out.x=a.x+f*(b.x-a.x)-fz*across
  out.z=a.z+f*(b.z-a.z)+fx*across
  return out
 }
 return {length,sample}
}
export type Channel=ReturnType<typeof fairway>
const wrap=(d:number,len:number)=>d-len*Math.floor(d/len)
const service=[0,1,2,0,1,0,2,1,0,2,1,0,1,2]

// The timetable has bounded variation in speed. If a launch holds up a
// service, the delay is recovered gradually once the fairway clears.
export function passages(path:Channel){
 const n=service.length,spacing=path.length/n
 const west=(()=>{
  let d=0
  while(d<path.length&&path.sample(d,1).z>-12)d+=2
  return d
 })()
 const boats=Array.from({length:2*n},(_,i)=>{
  const dir=i<n?1:-1,kind=service[(i+(dir<0?1:0))%n]
  const base=dir>0?west+125:path.length-west+93
  const p=samplePoint(),phase=kind===0?0:kind===1?PI/2:PI
  return {dir,kind,origin:base+i%n*spacing,phase,p,d:0,speed:6.25+1.972*cos(phase),shift:0,turn:0,
   delay:0,yaw:0,hold:0,side:0,progress:0}
 })
 const ahead=samplePoint(),behind=samplePoint()
 function update(player:T.Vector3,velocity:T.Vector3,dt:number,seconds:number,water:number){
  const moving=dt>0&&abs(player.y-water)<2.6
  const step=clamp(dt,0,.1)
  for(const b of boats){
   const t=seconds*.029+b.phase
   const scheduled=b.origin+6.25*seconds+68*(sin(t)-sin(b.phase))
   b.progress=wrap(scheduled-b.delay,path.length)
   b.d=b.dir===1?b.progress:path.length-b.progress
   path.sample(b.d,b.dir,0,b.p)
  }
  for(let i=0;i<boats.length;i++){
   const b=boats[i],p=b.p
   const lead=boats[i%n===n-1?i-n+1:i+1]
   const gap=wrap(lead.progress-b.progress,path.length)
   const cruise=6.25+1.972*cos(seconds*.029+b.phase)
   let speed=Math.min(cruise+Math.min(1,b.delay*.15),Math.max(0,(gap-43)*.45))
   const dx=player.x-p.x,dz=player.z-p.z
   const along=dx*p.fx+dz*p.fz,cross=dz*p.fx-dx*p.fz
   b.hold=Math.max(0,b.hold-step)
   if(moving&&along>-122&&along<165&&abs(cross)<128){
    const closing=speed-velocity.x*p.fx-velocity.z*p.fz
    const lateral=velocity.z*p.fx-velocity.x*p.fz
    const eta=clamp((along*closing-cross*lateral)/(closing*closing+lateral*lateral+.01),0,5)
    const left=along-closing*eta,beam=cross+lateral*eta
    // Slow down early enough for a crossing launch to pass ahead.
    const crossing=abs(lateral)>6?(b.shift-cross)/lateral:Infinity
    if(crossing>-.43&&crossing<5&&abs(along-crossing*closing)<26){
     const space=along+crossing*(speed-closing)-23
     if(along>0)speed=Math.min(speed,Math.max(0,space/(crossing+.52)))
    }else if(abs(left)<22&&abs(beam)<17){
     if(!b.hold)b.side=beam>=0?-1:1
     b.hold=1.6
     // Wait when a bridge arch leaves too little passing room.
     if(abs(beam-b.shift)<9&&along>0){
      speed=Math.min(speed,Math.max(0,(along-20)*.43))
     }
    }
   }
   const target=b.hold?b.side*Math.min(15,p.limit):0
   const change=clamp((target-b.shift)*1.23,-3.6,3.6)*step
   b.shift=clamp(b.shift+change,-p.limit,p.limit)
   b.turn=damp(b.turn,step?change/step:0,4,step)
   if(step)speed=clamp(speed,b.speed-4.5*step,b.speed+1.18*step)
   b.delay=Math.max(0,b.delay+(cruise-speed)*step)
   b.speed=speed
   path.sample(b.d,b.dir,b.shift,p)
   path.sample(b.d+b.dir*7,b.dir,b.shift,ahead)
   path.sample(b.d-b.dir*7,b.dir,b.shift,behind)
   const yaw=Math.atan2(behind.x-ahead.x,behind.z-ahead.z)
   b.yaw=yaw-clamp(b.turn/(speed+4),-.235,.235)
  }
  return boats
 }
 return update
}
export type Passage=ReturnType<ReturnType<typeof passages>>[number]

// Open reaches between bridge decks and stays. The low swoops stay over
// the water. In parks use a smaller, higher circuit clear of tree crowns.
const roosts=[
 [-77,304,66],[-17,113,45],[-34,-148,43],[-26,-330,59],[3,-468,46],
 [142,-723,48],[475,-934,59],[662,-1005,57],[956,-1012,65],[1377,-1041,65],
 [1716,-1012,47],[2159,-888,48],[2515,-799,55],[2754,-781,59],[2985,-681,47],[3368,-554,60]
]
export type Flight={x:number,z:number,base:number,radius:number,park:boolean,seed:number,count:number}
function flights(w:TileWorld){
 const sites:Flight[]=roosts.map(([x,z,radius],i)=>
  ({x,z,radius,base:w.index.water,park:false,seed:i*2.81,count:i%4===0?3:2}))
 function clearing(green:Point[]){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(const [x,z] of green){
   left=Math.min(x,left);right=Math.max(x,right)
   top=Math.min(z,top);bottom=Math.max(z,bottom)
  }
  if(right-left<86||bottom-top<86)return
  const nx=Math.ceil((right-left)/225),nz=Math.ceil((bottom-top)/225)
  for(let u=0;u<nx;u++)for(let v=0;v<nz;v++){
   const x=left+(right-left)*(u+.5)/nx,z=top+(bottom-top)*(v+.5)/nz
   if(!inside(x,z,w.places.bounds)||!inside(x,z,green))continue
   if(sites.some(site=>hypot(x-site.x,z-site.z)<155))continue
   const radius=Math.min(51,(right-left)/nx*.33,(bottom-top)/nz*.33)
   if(!inside(x+radius,z,green)||!inside(x-radius,z,green)||!inside(x,z+radius,green)||!inside(x,z-radius,green))continue
   sites.push({x,z,radius,base:NaN,park:true,seed:sites.length*1.76,count:2+sites.length%2})
  }
 }
 for(const green of w.places.parks)clearing(green)
 return sites
}

export function riverLife(scene:T.Scene,w:TileWorld){
 let load:Promise<void>|undefined
 let step:((position:T.Vector3,velocity:T.Vector3,dt:number,seconds:number)=>void)|undefined
 async function prepare(){
  const path=fairway(),update=passages(path),sites=flights(w)
  const draw=await riverFleet(scene,path,w.index.water)
  step=(position,velocity,dt,seconds)=>{
   for(const site of sites)if(site.park&&isNaN(site.base)&&abs(position.x-site.x)<320&&abs(position.z-site.z)<320&&w.readyAt(site)){
    site.base=w.heightAt(site.x,site.z)
   }
   draw(position,seconds,update(position,velocity,dt,seconds,w.index.water),sites)
  }
 }
 return {
  ready:()=>load??=prepare(),
  update(position:T.Vector3,velocity:T.Vector3,dt:number,seconds:number){step?.(position,velocity,dt,seconds)}
 }
}
