import {pads,capacity,cruisingLimit} from './boost'
import {speeds} from './progress'
import type {Survey} from './rounds'
import {commission,garage} from './garage'
import {direction,wrap} from './race'
import type {Point} from '../world/tiles'

export const modes=['Club','Expert','Pro','Time trial'] as const
export type Mode=typeof modes[number]
const field=[
 {name:'Luca',model:3,slot:6.8,lane:-1,chase:.958,corner:1.067,reaction:.214},
 {name:'Ash',model:8,slot:8.1,lane:1,chase:1.006,corner:.944,reaction:.335},
 {name:'Iris',model:1,slot:14.6,lane:-1,chase:1.032,corner:1.042,reaction:.267},
 {name:'Freya',model:11,slot:16.2,lane:1,chase:.971,corner:1.02,reaction:.376},
 {name:'Max',model:2,slot:22.4,lane:-1,chase:.949,corner:.969,reaction:.312},
 {name:'Rio',model:9,slot:24,lane:1,chase:.978,corner:.998,reaction:.245},
 {name:'Jude',model:4,slot:30.2,lane:-1,chase:.911,corner:.982,reaction:.374},
]
const profiles={
 Club:{pace:.802,corner:26.5,launch:.816,commit:1.23},
 Expert:{pace:.921,corner:82,launch:1,commit:.59},
 Pro:{pace:.949,corner:102,launch:1.065,commit:.41}
}
export const lineup=field.map(o=>garage[o.model])

// A car follows metres along the road, independent of how many graph nodes
// represent a bend. Use a short quadratic filter through the apex.
export function racingPoint(s:Survey,m:number,index:number,shift=0){
 const {at,metres,last}=s
 while(index>0&&metres[index]>m)index--
 while(index<last-1&&metres[index+1]<m)index++
 const f=(m-metres[index])/(metres[index+1]-metres[index]||1)
 function around(k:number):Point{
  const j=index+k
  const a=at(j),b=at(j+1)
  return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]
 }
 const [x,z]=around(0),p=around(-3),q=around(3)
 const angle=direction(p,q)
 const curve=wrap(direction(p,[x,z])-direction([x,z],q))
 return {x:x*.5+.25*(p[0]+q[0])+Math.cos(angle)*shift,
  z:z*.5+.25*(p[1]+q[1])-Math.sin(angle)*shift,angle,curve,index}
}

