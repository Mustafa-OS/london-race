import {around,lane as L,type Network} from './laneGraph'
import {signalPhase} from './fittings'
import {bridge,deck,type TileWorld} from './tiles'
import type {Parked} from './parking'
import type {Vector3} from 'three/webgpu'

export type TrafficBody={
 id:number,mode:'taxi'|'van'|'bike'|'hatch'|'electric'|'sport'|'bus',
 x:number,y:number,z:number,angle:number,pitch:number,speed:number,braking:boolean,steer:number
}

type Mode=TrafficBody['mode']
type Actor=TrafficBody&{
 at:number,along:number,inner:boolean,length:number,half:number,target:number,
 dx:number,dz:number,wait:number,load:number,previous:number
}
export type Pedestrian={x:number,y:number,z:number,crossing:boolean}
const shapes={
 hatch:[2.08,.94],sport:[2.27,1],taxi:[2.4,.992],electric:[2.332,1.02],van:[2.74,1.01],bus:[5.96,1.299],bike:[1.01,.385]
}
const {abs,min,max,sin,cos,hypot,atan2,sqrt}=Math
function hash(seed:number){
 seed=Math.imul(seed^(seed>>>16),0x7feb352d)
 seed=Math.imul(seed^(seed>>>15),0x846ca68b)
 return ((seed^(seed>>>16))>>>0)/4294967296
}
const clamp=(n:number,lo:number,hi:number)=>min(hi,max(lo,n))
type Location={x:number,z:number}
const left:Location={x:0,z:0},right:Location={x:0,z:0},centre:Location={x:0,z:0}

function locate(p:Float32Array,car:Actor,offset:number,out:Location){
 let s=car.along+offset,i=car.at
 for(let n=0;s<0&&n<24;n++){
  const prev=(i===car.at?car.previous:0)||p[i+L.previous]
  if(!prev)break
  i=prev;s+=p[i+L.length]
 }
 for(let n=0;s>p[i+L.length]&&n<24;n++){
  const next=p[i+L.next]
  if(!next)break
  s-=p[i+L.length];i=next
 }
 const line=L.lines+(car.mode==='bike'?4:car.inner?2:0)
 const a=i+line,next=p[i+L.next],b=next+line
 const t=s/p[i+L.length]
 out.x=p[a]+(next?(p[b]-p[a])*t:p[i+L.dx]*s)
 out.z=p[a+1]+(next?(p[b+1]-p[a+1])*t:p[i+L.dz]*s)
}

function pose(p:Float32Array,car:Actor){
 // Average over the wheelbase to round the inside of corners, and use the
 // axle line for steering rather than snapping at individual survey nodes.
 const span=car.mode==='bus'?3.35:car.mode==='bike'?.92:1.59
 locate(p,car,-span,left);locate(p,car,span,right);locate(p,car,0,centre)
 car.x=centre.x*.4+.3*(left.x+right.x)
 car.z=centre.z*.4+.3*(left.z+right.z)
 const dx=right.x-left.x,dz=right.z-left.z
 const d=hypot(dx,dz)
 car.dx=d<.1?p[car.at+L.dx]:dx/d;car.dz=d<.1?p[car.at+L.dz]:dz/d
 car.angle=atan2(-car.dx,-car.dz)
 car.steer=clamp(((centre.x-car.x)*car.dz-(centre.z-car.z)*car.dx)*1.9,-1,1)
}
function advance(p:Float32Array,car:Actor,d:number){
 car.along+=d
 while(car.along>=p[car.at+L.length]){
  const next=p[car.at+L.next]
  if(!next)return false
  car.along-=p[car.at+L.length];car.previous=car.at;car.at=next
 }
 pose(p,car)
 return true
}

function actor(p:Float32Array,at:number,id:number,mode:Mode,inner:boolean){
 const [length,half]=shapes[mode]
 const a:Actor={
  id,at,mode,length,half,inner,x:0,y:0,z:0,angle:0,pitch:0,speed:0,steer:0,braking:false,
  target:0,along:0,dx:0,dz:0,previous:0,wait:0,load:.824+hash(id+7146)*.176
 }
 pose(p,a)
 return a
}

