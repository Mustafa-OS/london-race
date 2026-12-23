import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three/webgpu'
import {clearance} from '../src/world/clearance'
import {stepOut} from '../src/move/onFoot'
import {TileWorld,deck,type Point,type Places} from '../src/world/tiles'
import type {Parked} from '../src/world/parking'

type Prop=[string,number,number,number,number,number,number?]
const tile=(props:Prop[]=[],walls:Point[][]=[])=>({props,walls,heights:[],roads:[]})
function street(props:Prop[]=[],places:Partial<Places>={}){
 const world=new TileWorld({tiles:[],water:0},{trees:[],lamps:[],...places} as Places)
 world.loaded.set('0_0',tile(props))
 let parked:Parked[]=[]
 return {world,park:(...rows:Parked[])=>{parked=rows},...clearance(world,()=>parked)}
}

test('seams and same-size tile swaps respect rotated objects and concave footprints',()=>{
 const {world,blocked}=street([['bench',.15,3,8,Math.PI/2,0]])
 expect(blocked(-.38,3,8.8,.28,1.8)).toBe(true)
 expect(blocked(-.6,3,8.8,.28,1.8)).toBe(false)
 expect(blocked(-.38,4,8.8,.28,1.8)).toBe(false)
 world.loaded.set('0_0',tile([],[[[0,10],[12,10],[12,13],[3,13],[3,17],[0,17]]]))
 expect(blocked(-.38,3,8.8,.28,1.8)).toBe(false)
 expect(blocked(-.2,3,11,.28,1.8)).toBe(true)
 expect(blocked(2,3,15,.28,1.8)).toBe(true)
 expect(blocked(4,3,15,.28,1.8)).toBe(false)
 expect(blocked(12.22,3,13.22,.28,1.8)).toBe(false)
 world.loaded.clear()
 expect(blocked(2,3,15,.28,1.8)).toBe(false)
})

test('railings follow their slope and real length, with clearance over the low end',()=>{
 const {blocked}=street([['railing',14,6,19,Math.PI/2,2,.6]])
 expect(blocked(14,7.2,18.1,.1,.2)).toBe(true)
 expect(blocked(14,7.2,19.9,.1,.2)).toBe(false)
 expect(blocked(14,6,20.3,.22,1.78)).toBe(false)
 expect(blocked(14.22,6,19.8,.22,1.78)).toBe(true)
})

test('shelter glass, seat and canopy leave the entrance accessible and scaffolds open below',()=>{
 const {blocked}=street([['shelter',21,4,23,0,0],['scaffold',31,4,23,0,4.95]])
 expect(blocked(21,4,23.4,.28,1.8)).toBe(false)
 expect(blocked(21,4,22.8,.28,1.8)).toBe(true)
 expect(blocked(21,5,22.8,.1,.2)).toBe(false)
 expect(blocked(21,5,22.48,.1,.2)).toBe(true)
 expect(blocked(19.26,5,23,.1,.2)).toBe(true)
 expect(blocked(21,6.4,23.4,.1,.2)).toBe(true)
 expect(blocked(31,4,23,.28,1.8)).toBe(false)
 expect(blocked(31,4,23.65,.28,1.8)).toBe(true)
 expect(blocked(31,7,23,.1,.2)).toBe(true)
})

test('camera sees sign faces, lamp heads and low branches above head height',()=>{
 const {blocked}=street([['twenty',11,2,12,0,0]],{trees:[[50,50,3]],lamps:[[30,30,'',4]]})
 expect(blocked(11,2,12,.25,1.8)).toBe(true)
 expect(blocked(11.35,2,12,.25,1.8)).toBe(false)
 expect(blocked(11.35,4.42,12.08,.1,.2)).toBe(true)
 expect(blocked(30,4,30,.25,1.8)).toBe(true)
 expect(blocked(30.36,8.35,30,.1,.2)).toBe(true)
 expect(blocked(30,10,30,.25,1.8)).toBe(false)
 expect(blocked(50,3,50,.25,1.8)).toBe(true)
 expect(blocked(51.5,3,50,.25,1.8)).toBe(false)
 expect(blocked(51.5,6.2,50,.1,.2)).toBe(true)
})

