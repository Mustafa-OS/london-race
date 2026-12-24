// Offline site survey. Run with --write to refresh the shipped, deterministic
// sign list. A normal run audits that list without modifying the project.
import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
import assert from 'node:assert/strict'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
const file='src/world/roadNames.json'
const round=n=>Math.round(n*100)/100
const distance=([x,z],[a,b])=>Math.hypot(a-x,b-z)
const nearest=(p,list)=>list.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b)
try{
 const [{TileWorld},{clearance},{stock},{unpack},{entrances,streetSigns},{Roads},{rounds,coursePath,survey}]=await Promise.all([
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
 const course=tracks.flatMap(path=>path.filter((_,i)=>i%2===0)) const {names,classes}=roads.graph
 const grid=items=>{
  const bins=new Map()
  function key(x,z){return Math.floor(x/40)*512+Math.floor(z/40)}
  function add(item){
   const k=key(...item)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(item)
  }
  items.forEach(add)
  return {add,near([x,z],d=1){
   const out=[]
   for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
    const a=bins.get(key(x+40*i,z+40*j))
    if(a)out.push(...a)
   }
   return out
  }}
 }
 const route=grid(course),reserved=grid([...streetSigns.map(s=>[s.x,s.z]),...entrances.map(s=>s.pt)])
 const active=grid([]),sites=[],degree=nodes.map(()=>0)
 const labels=[]
 const options=[]
 for(const [a,b,width,level,,,c] of edges)if(!level&&classes[c]!=='service'){degree[a]++;degree[b]++}
 for(const [a,b,width,level,,name,c] of edges){
  if(level||!names[name]||width<4||/track|service/.test(classes[c]))continue
  const p=nodes[a],q=nodes[b],length=distance(p,q)
  if(length<3)continue
  const dx=(q[0]-p[0])/length,dz=(q[1]-p[1])/length
  for(let t=length/2%35;t<=length;t+=35){
   const x=p[0]+t*dx,z=p[1]+t*dz
   const race=route.near([x,z]).some(r=>distance(r,[x,z])<12)
   options.push({x,z,width,dx,dz,name,race,score:(race?20:0)+(degree[a]>=3||degree[b]>=3?4:0)+Math.min(14,width)*.4+Math.min(42,length)*.05})
  }
 }
 for(const {x,z,width,dx,dz,name,race} of options.sort((a,b)=>b.score-a.score)){
  const min=race?42:72
  const near=active.near([x,z],4)
  if(near.some(p=>distance(p,[x,z])<(p[3]===name?min*2:min)-6))continue
  let ok=false
  for(const side of [-1,1]){
   for(const shift of [1.65,2.15,2.7,3.3,3.9,4.65,5.3,6.2]){
    const across=(width/2+shift)*side
    const a=round(x+dz*across),b=round(z-dx*across),pt=[a,b]
    if(near.some(p=>distance(p,pt)<(p[3]===name?min*2:min)))continue
    if(reserved.near(pt).some(p=>distance(p,pt)<8.6)||route.near(pt).some(p=>distance(p,pt)<4.85))continue
    const c=floor(a,b)
    if(!c||![13,14].includes(c.finish)||blocked(a,c.y+.02,b,.37,2.75)||blocked(a,c.y+2.28,b,1.28,1.08))continue
    if([-1.01,1.01].some(t=>![13,14].includes(floor(a+dz*t,b-dx*t)?.finish)))continue
    const angle=Math.round(Math.atan2(dx,dz)*10000)/10000
    if(!labels.includes(names[name]))labels.push(names[name])
    active.add([a,b,angle,name])
    sites.push([a,b,angle,labels.indexOf(names[name]),round(c.y)])
    ok=true;break
   }
   if(ok)break
  }
 }
 console.log('Street plates',sites.length,'distinct names',labels.length)
 const coverage=tracks.map(path=>sites.filter(p=>path.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<25**2)).length)
 console.log('Per course within 25m',coverage.join(','))
 assert(coverage.every(n=>n>=2))
 const result={labels,sites}
 if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(result)+'\n')
 else assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),result)
}finally{await server.close()}
