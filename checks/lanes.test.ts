import {expect,test} from 'vitest'
import {Vector3} from 'three/webgpu'
import {around,bakeLanes,lane as L,laneOffset} from '../src/world/laneGraph'
import {flow,restrictions,overlaps} from '../src/world/lanes'
import type {TileWorld} from '../src/world/tiles'
import type {Graph} from '../src/game/places'
import {readFileSync} from 'node:fs'

const sample:Graph={
 nodes:[[0,320],[140,320],[240,320],[140,410],[140,215]],names:['Main','Cross'],classes:['primary'],
 edges:[[0,1,7,0,0,0,0,2,20],[1,2,7,0,0,0,0,2,20],[3,1,8,0,1,1,0,2,30],[1,4,8,0,1,1,0,2,30]]
}
const network=bakeLanes(sample,[[126,320,-Math.PI/2,0],[140,332,0,20]])
const world={
 readyAt:()=>true,solid:()=>false,surface:()=>({y:3,kind:0}),contact:()=>null,wet:()=>false
} as unknown as TileWorld
function select(x:number,z:number,east:number){
 let at=0,d=Infinity
 const p=network.points
 around(network,x,z,3,i=>{
  if(p[i+L.dx]!==east)return
  const v=Math.hypot(p[i]-x,p[i+1]-z)
  if(v<d){at=i;d=v}
 })
 expect(at).toBeGreaterThan(0)
 return at
}
test('the directed graph respects one-way restrictions and favours the same street',()=>{
 const p=network.points
 around(network,140,320,85,i=>{
  if(p[i+L.one])expect(p[i+L.dz]).toBe(-1)
  if(p[i+L.next])expect(p[p[i+L.next]+L.street]).toBe(p[i+L.street])
 })
 expect(laneOffset(p,select(4,320,1),false,false)).toBeCloseTo(1.75)
 const {spawn}=flow(network,world)
 expect(spawn(select(70,320,1),1,'hatch',false,0)?.z).toBeCloseTo(318.25)
 expect(spawn(select(80,320,-1),2,'taxi',false,0)?.z).toBeCloseTo(321.75)
 expect(spawn(select(70,320,1),3,'bike',false,0)!.z).toBeLessThan(318)
 expect(spawn(select(140,400,0),4,'bus',false,0)!.x).toBeLessThan(140)
})
test('only the directed approach must stop, red + amber included',()=>{
 const p=network.points,i=select(100,320,1)
 expect(restrictions(p,i,0,1,'taxi',6).red).toBe(Infinity)
 expect(restrictions(p,i,0,19,'taxi',6).red+p[i]).toBeCloseTo(126-2.4-2.35)
 expect(restrictions(p,i,0,39,'taxi',6).red).toBeLessThan(24)
 expect(restrictions(p,select(150,320,-1),0,19,'taxi',6).red).toBe(Infinity)
 expect(restrictions(p,select(140,350,0),0,1,'van',6).red).toBeLessThan(16)
 expect(restrictions(p,select(140,350,0),0,21,'van',6).red).toBe(Infinity)
})
function fixture(){
 const f=flow(network,world),pos=new Vector3(80,3,280),v=new Vector3()
 f.update(pos,v,0,'car',0,18)
 f.cars.length=0
 for(const [i,x] of [102,88,65].entries())f.cars.push(f.spawn(select(x,320,1),i,'hatch',false,18)!)
 return {f,pos,v}
}
test('cars queue bumper-to-bumper at red, brake, then all move on green',()=>{
 const {f,pos,v}=fixture(),[a,b,c]=f.cars
 let closest=100
 for(let i=0;i<1200;i++){
  f.update(pos,v,0,'car',1/60,19+i/60)
  closest=Math.min(closest,a.x-b.x,b.x-c.x)
 }
 expect(closest).toBeGreaterThan(4.6)
 expect(a.x).toBeCloseTo(126-2.35-a.length,1)
 expect(c.x).toBeGreaterThan(109)
 expect([a,b,c].every(x=>x.braking&&x.speed<.02)).toBe(true)
 for(let i=0;i<540;i++)f.update(pos,v,0,'car',1/60,40+i/60)
 expect(c.x).toBeGreaterThan(133)
 expect(a.speed).toBeLessThanOrEqual(8.941)
})
test('a person crossing or the stationary player holds up approaching traffic',()=>{
 for(const where of ['driver','pedestrian']){
  const {f,pos,v}=fixture(),[a]=f.cars
  if(where==='driver')pos.set(134,3,318.25)
  const onFoot=where==='pedestrian'?[{x:133,y:3,z:318.25,crossing:true}]:[]
  for(let i=0;i<660;i++)f.update(pos,v,-Math.PI/2,'car',1/60,i/60,[],onFoot)
  expect(a.x).toBeGreaterThan(127)
  expect(a.x).toBeLessThan(130.5)
  expect(a.speed).toBeLessThan(.09)
 }
})
test('the real Westminster Bridge uses distinct bike and motor lanes and signal heads match roads',()=>{
 const graph=JSON.parse(readFileSync('public/map/roads.json','utf8'))
 const {signals}=JSON.parse(readFileSync('public/map/places.json','utf8'))
 const net=bakeLanes(graph,signals),p=net.points
 expect(net.west).toBeGreaterThan(0)
 const {spawn}=flow(net,world)
 const bus=spawn(net.west,-1,'bus',false,0)!,car=spawn(net.west,0,'electric',true,0)!,bike=spawn(net.west,1,'bike',false,0)!
 expect(bus.z-bike.z).toBeGreaterThan(3)
 expect(car.z-bus.z).toBeGreaterThan(2.84)
 let matched=0
 for(let i=L.stride as number;i<p.length;i+=L.stride)if(p[i+L.offset]>=0)matched++
 expect(matched).toBeGreaterThan(1400)
})

test('a timed route is clear at start and drivers yield at its edges until it reopens',()=>{
 const f=flow(network,world),pos=new Vector3(135,3,294),v=new Vector3()
 f.reset([sample.nodes[3],sample.nodes[4]])
 f.update(pos,v,0,'car',0,0)
 expect(f.cars.every(a=>Math.abs(a.x-140)>8)).toBe(true)
 f.cars.length=0
 const a=f.spawn(select(90,320,1),1,'taxi',false,0)!
 f.cars.push(a)
 for(let i=0;i<1150;i++)f.update(pos,v,0,'car',1/60,2)
 expect(a.x).toBeLessThan(129)
 expect(a.x).toBeGreaterThan(124)
 expect(a.speed).toBeLessThan(.05)
 f.open()
 for(let i=0;i<500;i++)f.update(pos,v,0,'car',1/60,3)
 expect(a.x).toBeGreaterThan(164)
})
test('no coach or cyclist overlaps another at a real junction over a full signal cycle',()=>{
 const graph=JSON.parse(readFileSync('public/map/roads.json','utf8'))
 const {signals}=JSON.parse(readFileSync('public/map/places.json','utf8'))
 const f=flow(bakeLanes(graph,signals),world)
 const pos=new Vector3(-269,3,-27),v=new Vector3()
 let moving=0
 for(let i=0;i<840;i++){
  const cars=f.update(pos,v,0,'car',.05,i/20)
  if(i%5===0)for(let j=0;j<cars.length;j++){
   const a=cars[j]
   if(a.speed>1)moving++
   for(let k=0;k<j;k++){
    const b=cars[k]
    if(overlaps(a,b,-.01))throw Error('Overlap '+a.mode+' '+b.mode+' at '+a.x+', '+a.z)
   }
  }
 }
 expect(moving).toBeGreaterThan(1260)
})
