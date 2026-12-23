import type {Places,Point,Spot} from '../world/tiles'
import {entrances,exitFor} from '../world/stations'
import {distance,type Roads} from './places'
import {lines,minutesToSeconds} from './transit'
import {streetNetwork,describe,measure,walkingSpeed,type Route} from './routeNetwork'

export type Mode='car'|'bike'|'foot'|'tube'
export type Plan={metres:number,seconds:number,legs:{mode:Mode,points:Point[],line?:string}[],steps:string[]}
export type Paths={nodes:Point[],edges:number[][],names:string[],access:number[][],turns?:number[][],roadCount?:number,approaches?:number[][]}
export type Rail={stations:Spot[],lines:{name:string,color:string,stops:string[],paths:Point[][]}[]}

async function read<T>(file:string):Promise<T>{
 const res=await fetch('/map/'+file+'.json')
 if(!res.ok)throw Error(file+' '+res.status)
 return res.json()
}
let paths:Promise<Paths>|undefined,rail:Promise<Rail>|undefined
export const loadPaths=()=>paths??=read<Paths>('paths').catch(e=>{paths=undefined;throw e})
export const loadRail=()=>rail??=read<Rail>('rail').catch(e=>{rail=undefined;throw e})

type Ride={line:string,stops:string[],towards:string}
function itinerary(a:string,b:string):Ride[]{
 for(const line of lines){
  const i=line.stops.indexOf(a),j=line.stops.indexOf(b)
  if(i===-1||j===-1)continue
  const stops=line.stops.slice(Math.min(i,j),Math.max(i,j)+1)
  return [{line:line.name,stops:i<j?stops:stops.reverse(),towards:line.stops[i<j?line.stops.length-1:0]}]
 }
 // The two playable lines intersect only at Green Park.
 return [...itinerary(a,'Green Park'),...itinerary('Green Park',b)]
}

// Trim the surveyed running line to the requested section, retaining its
// curvature. The platform marker can be off the rail by tens of metres.
function platform(path:Point[],stop:Point){
 let nearest=Infinity,point=stop,along=0
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z
  const t=Math.max(0,Math.min(1,((stop[0]-x)*dx+(stop[1]-z)*dz)/(dx*dx+dz*dz||1)))
  const p:Point=[x+t*dx,z+t*dz],d=distance(stop,p)
  if(d<nearest){nearest=d;point=p;along=i-1+t}
 }
 return {point,along,nearest}
}
function trace(tracks:Rail|undefined,ride:Ride,at:(s:string)=>Point){
 const start=at(ride.stops[0]),end=at(ride.stops.at(-1)!)
 let best=Infinity,points=ride.stops.map(at)
 for(const path of tracks?.lines.find(l=>l.name===ride.line)?.paths??[]){
  const a=platform(path,start),b=platform(path,end)
  if(a.along===b.along||Math.max(a.nearest,b.nearest)>160||a.nearest+b.nearest>=best)continue
  const first=Math.floor(Math.min(a.along,b.along))+1,last=Math.ceil(Math.max(a.along,b.along))
  const shape=path.slice(first,last)
  if(a.along>b.along)shape.reverse()
  points=[a.point,...shape,b.point]
  best=a.nearest+b.nearest
 }
 return points
}