test('only actual parked vehicles obstruct an exit, including one moved to another bay',()=>{
 const {blocked,park}=street([['sport',5,4,6,0,0]])
 const car:Parked={id:'a',position:new Vector3(5,4,6),mode:'sport',angle:Math.PI/2}
 const bike:Parked={id:'b',position:new Vector3(7.6,4,6),mode:'bike',angle:0}
 const boat:Parked={id:'c',position:new Vector3(12,0,18),mode:'boat',angle:0}
 park(car,bike,boat)
 expect(blocked(7,4,6,.22,1.8)).toBe(true)
 expect(blocked(7,4,6,.22,1.8,'a')).toBe(false)
 expect(blocked(7.6,4,6,.22,1.8,'a')).toBe(true)
 expect(blocked(5,4,7.45,.22,1.8)).toBe(false)
 expect(blocked(3.3,4.96,6,.15,.3)).toBe(false)
 expect(blocked(5,4.96,6,.15,.3)).toBe(true)
 expect(blocked(5,5.6,6,.22,.44)).toBe(false)
 expect(blocked(12,0,15.1,.22,.44)).toBe(true)
 expect(blocked(12.9,0,15.1,.22,.44)).toBe(false)
 expect(blocked(12.9,0,18,.22,.44)).toBe(true)
 expect(blocked(12,3,15.1,.22,.44)).toBe(false)
 park({...car,position:new Vector3(100,4,6)},bike,boat)
 expect(blocked(5,4,6,.22,1.8)).toBe(false)
 expect(blocked(100,4,6,.22,1.8)).toBe(true)
})

test('a clear exit uses the other door when a post or a second parked vehicle obstructs the first',()=>{
 const {blocked,park,world}=street([['bollard',31.56,4,60,0,0]])
 const car:Parked={id:'driver',mode:'hatch',position:new Vector3(30,4,60),angle:0}
 const space={floor:()=>4,blocked}
 park(car)
 expect(stepOut(space,car)?.x).toBeCloseTo(28.44)
 world.loaded.set('0_0',tile())
 expect(stepOut(space,car)?.x).toBeCloseTo(31.56)
 park(car,{...car,id:'neighbour',position:new Vector3(32.2,4,60)})
 expect(stepOut(space,car)?.x).toBeCloseTo(28.44)
})

test('rounded caps pass the upper edge of a bollard without cutting through its post',()=>{
 const {blocked}=street([['bollard',12,2,40,0,0]])
 expect(blocked(12.32,2.8,40,.25,.5)).toBe(true)
 expect(blocked(12.32,2.94,40,.25,.5)).toBe(false)
 expect(blocked(12,2.94,40,.25,.5)).toBe(true)
})

test('bridge railings, lamps and towers leave the road and river spans clear',()=>{
 const {blocked}=street()
 const west=(u:number,v:number,h=0)=>blocked(-35+u-.019*v,deck(u-35)+h,-11.8+v+.019*u,.22,1.75)
 expect(west(0,12.4)).toBe(true)
 expect(west(0,10.5)).toBe(false)
 expect(west(0,12.4,-8)).toBe(false)
 expect(west(250/28,-11.88,2)).toBe(true)
 expect(west(0,-6.59)).toBe(true)
 const tower=(u:number,s:number,h=13)=>blocked(3173.07+.93156*u-.36356*s,h,-615.04+.36356*u+.93156*s,.22,1.75)
 expect(tower(5.14,0)).toBe(true)
 expect(tower(-8.82,0)).toBe(true)
 expect(tower(-7,0)).toBe(false)
 expect(tower(-7,-41)).toBe(true)
 expect(tower(0,-41)).toBe(false)
 expect(tower(5.14,0,0)).toBe(false)
})

test('repeated camera probes do not rescan distant walls or rebuild unchanged vehicle stock',()=>{
 const {world,blocked,park}=street()
 let wallReads=0,carReads=0
 const far:Point[]=[[150,140],[151,140],[151,145]]
 Object.defineProperty(far,0,{get(){wallReads++;return [150,140]}})
 world.loaded.set('0_0',tile([], [far]))
 park({mode:'taxi',angle:0,id:'distant',get position(){carReads++;return new Vector3(135,2,135)}})
 blocked(102,2,100,.15,.3)
 expect(wallReads).toBeGreaterThan(0)
 expect(carReads).toBeGreaterThan(0)
 const before=[wallReads,carReads]
 for(let i=0;i<200;i++)blocked(100+i*.075,2,100,.15,.3)
 expect([wallReads,carReads]).toEqual(before)
})

