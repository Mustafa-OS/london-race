import {createServer} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {randomDrive} from './drivers/random.mjs'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {TileWorld}=await server.ssrLoadModule('/src/world/tiles.ts')
 const {Car}=await server.ssrLoadModule('/src/move/car.ts')
 const {tunings}=await server.ssrLoadModule('/src/move/options.ts')
 const json=p=>JSON.parse(readFileSync('public'+p,'utf8'))
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async p=>json(p))
 for(const id of w.index.tiles)w.loaded.set(id,json('/tiles/'+id+'/collision.bin'))
 const c=new Car(w),driver=randomDrive(c,json('/map/roads.json').nodes)
 const jumps=[],data=[]
 for(let i=0;i<Number(process.argv[2]||60);i++){
  const {a,b,mode,angle}=driver.next(i)
  c.position.copy(w.safeSpotNear(a,b));c.angle=angle
  c.tune=tunings[mode];c.kind=mode==='bike'?'bike':'car';c.speed=c.steer=0
  while(driver.count<3600){
   const input=driver.input(),old=c.position.clone(),falls=c.falls
   c.step(input)
   if(Math.abs(old.y-c.position.y)>1&&c.falls===falls){
    jumps.push({i,step:driver.count,old:old.toArray(),p:c.position.toArray(),before:w.surface(old.x,old.z,old.y),after:w.surface(c.position.x,c.position.z,c.position.y)})
   }
  }
  data.push({...driver.metrics,falls:c.falls,start:[a,b],end:c.position.toArray()})
 }
 console.log(data.at(-1),jumps.length,jumps.slice(0,2))
 writeFileSync('checks/out/replay.json',JSON.stringify({data,jumps},null,2))
 assert.equal(jumps.filter(p=>p.before.kind<0||p.after.kind<0).length,0)
}finally{await server.close()}
