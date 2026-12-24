import * as T from 'three/webgpu'
import {positionWorld as p,normalWorldGeometry as n,fwidth,vec2,vec3,smoothstep,mix} from 'three/tsl'
import {artificial} from '../render/climate'
import {TileWorld,deck,request} from './tiles'
export async function base(scene:T.Scene,world:TileWorld){
 scene.add(world.group)
 const skyline=await request('/map/skyline.json')
 // Give the low-cost opening skyline a filtered grid of dark panes
 // and lit offices until the measured footprints have streamed in.
 const exterior=new T.MeshLambertNodeMaterial()
 const face=n.x.abs().greaterThan(.7).select(p.z,p.x)
 const grid=vec2(face.mul(.38),p.y.mul(.277))
 const footprint=fwidth(grid).mul(.71).clamp(.027,.49)
 const edge=grid.fract().sub(.5).abs().sub(vec2(.327,.338))
 const bay=smoothstep(footprint.negate(),footprint,edge).oneMinus()
 const glazing=n.y.abs().lessThan(.5).select(bay.x.mul(bay.y),0)
 const room=vec2(grid.x.mul(.33).floor(),grid.y.floor()).dot(vec2(2.13,5.75)).sin()
 const lit=smoothstep(.61,.98,room).mul(smoothstep(.32,.49,footprint.y).oneMinus())
 exterior.colorNode=mix(vec3(.199,.159,.14),vec3(.047,.061,.088),glazing)
 exterior.emissiveNode=vec3(.4,.255,.121).mul(glazing.mul(lit)).mul(artificial)
 const distant=new T.InstancedMesh(new T.BoxGeometry(),exterior,skyline.length)
 skyline.forEach(([x,y,z,h,w]:number[],i:number)=>{
  distant.setMatrixAt(i,new T.Matrix4().makeScale(w,h,w).setPosition(x,z+h/2,y))
 })
 distant.layers.set(1)
 distant.name='Opening skyline'
 world.group.add(distant)
 for(const poly of world.places.river){
  const shape=new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)))
  const water=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0x47616a,roughness:.26}))
  water.rotation.x=-Math.PI/2
  water.position.y=world.index.water
  water.name='Thames'
  scene.add(water)
 }
 const road=new T.Mesh(new T.BoxGeometry(250,1,25,60),new T.MeshStandardMaterial({color:0x45404a}))
 const attr=road.geometry.attributes.position
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i)
  attr.setY(i,attr.getY(i)-.5+deck(x-35))
 }
 road.rotation.y=-.019
 road.position.set(-35,0,-11.8)
 road.name='Deck'
 road.receiveShadow=true
 scene.add(road)
}
