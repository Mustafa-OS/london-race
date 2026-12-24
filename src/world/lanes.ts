import {around,lane as L,laneOffset,type Network} from './laneGraph'
import {signalPhase} from './fittings'
import {bridge,deck,type Point,type TileWorld} from './tiles'
import type {Parked} from './parking'
import type {Vector3} from 'three/webgpu'

export type TrafficBody={
 id:number,mode:'taxi'|'van'|'bike'|'hatch'|'electric'|'sport'|'bus',
 x:number,y:number,z:number,angle:number,pitch:number,speed:number,braking:boolean,steer:number
}

type Mode=TrafficBody['mode']
type Actor=TrafficBody&{
 at:number,along:number,inner:boolean,length:number,half:number,target:number,
 dx:number,dz:number,wait:number,load:number,previous:number,held?:Occupant,gradeIn:number,creep:number,offset:number,bias:number,hold:number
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
 car.x+=car.offset*car.dz;car.z-=car.offset*car.dx
 car.steer=clamp(((centre.x-car.x)*car.dz-(centre.z-car.z)*car.dx+car.offset)*1.9,-1,1)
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
  target:0,along:0,dx:0,dz:0,previous:0,gradeIn:0,creep:0,offset:0,bias:0,hold:0,wait:0,load:.824+hash(id+7146)*.176
 }
 pose(p,a)
 return a
}

