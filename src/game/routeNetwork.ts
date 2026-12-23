import {distance,type Graph} from './places'
import type {Point} from '../world/tiles'
import type {Mode,Paths} from './directions'

type Surface=Exclude<Mode,'tube'>
// Mirrors pipeline/paths.py. The bit immediately above each vehicle
// permission grants travel in the reverse direction. Walking is two-way.
const foot=1,bike=2,track=8,steps=16,car=32
const modeFlags={foot,bike,car}
export const walkingSpeed=1.69
const topSpeed={foot:walkingSpeed,bike:6.1,car:13.42}
type Edge={
 a:number,b:number,dx:number,dz:number,length:number,name:string,
 forward:number,reverse:number,seconds:Record<Surface,number>,kind:number,unreachable:number
}
type Snap={edge:number,point:Point,ratio:number,vertex:number,score:number}
export type Route={points:Point[],streets:string[],seconds:number,metres:number}
const grid=(x:number,z:number)=>x*65536+z
const coord=([x,z]:Point)=>Math.round(x*100)*1e6+Math.round(z*100)
const cell=(x:number)=>Math.floor(x/64)
const from=(e:Edge,id:number)=>id&1?e.b:e.a
const to=(e:Edge,id:number)=>id&1?e.a:e.b
const allows=(e:Edge,id:number,mask:number)=>!!((id&1?e.reverse:e.forward)&mask)

// Store the fronts in parallel arrays. Reuse both the heap and predecessor
// tables for the several walks considered by an interchange journey.
class Heap{
 ids:number[]=[]
 scores:number[]=[]
 size=0
 push(id:number,score:number){
  let k=this.size++
  while(k){
   const p=(k-1)>>1
   if(this.scores[p]<=score)break
   this.ids[k]=this.ids[p];this.scores[k]=this.scores[p];k=p
  }
  this.ids[k]=id;this.scores[k]=score
 }
 pop(){
  const first=this.ids[0],n=--this.size,last=this.scores[n],id=this.ids[n]
  let k=0
  while(2*k+1<n){
   let a=2*k+1
   if(a+1<n&&this.scores[a+1]<this.scores[a])a++
   if(this.scores[a]>=last)break
   this.ids[k]=this.ids[a];this.scores[k]=this.scores[a];k=a
  }
  this.ids[k]=id;this.scores[k]=last
  return first
 }
}

