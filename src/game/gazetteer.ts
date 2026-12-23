import type {Plan} from './directions'
import {distance,type Graph} from './places'
import type {Places,Point,Spot} from '../world/tiles'
import {entrances} from '../world/stations'

export type RailData={stations:Spot[],lines:{name:string,color:string,stops:string[],paths:Point[][]}[]}
export type IndexKind='Landmark'|'Race'|'Station'|'Entrance'|'Pier'|'Bike dock'|'Car bay'|'Street'|'Map pin'
export type Entry={name:string,kind:IndexKind,pt:Point,hint?:string}
export type Features={races:[string,Point][],bays:[string,Point][]}
export type Street={name:string,rank:number,path:Point[],length:number,width:number}
export const routeName=(name:string)=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g,'')
 .replace(/^saint\b/,'st').replace(/\bstreet\b/g,'st').replace(/\broad\b/g,'rd')
 .replace(/\bsquare\b/g,'sq').replace(/\bavenue\b/g,'ave').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim()
export const streetRank=(name:string)=>/^(trunk|primary)/.test(name)?3:/^secondary/.test(name)?2:/^tertiary/.test(name)?1:0

// Follow adjoining segments with a common name. Stop at forks or where
// the street changes name, so a label can't straddle two separate roads.
export function streets(graph:Graph){
 const {nodes,edges,names=[],classes=[]}=graph
 const links=new Map<number,number[]>(),used=new Set<number>()
 for(let i=0;i<edges.length;i++){
  const [a,b,,,,label]=edges[i]
  if(!names[label]||edges[i][3]<0)continue
  for(const n of [a,b]){
   let set=links.get(n)
   if(!set)links.set(n,set=[])
   set.push(i)
  }
 }
 const result:Street[]=[]
 function follow(start:number,i:number){
  const [,,w,,,l,c]=edges[i],name=names[l]
  const path=[nodes[start]]
  let at=start,length=0
  while(!used.has(i)){
   used.add(i)
   const next=edges[i][0]===at?edges[i][1]:edges[i][0]
   length+=distance(nodes[at],nodes[next])
   path.push(nodes[next]);at=next
   const connected=links.get(at)!.filter(k=>edges[k][5]===l)
   if(connected.length!==2)break
   i=connected[0]===i?connected[1]:connected[0]
  }
  if(length>.01)result.push({name,path,rank:streetRank(classes[c]??''),width:w,length})
 }
 for(const [n,ii] of links)for(const i of ii){
  if(used.has(i)||ii.filter(k=>edges[k][5]===edges[i][5]).length===2)continue
  follow(n,i)
 }
 for(const [n,ii] of links)for(const i of ii)if(!used.has(i))follow(n,i)
 return result.sort((a,b)=>b.rank-a.rank||b.length-a.length)
}
export function along(road:Street,at:number):Point{
 const p=road.path
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],d=distance(a,b)
  if(at<d){
   const u=Math.max(at,0)/d
   return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
  }
  at-=d
 }
 return p.at(-1)!
}
export const canRide=(name:string)=>entrances.some(e=>e.name===name)
export function gazetteer(p:Places,roads:Street[],rail:RailData,features:Features,drivingOnly=false){
 const entries:Entry[]=[]
 function add(kind:IndexKind,name:string,pt:Point,hint?:string){
  entries.push({kind,name,pt,hint})
 }
 for(const [n,v] of Object.entries(p.landmarks))add('Landmark',n,v)
 for(const [x,z,name] of rail.stations){
  const services=new Set(rail.lines.filter(l=>l.stops.includes(name)).map(l=>l.name))
  add('Station',name,[x,z],[...services].join(' · '))
 }
 if(!drivingOnly)for(const e of entrances)add('Entrance',e.name+' entrance',e.exit)
 for(const [name,pt] of features.races)add('Race',name,pt)
 if(!drivingOnly)for(const [x,z,n] of p.piers){
  if(entries.some(e=>e.kind==='Pier'&&distance(e.pt,[x,z])<41))continue
  add('Pier',n||'River pier',[x,z])
 }
 if(!drivingOnly)for(const [x,z,n] of p.docks)add('Bike dock',n||'Hire bikes',[x,z])
 for(const [i,[name,v]] of features.bays.entries())add('Car bay',name,v,Object.keys(p.landmarks)[i])
 const longest=new Map<string,Street>()
 for(const row of roads)if((longest.get(row.name)?.length??0)<row.length)longest.set(row.name,row)
 for(const [name,row] of longest)add('Street',name,along(row,row.length/2))
 const keys=entries.map(e=>({e,key:routeName(e.name),text:routeName(e.name+' '+e.kind+' '+(e.hint??''))}))
 function search(phrase:string,from:Point){
  const query=routeName(phrase)
  if(!query)return []
  const tokens=query.split(' ')
  return keys.filter(({text})=>tokens.every(t=>text.includes(t))).map(({e,key,text})=>{
   const weight=key===query?0:key.startsWith(query+' ')?1:key.startsWith(query)?2:text.includes(' '+query)?3:4
   const score=weight*5+(['Landmark','Station','Street','Pier','Race','Bike dock','Car bay','Entrance'].indexOf(e.kind))*.22+
     Math.min(1,distance(from,e.pt)/9000)
   return {e,score}
  }).sort((a,b)=>a.score-b.score).map(a=>a.e).slice(0,7)
 }
 return {entries,search}
}
export type Gazetteer=ReturnType<typeof gazetteer>

// Project onto the nearest street segment, then follow the route for 12 m.
// A long, sparsely sampled road must never guide a driver back to its start.
export function nextBend(position:Point,route?:Plan){
 if(!route)return
 let nearest=Infinity,index=0,path:Point[]|undefined,at=0
 for(const leg of route.legs){
  if(leg.mode==='tube')continue
  const pts=leg.points
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z
   const ll=dx*dx+dz*dz
   if(!ll)continue
   const u=Math.max(0,Math.min(1,((position[0]-x)*dx+(position[1]-z)*dz)/ll))
   const a=x+u*dx-position[0],b=z+u*dz-position[1]
   if(a*a+b*b>nearest)continue
   nearest=a*a+b*b;index=i;path=pts;at=u*Math.sqrt(ll)
  }
 }
 if(!path)return
 let left=at+12
 for(let i=index;i<path.length;i++){
  const a=path[i-1],b=path[i],d=distance(a,b)
  if(left<d)return [a[0]+(b[0]-a[0])*left/d,a[1]+(b[1]-a[1])*left/d] as Point
  left-=d
 }
 return path.at(-1)
}