// Look ahead in route distance. A red light on a crossing street has no
// effect here because the oriented heads were already matched in bakeLanes.
export function restrictions(p:Float32Array,i:number,along:number,seconds:number,mode:Mode,speed:number,closures?:Uint8Array){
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
  if(closures?.[i/L.stride])red=min(red,max(0,d-reach-1.25))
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

// The speed and signal envelope depends on a vehicle's segment and
// class. Keep only the upcoming corners, closures and signals on that
// segment. Distances and signal phase are still evaluated every substep.
export function planner(p:Float32Array){
 const cache=new WeakMap<object,{at:number,mode:Mode,closed?:Uint8Array,list:number[]}>()
 return (a:{at:number,mode:Mode,along:number,speed:number},seconds:number,closed?:Uint8Array)=>{
  const {mode,at,along,speed}=a
  const cruise=mode==='bike'?6.18:mode==='bus'?9:13.4
  const decel=mode==='bike'?2.71:mode==='bus'?2.51:3.7
  const reach=shapes[mode][0]
  let plan=cache.get(a)
  if(!plan||at!==plan.at||mode!==plan.mode||plan.closed!==closed){
   const list=plan?.list??[]
   list.length=0
   const dx=p[at+L.dx],dz=p[at+L.dz]
   let ceiling=cruise
   for(let d=0,i=at,n=0;i&&d<51+p[at+L.length]&&n<86;n++){
    const cap=min(p[i+L.cap],p[i+L.rank]===1?6.91:14.61)
    const dot=dx*p[i+L.dx]+dz*p[i+L.dz]
    const v=min(cap,dot<.39?3.7:dot<.76?5.02:dot<.916?6.4:cap)
    const barrier=closed?.[i/L.stride]??0,phase=p[i+L.offset]
    if(v<ceiling||phase>=0||barrier){
     list.push(d,v*v,phase,p[i+L.stop],barrier)
     ceiling=min(ceiling,v)
    }
    d+=p[i+L.length]
    i=p[i+L.next]
   }
   plan={at,mode,closed,list}
   cache.set(a,plan)
  }
  const {list}=plan
  let squared=cruise*cruise,red=Infinity
  for(let i=0;i<list.length;i+=5){
   const d=list[i]-along
   if(d>=51)break
   squared=min(squared,list[i+1]+2*decel*max(0,d-3.5))
   if(list[i+4])red=min(red,max(0,d-reach-1.25))
   const phase=list[i+2],distance=d+list[i+3]-reach-2.35
   if(phase>=0&&distance>=-.06){
    const light=signalPhase(seconds,phase)
    if(light==='red'||light==='redAmber'||light==='amber'&&distance>speed*.28+speed*speed/(2*decel))red=min(red,max(0,distance))
   }
  }
  return {limit:sqrt(squared),red,decel}
 }
}

function grade(w:TileWorld,c:Actor,distance=0,near=true){
 c.gradeIn-=distance
 if(c.gradeIn>0){
  c.y+=Math.tan(c.pitch)*distance
  return
 }
 c.gradeIn=near?.096:1.2
 if(bridge(c.x,c.z)){
  c.y=deck(c.x)
  c.pitch=-.000228*(c.x+40)*c.dx
  return
 }
 const q=w.contact(c.x,c.z,c.y||undefined)
 if(q&&q.finish===11&&(!c.y||Math.abs(q.y-c.y)<.57)){
  c.y=q.y
  c.pitch=clamp(Math.atan(c.dx*q.slopeX+c.dz*q.slopeZ),-.18,.18)
 }else{
  const s=w.surface(c.x,c.z,c.y||Infinity,true)
  c.y=s.y
  c.pitch=clamp((w.surface(c.x+c.dx*1.48,c.z+c.dz*1.48,s.y,true).y-w.surface(c.x-c.dx*1.48,c.z-c.dz*1.48,s.y,true).y)/2.96,-.165,.165)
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
 const space=available-(c.half<.5?.65:1.04)
 if(space<=0)return 0
 // A following distance plus comfortable braking to a moving target.
 return min(space*1.06,sqrt(speed*speed+6.2*max(0,space-speed*.51)))
}

// Project the two paths to their point of intersection. Resolve priority
// before either bonnet has entered the junction, including unsignalled merges.
function crossing(a:Actor,b:Actor,p:Float32Array){
 const u=b.x-a.x,v=b.z-a.z
 if(abs(u)>29||abs(v)>29||abs(b.y-a.y)>2.45||b.speed<.25)return Infinity
 const det=a.dx*b.dz-a.dz*b.dx
 if(abs(det)<.26)return Infinity
 const along=(u*b.dz-v*b.dx)/det,across=(u*a.dz-v*a.dx)/det
 const front=along-a.length-b.half
 if(front<.16||front>25||across< -b.length-a.half||across>28)return Infinity
 const ta=front/max(1.15,a.speed),tb=(across-b.length-a.half)/b.speed
 if(ta>3.8||tb>3.4||tb-ta>1.51||ta-tb>1.15+2*(b.length+a.half)/b.speed)return Infinity
 if(tb<.05||ta-tb>.42||(ta>=tb-.42&&
    (p[b.at+L.rank]>p[a.at+L.rank]||p[b.at+L.rank]===p[a.at+L.rank]&&b.id<a.id)))return front
 return Infinity
}

// Overlap in both local frames. Check after steering as well as before
// moving. A long turning bus can sweep out across a stationary vehicle.
export function overlaps(a:Occupant,b:Occupant,slack=.047){
 const u=b.x-a.x,v=b.z-a.z
 const reach=a.length+b.length+1
 if(abs(u)>reach||abs(v)>reach||abs(a.y-b.y)>2.45)return false
 const co=abs(a.dx*b.dx+a.dz*b.dz),si=abs(a.dx*b.dz-a.dz*b.dx)
 return abs(u*a.dx+v*a.dz)<a.length+co*b.length+si*b.half+slack&&
  abs(u*a.dz-v*a.dx)<a.half+co*b.half+si*b.length+slack&&
  abs(u*b.dx+v*b.dz)<b.length+co*a.length+si*a.half+slack&&
  abs(u*b.dz-v*b.dx)<b.half+co*a.half+si*a.length+slack
}

// Select a clearance position within the carriageway. Use the other lane
// to pass stopped vehicles only on multi-lane roads. On narrow two-way
// roads oncoming drivers both move towards their own left kerb.
function pass(a:Actor,b:Occupant,p:Float32Array,parked:boolean){
 const u=b.x-a.x,v=b.z-a.z
 const along=u*a.dx+v*a.dz,side=u*a.dz-v*a.dx
 const aligned=a.dx*b.dx+a.dz*b.dz
 const headOn=aligned<-.6&&!parked
 if(!headOn&&!parked&&(a.wait<.58||aligned>.965&&abs(side)<.82))return
 if(along>a.length+b.length+16||along< -b.length-a.length-.5)return
 const across=abs(a.dx*b.dz-a.dz*b.dx)
 if(across>.86&&a.wait<1.5)return
 const clearance=a.half+b.half+.24+min(.72,across*b.length)
 if(abs(side)>clearance+.45)return
 const i=a.at,single=p[i+L.one],bridge=p[i+L.bridge]===2
 const half=bridge?6.56:p[i+L.width]*.5
 const base=laneOffset(p,i,a.mode==='bike',a.inner)
 const room=half-a.half-.085
 const left=room-base,right=(single?-room:a.half-.46)-base
 const rival=side+a.offset
 if(parked&&!single&&half<4.84&&abs(rival)<.71&&a.mode!=='bike')return
 let bias=clamp(rival+(headOn||rival<0?clearance:-clearance),right,left)
 if(parked&&abs(bias-rival)<clearance-.27&&half>4.84){
  const alternate=clamp(rival+(rival<0?-clearance:clearance),right,left)
  if(abs(alternate-rival)>abs(bias-rival))bias=alternate
 }
 if(abs(bias-a.offset)<.03||abs(bias-rival)<=abs(side))return
 a.bias=bias;a.hold=1.31
}

// Timed runs use a closed course. Normal traffic still flows alongside
// and waits on intersecting streets. Sample the full path between nodes.
export function closure(net:Network,path:Point[]){
 const closed=new Uint8Array(net.points.length/L.stride)
 const flag=(i:number)=>{closed[i/L.stride]=1}
 for(let j=0;j<path.length;j++){
  const [x,z]=path[j],[u,v]=path[j+1]??path[j]
  const n=max(1,Math.ceil(hypot(x-u,z-v)/5))
  for(let k=0;k<n;k++)around(net,x+(u-x)*k/n,z+(v-z)*k/n,10.5,flag)
 }
 return closed
}

const pool:Mode[]=['taxi','hatch','bike','van','taxi','sport','electric','bike','hatch','van','taxi','bus','electric','hatch','bike','taxi']
export function flow(net:Network,w:TileWorld){
 const p=net.points
 const cars:Actor[]=[],other:Occupant[]=[]
 const origin={x:Infinity,z:Infinity}
 const probe={} as Actor
 let initial=true,serial=0,recheck=0,terrain=-1
 let closed:Uint8Array|undefined
 const user:Occupant={x:0,y:0,z:0,length:2.18,half:.95,speed:0,dx:1,dz:0}
 function reset(path?:Point[]){
  closed=path?closure(net,path):undefined;recheck=0;terrain=-1
  cars.length=0;initial=true;serial=0;origin.x=Infinity
 }
 function spawn(at:number,id:number,mode:Mode,inner:boolean,seconds:number){
  if(closed?.[at/L.stride])return
  const a=actor(p,at,id,mode,inner)
  const limits=restrictions(p,a.at,0,seconds,mode,0,closed)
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
  if(!w.readyAt(a))return false
  for(const b of [other,cars])for(const o of b){
   const x=o.x-a.x,z=o.z-a.z
   if(abs(x)>31||abs(z)>31||abs(a.y-o.y)>2.68)continue
   const span=abs(x*a.dz-z*a.dx)
   if(hypot(x,z)<(o===user?8:2.023)+a.half+o.half)return false
   if(span<a.half+o.half+.58&&abs(x*a.dx+z*a.dz)<a.length+o.length+(o===user?9:6.85))return false
   if(gap(a,o)<1.43||overlaps(a,o,.29))return false
  }
  return bridge(a.x,a.z)||(!w.solid(a.x,a.z,a.half)&&(!!p[a.at+L.bridge]||!w.wet(a.x,a.z)))
 }
 function populate(pos:Vector3,seconds:number){
  const moved=(pos.x-origin.x)**2+(pos.z-origin.z)**2
  if(moved<17**2&&seconds<recheck&&(cars.length||terrain===w.terrainVersion))return
  if(moved>318**2||!cars.length&&terrain!==w.terrainVersion){cars.length=0;initial=true}
  if(!w.readyAt(pos))return
  terrain=w.terrainVersion;recheck=seconds+2.31
  origin.x=pos.x;origin.z=pos.z
  for(let j=cars.length-1;j>=0;j--){
   const c=cars[j]
   const d=(pos.x-c.x)**2+(pos.z-c.z)**2
   if(d>283**2||d>157**2&&c.wait>36)cars.splice(j,1)
  }
  if(cars.length>=64)return
  if(initial&&net.west&&abs(pos.x+44)<235&&abs(pos.z+15)<218){
   const bus=spawn(net.west,-1,'bus',false,seconds)
   if(bus&&allowed(bus))cars.push(bus)
  }
  const candidates:{i:number,d:number,priority:number}[]=[]
  around(net,pos.x,pos.z,256,i=>{
   const d=hypot(pos.x-p[i],pos.z-p[i+1])
   const level=p[i+L.rank]
   if((!initial&&d<144)||d<10||p[i+L.width]<3.6)return
   const pick=hash(i*7+461+(initial?0:Math.floor(seconds)))
   if(pick>min(.46,p[i+L.length]*(.075+.022*level)))return
   const approaching=(pos.x-p[i])*p[i+L.dx]+(pos.z-p[i+1])*p[i+L.dz]
   const priority=(initial?d**.56:d)*(.7+hash(115+i)*.63)/(.86+.106*level)*(initial||approaching>.61*d?1:1.79)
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
  let budget=initial?206:20
  for(const {i,d} of candidates){
   if(cars.length>=target||budget--<=0)break
   if(d<70&&close>=11)continue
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
 // At a tight merge both drivers can see the other's flank inside
 // their straight-ahead stopping corridor. Project the actual turning
 // envelope before requesting a low speed roll past the flank.
 function roomToCreep(a:Actor){
  const b=a.held!
  if(abs((a.x-b.x)*a.dz-(a.z-b.z)*a.dx)<(a.half+b.half)*.59)return false
  Object.assign(probe,a)
  for(let j=0;j<3;j++){
   if(!advance(p,probe,.26))return false
   for(const list of [cars,other])for(const b of list){
    if(b===a||abs(b.x-probe.x)>14||abs(b.z-probe.z)>14)continue
    if(overlaps(probe,b,.055))return false
   }
  }
  return true
 }
 const advise=planner(p)
 function tick(dt:number,seconds:number){
  for(const a of cars){
   const r=advise(a,seconds,closed)
   let target=min(a.load*r.limit,sqrt(2*r.decel*r.red),r.red*1.46)
   a.hold-=dt
   if(a.hold<=0)a.bias=0
   const held=a.held
   if(held&&a.wait>.56)pass(a,held,p,!('id' in held))
   a.held=undefined
   for(const list of [cars,other])for(const b of list){
    if(a===b||abs(a.x-b.x)>51||abs(a.z-b.z)>51||abs(a.y-b.y)>2.45)continue
    if(list===cars){
     const yieldAt=crossing(a,b as Actor,p)
     if(yieldAt<30)target=min(target,queueLimit(a,yieldAt,0))
    }
    const aligned=a.dx*b.dx+a.dz*b.dz
    if(list===other?(abs(b.speed)<.71&&b.length>.46):aligned<-.61)pass(a,b,p,list===other)
    const available=gap(a,b)
    if(available>43)continue
    const v=max(0,b.speed*aligned)
    if(aligned<-.6&&abs((a.x-b.x)*a.dz-(a.z-b.z)*a.dx)>a.half+b.half-.2)continue
    const rearSpace=b===user&&aligned>.42?(b.length<.5?2.75:.82):0
    const following=queueLimit(a,available-rearSpace,v)
    if(following<target){a.held=b;target=following}
   }
   a.creep-=dt
   if(target<.18&&a.held&&'id' in a.held&&a.wait>.62&&a.creep<-.18&&r.red>1.4)a.creep=roomToCreep(a)?.86:0
   if(a.creep>0&&r.red>1.4)target=max(.93,target)
   a.target=target
  }
  for(let i=cars.length-1;i>=0;i--){
   const a=cars[i],slow=a.mode==='bike'||a.mode==='bus'
   const old=a.speed
   a.braking=old>a.target+.48||a.target<.12
   a.speed=clamp(a.target,old-dt*(slow?4.67:6.62),old+dt*(slow?1.54:2.273))
   if(a.target===0&&a.speed<.088)a.speed=0
   a.wait=a.speed<.08?a.wait+dt:0
   const offset=a.offset
   const shift=clamp(a.bias-a.offset,-dt*(.55+min(.96,a.speed*.135)),dt*(.55+min(.96,a.speed*.135)))
   if(!a.speed&&!shift)continue
   a.offset+=shift
   const at=a.at,along=a.along,prev=a.previous,x=a.x,z=a.z,dx=a.dx,dz=a.dz
   const d=dt*a.speed
   if(!advance(p,a,d)){
    cars.splice(i,1);continue
   }
   let halt=false
   for(const list of [cars,other])for(const b of list){
    if(b===a||abs(b.x-a.x)>14||abs(b.z-a.z)>14)continue
    if(!overlaps(a,b))continue
    if((x-b.x)**2+(z-b.z)**2<(a.x-b.x)**2+(a.z-b.z)**2&&b===user)continue
    a.creep=0;a.held=b;halt=true;break
   }
   if(halt){
    a.offset=offset;a.wait+=old>.08?dt:0
    a.at=at;a.along=along;a.previous=prev;a.x=x;a.z=z;a.dx=dx;a.dz=dz
    a.speed=0;a.braking=true;a.angle=atan2(-dx,-dz)
    continue
   }
   if(shift&&d>.003)a.angle+=clamp(atan2(shift,d),-.151,.151)
   a.speed=min(a.speed,p[a.at+L.cap])
   grade(w,a,d,(x-user.x)**2+(z-user.z)**2<52**2)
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
 return {cars,spawn,update,reset,open(){closed=undefined}}
}
