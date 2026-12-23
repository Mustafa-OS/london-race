// Once only. Intentionally refuses to replace the agreed baselines.
import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {TileWorld}=await server.ssrLoadModule('/src/world/tiles.ts')
 const json=p=>JSON.parse(readFileSync('public'+p,'utf8'))
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async p=>json(p))
 for(const id of w.index.tiles)w.loaded.set(id,json('/tiles/'+id+'/collision.bin'))
 const height=(x,z)=>w.heightAt(x,z)
 const eye=1.64
 const views=[]
 function shot(name,category,x,z,u,v,focus=2,fov=61,detail={}){
  const y=height(x,z)
  const camera=[x,y+eye,z,u,y+focus,v,fov].map(n=>+n.toFixed(4))
  views.push({name,category,camera,...detail})
 }
 for(const row of [
  ['big-ben',22,-6.3,-226,12,28,44],
  ['parliament',66,-2,-192,156,19,50],
  ['abbey',-545,79,-419,155,25,53],
  ['palace',-1327,-22,-1425,-28,13,51],
  ['trafalgar',-480,-692,-481,-787,23,54],
  ['piccadilly',-915,-990,-945,-1031,8,62],
  ['pauls',1590,-1419,1558,-1493,34,69],
  ['tower',3114.52,-465,3191,-660,25,55],
  ['eye',-168,-264,104,-293,61,42],
  ['hyde',-2370,-160,-2365,-189,2,62]
 ]){
  const [name,...args]=row
  shot(name,'landmark',...args)
 }
 const {nodes,edges}=json('/map/roads.json')
 const seed=20261223
 let s=seed
 const rand=()=>(s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296
 // Stratify the entire launch rectangle. Eligible edges are ordinary surface
 // streets with a clear centre line, never selected by a rendered result.
 for(let j=0;j<2;j++)for(let i=0;i<6;i++){
  const west=-3800+i*1200,north=-1730+j*1020
  const eligible=edges.filter(([a,b,width,kind])=>{
   const [x,z]=nodes[a],[u,v]=nodes[b]
   return x>=west&&x<west+1200&&z>=north&&z<north+1020&&kind===0&&width>=5&&width<=12&&Math.hypot(x-u,z-v)>12&&
    !w.solid(x,z,1.15)&&!w.wet(x,z)&&w.surface(x,z).kind===0
  })
  if(!eligible.length)throw Error('no streets')
  const [a,b,width]=eligible[Math.floor(rand()*eligible.length)]
  const [x,z]=nodes[a],[u,v]=nodes[b],side=rand()<.5?1:-1
  shot('street-'+String(1+j*6+i).padStart(2,'0'),'street',x,z,u-(v-z)*.22*side,v+(u-x)*.22*side,eye+Math.hypot(x-u,z-v)*.052,64,{edge:[a,b],width})
 }
 shot('westminster-entry','tube',-245,-15,-251,-30.41,2,60,{station:'Westminster'})
 shot('circus-entry','tube',-924,-984,-915.11,-996.04,2,63,{station:'Piccadilly Circus'})
 views.push({name:'jubilee',category:'tube',carriage:'Jubilee',camera:[0,1.64,1.92,0,1.48,-6,71]},
  {name:'piccadilly-train',category:'tube',carriage:'Piccadilly',camera:[.25,1.64,2,-1.07,1.21,.08,70]})
 shot('hatch','vehicle',38,-10.7,42,-7,.93,47,{vehicle:'hatch',park:[42,-7,Math.PI/2-.019]})
 shot('bike','vehicle',40.15,-9.05,42,-7,1,48,{vehicle:'bike',park:[42,-7,Math.PI/2-.019]})
 for(const [name,centre,scale] of [['atlas',[-210,-690],1920/7950],['local',[-210,-90],1.2]]){
  views.push({name,category:'map',centre,scale})
 }
 writeFileSync('checks/views.json',JSON.stringify({seed,width:1920,height:1080,eye,views},null,2)+'\n',{flag:'wx'})
 for(const v of views)console.log(v.name,v.camera?.slice(0,3)??v.centre)
}finally{await server.close()}
