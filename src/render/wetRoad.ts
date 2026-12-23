import * as T from 'three/webgpu'
import {positionWorld,texture,screenUV,vec2,vec3,mix,cameraPosition,smoothstep,sin,attribute,normalWorld,uv as meshUV,max} from 'three/tsl'
import {deck,type TileWorld} from '../world/tiles'
import {mirror,tex} from './materials'
import {ramps} from '../world/ramps'
import {water} from './water'
export async function surfaces(scene:T.Scene,world:TileWorld){
 const [normal,colour,rough,paving,brick]=await Promise.all([tex('asphalt_02-nor_gl'),tex('asphalt_02-diff',true),tex('asphalt_02-rough'),tex('pavement_02-diff',true),tex('brown_brick_02-diff',true)])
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
 // Select the dominant wall axis. Multiplying a distant coordinate by a
 // per-pixel derivative would amplify its rounding noise into visible bands.
 const facade=vec2(normalWorld.x.abs().greaterThan(.707).select(positionWorld.z,positionWorld.x),positionWorld.y)
 const stain=texture(rough,facade.mul(.16)).r
 const weathering=mix(stain,grain,normalWorld.y.abs()).mul(.57).add(.62)
 const shine=mix(vec3(.14,.17,.23),vec3(.42,.27,.18),view.x.mul(.5).add(.5))
 const is=(r:number,g:number,b:number)=>base.sub(vec3(r/255,g/255,b/255)).length().lessThan(.002)
 const redBrick=is(148,100,73).or(is(136,85,67)).or(is(149,111,83)).or(is(129,102,85))
 const masonry=texture(brick,facade.mul(1.46)).rgb
 const stone=texture(paving,positionWorld.xz.mul(.32)).rgb
 const walls=redBrick.select(base.mul(masonry.r.mul(2.2).add(.36)),base)
 const ground=is(82,73,64).or(is(113,100,84)).select(stone.mul(.85),walls)
 const panes=meshUV().sub(.5).abs()
 const sash=max(panes.x.lessThan(.018).select(1,0),panes.y.lessThan(.017).select(1,0))
 const surround=smoothstep(.439,.454,max(panes.x,panes.y))
 const lit=is(229,156,73)
 const glass=lit.or(is(23,29,41))
 const reflection=panes.y.mul(.07).add(.08).add(view.y.abs().mul(.24))
 const frame=max(sash.mul(.51),surround)
 const windowColor=mix(vec3(.12,.17,.25).mul(reflection),vec3(.65,.58,.49),frame)
 const litRoom=vec3(1,.53,.21).mul(frame.oneMinus()).mul(panes.x.mul(-1).add(1.2))
 tile.colorNode=streets.select(asphalt.mul(1.28).add(.035),glass.select(windowColor,ground.mul(weathering)))
 tile.emissiveNode=streets.select(shine.mul(gloss).mul(.24),lit.select(litRoom,vec3(0)))
 world.material=tile
 scene.add(ramps(tile))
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
