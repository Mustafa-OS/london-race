// Replay the Grand Tour approach to the railway viaduct in Southwark.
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
 const r=rounds.find(c=>c.id==='grand')
 const line=coursePath(new Roads(read('map/roads.json')),r)
 const apex=[1251.18,-517.62]
 const i=line.reduce((b,p,j)=>distance(p,apex)<distance(line[b],apex)?j:b,0)
 assert(distance(line[i],apex)<5)
 let start=i,end=i
 while(start>0&&distance(line[start],apex)<120)start--
 while(end<line.length-1&&distance(line[end],apex)<55)end++
 const path=line.slice(start,end+1)
 for(const id of world.index.tiles)world.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const {blocked}=clearance(world,()=>[])
 function drive(track,model,wet,plan,boost,approach){
  const car=new Car(world)
  car.tune=commission(model,wet)
  car.radius=model.w-.043;car.reach=model.l-car.radius+.015
  car.blocked=blocked
  const [x,z]=approach===0?path[0]:[1246.9,-522.66]
  car.position.set(x,world.heightAt(x,z),z)
  car.angle=approach===0?launchHeading({start:path[0]},path):approach
  car.speed=approach===0?car.tune.max:4.42
  car.boost.reset(true)
  if(boost){car.boost.add();car.boost.add()}
  const ai=pilot(track,car,...plan)
  for(let step=0;step<1300;step++){
   const control=ai.control()
   if(ai.index>track.last-8)return
   if(boost&&Math.abs(control.steer)<.49)control.boost=true
   car.step(control)
   if(car.speed<0||car.falls)break
  }
  return [model.id,wet,plan[0],boost,approach,Math.round(car.position.x),Math.round(car.position.z)]
 }
 const plans=[[26,.39,1.26],[38,.39,1.53],[58,.39,1.53]]
 const faults=[]
 let count=0
 for(const approach of [0,-1.95,-2.16,-2.34]){
 const track=survey(approach===0?path:[[1246.9,-522.66],...line.slice(i-1,end+1)])
 for(const model of garage)for(const wet of [0,.5,1])for(const plan of plans)for(const boost of [false,true]){
  const fail=drive(track,model,wet,plan,boost,approach)
  if(fail)faults.push(fail)
  count++
 }
 }
 console.log({count,failures:faults.length,examples:faults.slice(0,4)})
 assert.equal(faults.length,0)
}finally{await server.close()}