export function streetNetwork(graph:Graph,paths?:Paths){
 if(paths?.roadCount!==undefined&&paths.roadCount!==graph.edges.length)paths=undefined
 const nodes=graph.nodes.slice(),lookup=new Map(nodes.map((p,i)=>[coord(p),i]))
 const ids=paths?.nodes.map(p=>lookup.get(coord(p))??(nodes.push(p)-1))??[]
 const adj=nodes.map(()=>[] as number[]),edges:Edge[]=[],cells=new Map<number,number[]>()
 const approaches=new Map(paths?.approaches?.map(([i,mask])=>[i,mask]))
 const bans=new Map<number,number[]>()
 for(const [a,v,b,mask] of paths?.turns??[]){
  const key=v*nodes.length+a
  const targets=bans.get(key)??[]
  targets.push(b,mask);bans.set(key,targets)
 }
 function insert(source:number,a:number,b:number,policy:number,name:string,kind:number,path:boolean,road='',mph=0){
  if(!policy||a===b)return
  const [x,z]=nodes[a],[u,v]=nodes[b],dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
  if(!d)return
  const side=road==='service'||road==='track'||road==='living_street'
  const busy=road.startsWith('trunk')||road.startsWith('primary')
  const limit=Math.min(30,mph>0&&mph<=70?mph:20)*.44704
  const forward=policy&(foot|bike|car)
  const reverse=(policy&foot)|((policy&4)>>1)|((policy&64)>>1)
  // Prefer pavements and advisory lanes. The road centre line remains a
  // useful connector where a street has no separately surveyed footway.
  const seconds={
   foot:d/(policy&steps?1.09:path?walkingSpeed:busy?1.28:1.57),
   bike:d/(policy&track?6.1:path?4.94:busy?4.18:side?4.44:5.23),
   car:d/Math.min(limit,side?4.45:busy?13.4:8.5)
  }
  const index=edges.length
  edges.push({a,b,dx:dx/d,dz:dz/d,length:d,name,forward,reverse,seconds,kind,unreachable:approaches.get(source)??0})
  adj[a].push(2*index);adj[b].push(2*index+1)
  for(let i=cell(Math.min(x,u));i<=cell(Math.max(x,u));i++)
   for(let j=cell(Math.min(z,v));j<=cell(Math.max(z,v));j++){
    const key=grid(i,j)
    let bin=cells.get(key)
    if(!bin)cells.set(key,bin=[])
    bin.push(index)
   }
 }
 const rules=new Map(paths?.access.map(([i,mask])=>[i,mask]))
 graph.edges.forEach(([a,b,,kind,one,label,rank,,speed],i)=>{
  const two=foot|bike|4|car|64
  const standard=one===-1?foot|4|64:one?foot|bike|car:two
  insert(i,a,b,rules.get(i)??standard,graph.names?.[label]??'',kind,false,graph.classes?.[rank],speed)
 })
 if(paths)paths.edges.forEach(([a,b,kind,policy,name],i)=>{
  const label=paths.names[name]||(policy&steps?'the steps':policy&track?'the cycleway':'the footpath')
  insert(graph.edges.length+i,ids[a],ids[b],policy,label,kind,true)
 })

 // A projected position in the middle of a long one-way link can leave
 // only via its downstream end. Snapping to a node would lose that rule.
 function nearest(p:Point,mask:number,arrival:boolean){
  const x=cell(p[0]),z=cell(p[1]),hits:Snap[]=[]
  let limit=Infinity
  for(let r=0;r<=6&&64*(r-1)<limit+22;r++){
   for(let i=x-r;i<=x+r;i++)for(let j=z-r;j<=z+r;j++){
    if(Math.abs(x-i)!==r&&Math.abs(z-j)!==r)continue
    const bin=cells.get(grid(i,j))
    if(!bin)continue
    for(const edge of bin){
     const e=edges[edge]
     if(!((e.reverse|e.forward)&mask))continue
     if(mask!==foot&&e.unreachable&(arrival?mask*2:mask))continue
     const a=nodes[e.a],projection=(p[0]-a[0])*e.dx+(p[1]-a[1])*e.dz
     const vertex=projection<.001?e.a:projection>e.length-.001?e.b:-1
     const point:Point=vertex<0?[a[0]+projection*e.dx,a[1]+projection*e.dz]:nodes[vertex]
     const score=distance(p,point)+(e.kind<0?8:0)
     if(score>=limit+22)continue
     const ratio=vertex<0?projection/e.length:vertex===e.a?0:1
     limit=Math.min(limit,score)
     hits.push({edge,point,vertex,ratio,score})
    }
   }
  }
  hits.sort((a,b)=>a.score-b.score)
  const candidates:Snap[]=[]
  for(const hit of hits){
   if(hit.score>limit+22||candidates.length===4)break
   if(candidates.some(q=>q.edge===hit.edge||distance(q.point,hit.point)<2))continue
   candidates.push(hit)
   if(limit<.01)break
  }
  return candidates
 }

 // Use the incoming directed edge as state. Two arrivals at a junction
 // can have different legal turns, even at identical coordinates.
 const cost=new Float64Array(2*edges.length),parent=new Int32Array(cost.length)
 const seen=new Uint32Array(cost.length),closed=new Uint32Array(cost.length)
 const heap=new Heap()
 let tick=0
 function search(mode:Surface,start:Snap,end:Snap):Route|undefined{
  const mask=modeFlags[mode],speed=topSpeed[mode]
  let best=Infinity,last=-1,partial=-1
  tick++;heap.size=0
  function advance(id:number,prev:number,seconds:number,offset=0){
   const e=edges[id>>1]
   if(!allows(e,id,mask))return
   if((id>>1)===end.edge&&end.vertex<0){
    const d=(id&1?1-end.ratio:end.ratio)-offset
    const total=seconds+d*e.seconds[mode]
    if(d>=0&&total<best){best=total;last=prev;partial=id}
   }
   const g=seconds+e.seconds[mode]*(1-offset)
   if(seen[id]===tick&&g>=cost[id])return
   const b=to(e,id),score=g+distance(nodes[b],end.point)/speed
   if(score>=best)return
   seen[id]=tick;cost[id]=g;parent[id]=prev
   heap.push(id,score)
  }
  function depart(v:number,prev:number,seconds:number){
   if(v===end.vertex){
    if(seconds<best){best=seconds;last=prev;partial=-1}
    return
   }
   const incoming=prev<0?undefined:edges[prev>>1]
   const ban=incoming&&mode!=='foot'?bans.get(v*nodes.length+from(incoming,prev)):undefined
   outgoing:for(const id of adj[v]){
    // A route can loop round the block to reach the upstream half of
    // its first link. Its far end has already been expanded in that case.
    if(closed[id]===tick&&(id>>1)!==end.edge)continue
    const e=edges[id>>1]
    if(ban)for(let i=0;i<ban.length;i+=2){
     if((mask&ban[i+1])&&to(e,id)===ban[i])continue outgoing
    }
    let turn=0
    if(incoming&&mode!=='foot'){
     const dot=(incoming.dx*e.dx+incoming.dz*e.dz)*((id^prev)&1?-1:1)
     if(dot<.78)turn=(mode==='car'?3.2:1.1)*(1-dot)
     if(id===(prev^1))turn+=9
    }
    advance(id,prev,seconds+turn)
   }
  }
  if(start.vertex>=0)depart(start.vertex,-1,0)
  else{
   advance(2*start.edge,-1,0,start.ratio)
   advance(2*start.edge+1,-1,0,1-start.ratio)
  }
  while(heap.size&&heap.scores[0]<best){
   const id=heap.pop()
   if(closed[id]===tick)continue
   closed[id]=tick
   depart(to(edges[id>>1],id),id,cost[id])
  }
  if(!Number.isFinite(best))return
  const order:number[]=[]
  for(let id=last;id!==-1;id=parent[id])order.push(id)
  order.reverse()
  const points=[start.point],streets:string[]=[]
  for(const id of order){
   const e=edges[id>>1]
   points.push(nodes[to(e,id)]);streets.push(e.name)
  }
  if(partial>=0||points.length===1){points.push(end.point);streets.push(edges[end.edge].name)}
  return {points,streets,seconds:best,metres:0}
 }
 return (mode:Surface,from:Point,to:Point,portal?:'start'|'end'):Route|undefined=>{
  if(mode==='foot'&&distance(from,to)<.01)return {points:[from,to],streets:[''],seconds:0,metres:0}
  const origins=nearest(from,modeFlags[mode],false),targets=nearest(to,modeFlags[mode],true)
  let winner:Route|undefined,best=Infinity
  const direct=distance(from,to)
  for(const a of origins)for(const b of targets){
   // Two parallel paths can meet only at the ends of a 250 m bridge.
   // Allow short lateral joins from an off-centre pin. Never hop off
   // the player's one-way carriageway to find a quicker driving route.
   const first=a===origins[0],last=b===targets[0]
   if(winner&&(!first&&(mode==='car'||a.score>6)||!last&&b.score>6))continue
   const access=mode==='foot'?0:(a.score+b.score)/walkingSpeed
   if(distance(a.point,b.point)/topSpeed[mode]+access>=best)continue
   const route=search(mode,a,b)
   if(!route)continue
   const {points,streets}=route
   if(mode==='foot'){
    const d=distance(a.point,from),e=distance(b.point,to)
    // Preserve the exact hand-off coordinate when a second projection
    // onto the same street differs by less than the source precision.
    if(d<=.01)points[0]=from
    else if(portal==='start'||d<=6){points.unshift(from);streets.unshift('');route.seconds+=d/walkingSpeed}
    if(e<=.01)points[points.length-1]=to
    else if(portal==='end'||e<=6){points.push(to);streets.push('');route.seconds+=e/walkingSpeed}
   }
   for(let i=1;i<points.length;i++)route.metres+=distance(points[i-1],points[i])
   if(first&&last&&route.metres<Math.max(40,direct*1.7))return route
   const score=route.seconds+access
   if(score<best){winner=route;best=score}
  }
  return winner
 }
}