// Look ahead in route distance. A red light on a crossing street has no
// effect here because the oriented heads were already matched in bakeLanes.
export function restrictions(p:Float32Array,i:number,along:number,seconds:number,mode:Mode,speed:number){
 const bicycle=mode==='bike',bus=mode==='bus'
 const reach=shapes[mode][0]
 const decel=bus?2.51:bicycle?2.71:3.7
 let limit=bicycle?6.18:bus?9:13.4,red=Infinity,end=Infinity
 const dx=p[i+L.dx],dz=p[i+L.dz]
 for(let d=-along,n=0;d<51&&i&&n<86;n++){
  const cap=min(p[i+L.cap],p[i+L.rank]===1?6.91:14.61)
  const dot=dx*p[i+L.dx]+dz*p[i+L.dz]
  const corner=dot<.39?3.7:dot<.76?5.02:dot<.916?6.4:cap
  const curve=max(0,d-3.5)
  limit=min(limit,sqrt(min(cap,corner)**2+2*decel*curve))
  const phase=p[i+L.offset],distance=d+p[i+L.stop]-reach-2.35
  if(phase>=0&&distance>=-.06){
   const light=signalPhase(seconds,phase)
   if(light==='red'||light==='redAmber'||light==='amber'&&distance>speed*.28+speed*speed/(2*decel)){
    red=min(red,max(0,distance))
   }
  }
  d+=p[i+L.length]
  i=p[i+L.next]
  if(!i)end=d
 }
 return {limit,red,end,decel}
}

function grade(w:TileWorld,c:Actor){
 if(bridge(c.x,c.z)){
  c.y=deck(c.x)
  c.pitch=-.000228*(c.x+40)*c.dx
  return
 }
 const s=w.surface(c.x,c.z,c.y||Infinity)
 const q=w.contact(c.x,c.z,s.y)
 if(q&&Math.abs(q.y-s.y)<.52&&s.kind!==1){
  c.y=q.y
  c.pitch=clamp(Math.atan(c.dx*q.slopeX+c.dz*q.slopeZ),-.18,.18)
 }else{
  c.y=s.y
  c.pitch=clamp((w.surface(c.x+c.dx*1.48,c.z+c.dz*1.48,s.y).y-w.surface(c.x-c.dx*1.48,c.z-c.dz*1.48,s.y).y)/2.96,-.165,.165)
 }
}

type Occupant=Pick<Actor,'x'|'y'|'z'|'length'|'half'|'dx'|'dz'|'speed'>
function gap(c:Actor,other:Occupant){
 const x=other.x-c.x,z=other.z-c.z
 if(abs(x)>53||abs(z)>53||abs(c.y-other.y)>2.45)return Infinity
 const d=x*c.dx+z*c.dz
 if(d<.05)return Infinity
 const co=abs(c.dx*other.dx+c.dz*other.dz),si=abs(other.dx*c.dz-other.dz*c.dx)
 const across=abs(x*c.dz-z*c.dx)
 if(across>c.half+co*other.half+si*other.length+.156)return Infinity
 return d-c.length-other.length*co-other.half*si
}

export function queueLimit(c:Occupant,available:number,speed:number){
 if(available>48)return Infinity
 const space=available-.96
 if(space<=0)return 0
 // A following distance plus comfortable braking to a moving target.
 return min(space*1.06,sqrt(speed*speed+6.2*max(0,space-speed*.51)))
}

