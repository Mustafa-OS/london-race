import type {Margin} from './verge'
import * as T from 'three/webgpu'
import {walkCycle} from '../render/pedestrianStride'
import {crowd,luggage,rigOf,type CrowdMember} from '../render/crowd'
import {approach} from './ramps'
import {bridge,deck,towerCoords,type TileWorld} from './tiles'
import {crossings as spans} from './crossings'
import {clearance} from './clearance'
import {signalPhase} from './fittings'
import {atRoads} from './proximity'
import type {Blocked} from '../move/onFoot'
import type {Mode} from '../move/options'
import type {TrafficBody} from './lanes'
import type {Sample} from './pavement'

const {sin,cos,abs,atan2,min,max,hypot,PI}=Math
const {clamp,damp}=T.MathUtils
const capacity=88,reach=101
const sq=(x:number,z:number)=>x*x+z*z
const axis=(x:number)=>-11.8+.019*(x+35)
const angle=(x:number)=>atan2(sin(x),cos(x))
function hash(seed:number){
 seed=Math.imul(seed^(seed>>>16),0x7feb352d)
 seed=Math.imul(seed^(seed>>>15),0x846ca68b)
 return ((seed^(seed>>>16))>>>0)/4294967296
}
function identity(x:number,z:number){
 return Math.imul(Math.round(10*x),15485863)^Math.imul(Math.round(10*z),982451653)
}
type Crossing={
 x:number,z:number,dx:number,dz:number,length:number,offset:number,start:number
}
type Member=CrowdMember&{
 id:number,course:number,steer:number,walk:number,rest:number,leg:number,side:number,
 crossing:boolean,route?:Crossing,escape:number,nextCross:number,
 checked:number,heading:number,planar:boolean,refresh:number
}
type Candidate={x:number,z:number,yaw:number,id:number,priority:number,route?:Crossing}
type Volume={x:number,y:number,z:number,c:number,s:number,half:number,length:number,approach:number}
const sizes:Record<Mode|'bus'|'van',[number,number]>={
 hatch:[1.03,2.16],sport:[1.1,2.3],electric:[1.11,2.4],taxi:[1.1,2.46],
 bike:[.41,1.04],boat:[1.21,3.42],bus:[1.3,6],van:[1.08,2.78]
}

function ground(w:TileWorld,x:number,z:number,crossing=false):Sample|undefined{
 if(bridge(x,z)){
  const offset=abs(z-axis(x))
  if(offset<(crossing?7.48:9.86)||offset>11.88)return
  const pavement=offset>9.47
  return {y:deck(x)+(pavement?.24:0),finish:pavement?14:11,slopeX:-.000228*(x+40),slopeZ:0}
 }
 // The approach slabs run above the riverbank mesh. Keep people on
 // the coping level instead of the lower quay directly underneath.
 if(x>=-183&&x<=190.4&&abs(z-axis(x))<=12.39&&w.readyAt({x,z})){
  const edge=abs(z-axis(x))
  if(edge<9.64||edge>11.68)return
  const slopeX=x< -160?.4784/23:-2.5434/100.4
  return {y:(x< -160?8.9484+slopeX*(x+160):8.6634+slopeX*(x-90))+.14,finish:14,slopeX,slopeZ:0}
 }
 if(x>3080&&x<3280&&z> -851&&z< -439){
  const {u,s}=towerCoords(x,z)
  const local=u-(s< -163?(s+163)*12.72/69:0)
  if(s>=-232&&s<=174&&abs(local)<8.66){
   if(abs(local)<6.16||abs(local)>7.98)return
   const y=approach(x,z,u,s)??w.surface(x,z).y
   const slope=s< -163?1.2369/69:s>158?-.3574/16:s<0?.0137:s<=46?-.0137:-.0252
   return {y:y+.14,finish:14,slopeX:-.36356*slope,slopeZ:.93156*slope}
  }
 }
 const p=w.contact(x,z)
 if(!p||abs(p.slopeX)>.42||abs(p.slopeZ)>.42)return
 if(p.finish===14)return p
 if(p.finish===13&&!crossing){
  // Raised tables and the stone apron share a material slot. Do not
  // wander into live lanes at intersections with continuous paving.
  const tile=w.loaded.get(Math.floor(x/250)+'_'+Math.floor(z/250))
  if(tile)for(const r of atRoads(x,z,tile.roads)){
   if(r[5]!==0)continue
   const dx=r[2]-r[0],dz=r[3]-r[1]
   const t=clamp(((x-r[0])*dx+(z-r[1])*dz)/(sq(dx,dz)||1),0,1)
   if(sq(x-r[0]-t*dx,z-r[1]-t*dz)<(r[4]+.36)**2)return
  }
  return p
 }
 if(crossing&&p.finish!==16)return p
}

