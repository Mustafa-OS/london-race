// Stress the tight turn off the Charing Cross junction at racing speed.
// Keep the street geometry, fixtures, car sizes and physics from the game.
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const load=p=>server.ssrLoadModule('/'+p+'.ts')
 const {Roads,distance}=await load('src/game/places')
 const {rounds,coursePath,survey}=await load('src/game/rounds')
 const {garage,commission}=await load('src/game/garage')
 const {launchHeading}=await load('src/game/race')
 const {TileWorld}=await load('src/world/tiles')
 const {clearance}=await load('src/world/clearance')
 const {Car}=await load('src/move/car')
 const {pilot}=await load('checks/drivers/pilot')
 const read=p=>JSON.parse(readFileSync('public/'+p,'utf8'))
 const world=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const r=rounds.find(c=>c.id==='arches')
 const line=coursePath(new Roads(read('map/roads.json')),r)
 const i=line.findIndex(p=>distance(p,[-463.7,-703.08])<4)
 assert(i>0)
 const apex=[-463.7,-703.08]
 let start=i,end=i
 while(start>0&&distance(line[start],apex)<120)start--
 while(end<line.length-1&&distance(line[end],apex)<55)end++
 const path=line.slice(start,end+1)
 for(const id of world.index.tiles)world.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const {blocked}=clearance(world,()=>[])
 function drive(track,model,wet,plan,boost){
  const car=new Car(world)
  car.tune=commission(model,wet)
  car.radius=model.w-.043;car.reach=model.l-car.radius+.015
  car.blocked=blocked
  const [x,z]=path[0]
  car.position.set(x,world.heightAt(x,z),z)
  car.angle=launchHeading({start:path[0]},path)
  car.speed=car.tune.max
  if(boost){car.boost.add();car.boost.add()}
  const ai=pilot(track,car,...plan)
  for(let step=0;step<1300;step++){
   const control=ai.control()
   if(ai.index>track.last-8)return
   if(boost&&Math.abs(control.steer)<.49&&car.speed<26)control.boost=true
   car.step(control)
   if(car.speed<0||car.falls)break
  }
  return [model.id,wet,plan[0],boost,Math.round(car.position.x),Math.round(car.position.z)]
 }
 const plans=[[26,.39,1.26],[38,.39,1.53],[58,.39,1.53]]
 const faults=[]
 let count=0
 const track=survey(path)
 for(const model of garage)for(const wet of [0,.5,1])for(const plan of plans)for(const boost of [false,true]){
  const fail=drive(track,model,wet,plan,boost)
  if(fail)faults.push(fail)
  count++
 }
 console.log({count,failures:faults.length,examples:faults.slice(0,4)})
 assert.equal(faults.length,0)
}finally{await server.close()}