test('loaded Westminster and Tower carriageways and footways remain open beside their railings',()=>{
 const places=JSON.parse(readFileSync('public/map/places.json','utf8'))
 const w=new TileWorld({tiles:[],water:0},places)
 for(const id of ['-1_-1','0_-1','-1_0','0_0','12_-3','12_-4','12_-2','13_-3']){
  w.loaded.set(id,JSON.parse(readFileSync('public/tiles/'+id+'/collision.bin','utf8')))
 }
 const empty:Parked[]=[]
 const {blocked}=clearance(w,()=>empty)
 for(let u=-120;u<=120;u+=2)for(const v of [-10.5,0,10.5]){
  const x=-35+u-.019*v,z=-11.8+v+.019*u
  expect(blocked(x,deck(x),z,.28,1.78),[x,z].join(',')).toBe(false)
 }
 for(let s=-158;s<153;s+=2)for(const u of [-6.8,0,6.8]){
  // The two sets of stone portals occupy the outer edges of the bridge.
  if(u!==0&&(Math.abs(Math.abs(s)-41)<9||Math.abs(Math.abs(s)-138)<7))continue
  const x=3173.07+.93156*u-.36356*s,z=-615.04+.36356*u+.93156*s
  expect(blocked(x,w.heightAt(x,z),z,.28,1.78),[x,z].join(',')).toBe(false)
 }
})

test('Millennium Bridge has side rails at deck level and two open lower approaches',()=>{
 const {blocked}=street()
 const centre=1552.312+(1026.18-916)*.0144
 expect(blocked(centre,13.62,-1026.18,.28,1.78)).toBe(false)
 for(const sign of [-1,1]){
  expect(blocked(centre+2.12*sign,13.62,-1026.18,.28,1.78)).toBe(true)
  expect(blocked(centre+2.12*sign,2,-1026.18,.28,1.78)).toBe(false)
 }
 for(const x of [1546.94,1556.14]){
  expect(blocked(x,7.5,-862,.28,1.78)).toBe(false)
  expect(blocked(x+1.2,7.5,-862,.28,1.78)).toBe(true)
 }
})

test('monument plinths and the London Eye canopy obstruct probes at their physical elevations',()=>{
 const {blocked}=street()
 expect(blocked(-228.2,7,9.12,.28,1.78)).toBe(true)
 expect(blocked(-481.26,10,-769.6,.28,1.78)).toBe(true)
 expect(blocked(-930,21,-1000,.28,1.78)).toBe(true)
 expect(blocked(-514.57+11,9.79,-795.76,.28,1.78)).toBe(true)
 expect(blocked(-514.57+11,12,-795.76,.28,1.78)).toBe(false)
 expect(blocked(108.08,6.4,-293.24,.28,1.78)).toBe(false)
 expect(blocked(108.08,9.91,-293.24,.15,.3)).toBe(true)
})

test('the Palace gate, sentries and memorial pools leave a clear path around the plinth',()=>{
 const {blocked}=street()
 const hit=(x:number,z:number)=>blocked(x,6.55,z,.28,1.78)
 for(const [x,z] of [[-1392.46,-55.95],[-1389.44,-51.62],[-1422.77,-40.95],[-1342.92,-89.15]])expect(hit(x,z)).toBe(true)
 for(const s of [-1,1]){
  expect(hit(-1342.92+s*11.44,-89.15+s*16.4)).toBe(true)
  expect(hit(-1342.92+s*6.864,-89.15+s*9.84)).toBe(false)
 }
 expect(hit(-1379,-61)).toBe(false)
})

test('both Tower Bridge footways pass through all four side vaults between the jambs',()=>{
 const {blocked}=street()
 const at=(u:number,s:number)=>{
  const x=3173.07+.93156*u-.36356*s,z=-615.04+.36356*u+.93156*s
  const y=13.64-.0137*Math.abs(s)-.0115*Math.max(0,s-46)+.18
  expect(blocked(x,y-.34,z,.28,1.78)).toBe(true)
  return blocked(x,y,z,.28,1.78)
 }
 for(const z of [-138,-41,41,138])for(const side of [-1,1]){
  for(let j=-8;j<=8;j++)expect(at(6.96*side,z+j)).toBe(false)
  for(const pillar of [5.76,8.17])expect(at(pillar*side,z)).toBe(true)
 }
})

test('the gate and supports of the timber postern stop a walker at the foot of the castle stair',()=>{
 const {blocked}=street()
 const x=3095.54,z=-814.69,a=Math.atan2(23,94)
 for(const along of [1,3,5,7.47]){
  expect(blocked(x-Math.sin(a)*along,3.14,z+Math.cos(a)*along,.29,1.76)).toBe(true)
 }
 expect(blocked(x-Math.sin(a)*8.4,3.14,z+Math.cos(a)*8.4,.29,1.76)).toBe(false)
})