function place(a:Member,x:number,z:number,sample:Sample){
 a.x=x;a.y=sample.y;a.z=z
 a.slopeX=sample.slopeX;a.slopeZ=sample.slopeZ
}

// A signal can have two heads sharing the same surveyed centre. Search
// perpendicular to that road for a pair of accessible pavement landings.
function crossing(w:TileWorld,blocked:Blocked,row:number[],id:number){
 const [u,v,yaw,offset]=row
 const sign=hash(id)<.5?-1:1,dx=sign*cos(yaw),dz=-sign*sin(yaw)
 for(const shift of [1.22,-1.22,2.31,-2.31,.08]){
  const x=u-dz*shift,z=v+dx*shift
  const centre=ground(w,x,z,true)
  if(!centre)continue
  const landing=(way:number)=>{
   let y=centre.y
   for(let i=1;i<=35;i++){
    const d=way*i*.38,a=x+d*dx,b=z+d*dz
    const p=ground(w,a,b,true)
    if(!p||abs(p.y-y)>.28||blocked(a,p.y,b,.41,1.86))break
    y=p.y
    if(i<6||p.finish!==14)continue
    const end=d+.65*way
    const s=ground(w,x+dx*end,z+dz*end)
    if(s&&abs(s.y-y)<.18&&!blocked(x+dx*end,s.y,z+dz*end,.46,1.86))return end
   }
  }
  const a=landing(-1)
  if(a===undefined)continue
  const b=landing(1)
  if(b===undefined||b-a>23)continue
  const start=18.1+min(9,18-(b-a)/1.55)*hash(id+1)
  return {x:x+a*dx,z:z+a*dz,dx,dz,length:b-a,offset,start}
 }
}

