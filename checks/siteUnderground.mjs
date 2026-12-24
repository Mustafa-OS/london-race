// Offline site survey. Run with --write to refresh the shipped, deterministic
// sign list. A normal run audits that list without modifying the project.
import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
import assert from 'node:assert/strict'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
const file='src/world/undergroundSigns.json'
const round=n=>Math.round(n*100)/100
const distance=([x,z],[a,b])=>Math.hypot(a-x,b-z)
const nearest=(p,list)=>list.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b)
try{
 const [{TileWorld},{clearance},{stock},{unpack},{entrances},{Roads},{rounds,coursePath,survey}]=await Promise.all([
  'world/tiles','world/clearance','world/parking','world/readTile','world/stations','game/places','game/rounds',
 ].map(path=>server.ssrLoadModule('/src/'+path+'.ts')))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 for(const id of w.index.tiles)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const rides=stock(w,new Vector3(),18000)
 const {blocked}=clearance(w,()=>rides)
 const floor=(x,z)=>{
  const id=Math.floor(x/250)+'_'+Math.floor(z/250)
  if(!w.drawn.has(id)&&w.loaded.has(id)){
   const bytes=readFileSync('public/tiles/'+id+'/near.glb')
   const {floor}=unpack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'near')
   w.drawn.set(id,{floor})
  }
  return w.contact(x,z)
 }
 const roads=new Roads(read('map/roads.json')).surface()
 const {nodes,edges}=roads.graph
 const tracks=rounds.map(r=>survey(coursePath(roads,r)).points)
 const course=tracks.flatMap(path=>path.filter((_,i)=>i%2===0))
 const stations=w.places.stations
 const {lines}=read('map/rail.json')
 const names=stations.map(([,,name])=>({name,colours:lines.filter(l=>l.stops.includes(name)).map(l=>l.color)}))
 const mouths=[]
 for(const [x,z,label] of w.places.entrances){
  if(/Aldgate East|DLR/.test(label))continue
  const point=[x,z]
  const model=entrances.find(e=>distance(e.pt,point)<2)
  const explicit=stations.find(([,,name])=>label===name||label.startsWith(name+' '))
  const station=explicit??nearest(point,stations)
  // Ignore remote unlabelled pedestrian subways. Named entrances take
  // precedence over geometric proximity, especially at Bank / Monument.
  if(!model&&!explicit&&distance(point,station)>155&&label!=='Hanover Square')continue
  const name=model?.name??(label==='Hanover Square'?'Bond Street':station[2])
  mouths.push({point,index:names.findIndex(s=>s.name===name),model})
 }
 const streets=[],adj=nodes.map(()=>[])
 for(const [a,b,width,level] of edges){
  if(level!==0)continue
  const [x,z]=nodes[a],[u,v]=nodes[b],length=distance(nodes[a],nodes[b])
  if(length<.15)continue
  const dx=(u-x)/length,dz=(v-z)/length
  streets.push({a,b,x,z,dx,dz,width,length})
  adj[a].push(b)
  adj[b].push(a)
 }
 function near(point){
  let best,d=Infinity
  for(const road of streets){
   const {x,z,dx,dz,length}=road
   const t=Math.min(length,Math.max(0,(point[0]-x)*dx+(point[1]-z)*dz))
   const dist=Math.hypot(x+t*dx-point[0],z+t*dz-point[1])
   if(dist<d){best=road;d=dist}
  }
  return best
 }
 // Walk the street network outward from every mapped entrance. Wayfinders
 // point along the correct block even when the station lies beyond a bend.
 const best=[],queue=[]
 const offer=(node,d,mouth)=>{
  if(d>245||best[node]?.d<=d)return
  const item={node,d,mouth}
  best[node]=item
  queue.push(item)
 }
 for(const mouth of mouths){
  const {a,b}=near(mouth.point)
  for(const i of [a,b])offer(i,distance(mouth.point,nodes[i]),mouth)
 }
 for(const item of queue){
  const {node,d,mouth}=item
  if(best[node]!==item)continue
  for(const i of adj[node])offer(i,d+distance(nodes[node],nodes[i]),mouth)
 }
 const sites=[]
 function add(origin,mouth,dx,dz,reach,minimum,way=0){
  const local=course.filter(p=>distance(origin,p)<reach+6)
  const nearby=sites.filter(s=>distance(origin,s)<reach+minimum)
  const angle=Math.round(Math.atan2(dx,dz)*10000)/10000
  for(let r=0;r<=reach;r+=.65){
   const n=Math.ceil(r*7)+1
   for(let k=0;k<n;k++){
    const x=round(origin[0]+r*Math.sin(2*Math.PI*k/n)),z=round(origin[1]+r*Math.cos(2*Math.PI*k/n))
    if(nearby.some(s=>distance([x,z],s)<minimum)||local.some(s=>distance([x,z],s)<4.35))continue
    if(entrances.some(e=>distance([x,z],e.exit)<3.8||distance([x,z],e.pt)<3.5))continue
    // At a covered arcade, the cornice projects beyond the collision wall.
    // Allow for the full 1.32 m half-span of the enamel case and its cap.
    if(mouth.model?.type==='arcade'){
     const {angle,pt}=mouth.model
     if((x-pt[0])*Math.sin(angle)+(z-pt[1])*Math.cos(angle)<2.8)continue
    }
    const c=floor(x,z)
    if(!c||![13,14].includes(c.finish)||blocked(x,c.y+.02,z,.45,2.72)||blocked(x,c.y+2.48,z,1.39,1.48))continue
    if([-1.16,1.16].some(a=>!([13,14].includes(floor(x+dz*a,z-dx*a)?.finish))))continue
    sites.push([x,z,angle,mouth.index,...mouth.point,way])
    return true
   }
  }
  return false
 }
 // Preserve room for existing station architecture, kiosks and stairwells.
 // Give secondary exits their own plate when they are on a different corner.
 for(const mouth of mouths.sort((a,b)=>Number(!!a.model)-Number(!!b.model))){
  const {dx,dz}=near(mouth.point)
  add(mouth.point,mouth,dx,dz,14,20)
 }
 function fingerpost(p){
  if(sites.some(s=>distance(s,p)<74))return
  const {a,b,x,z,dx,dz,length,width}=near(p)
  const t=Math.min(length,Math.max(0,(p[0]-x)*dx+(p[1]-z)*dz))
  const d0=(best[a]?.d??Infinity)+t,d1=(best[b]?.d??Infinity)+length-t
  const d=Math.min(d0,d1)
  if(d>245||d<38)return
  const {mouth}=best[d===d0?a:b]
  const sign=d===d0?-1:1
  for(const side of [1,-1]){
   const v=side*(width*.5+1.85),curb=[x+t*dx+v*dz,z+t*dz-v*dx]
   if(add(curb,mouth,sign*dx,sign*dz,5.2,74,Math.round(d/10)*10))break
  }
 }
 // Prioritise racing approaches before filling gaps on the surrounding roads.
 for(const path of tracks)for(let i=0;i<path.length;i+=17)fingerpost(path[i])
 for(const item of best)if(item&&item.d<225)fingerpost(nodes[item.node])
 const stationsCovered=new Set(sites.map(s=>s[3]))
 console.log('Stations',stationsCovered.size,'entrance plates',sites.filter(s=>!s[6]).length,'wayfinders',sites.filter(s=>s[6]).length)
 for(const [i,station] of names.entries())if(!stationsCovered.has(i))console.log('Missing',station.name)
 for(const [i,path] of tracks.entries()){
  const along=sites.filter(s=>path.some(([x,z])=>(x-s[0])**2+(z-s[1])**2<25**2))
  console.log(rounds[i].name,along.length,'street signs within 25 m')
 }
 const result={names,sites}
 if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(result)+'\n')
 else assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),result)
}finally{await server.close()}
