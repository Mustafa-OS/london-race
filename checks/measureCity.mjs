import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three/webgpu'
const read=path=>readFileSync('public/'+path)
const data=path=>JSON.parse(read(path))
const s=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
const load=n=>s.ssrLoadModule('/src/world/'+n+'.ts')
try{
 const {TileWorld}=await load('tiles'),{unpack}=await load('readTile'),{pedestrianFlow}=await load('pedestrians')
 const {flow}=await load('lanes'),{bakeLanes}=await load('laneGraph')
 const w=new TileWorld({water:0,tiles:[]},data('map/places.json'))
 w.loaded.set('-4_-5',data('tiles/-4_-5/collision.bin'))
 const {floor}=unpack(Uint8Array.from(read('tiles/-4_-5/near.glb')).buffer,'near')
 w.pavement=(i,j)=>i===-4&&j===-5?floor:undefined
 const roads=bakeLanes(data('map/roads.json'),w.places.signals)
 const walk=pedestrianFlow(w),traffic=flow(roads,w)
 const pos=new Vector3(-870,20,-1128),v=new Vector3()
 let cars=0,peds=0
 for(let i=0;i<3600;i++){
  const begin=performance.now()
  const actors=traffic.update(pos,v,0,'car',.1,i/10,[],walk.agents)
  const mid=performance.now()
  walk.update(pos,v,.1,i/10,actors,'taxi',0)
  cars+=mid-begin;peds+=performance.now()-mid
  if(i%1200===1199){
   console.log(i,{cars,peds,count:actors.length,people:walk.agents.length})
   cars=peds=0
  }
 }
}finally{await s.close()}
