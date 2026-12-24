import {stages} from '../world/millenniumRace'
import {courses,type Course,wrap,direction} from './race'
import {type Roads,distance} from './places'
import type {Point} from '../world/tiles'

export type Round=Course&{id:string,name:string,via:Point[],laps:number}
const make=(id:string,name:string,from:string,to:string,par:number,points:Point[],laps=1):Round=>({
 id,name,from,to,par,start:points[0],end:points.at(-1)!,via:points.slice(1,-1),laps
})
const eye:Point=[251.84,-269.2],trafalgar:Point=[-486.94,-725.53]
const original=['Cross City','South Bank']
const palace:Point=[-1325.2,-39.94],square:Point=[-473.53,-746.46],west:Point=[-204.7,-19.03],
 circus:Point=[-943.26,-1015.29],corner:Point=[-2185.38,-173.65],stPauls:Point=[1555.44,-1436.71],
 tower:Point=[3075.74,-1056.72],tate:Point=[1540.99,-700.96],shard:Point=[2377.73,-510.61]
export const rounds:Round[]=[
 make('clock-strand','Clockwork','Big Ben','Strand',96,[west,eye,[482.8,-542.5],[175,-1065],[-245.3,-921.38]]),
 make('mall-west','The Mall','Buckingham Palace','Big Ben',88,[palace,square,west]),
 ...courses.slice(2,4).map((r,i)=>({...r,par:[304.44,147.4][i],name:original[i],id:'classic-'+(i+3),via:[],laps:1})),
 make('bridge-embankment','The Embankment','Tower Bridge','Embankment',209,[[3173.07,-615.04],[1577.11,-1286.45],[1401.46,-850.49],[-62.4,-712.83]]),
 make('regent-eye','Regent Rush','Piccadilly Circus','London Eye',96,[circus,trafalgar,west,eye]),
 make('city','Cathedral Run',"St Paul's",'Tower Bridge',114,[stPauls,tower,[3116.04,-468.27]]),
 make('gallery-shard','Gallery Row','London Eye','The Shard',126,[eye,tate,shard]),
 make('park-square','Park Lane','Hyde Park','Trafalgar Square',112,[[-2389.36,-191.47],corner,circus,trafalgar]),
 make('royal','Royal Circuit','Buckingham Palace','St James’s Park',279,[palace,square,[-346.22,61.01],[-1341.75,91.48],palace],2),
 make('arches','Two Bridges','Westminster Bridge','Waterloo Bridge',305,[west,[251.84,-269.2],[482.8,-542.5],[175,-1065],[-451.03,-686.75],west],2),
 make('grand','London Grand Tour','Hyde Park Corner','The Shard',272,[corner,palace,square,west,[251.84,-269.2],tate,shard])
]

// Preserve the track numbers used by room messages, images and existing records.
export const openingRound=rounds.findIndex(r=>r.id==='bridge-embankment')