function candidates(w:TileWorld,blocked:Blocked,px:number,pz:number,inner:number,landings:Map<number,Crossing|null>){
 const list:Candidate[]=[]
 const offer=(x:number,z:number,yaw:number,id:number,route?:Crossing)=>{
  const d=sq(x-px,z-pz)
  if(d>reach*reach||d<inner*inner)return
  const priority=route?d*.14:d*(.55+hash(id+3))
  list.push({x,z,yaw,id,priority,route})
 }
 const seen:number[][]=[]
 for(const row of w.places.signals??[]){
  const [x,z]=row
  if(abs(x-px)>reach||abs(z-pz)>reach||sq(x-px,z-pz)<inner*inner||bridge(x,z))continue
  if(seen.some(r=>sq(x-r[0],z-r[1])<7*7))continue
  seen.push(row)
  const id=identity(x,z)
  if(!landings.has(id)){
   if(!w.contact(x,z))continue
   landings.set(id,crossing(w,blocked,row,id)??null)
  }
  const c=landings.get(id)
  if(c)offer(c.x,c.z,atan2(c.dx,c.dz),id,c)
 }
 // Walk each actual pavement strip on the Thames, including both of
 // the Jubilee paths either side of the railway. Alternate passing sides.
 for(const c of spans){
  const start=c.along(px,pz)
  if(start< -reach||start>c.length+reach||abs(c.across(px,pz))>reach+c.w)continue
  const from=c.carriage||21.95
  for(let i=Math.max(0,Math.floor((start-reach)/12));i*12<min(c.length,start+reach);i++){
   for(const side of [-1,1])for(const direction of [-1,1]){
    const id=identity(c.x+i*3+direction,c.z+side*3)
    const s=i*12+1.1+9.8*hash(id)
    if(s>=c.length-1)continue
    const r=side*((from+c.w)*.5+.17*(hash(id+1)-.5))+direction*min(.71,(c.w-from)*.156)
    const x=c.x+c.dx*s-c.dz*r,z=c.z+c.dz*s+c.dx*r
    offer(x,z,atan2(direction*c.dx,direction*c.dz),id)
   }
  }
 }
 // On the bespoke bridge the two footways are part of the landmark,
 // independent of the terrain tiles. Keep both directions on each side.
 if(abs(pz+12)<reach+17&&abs(px+35)<reach+130){
  for(const side of [-1,1])for(const lane of [-1,1]){
   for(let i=0;i<29;i++){
    const id=identity(i+1,side*12+lane)
    const x=-158+8.5*i+6.8*hash(id)
    const z=axis(x)+side*(10.59+lane*.447+.27*(hash(id+4)-.5))
    offer(x,z,atan2(lane*side,.019*lane*side),id)
   }
  }
 }
 for(let i=Math.floor((px-reach)/250);i<=Math.floor((px+reach)/250);i++){
  for(let j=Math.floor((pz-reach)/250);j<=Math.floor((pz+reach)/250);j++){
   const tile=w.loaded.get(i+'_'+j)
   if(!tile||!w.pavement(i,j))continue
   for(const [a,b,u,v,r,k] of tile.roads){
    if(k!==0&&k!==2||abs(a-px)>reach+16||abs(b-pz)>reach+16)continue
    const length=hypot(u-a,v-b)
    if(length<.4)continue
    const dx=(u-a)/length,dz=(v-b)/length
    const n=Math.ceil(length/8)
    for(let l=0;l<n;l++){
     const id=identity(a+dx*l*8,b+dz*l*8)
     for(let side=-1;side<=1;side+=2){
      if(k===2&&side===1&&r<2.2)continue
      const seed=id^(side<0?0x2b4e:0x7585)
      const along=(l+.14+.72*hash(seed+1))*length/n
      const across=k===2?(r>=2.2?side*(.5+.77*hash(seed+2)):(hash(seed+2)-.5)*min(1.46,r)):side*(r+.84+1.18*hash(seed+2))
      const x=a+along*dx-across*dz,z=b+along*dz+across*dx
      if(bridge(x,z)||Math.floor(x/250)!==i||Math.floor(z/250)!==j)continue
      offer(x,z,atan2(dx,dz)+(hash(seed+5)>.5?PI:0),seed)
     }
    }
   }
  }
 }
 return list.sort((a,b)=>a.priority-b.priority)
}