export const measure=(d:number)=>d<1000?Math.round(d)+'\u00a0m':(d/1000).toFixed(1)+'\u00a0km'
// A footway often has separate segments for a kerb ramp, crossing and
// next pavement. Keep the name of the street being followed across them.
function stretches(route:Route,mode:Surface){
 const {points,streets}=route
 const runs:{name:string,start:number,end:number,metres:number}[]=[]
 for(let i=0;i<streets.length;i++){
  const d=distance(points[i],points[i+1])
  if(d<.001)continue
  const name=streets[i]
  const previous=runs.at(-1)
  if(previous&&previous.name===name){previous.end=i+1;previous.metres+=d}
  else runs.push({name,start:i,end:i+1,metres:d})
 }
 const generic=(s:string)=>!s||s==='the footpath'||s==='the cycleway'
 const width=mode==='foot'?49:54
 for(let i=0;i<runs.length;i++){
  const run=runs[i]
  if(generic(run.name))continue
  let span=0
  for(let j=i+1;j<runs.length&&span<=width;j++){
   const next=runs[j]
   if(next.name==='the steps')break
   if(next.name===run.name){
    run.metres+=span+next.metres
    run.end=next.end
    runs.splice(i+1,j-i)
    j=i;span=0
   }else{
    if(!generic(next.name)&&next.metres>16)break
    span+=next.metres
   }
  }
 }
 for(let i=runs.length-1;i>=0&&runs.length>1;i--){
  const r=runs[i]
  if(r.name==='the steps'||r.metres>(generic(r.name)?mode==='car'?9:24:7))continue
  const prev=runs[i-1],next=runs[i+1]
  if(!prev){
   next.start=r.start;next.metres+=r.metres
  }else{
   prev.end=r.end;prev.metres+=r.metres
  }
  runs.splice(i,1)
 }
 return runs
}
export function describe(mode:Surface,route:Route,destination:Point){
 const {points}=route
 const names=['East','South-east','South','South-west','West','North-west','North','North-east']
 const steps:string[]=[]
 // Average over the approach and departure instead of reading a short
 // perpendicular join from the pavement to the snapped centre line.
 function heading(i:number,dir:number){
  const [x,z]=points[i]
  let j=i
  do j+=dir
  while(j>0&&j<points.length-1&&distance(points[i],points[j])<14)
  return Math.atan2((points[j][1]-z)*dir,(points[j][0]-x)*dir)
 }
 const angle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
 const runs=stretches(route,mode)
 let previous=''
 for(const run of runs){
  const name=run.name||(mode==='foot'?'the path':'')
  let start=run.start,span=0
  for(let j=run.start+1;j<=run.end;j++){
   span+=distance(points[j-1],points[j])
   if(j!==run.end){
    if(span<24||distance(points[j],points[run.end])<20)continue
    if(Math.abs(angle(heading(j,-1),heading(j,1)))<1.3)continue
   }
   const bearing=heading(start,1)
   const turn=start?angle(heading(start,-1),bearing):0
   const direction=names[(Math.round(bearing*4/Math.PI)+8)%8]
   const verb=Math.abs(turn)>2.82?'U-turn':Math.abs(turn)<.41?'Continue':turn>0?'Right':'Left'
   const action=!steps.length?direction+(name?' on '+name:''):
    !name?(verb==='Right'||verb==='Left'?'Turn '+verb.toLowerCase():verb):
    verb==='Continue'?'Follow '+name:verb+(name===previous?' on ':' onto ')+name
   steps.push(action+' · '+measure(span))
   previous=name;span=0;start=j
  }
 }
 const gap=distance(points.at(-1)!,destination)
 if(gap>20)steps.push((mode==='foot'?'Nearest path':'Nearest access')+' · '+measure(gap)+' from pin')
 if(!steps.length)steps.push('At destination')
 return steps
}
