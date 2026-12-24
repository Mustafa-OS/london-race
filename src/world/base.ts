import * as T from 'three/webgpu'
import {TileWorld,deck,request} from './tiles'
export async function base(scene:T.Scene,world:TileWorld){
 scene.add(world.group)
 const skyline=await request('/map/skyline.json')
 const distant=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x806e69}),skyline.length)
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