export function coursePath(roads:Roads,r:Round){
 const nodes=[r.start,...r.via,r.end]
 const path:Point[]=[r.start]
 const append=(p:Point)=>{
  if(path.length>1&&distance(path.at(-2)!,p)<.05)path.pop()
  else if(distance(path.at(-1)!,p)>.05)path.push(p)
 }
 for(let i=1;i<nodes.length;i++){
  const route=r.id==='bridge-embankment'&&i===2
   ?stages.map(([x,z]):Point=>[x,z])
   :roads.surface().route(nodes[i-1],nodes[i])
  if(route.length<2&&distance(nodes[i-1],nodes[i])>30)throw Error('No surface road to '+r.to)
  for(const p of route)append(p)
 }
 append(r.end)
 // On Pall Mall East the racing line leaves the outside lamp behind
 // before rejoining the road centre. Keep both parallel lanes separate.
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i]
  if(distance(p,[-691.94,-764.07])<.12&&distance(q,[-652.07,-758.41])<.12){
   path.splice(i,0,[-682.5,-761.56],[-673.48,-760.55])
   break
  }
 }
 // Insert the exact tie-in where an unusually long edge crosses the
 // northern joint. Both directions share the same surveyed abutment.
 const along=([x,z]:Point)=>-.36356*(x-3173.07)+.93156*(z+615.04)
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i]
  if(p[0]<3215||q[0]<3215)continue
  if((along(p)+232)*(along(q)+232)<0){
   path.splice(i++,0,[3173.07-.93156*12.72+.36356*232,-615.04-.93156*232-.36356*12.72])
  }
 }
 return path.map((p,i)=>{
  // Keep the line over the Blackfriars carriageway until the end of
  // the raised slab. The surveyed lane drifts into the western footway.
  if(r.id==='bridge-embankment'&&p[0]>1128&&p[0]<1146&&p[1]<-1145&&p[1]>-1205){
   const d=Math.abs(p[1]+1183)
   return [p[0]+5.2*Math.max(0,1-d/(p[1]<-1183?22:38)),p[1]] as Point
  }
  // Fit both directions to the centre of the skew northern bridge
  // approach, rather than following one of its split OSM carriageways.
  if(i>0&&i<path.length-1&&p[0]>3215&&p[1]<-764){
   const m=-.36356*(p[0]-3173.07)+.93156*(p[1]+615.04)
   if(m>=-232&&m<=-163){
    const u=12.72*(m+163)/69
    return [3173.07+.93156*u-.36356*m,-615.04+.93156*m+.36356*u] as Point
   }
  }
  // Keep the outside car clear of the parapet at the north end of
  // Waterloo Bridge and the litter bin on the inside of Admiralty Arch.
  // Follow the driving lane through these offsets in the mapped centre.
  if(r.id==='arches'||r.id==='clock-strand'){
   if(distance(p,[170.03,-1062.09])<.1)return [171.45,-1062.94] as Point
   if(distance(p,[165.96,-1067.18])<.1)return [167.16,-1067.9] as Point
  }
  if(r.id==='mall-west'){
   if(distance(p,[-504.75,-671.44])<.1)return [-504.15,-670.78] as Point
   if(distance(p,[-500.52,-677.4])<.1)return [-499.19,-676.84] as Point
   if(distance(p,[-498.33,-686.29])<.1)return [-497.48,-685.97] as Point
  }
  // Set a later apex clear of the roadworks on Buckingham Gate.
  if(r.id==='royal'&&distance(p,[-1357.57,94.47])<.1)return [-1356.38,94.73] as Point
  if(!i||i===path.length-1||distance(p,square)>55)return p
  // Smooth the changes in direction across the wide Charing Cross junction.
  const a=path[i-1],b=path[i+1]
  const x=(a[0]+2*p[0]+b[0])/4,z=(a[1]+2*p[1]+b[1])/4
  // The southbound exit curls back past a lamp on the outside kerb.
  // Take the inside of the traffic lane and blend back to centre over 15 m.
  if(r.id==='arches'){
   const d=Math.hypot(x+463.7,z+703.08)
   if(d<15)return [x+.96*(1+Math.cos(Math.PI*d/15)),z] as Point
  }
  return [x,z] as Point
 })
}
export function racePath(path:Point[],laps:number){
 const all=path.slice()
 for(let i=1;i<laps;i++)all.push(...path.slice(1))
 return all
}
export function survey(path:Point[]){
 const points:Point[]=[path[0]],metres=[0]
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],len=distance(path[i-1],path[i]),n=Math.ceil(len)
  for(let j=1;j<=n;j++){
   points.push([x+(u-x)*j/n,z+(v-z)*j/n])
   metres.push(metres.at(-1)!+len/n)
  }
 }
 const last=points.length-1
 const at=(i:number)=>points[Math.min(last,Math.max(0,i))]
 const bends=points.map((p,i)=>i<3||i+3>last?0:wrap(direction(at(i-3),p)-direction(p,at(i+3))))
 const total=metres[last]
 return {points,at,bends,metres,total,last}
}
export type Survey=ReturnType<typeof survey>
