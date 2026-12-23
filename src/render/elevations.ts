import * as T from 'three/webgpu'
import {attribute,positionGeometry,positionWorld,cameraPosition,normalWorldGeometry as normal,
 cameraViewMatrix,vec2,vec3,float,texture,uv,mix,max,min,smoothstep,sin} from 'three/tsl'
import type {Elevations} from '../world/facades'
import {interiors,lettering} from './shopfronts'
import {cityMaps} from './surfaceAtlas'

const plane=new T.PlaneGeometry()
const cube=new T.BoxGeometry()

function instance(batch:Elevations[number],m:T.Material,bounds:T.Sphere){
 const {range,x,z,lo,hi,pose,tint}=batch
 const shape=range?cube:plane
 const g=new T.InstancedBufferGeometry()
 g.setIndex(shape.index!.clone())
 for(const attr of ['position','normal','uv'])g.setAttribute(attr,shape.attributes[attr].clone())
 const transform=new T.InstancedInterleavedBuffer(pose,8)
 g.setAttribute('centre',new T.InterleavedBufferAttribute(transform,4,0))
 g.setAttribute('axis',new T.InterleavedBufferAttribute(transform,4,4))
 g.setAttribute('shade',new T.InstancedBufferAttribute(tint,4,true))
 g.instanceCount=tint.length/4
 g.boundingSphere=range?new T.Sphere(new T.Vector3(x,(lo+hi)*.5,z),Math.hypot(44,(hi-lo)*.5)):bounds
 const mesh=new T.Mesh(g,m)
 mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
 mesh.receiveShadow=true
 if(range)mesh.layers.set(1)
 mesh.name=range?'Architectural mouldings':'Glazing'
 return mesh
}

function materials(){
 const o=attribute('centre','vec4'),axis=attribute('axis','vec4'),tint=attribute('shade','vec4')
 const id=tint.a.mul(255).round()
 const local=positionGeometry.mul(vec3(o.w,axis.z,axis.w))
 const pos=o.xyz.add(vec3(axis.y.mul(local.z).sub(axis.x.mul(local.x)),local.y,axis.x.mul(local.z).add(axis.y.mul(local.x)).negate()))
 const boxes=new T.MeshStandardNodeMaterial({flatShading:true})
 boxes.positionNode=pos
 const maps=cityMaps()
 const layer=min(id,17).toInt()
 const info=maps.lookup.element(layer)
 const st=vec2(normal.x.abs().greaterThan(.707).select(positionWorld.z,positionWorld.x),
  normal.y.abs().greaterThan(.7).select(positionWorld.z,positionWorld.y)).mul(info.x)
 const surface=texture(maps.albedo,st).depth(layer).rgb.mul(info.y)
 const detail=texture(maps.detail,st).depth(layer).rgb
 const textured=id.lessThan(18).select(info.z,0)
 const grain=mix(vec3(1),surface,textured)
 const metal=id.equal(10).or(id.equal(9))
 boxes.colorNode=tint.rgb.mul(grain).mul(id.lessThan(3).select(.39,id.lessThan(18).select(.64,.81)))
 boxes.roughnessNode=metal.select(.34,mix(.51,detail.b,textured))
 boxes.metalnessNode=metal.select(.66,.04)
 boxes.emissiveNode=id.equal(25).select(tint.rgb.mul(2),vec3(0))
 const glazing=new T.MeshStandardNodeMaterial({flatShading:true})
 glazing.positionNode=pos
 const decal=id.greaterThanEqual(80),blade=id.greaterThanEqual(144)
 const shop=id.greaterThanEqual(16).and(decal.not())
 const district=id.mod(8)
 const warm=id.greaterThanEqual(8).and(id.lessThan(16))
 const metalGrid=district.equal(3).or(district.equal(7))
 const factory=district.equal(7)
 const curtain=district.equal(5)
 const panes=vec2(factory.select(5,metalGrid.select(3,curtain.select(1,2))),metalGrid.select(5,curtain.select(1,2)))
 const uv1=uv().flipY()
 const line=uv1.mul(panes).add(.5).fract().sub(.5).abs()
 const edge=uv1.sub(.5).abs()
 const dist=cameraPosition.sub(positionWorld)
 const fade=smoothstep(35,148,dist.length()).oneMinus()
 const frame=max(smoothstep(.016,.047,min(line.x,line.y)).oneMinus().mul(.9),
  smoothstep(.451,.485,max(edge.x,edge.y))).mul(fade)
 const view=dist.normalize()
 const up=vec3(0,1,0)
 const across=up.cross(normal)
 const offset=vec2(view.dot(across),view.y.negate()).mul(-.139)
 const scene=id.sub(16).max(0)
 const sample=uv1.sub(.5).mul(.718).add(.5).add(offset).clamp(.009,.991)
 const roomUV=vec2(scene.mod(5),scene.div(5).floor()).add(sample).div(vec2(5,4))
 const room=texture(interiors(),roomUV).rgb
 const index=id.sub(blade.select(144,80)).max(0)
 const square=vec2(index.mod(12),index.div(12).floor()).add(uv1).mul(256).add(vec2(0,480))
 const lineUV=vec2(index.mod(8),index.div(8).floor()).add(uv1).mul(vec2(384,64))
 const ink=texture(lettering(),blade.select(square,lineUV).div(vec2(3072,1792))).a
 glazing.maskNode=decal.not().or(ink.greaterThan(.31))
 const roomSeed=sin(o.x.add(o.z).mul(43.6).add(o.y.mul(18.7)))
 const tinting=mix(vec3(.013,.022,.032),vec3(.057,.082,.098),roomSeed.mul(.43).add(.5))
 const blinds=sin(positionWorld.y.mul(62)).mul(.12).add(.88)
 const scan=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y).mul(.125)
 const ripple=texture(maps.detail,scan).depth(float(9).toInt()).rg.sub(.5).mul(.016)
 const viewN=normal.add(across.mul(ripple.x)).add(up.mul(ripple.y)).normalize()
 glazing.normalNode=viewN.transformDirection(cameraViewMatrix)
 const glass=mix(tinting,tint.rgb,frame)
 glazing.colorNode=decal.select(tint.rgb,shop.select(room.mul(.45),glass))
 glazing.roughnessNode=decal.select(.31,shop.select(.168,frame.mul(.56).add(.197)))
 glazing.metalnessNode=decal.select(.54,shop.select(.23,mix(.53,.12,frame)))
 const glow=mix(vec3(1.31,.756,.38),vec3(.86,.824,.65),roomSeed.mul(.45).add(.5))
 const sideLight=smoothstep(.02,.51,edge.x).mul(-.5).add(1)
 const light=glow.mul(blinds).mul(frame.oneMinus()).mul(sideLight).mul(.883)
 glazing.emissiveNode=decal.select(tint.rgb.mul(.476),shop.select(room.mul(1.39),warm.select(light,vec3(0))))
 return {boxes,glazing}
}

export function architecture(){
 const stock=materials()
 return (parent:T.Mesh,fronts:Elevations,p:{x:number,z:number})=>{
  for(const record of fronts){
   const {range,x,z}=record
   const visible=!range||Math.abs(x-p.x)<range+25&&Math.abs(z-p.z)<range+25&&Math.hypot(x-p.x,z-p.z)<range+31
   if(!record.mesh&&visible){
    const sphere=parent.geometry.boundingSphere!.clone()
    sphere.center.add(parent.position)
    sphere.radius+=4
    const child=instance(record,range?stock.boxes:stock.glazing,sphere)
    parent.add(child)
    record.mesh=child
   }
   if(record.mesh)record.mesh.visible=visible
  }
 }
}
