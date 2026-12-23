import type {DriveInput} from '../../src/move/input'
import {readFileSync} from 'node:fs'
import {TileWorld,type Point} from '../../src/world/tiles'
import {Car} from '../../src/move/car'
import {tunings,boatStep,optionsAt} from '../../src/move/options'
import {mooring} from '../../src/move/mooring'
import {Roads,distance} from '../../src/game/places'
import {direction,wrap,type Course} from '../../src/game/race'
import type {Sample} from '../../src/game/ghost'
const read=(p:string)=>JSON.parse(readFileSync('public'+p,'utf8'))
const roads=new Roads(read('/map/roads.json'))
// Prefer continuous surface roads to tunnels with steep approaches.
for(const [a,b,,k] of roads.graph.edges)if(k<0){
 roads.adj[a]=roads.adj[a].filter(n=>n!==b)
 roads.adj[b]=roads.adj[b].filter(n=>n!==a)
}
const world=new TileWorld(read('/tiles/index.json'),read('/map/places.json'),async p=>read(p))
for(const id of world.index.tiles)world.loaded.set(id,read('/tiles/'+id+'/collision.bin'))
export function trace(path:Point[]){
 const points:Point[]=[path[0]]
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],d=Math.ceil(distance(a,b))
  for(let j=1;j<=d;j++)points.push([a[0]+(b[0]-a[0])*j/d,a[1]+(b[1]-a[1])*j/d])
 }
 return points
}
export function driveCourse(course:Course,mode:'hatch'|'bike'|'boat',inputs?:DriveInput[]){
 const c=new Car(world),run:Sample[]=[]
 let ticks=0
 const here=():Point=>[c.position.x,c.position.z]
 const [x,z]=course.start
 c.position.set(x,world.heightAt(x,z),z)
 function leg(route:Point[],kind:typeof mode,radius:number){
  c.tune=tunings[kind];c.kind=kind==='hatch'?'car':kind
  c.speed=c.steer=0
  const pts=trace(route)
  const at=(i:number)=>pts[Math.min(pts.length-1,Math.max(0,i))]
  const target=at(pts.length-1)
  c.angle=direction(here(),at(8))
  const limits=pts.map((p,i)=>{
   if(i<3||i+3>=pts.length||kind==='boat')return c.tune.max
   const bend=Math.abs(wrap(direction(at(i-3),p)-direction(p,at(i+3))))
   return Math.min(c.tune.max,Math.sqrt(44/Math.max(.01,bend)))
  })
  for(let i=limits.length-2;i>=0;i--)limits[i]=Math.min(limits[i],Math.sqrt(limits[i+1]**2+1.35*c.tune.brake*distance(at(i),at(i+1))))
  let i=0,last=0,stuck=0
  const save=()=>run.push([ticks/60,c.position.x,c.position.y,c.position.z,c.angle,kind])
  while(distance(here(),target)>=radius){
   if(ticks%6===0)save()
   const p=here()
   for(let j=i+1;j<=Math.min(i+12,pts.length-1);j++)if(distance(p,pts[j])<distance(p,pts[i]))i=j
   if(i>last){last=i;stuck=0}
   if(++stuck>300||c.falls||ticks>56000)throw Error(course.to+' '+mode+' stalled '+p.map(Math.round)+' aim '+at(i+5).map(Math.round)+' step '+ticks+' falls '+c.falls)
   const delta=wrap(c.angle-direction(p,at(i+Math.round(3+Math.abs(c.speed)*.39))))
   const v=limits[i]*Math.max(.3,Math.cos(delta))
   const input={throttle:+(c.speed<v),brake:+(c.speed>v+.35),steer:Math.min(1,Math.max(-1,delta*4.5)),handbrake:false}
   inputs?.push(input)
   if(kind==='boat')boatStep(c,input)
   else c.step(input)
   ticks++
  }
  save()
 }
 if(mode==='boat'){
  const a:Point=[2923.18,-803.81],b:Point=[-131.91,-108.67]
  const transfer=(p:Point)=>{
   if(!optionsAt(here(),[{p,offers:['boat','bike'],radius:78}]).length)throw Error('missed pier')
   ticks+=60
  }
  leg([here(),[2911,-913],[2910,-898],[2905,-874]],'hatch',2);transfer(a)
  c.position.copy(mooring(world,a)!)
  leg([here(),[2850,-744],[2600,-780],[2285,-888],[2055,-962],[1810,-965],[1554,-1030],[1300,-990],[1050,-986],[760,-915],[457,-825],[150,-653],[-8,-475],[-58,-283],b],'boat',72)
  transfer(b)
  c.position.copy(world.safeSpotNear(...b))
  leg([here(),course.end],'bike',28)
 }else leg([here(),...roads.route(course.start,course.end)],mode,28)
 return run
}