export function pedestrianFlow(w:TileWorld,blocked?:Blocked){
 const empty:never[]=[]
 const obstruct=blocked??clearance(w,()=>empty).blocked
 const agents:Member[]=[]
 let closed:Margin|undefined
 let crossings:Crossing[]=[]
 const landings=new Map<number,Crossing|null>()
 const traffic:Volume[]=[]
 let px=Infinity,pz=Infinity,terrain=-1,count=0
 let awaitingGround=false
 let speed=0,ux=0,uz=0,vx=0,vz=0,py=0,half=0,length=0,cosine=1,sine=0
 let time=0
 function proximity(screen:T.Vector3,velocity:T.Vector3,cars:readonly TrafficBody[],mode?:Mode,yaw?:number){
  ux=screen.x;uz=screen.z;py=screen.y
  vx=velocity.x;vz=velocity.z
  speed=hypot(vx,vz)
  const kind=mode??(yaw===undefined&&speed>9?'taxi':undefined)
  const heading=yaw??atan2(vx,vz)
  cosine=cos(heading);sine=sin(heading)
  half=(kind?sizes[kind][0]:.33)+.48
  length=(kind?sizes[kind][1]:.33)+.56
  count=0
  for(const c of cars){
   if(abs(c.x-ux)>reach+32||abs(c.z-uz)>reach+32)continue
   const t=traffic[count]??(traffic[count]={x:0,y:0,z:0,c:1,s:0,half:0,length:0,approach:0})
   t.x=c.x;t.z=c.z;t.y=c.y
   t.c=cos(c.angle);t.s=sin(c.angle)
   t.half=sizes[c.mode][0]+.49;t.length=sizes[c.mode][1]+.59
   t.approach=min(10,max(0,c.speed*.68))
   count++
  }
 }
 function nearCar(x:number,y:number,z:number,approach=false,margin=0){
  for(let i=0;i<count;i++){
   const t=traffic[i]
   const dx=x-t.x,dz=z-t.z
   if(abs(dx)>18||abs(dz)>18||abs(y-t.y)>2.4)continue
   if(abs(dx*t.c-dz*t.s)>t.half+margin)continue
   const along=dx*t.s+dz*t.c
   if(along<=t.length+margin&&along>=-t.length-margin-(approach?t.approach:0))return t
  }
 }
 function risk(x:number,y:number,z:number,horizon:number,margin=0){
  if(abs(y-py)>2.35)return false
  let dx=x-ux,dz=z-uz
  if(horizon&&speed>.1){
   const t=clamp((dx*vx+dz*vz)/(speed*speed),0,horizon)
   dx-=t*vx;dz-=t*vz
  }
  return abs(dx*cosine-dz*sine)<half+margin&&abs(dx*sine+dz*cosine)<length+margin
 }
 function occupied(x:number,z:number,r:number,self?:Member){
  for(const a of agents){
   if(a!==self&&abs(x-a.x)<r&&sq(x-a.x,z-a.z)<r*r)return true
  }
  return false
 }
 // Choose clothes just once, on joining the pavement. Favour a silhouette
 // missing from the immediate group. Hard hats and crests are distinctive
 // at street scale, even where two models have different proportions.
 const nearest=new Float32Array(10)
 function streetStyle(id:number,x:number,z:number){
  nearest.fill(60*60)
  for(const other of agents){
   const d=sq(x-other.x,z-other.z)
   if(d>=60*60)continue
   const rig=rigOf(other.style)
   nearest[rig]=min(d,nearest[rig])
   if(rig>=6)nearest[rig^1]=min(d,nearest[rig^1])
  }
  const start=Math.floor(hash(id+6)*6)
  let slot=start,distance=-1
  for(let i=0;i<6;i++){
   const option=(start+i)%6,rig=rigOf(option)
   // The two bob haircuts use the same mesh above the collar.
   const hair=rig===0||rig===4?nearest[4-rig]*2:Infinity
   const clearance=min(nearest[rig],hair)
   if(clearance>distance){slot=option;distance=clearance}
   if(distance>=16*16)break
  }
  const special=12+Math.floor(hash(id+47)*4)
  if(hash(id+45)<.05&&nearest[rigOf(special)]>=45*45)slot=special
  const style=24*Math.floor(hash(id+39)*2730)+slot
  const bag=luggage(style)
  const carrying=bag!==undefined&&(style&256)!==0&&!agents.some(other=>
   other.carrying&&sq(x-other.x,z-other.z)<12*12&&luggage(other.style)===bag)
  return {style,carrying}
 }
 function populate(initial:boolean){
  // Release the farthest members for nearer footways as the player
  // advances. Never repopulate immediately beside a moving player.
  const distance=(a:{x:number,z:number})=>sq(a.x-ux,a.z-uz)
  const far=agents.filter(a=>distance(a)>73**2).sort((a,b)=>distance(a)-distance(b))
  px=ux;pz=uz
  if(!initial&&agents.length>=capacity&&!far.length)return
  if(initial||landings.size>136)landings.clear()
  const list=candidates(w,obstruct,ux,uz,initial?0:39,landings)
  crossings=initial?[]:crossings.filter(c=>distance(c)<39**2)
  for(const c of list)if(!closed&&c.route)crossings.push(c.route)
  for(const seed of list){
   if(agents.length>=capacity){
    if(!far.length)break
    if(distance(seed)+1800>distance(far[far.length-1]))continue
   }
   const {id,yaw,route}=seed
   if(closed&&(route||closed(seed.x,seed.z)<4.55**2))continue
   if(agents.some(a=>a.id===id))continue
   let {x,z}=seed
   const walk=route?1.55+hash(id+12)*.31:1.09+.63*hash(id+12)
   let crossing=false
   if(route){
    const t=(time+route.offset)%40
    const d=(t-route.start)*walk
    if(d>0&&d<route.length){
     x+=route.dx*d;z+=route.dz*d;crossing=true
    }
   }
   if(occupied(x,z,route?1.35:3.48))continue
   const p=ground(w,x,z,crossing)
   if(!p||obstruct(x,p.y,z,.435,1.89)||nearCar(x,p.y,z,true)||risk(x,p.y,z,1,.43))continue
   const rest=!route&&hash(id+7)<.14?2.4+8*hash(id+32):0
   const a:Member={
    id,x,z,y:p.y,scale:.876+hash(id+9)*.145,...streetStyle(id,x,z),
    phase:hash(id+13),walk,pace:rest||route&&!crossing?0:walk,rest,leg:8+hash(id+28)*26,
    course:yaw,yaw,steer:0,side:0,crossing,route,escape:0,nextCross:0,
    checked:0,heading:yaw,planar:false,refresh:time+hash(id+19)*.42
   }
   place(a,x,z,p)
   if(agents.length>=capacity)agents.splice(agents.indexOf(far.pop()!),1)
   agents.push(a)
  }
 }

 function free(a:Member,x:number,z:number,busy=false,radius=.392){
  if(closed&&closed(x,z)<4.37**2||occupied(x,z,.735,a))return
  const p=ground(w,x,z,a.crossing)
  if(!p||abs(a.y-p.y)>.27||nearCar(x,p.y,z,busy)||obstruct(x,p.y,z,radius,1.89))return
  return p
 }
 function gait(a:Member,dt:number,yaw:number,speed:number){
  a.phase=(a.phase+dt*speed/((speed>2?2.5:walkCycle)*a.scale))%1
  a.pace=damp(a.pace,speed,15,dt)
  a.yaw+=angle(yaw-a.yaw)*(1-Math.exp(-dt*(speed>2?19:10)))
 }
 function walk(a:Member,dt:number,yaw:number,speed:number){
  const d=dt*speed,dx=sin(yaw),dz=cos(yaw)
  const x=a.x+d*dx,z=a.z+d*dz
  const p=free(a,x,z,a.crossing)
  if(!p)return false
  place(a,x,z,p)
  a.checked=0
  gait(a,dt,yaw,speed)
  return true
 }
 function idle(a:Member,dt:number){
  a.pace=damp(a.pace,0,10,dt)
  a.phase=(a.phase+dt*.6)%1
 }
 function onBridge(a:Member,dt:number){
  const side=Math.sign(a.z-axis(a.x))
  const along=abs(vx)>speed*.8&&speed>1
  const near=along&&risk(a.x,a.y,a.z,1.45,.46)
  // A car on the narrow footway can fill the space between the railing
  // and kerb. In that case cross the kerb onto the cycle strip, alerting
  // traffic, and step back up as soon as the rear bumper has passed.
  const lateral=side*(a.z-axis(a.x))
  if(near){
   const line=side*(uz+vz*(a.x-ux)/vx-axis(a.x))
   const clear=line+half+.33
   a.escape=clear<11.08?max(10.24,clear):clamp(line-half-.34,7.57,10.7)
  }
  if(!a.escape)return false
  const passed=!near&&!risk(a.x,a.y,a.z,.65,.62)
  if(passed)a.escape=10.28
  const d=a.escape-lateral
  if(passed&&lateral>10.12){
   a.escape=0;a.crossing=false;a.steer=0;a.rest=0
   a.course=atan2(vx,.019*vx)
   return false
  }
  a.crossing=lateral<9.96||a.escape<9.86
  if(abs(d)<.065){idle(a,dt);return true}
  const heading=side*d>0?0:PI
  const pace=min(abs(d)/dt,passed?2.1:3.78)
  for(const turn of [0,.57,-.57,1.19,-1.19]){
   if(walk(a,dt,heading+turn,pace))return true
  }
  idle(a,dt)
  return true
 }
 function dodge(a:Member,dt:number){
  if(!risk(a.x,a.y,a.z,1.15,.5)){a.side=0;return false}
  const dx=a.x-ux,dz=a.z-uz
  // Project the player's path onto its lateral axis. Always choose the
  // same side until clear, including when the vehicle reverses.
  const across=dx*cosine-dz*sine
  const side=a.side||Math.sign(across)||1
  const outward=speed>.7?atan2(side*cosine,-side*sine):atan2(dx,dz)
  const urgency=risk(a.x,a.y,a.z,.43,.14)
  const reach=min(1.25,max(.38,half+.36-abs(across)))
  for(const turn of [0,.61,-.61,1.18,-1.18,PI]){
   const yaw=outward+turn
   const x=a.x+sin(yaw)*reach,z=a.z+cos(yaw)*reach
   if(!free(a,x,z)||risk(x,a.y,z,.19,.03))continue
   if(walk(a,dt,yaw,urgency?4.2:2.45)){
    a.side=turn===PI?-side:side
    return true
   }
  }
  return false
 }
 function pass(a:Member,dt:number,t:Volume){
  const dx=a.x-t.x,dz=a.z-t.z
  const side=dx*t.c-dz*t.s
  const sign=side<0?-1:1
  const outward=atan2(sign*t.c,-sign*t.s)
  const d=abs(side)>t.half?1.83:3.22
  for(const angle of [0,.62,-.62,1.11,-1.11,1.42,-1.42]){
   if(walk(a,dt,outward+angle,d)){
    a.checked=0;a.rest=.29
    return true
   }
  }
  return false
 }
 function join(a:Member){
  a.nextCross=time+.42
  for(const c of crossings){
   const t=(time+c.offset)%40
   if(t<13||t>25)continue
   const x=c.x+c.dx*c.length,z=c.z+c.dz*c.length
   const from=sq(a.x-c.x,a.z-c.z),to=sq(a.x-x,a.z-z)
   if(min(from,to)>1.18**2)continue
   const dx=(from<to?x:c.x)-a.x,dz=(from<to?z:c.z)-a.z,length=hypot(dx,dz)
   if(t+length/1.55>37)continue
   a.route={...c,x:a.x,z:a.z,length,dx:dx/length,dz:dz/length}
   a.rest=0
   return
  }
 }
 function clearRoute(r:Crossing){
  let y=ground(w,r.x,r.z,true)?.y
  for(let d=.31;d<r.length;d+=.31){
   const x=r.x+r.dx*d,z=r.z+r.dz*d
   const p=ground(w,x,z,true)
   if(!p||y===undefined||abs(y-p.y)>.26||obstruct(x,p.y,z,.4,1.89)
     ||nearCar(x,p.y,z,true)||risk(x,p.y,z,.8,.24))return false
   y=p.y
  }
  return true
 }
 function leave(a:Member,r:Crossing){
  a.crossing=false;a.route=undefined
  a.course=atan2(r.dx,r.dz)+(hash(a.id+8)<.5?1:-1)*PI/2
  a.nextCross=time+25
  a.steer=0
 }
 // The stationary clearance grid changes much more slowly than feet.
 // Test a short segment with a larger capsule, and follow the exact plane
 // where both ends have the same normal. Keep moving obstacles live.
 function stride(a:Member,dt:number){
  const d=dt*a.walk
  if(a.checked<d)return false
  const dx=sin(a.heading)*d,dz=cos(a.heading)*d,x=a.x+dx,z=a.z+dz
  if(occupied(x,z,.735,a)||risk(x,a.y,z,.38,.11))return false
  if(a.planar){
   a.x=x;a.z=z;a.y+=dx*a.slopeX!+dz*a.slopeZ!
  }else{
   const p=ground(w,x,z)
   if(!p||abs(p.y-a.y)>.16)return false
   place(a,x,z,p)
  }
  a.checked-=d
  gait(a,dt,a.heading,a.walk)
  return true
 }
 function travel(a:Member,dt:number,car?:Volume){
  const last=a.cheering??0
  a.cheering=0
  if(bridge(a.x,a.z)&&onBridge(a,dt)||dodge(a,dt)){a.checked=0;return}
  if(car&&!a.crossing&&pass(a,dt,car))return
  // Some bystanders pause to watch the field go by. Keep stepping
  // aside for stray cars before entering the spectator stance.
  if(closed&&a.id%3!==0&&closed(a.x,a.z)<14**2&&sq(ux-a.x,uz-a.z)<46**2){
   idle(a,dt);a.checked=0
   if(a.pace<.47&&hash(a.id+51)<.62)a.cheering=last+dt
   a.yaw+=angle(atan2(ux-a.x,uz-a.z)-a.yaw)*(1-Math.exp(-dt*5))
   return
  }
  if(!a.route&&a.nextCross<=time&&crossings.length)join(a)
  const r=a.route
  if(r){
   a.checked=0
   const x=r.x+r.dx*r.length-a.x,z=r.z+r.dz*r.length-a.z
   const t=(time+r.offset)%40
   if(x*r.dx+z*r.dz<.5&&ground(w,a.x,a.z)){
    leave(a,r)
   }else{
    const remaining=hypot(x,z)
    const yaw=atan2(x,z)
    if(!a.crossing){
     a.yaw+=angle(yaw-a.yaw)*(1-Math.exp(-dt*6))
     if(signalPhase(time,r.offset)==='red'&&t>=r.start&&t+remaining/1.55<37.6&&a.nextCross<=time){
      a.nextCross=time+.42
      if(clearRoute(r))a.crossing=true
     }
     if(!a.crossing&&t>32)leave(a,r)
    }
    if(a.crossing){
     const pace=min(2.75,max(1.55,a.walk,remaining/max(.4,37.6-t)))
     for(const turn of [0,.59,-.59,1.12,-1.12,1.52,-1.52]){
      const heading=yaw+turn
      if(!free(a,a.x+sin(heading)*.36,a.z+cos(heading)*.36,true))continue
      if(walk(a,dt,heading,pace))return
     }
     if(ground(w,a.x,a.z))leave(a,r)
    }
    idle(a,dt)
    return
   }
  }
  a.rest=max(0,a.rest-dt)
  if(a.rest>0){idle(a,dt);return}
  a.leg-=dt
  if(stride(a,dt))return
  if(a.leg<=0){
   a.rest=1+hash(a.id+Math.floor(time))*3
   a.leg=13+hash(a.id+Math.floor(time)+2)*32
  }
  const sign=a.steer===0?(a.id&1?-1:1):Math.sign(a.steer)
  const ahead=.72+dt*a.walk
  const step=.24+.055*hash(a.id+24)
  const duration=step/a.walk
  for(const turn of [0,.54,-.54,1.09,-1.09,1.61,-1.61]){
   const steer=turn===0?a.steer*Math.exp(-duration*4):turn*sign
   const yaw=a.course+steer
   const dx=sin(yaw),dz=cos(yaw)
   const x=a.x+dx*ahead,z=a.z+dz*ahead
   if(!free(a,x,z,true)||risk(x,a.y,z,.6,.27))continue
   const p=free(a,a.x+dx*step,a.z+dz*step,true,.431)
   if(!p)continue
   a.checked=step;a.heading=yaw
   a.planar=abs(p.slopeX-a.slopeX!)<.0001&&abs(p.slopeZ-a.slopeZ!)<.0001&&
    abs(a.y+(dx*p.slopeX+dz*p.slopeZ)*step-p.y)<.0002
   if(!stride(a,dt))continue
   // Carry the new heading around a bend but straighten after overtaking.
   const bend=steer*min(.17,duration*.87)
   a.course+=bend;a.steer=steer-bend
   return
  }
  a.steer=0;a.checked=0
  a.course+=PI
  a.rest=.35
  idle(a,dt)
 }

 function rescue(a:Member,car?:Volume){
  const refresh=time>=a.refresh||sq(a.x-ux,a.z-uz)<7**2
  if(refresh)a.refresh=time+.42
  if(!risk(a.x,a.y,a.z,0)&&(!car||!nearCar(a.x,a.y,a.z))&&(!refresh||!obstruct(a.x,a.y,a.z,.37,1.89)))return true
  // Last check for a teleport, an abrupt turn into a queue, or a car
  // just parked on the footway. Find the nearest unoccupied landing.
  const yaw=atan2(a.x-ux,a.z-uz)
  for(let d=.32;d<7.8;d+=.34){
   for(let i=0;i<16;i++){
    const bearing=yaw+i*PI/8
    const x=a.x+sin(bearing)*d,z=a.z+cos(bearing)*d
    if(risk(x,a.y,z,.22,.17))continue
    const p=free(a,x,z,true)
    if(!p)continue
    place(a,x,z,p)
    a.yaw=bearing;a.pace=3.6;a.checked=0
    return true
   }
  }
  return false
 }

 function update(position:T.Vector3,velocity:T.Vector3,dt:number,seconds:number,cars:readonly TrafficBody[]=[],mode?:Mode,yaw?:number){
  time=seconds
  proximity(position,velocity,cars,mode,yaw)
  const moved=hypot(ux-px,uz-pz)
  const changed=terrain!==w.terrainVersion
  terrain=w.terrainVersion
  for(let i=agents.length-1;i>=0;i--){
   const a=agents[i]
   if(sq(a.x-ux,a.z-uz)>113**2||changed&&!ground(w,a.x,a.z,a.crossing)){
    agents.splice(i,1);continue
   }
   const car=nearCar(a.x,a.y,a.z,true,.245)
   if(dt>0)travel(a,min(.1,dt),car)
   if(!rescue(a,car))agents.splice(i,1)
  }
  // After a teleport, a neighbouring tile can arrive first and use up
  // the population threshold. Seed the central pavement when it arrives.
  if(moved>75)awaitingGround=true
  const i=Math.floor(ux/250),j=Math.floor(uz/250)
  const arrived=awaitingGround&&w.loaded.has(i+'_'+j)&&!!w.pavement(i,j)
  if(arrived)awaitingGround=false
  if(moved>=9||arrived||changed&&agents.length<12)populate(moved>75||arrived||dt===0||!agents.length)
 }
 function closeCourse(value?:Margin){
  if(closed===value)return
  closed=value
  crossings=[]
  for(let i=agents.length-1;i>=0;i--)if(agents[i].route||value&&value(agents[i].x,agents[i].z)<4.55**2)agents.splice(i,1)
  px=Infinity
 }
 return {agents:agents as readonly Member[],update,closeCourse}
}

export function pedestrians(scene:T.Scene,w:TileWorld,blocked?:Blocked){
 const flow=pedestrianFlow(w,blocked),view=crowd(scene,capacity)
 const eye=new T.Vector3()
 async function ready(){
  await view.ready()
  view.update(flow.agents,eye)
 }
 function update(...args:Parameters<typeof flow.update>){
  eye.copy(args[0])
  flow.update(...args)
  view.update(flow.agents,eye)
 }
 return {ready,update,agents:flow.agents,closeCourse:flow.closeCourse}
}
