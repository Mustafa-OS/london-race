import * as T from 'three/webgpu'
import {positionWorld,texture,screenUV,vec2,vec3,mix,cameraPosition,smoothstep,sin,attribute,normalWorld} from 'three/tsl'
import {deck,type TileWorld} from '../world/tiles'
import {mirror,tex} from './materials'
import {water} from './water'
export async function surfaces(scene:T.Scene,world:TileWorld){
 const [normal,colour,rough,paving]=await Promise.all([tex('asphalt_02-nor_gl'),tex('asphalt_02-diff',true),tex('asphalt_02-rough'),tex('pavement_02-diff',true)])
 const lakeLevel=water(scene,normal)
 const uv=positionWorld.xz.mul(.186)
 const n=texture(normal,uv).rg.sub(.5)
 const m=mirror(scene,10.46)
 const coarse=texture(rough,uv.mul(.17)).r
 const grain=texture(rough,uv).r
 const cross=positionWorld.z.add(11.8).sub(positionWorld.x.add(35).mul(.019)).abs()
 const pool=smoothstep(.38,.73,coarse.add(sin(cross.mul(3)).mul(.11)).add(smoothstep(6.8,9,cross).mul(.3)))
 const distortion=n.mul(vec2(.036,.395)).mul(pool.mul(-.69).add(1))
 m.uvNode=screenUV.flipX().add(distortion)
 const view=cameraPosition.sub(positionWorld).normalize()
 const angle=view.y.abs().oneMinus().pow(3)
 const gloss=angle.mul(.33).add(.08).mul(pool.mul(.96).add(.4)).mul(grain.mul(-.7).add(1))
 const asphalt=texture(colour,uv).rgb.mul(vec3(.34,.39,.5))
 // Apply diffuse grit and a grazing wet sheen only to the road colour in the baked palette.
 const tile=new T.MeshLambertNodeMaterial({flatShading:true,side:T.DoubleSide})
 const base=attribute('color','vec4').rgb
 const streets=base.sub(vec3(28/255,28/255,33/255)).length().lessThan(.002)
 const facade=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y)
 const stain=texture(rough,facade.mul(.16)).r
 const weathering=mix(stain,grain,normalWorld.y.abs()).mul(.57).add(.62)
 const shine=mix(vec3(.14,.17,.23),vec3(.42,.27,.18),view.x.mul(.5).add(.5))
 tile.colorNode=streets.select(asphalt.mul(1.24).add(shine.mul(gloss).mul(.91)).add(.026),base.mul(weathering))
 world.material=tile
 for(const t of world.group.children)(t as T.Mesh).material=tile
 const material=new T.MeshBasicNodeMaterial()
 material.colorNode=mix(asphalt,m.rgb,gloss)
 const road=scene.getObjectByName('Deck') as T.Mesh
 road.material=material
 const pavement=new T.MeshStandardNodeMaterial({roughness:.51,metalness:.2})
 pavement.colorNode=texture(paving,positionWorld.xz.mul(.32)).rgb.mul(.62)
 for(const side of [-1,1]){
  const g=new T.PlaneGeometry(250,2.97,128).rotateX(-Math.PI/2)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++)a.setY(i,deck(a.getX(i)-35)+.24)
  const slabs=new T.Mesh(g,pavement)
  slabs.position.set(-35-side*.21,0,-11.8+side*11.04);slabs.rotation.y=-.019
  scene.add(slabs)
 }
 return (p:T.Vector3)=>{lakeLevel(p);m.target.position.y=deck(Math.min(90,Math.max(-160,p.x)))}
}