function underground(places:Places,rail:Rail|undefined,streets:ReturnType<typeof streetNetwork>){
 const names=new Set(lines.flatMap(line=>line.stops))
 const stops=new Map<string,Point>()
 for(const [x,z,name] of places.stations)if(names.has(name))stops.set(name,[x,z])
 const at=(name:string)=>stops.get(name)!
 const portals=entrances.filter(e=>stops.has(e.name))
 const exits=Array.from(stops.keys(),exitFor)
 function station(p:Point){
  return portals.find(e=>distance(p,e.pt)<4)?.name??exits.find(e=>distance(p,at(e.name))<1)?.name
 }
 function service(ride:Ride){
  let duration=25+17
  for(let i=1;i<ride.stops.length;i++)duration+=minutesToSeconds(distance(at(ride.stops[i-1]),at(ride.stops[i])))+(i>1?9:0)
  return duration
 }
 return (from:Point,to:Point):Plan|undefined=>{
  if(stops.size!==names.size)return
  const origin=station(from),target=station(to)
  if(origin&&origin===target)return
  const destination=target&&distance(to,at(target))<1?exitFor(target).exit:to
  const via=portals.filter(e=>!origin||e.name===origin).map(site=>({site,
   minimum:distance(from,site.exit)/walkingSpeed,walk:undefined as Route|undefined}))
  const out=exits.filter(e=>!target||e.name===target).map(site=>({site,
   minimum:distance(site.exit,destination)/walkingSpeed,walk:undefined as Route|undefined}))
  // Try lower bounds first. Most queries need only two street searches
  // despite 20 possible entrances. The game uses the primary exit on arrival.
  const options=via.flatMap(a=>out.filter(b=>a.site.name!==b.site.name).map(b=>{
   const rides=itinerary(a.site.name,b.site.name)
   const travel=rides.reduce((n,r)=>n+service(r),0)+5
   return {a,b,rides,travel,min:travel+a.minimum+b.minimum}
  })).sort((a,b)=>a.min-b.min)
  let best=Infinity,result:Plan|undefined
  for(const {a,b,rides,travel,min} of options){
   if(min>=best)break
   const first=a.walk??=streets('foot',from,a.site.exit,'end')
   if(!first||first.seconds+b.minimum+travel>=best)continue
   const last=b.walk??=streets('foot',b.site.exit,destination,'start')
   if(!last)continue
   const seconds=first.seconds+last.seconds+travel
   const gap=distance(last.points.at(-1)!,destination)
   const cost=seconds+(gap+distance(from,first.points[0]))/walkingSpeed
   if(cost>=best)continue
   best=cost
   const legs:Plan['legs']=[{mode:'foot',points:first.points}]
   const steps=[first.metres<4?'Enter '+a.site.name:'Walk to '+a.site.name+' · '+measure(first.metres)]
   let metres=first.metres+last.metres
   for(const [i,ride] of rides.entries()){
    const n=ride.stops.length-1,stop=ride.stops[n]
    if(i)steps.push('Change at '+ride.stops[0])
    if(ride.towards!==stop)steps.push(ride.line+' towards '+ride.towards)
    steps.push((ride.towards!==stop?'Leave at ':ride.line+' to ')+stop+' · '+n+(n===1?' stop':' stops'))
    const points=[i?at(ride.stops[0]):a.site.exit,...trace(rail,ride,at),i+1<rides.length?at(stop):b.site.exit]
    for(let k=1;k<points.length;k++)metres+=distance(points[k-1],points[k])
    legs.push({mode:'tube',line:ride.line,points})
   }
   legs.push({mode:'foot',points:last.points})
   steps.push(last.metres<4?'Exit at '+b.site.name:'Walk from '+b.site.name+' · '+measure(last.metres))
   if(gap>20)steps.push('Nearest path · '+measure(gap)+' from pin')
   result={legs,metres,seconds,steps}
  }
  return result
 }
}

export async function directions(roads:Roads,places:Places):Promise<(mode:Mode,from:Point,to:Point)=>Plan|undefined>{
 const [extra,tracks]=await Promise.all([loadPaths().catch(()=>undefined),loadRail().catch(()=>undefined)])
 const streets=streetNetwork(roads.graph,extra),train=underground(places,tracks,streets)
 return (mode,from,to)=>{
  if(![...from,...to].every(Number.isFinite))return
  if(mode==='tube')return train(from,to)
  const route=streets(mode,from,to)
  if(!route)return
  const {metres,seconds,points}=route
  const access=points.at(-1)!,gap=distance(access,to)
  // Large parks and pedestrian bridges have no motor access. Stop on a
  // reachable street, then follow the path network for the rest of the trip.
  if(mode!=='foot'&&gap>20){
   const walk=streets('foot',access,to)
   if(walk&&distance(access,walk.points[0])<.01&&distance(walk.points.at(-1)!,to)<gap-8){
    const legs:Plan['legs']=[{mode,points},{mode:'foot',points:walk.points}]
    const steps=[...describe(mode,route,access),'Continue on foot · '+measure(walk.metres),...describe('foot',walk,to)]
    return {metres:metres+walk.metres,seconds:seconds+walk.seconds+2,legs,steps}
   }
  }
  return {metres,seconds,legs:[{mode,points}],steps:describe(mode,route,to)}
 }
}