const pool:Mode[]=['taxi','hatch','bike','van','taxi','sport','electric','bike','hatch','van','taxi','bus','electric','hatch','bike','taxi']
export function flow(net:Network,w:TileWorld){
 const p=net.points
 const cars:Actor[]=[],other:Occupant[]=[]
 const origin={x:Infinity,z:Infinity}
 let initial=true,serial=0
 const user:Occupant={x:0,y:0,z:0,length:2.18,half:.95,speed:0,dx:1,dz:0}
 function reset(){
  cars.length=0;initial=true;serial=0;origin.x=Infinity
 }
 function spawn(at:number,id:number,mode:Mode,inner:boolean,seconds:number){
  const a=actor(p,at,id,mode,inner)
  const limits=restrictions(p,a.at,0,seconds,mode,0)
  if(limits.end<39)return
  a.speed=min(limits.limit*a.load,sqrt(limits.red*2*limits.decel))
  grade(w,a)
  return a
 }
 function register(obstacles:readonly Parked[],pedestrians:readonly Pedestrian[]){
  other.length=0
  other.push(user)
  for(const a of obstacles){
   if(a.mode==='boat')continue
   const [length,half]=shapes[a.mode]
   other.push({x:a.position.x,y:a.position.y,z:a.position.z,length,half,dx:-sin(a.angle),dz:-cos(a.angle),speed:0})
  }
  for(const a of pedestrians){
   if(a.crossing)other.push({x:a.x,y:a.y,z:a.z,half:.42,length:.42,dx:1,dz:0,speed:0})
  }
 }
 function allowed(a:Actor){
  const r=a.half
  if(!w.readyAt(a)||(!bridge(a.x,a.z)&&w.solid(a.x,a.z,r)))return false
  if(!p[a.at+L.bridge]&&w.wet(a.x,a.z))return false
  for(const b of [other,cars])for(const o of b){
   const x=o.x-a.x,z=o.z-a.z
   if(abs(x)>31||abs(z)>31||abs(a.y-o.y)>2.68)continue
   const span=abs(x*a.dz-z*a.dx)
   if(hypot(x,z)<(o===user?8:2.023)+a.half+o.half)return false
   if(span<a.half+o.half+.58&&abs(x*a.dx+z*a.dz)<a.length+o.length+(o===user?9:6.85))return false
   if(gap(a,o)<1.43)return false
  }
  return true
 }
 function populate(pos:Vector3,seconds:number){
  const moved=(pos.x-origin.x)**2+(pos.z-origin.z)**2
  if(moved<17**2)return
  if(moved>362**2){cars.length=0;initial=true}
  origin.x=pos.x;origin.z=pos.z
  for(let j=cars.length-1;j>=0;j--){
   const c=cars[j]
   if((pos.x-c.x)**2+(pos.z-c.z)**2>308**2)cars.splice(j,1)
  }
  if(initial&&net.west&&abs(pos.x+44)<235&&abs(pos.z+15)<218){
   const bus=spawn(net.west,-1,'bus',false,seconds)
   if(bus&&allowed(bus))cars.push(bus)
  }
  const candidates:{i:number,d:number,priority:number}[]=[]
  around(net,pos.x,pos.z,256,i=>{
   const d=hypot(pos.x-p[i],pos.z-p[i+1])
   const level=p[i+L.rank]
   if((!initial&&d<152)||d<10||p[i+L.width]<3.6)return
   const pick=hash(i*7+461)
   if(pick>min(.46,p[i+L.length]*(.075+.022*level)))return
   const priority=d*(.7+hash(115+i)*.63)/(.86+.106*level)
   candidates.push({i,d,priority})
  })
  candidates.sort((a,b)=>a.priority-b.priority)
  let close=0,buses=0,bikes=0
  for(const a of cars){
   if((a.x-pos.x)**2+(a.z-pos.z)**2<70**2)close++
   if(a.mode==='bus')buses++
   if(a.mode==='bike')bikes++
  }
  const target=min(64,Math.ceil(candidates.length*.436)+cars.length)
  let budget=initial?220:44
  for(const {i,d} of candidates){
   if(cars.length>=target||budget--<=0)break
   if(d<70&&close>=13)continue
   let mode=pool[abs(Math.floor(hash(i*13+175)*pool.length))]
   if(mode==='bus'&&(p[i+L.rank]<3||buses>=3||p[i+L.width]<6))mode='taxi'
   if(mode==='bike'&&bikes>=13)mode='hatch'
   if(p[i+L.rank]<2&&p[i+L.width]<5.72&&!p[i+L.one]&&mode!=='bike')continue
   const a=spawn(i,serial++,mode,mode!=='bus'&&hash(i*6)>.42,seconds)
   if(!a||!allowed(a))continue
   cars.push(a)
   if(a.mode==='bus')buses++
   if(a.mode==='bike')bikes++
   if(d<70)close++
  }
  initial=false
 }
 function tick(dt:number,seconds:number){
  for(const a of cars){
   const r=restrictions(p,a.at,a.along,seconds,a.mode,a.speed)
   let target=min(a.load*r.limit,sqrt(2*r.decel*r.red),r.red*1.46)
   for(const list of [cars,other])for(const b of list){
    if(a===b)continue
    const available=gap(a,b)
    if(available>43)continue
    const aligned=a.dx*b.dx+a.dz*b.dz
    const v=max(0,b.speed*aligned)
    if(aligned<-.6&&abs((a.x-b.x)*a.dz-(a.z-b.z)*a.dx)>a.half+b.half-.2)continue
    target=min(target,queueLimit(a,available,v))
   }
   a.target=target
  }
  for(let i=cars.length-1;i>=0;i--){
   const a=cars[i],slow=a.mode==='bike'||a.mode==='bus'
   const old=a.speed
   a.braking=old>a.target+.48||a.target<.12
   a.speed=clamp(a.target,old-dt*(slow?4.67:6.62),old+dt*(slow?1.54:2.273))
   if(a.target===0&&a.speed<.088)a.speed=0
   a.wait=a.speed<.08?a.wait+dt:0
   if(!advance(p,a,dt*a.speed)){
    cars.splice(i,1);continue
   }
   grade(w,a)
  }
 }
 function update(pos:Vector3,velocity:Vector3,angle:number,kind:'foot'|'car'|'bike'|'boat',dt:number,seconds:number,
   parked:readonly Parked[]=[],people:readonly Pedestrian[]=[]){
  user.x=pos.x;user.y=pos.y;user.z=pos.z
  user.dx=-sin(angle);user.dz=-cos(angle);user.speed=velocity.x*user.dx+velocity.z*user.dz
  user.half=kind==='car'?.988:.39;user.length=kind==='car'?2.24:kind==='bike'?1.04:.42
  register(parked,people)
  populate(pos,seconds)
  let left=min(dt,.13)
  while(left>0){
   const h=min(left,1/30);tick(h,seconds);left-=h
  }
  return cars
 }
 return {cars,spawn,update,reset}
}
