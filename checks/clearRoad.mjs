// Rerun the recorded race inputs with the full street and parked vehicle
// collision grid enabled. No changes to the reference times or driver.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
try{
 const [{TileWorld},{clearance},{stock},{driveCourse},{courses,finished},{Car},{tunings}]=await Promise.all(
  ['src/world/tiles','src/world/clearance','src/world/parking','checks/drivers/driver','src/game/race','src/move/car','src/move/options'].map(path=>server.ssrLoadModule('/'+path+'.ts')))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 for(const id of w.index.tiles)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const rides=stock(w,new Vector3(),18000)
 const {blocked}=clearance(w,()=>rides)
 for(const {position:{x,y,z}} of rides)assert.ok(blocked(x,y+.1,z,.3,1))
 const problems=[]
 for(const r of courses)for(const mode of ['hatch','bike']){
  const inputs=[]
  const track=driveCourse(r,mode,inputs)
  const [,x,y,z,angle]=track[0]
  const car=new Car(w)
  car.position.set(x,y,z);car.angle=angle;car.tune=tunings[mode]
  car.kind=mode==='bike'?'bike':'car'
  car.blocked=blocked
  let i=0
  for(const input of inputs){
   car.step(input);i++
   if(i%6===0){
    const [,a,,b]=track[i/6]
    if(Math.hypot(a-car.position.x,b-car.position.z)>.01){
     problems.push([r.to,mode,i,car.position.toArray()])
     break
    }
   }
  }
  const ok=finished(r,[car.position.x,car.position.z])
  console.log(mode,r.to,i,ok)
  if(!ok&&i===inputs.length)problems.push([r.to,mode,i,car.position.toArray()])
 }
 assert.deepEqual(problems,[])
}finally{await server.close()}