export function grid(s:Survey,mode:Mode,wet=0){
 if(mode==='Time trial')return []
 const profile=profiles[mode]
 const technical=s.bends.reduce((sum,b)=>sum+Math.abs(b),0)/s.total
 return field.map((v,k)=>{
  const tune=commission(lineup[k],wet)
  // Rotation of favoured drivers is based on the course geometry.
  // A long straight rewards gearing, tight streets favour late braking.
  const pole=technical>.026?0:technical<.017?1:s.total>4200?3:2
  const specialist=k===pole
  // A closer midfield means more than one rival can challenge for
  // the podium. Keep the specialist's advantage in cornering.
  const spread=mode==='Club'?.87:mode==='Expert'?.55:.46
  const pace=Math.min(1,profile.pace*(1+(v.chase-1)*spread+(specialist?.013:-.008)))
  const limit=speeds(s,tune.brake,profile.corner*v.corner*(1-.089*wet)*(specialist?1.176:.961),tune.max,mode==='Club'?1.35:mode==='Expert'?1.71:1.85)
  // Use the player's ceiling. The faster classes gain time through
  // passes, late braking and the charge they collect on the course.
  const cruise=Math.min(cruisingLimit,pace*tune.max),boost=Math.min(tune.max,cruise+(mode==='Club'?3.37:4.2))
  const plan={supply:pads(s),cruise,boost,charge:0,count:0,active:false,delay:profile.commit*v.reaction*3,
   looking:mode==='Club'?11:mode==='Expert'?25:31,pass:0}
  const gridSlot=specialist?5:k===5?pole:k
  const {lane,slot}=field[gridSlot]
  return {...v,reaction:v.reaction*(mode==='Club'?1:mode==='Expert'?.76:.57),lane,slot,k,tune,limit,plan,launch:profile.launch*tune.accel,shift:lane*1.47,
   ...racingPoint(s,slot,0,lane*1.47),speed:0,braking:false,metres:slot,time:Infinity}
 })
}
export type Pack=ReturnType<typeof grid>
// Reserve actual car footprints before the countdown. On a bow or
// a one-way street a rigid two-wide formation can put both cars in
// the same space. Move the next slot forward to clear the rear wing.
export function stageGrid(s:Survey,pack:Pack,clear:(x:number,z:number,angle:number,k:number)=>boolean){
 const parked:Pack=[]
 let last=0
 for(const car of [...pack].sort((a,b)=>a.slot-b.slot)){
  const start=Math.max(last+1.24,car.slot)
  function reserve(m:number,d:number,check:boolean){
   const pos=racingPoint(s,m,0,d)
   for(const b of parked){
    const x=pos.x-b.x,z=pos.z-b.z
    if(Math.hypot(x,z)>6)continue
    const diff=Math.abs(Math.sin(pos.angle-b.angle))
    const overlap=(a:number)=>Math.abs(x*Math.sin(a)+z*Math.cos(a))<5.26+diff&&
     Math.abs(x*Math.cos(a)-z*Math.sin(a))<2.29+2.29*diff
    if(overlap(b.angle)&&overlap(pos.angle))return false
    if(m-b.metres<4.98&&Math.abs(d-b.shift)<2.2)return false
   }
   if(check&&!clear(pos.x,pos.z,pos.angle,car.k))return false
   Object.assign(car,pos,{metres:m,shift:d,slot:m,lane:Math.sign(d)||car.lane})
   parked.push(car);last=m
   return true
  }
  let placed=false
  for(let i=0;i<17&&!placed;i++){
   for(const offset of [1.47,1.17,.74,.35,0,-.74,-1.17,-1.47]){
    if(reserve(start+i*.5,car.lane*offset,true)){placed=true;break}
   }
  }
  // If the road surface data has not yet arrived, the course spline
  // still gives a safe single-file gap behind the next driver.
  if(!placed)reserve(Math.max(start,last+6.5),0,false)
 }
}
// Reserve braking distance as a narrowing approaches. Cars already
// alongside sort into single file before centring on the arch or apex.
export function followSpeed(speed:number,space:number,brake:number){
 const lead=Math.max(0,speed)
 const spare=space-5.85
 return Math.max(0,spare<0?lead+spare*2.7:Math.sqrt(lead*lead+1.57*brake*spare))
}
type Player={metres:number,x:number,z:number,speed:number}
const clamp=(x:number,limit:number)=>Math.max(-limit,Math.min(limit,x))
export function advance(s:Survey,pack:Pack,dt:number,elapsed:number,player:Player,neck?:(i:number)=>number){
 // Integrate in small substeps to preserve braking positions at low refresh.
 const n=Math.ceil(dt*60)
 for(let tick=0;tick<n;tick++){
  const h=dt/n,t=elapsed-dt+(tick+1)*h
  for(const a of pack){
   if(t<a.reaction||a.metres>=s.total)continue
   const {tune,limit,plan}=a
   if(plan.supply.collect(a.index,[a.x,a.z],false)){
    plan.count++
    plan.charge=Math.min(capacity,plan.charge+2.5)
   }
   // Spend only energy earned on the road. Each driver waits for their
   // own clear acceleration window, saving charge through a braking zone.
   const safe=limit[Math.min(a.index+1,s.last)]
   const forwardLimit=limit[Math.min(s.last,a.index+Math.ceil(12*plan.delay))]
   const burst=plan.charge>1e-7&&(
    safe>a.speed+.3&&forwardLimit>Math.min(a.speed+1,plan.cruise)||
    safe>=plan.boost-.1&&a.speed>=plan.cruise-.5)
   let target=Math.min(safe,burst?plan.boost:plan.cruise)
   const side=Math.cos(a.angle),forward=Math.sin(a.angle)
   const separation=(x:number,z:number)=>(a.x-x)*side-(a.z-z)*forward
   const gap=player.metres-a.metres
   const sideDist=separation(player.x,player.z)
   // Defend the inside of an approaching corner. Leave room when level
   // and tuck in behind slower cars on the way into a narrow turn.
   const clearance=neck?.(a.index)??Infinity
   const merge=clearance<Math.max(14,a.speed*1.22)
   const queue=clearance<Math.max(24,a.speed*1.64)
   let lane=a.lane
   if(gap> -12&&gap<26&&Math.abs(sideDist)<3.85)lane=sideDist>=0?1:-1
   let desired=lane*(gap<26&&gap> -12?2.21:1.32)
   const lead=Math.min(a.index+Math.floor(6+a.speed*.73),s.last)
   const nearBend=wrap(a.angle-direction(s.at(lead),s.at(lead+10)))
   if(gap>26||gap< -12)desired=clamp(desired+clamp(nearBend,1)*.57,1.56)
   // Commit to a side before reaching a slower car. Stay there until
   // clear, so two drivers cannot keep swapping lines at every step.
   if(!queue&&gap>5&&gap<plan.looking&&a.speed>player.speed+.38&&Math.abs(sideDist)<2.4){
    if(!plan.pass)plan.pass=sideDist>=0?1:-1
   }else if(queue||gap< -6||gap>plan.looking+4)plan.pass=0
   if(plan.pass)desired=plan.pass*2.21
   for(const b of pack){
    if(b===a||b.time!==Infinity)continue
    const ahead=b.metres-a.metres
    if(ahead<0||ahead>18)continue
    if(queue&&(ahead>.001||ahead>=0&&b.k<a.k)){
     target=Math.min(target,followSpeed(b.speed,ahead,tune.brake))
    }else if(Math.abs(a.shift-b.shift)<2.23){
     if(target>b.speed+.5||ahead<8)desired=b.shift>0?-1.62:1.62
     if(ahead<6.8&&ahead>.05&&Math.abs(a.shift-b.shift)<1.78)target=Math.min(target,Math.max(0,b.speed+(ahead-6.42)*2.8))
    }
   }
   const inLine=Math.abs(sideDist)<2.16
   if(gap>.1&&gap<43&&(queue||inLine&&gap<12&&Math.abs(player.speed)<4)&&Math.abs(sideDist)<4.2){
    const room=gap-(player.speed<2?1.25:0)
    target=Math.min(target,followSpeed(player.speed,room,tune.brake))
   }
   if(merge&&!(Math.abs(gap)<5&&Math.abs(sideDist)>1.75)&&!pack.some(b=>a!==b&&Math.abs(b.metres-a.metres)<5)){
    desired=0
   }
   a.shift+=clamp((desired-a.shift)*3.26,2.95)*h
   plan.active=burst&&target>=a.speed-.06&&Math.abs(a.curve)<.19
   if(plan.active)plan.charge=Math.max(0,plan.charge-h)
   else target=Math.min(target,plan.cruise)
   const up=a.launch*(plan.active?1.96:1)*(1-.55*a.speed/tune.max),speed=a.speed
   a.speed=Math.max(0,Math.min(tune.max,speed+Math.max(-tune.brake*h,Math.min(target-speed,up*h))))
   a.braking=target<speed-.29
   a.metres+=h*(a.speed+speed)*.5
   if(a.metres>=s.total){
    a.time=t-(a.metres-s.total)/Math.max(.01,a.speed)
    a.metres=s.total
   }
   Object.assign(a,racingPoint(s,a.metres,a.index,a.shift))
  }
 }
}
