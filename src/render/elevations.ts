import * as T from 'three/webgpu'
import {attribute,positionGeometry,positionWorld,cameraPosition,normalWorldGeometry as normal,
 cameraViewMatrix,vec2,vec3,float,texture,uv,mix,max,min,smoothstep,sin,cos} from 'three/tsl'
import type {Elevations} from '../world/facades'
import {interiors,lettering,plaques} from './shopfronts'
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
 if(range)g.setAttribute('roll',new T.InstancedBufferAttribute(batch.angle,1))
 g.instanceCount=tint.length/4
 g.boundingSphere=range?new T.Sphere(new T.Vector3(x,(lo+hi)*.5,z),Math.hypot(44,(hi-lo)*.5)):bounds
 const mesh=new T.Mesh(g,m)
 mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
 mesh.receiveShadow=true
 if(range)mesh.layers.set(1)
 mesh.name=range?'Architectural mouldings':'Glazing'
 return mesh
}

function materials(display:T.Texture,streets:string[]){
 const o=attribute('centre','vec4'),axis=attribute('axis','vec4'),tint=attribute('shade','vec4')
 const id=tint.a.mul(255).round()
 const local=positionGeometry.mul(vec3(o.w,axis.z,axis.w))
 const turn=attribute('roll','float')
 const x=local.x.mul(cos(turn)).sub(local.y.mul(sin(turn)))
 const y=local.x.mul(sin(turn)).add(local.y.mul(cos(turn)))
 const vertex=(x:typeof local.x,y:typeof local.y)=>o.xyz.add(vec3(axis.y.mul(local.z).sub(axis.x.mul(x)),y,axis.x.mul(local.z).add(axis.y.mul(x)).negate()))
 const boxes=new T.MeshStandardNodeMaterial({flatShading:true})
 boxes.positionNode=vertex(x,y)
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
 glazing.positionNode=vertex(local.x,local.y)
 const label=id.equal(210)
 const decal=id.greaterThanEqual(80),blade=id.greaterThanEqual(144)
 const shop=id.greaterThanEqual(16).and(id.lessThan(36))
 const arch=id.greaterThanEqual(40).and(id.lessThan(56))
 const type=arch.select(id.sub(40),id)
 const district=type.mod(8)
 const warm=type.greaterThanEqual(8).and(type.lessThan(16))
 const metalGrid=district.equal(3).or(district.equal(7))
 const factory=district.equal(7)
 const curtain=district.equal(5)
 const panes=vec2(factory.select(5,metalGrid.select(3,curtain.select(1,2))),metalGrid.select(5,curtain.select(1,2)))
 const uv1=uv().flipY()
 const line=uv1.mul(panes).add(.5).fract().sub(.5).abs()
 const edge=uv1.sub(.5).abs()
 const dist=cameraPosition.sub(positionWorld)
 const fade=smoothstep(35,148,dist.length()).oneMinus()
 const rise=float(.5).sub(uv1.y.mul(axis.z).div(o.w)).max(0)
 const arc=vec2(edge.x,rise).length()
 const frame=max(smoothstep(.016,.047,min(line.x,line.y)).oneMinus().mul(.9),
  smoothstep(.451,.485,max(edge.x,edge.y))).max(arch.select(smoothstep(.441,.496,arc),0)).mul(fade)
 const view=dist.normalize()
 const up=vec3(0,1,0)
 const across=up.cross(normal)
 const offset=vec2(view.dot(across).mul(.101),view.y.mul(-.197))
 const scene=id.sub(16).clamp(0,15)
 const film=vec2(tint.r.add(uv1.x.mul(tint.g)),uv1.y)
 const sample=film.sub(.5).mul(vec2(.85,.746)).add(.5).add(offset).clamp(.012,.988)
 const roomUV=vec2(scene.mod(4),scene.div(4).floor()).add(sample).div(4)
 const room=texture(display,roomUV).rgb.mul(tint.b.mul(.914).add(.052))
 const index=id.sub(blade.select(144,80)).max(0)
 const square=vec2(index.mod(12),index.div(12).floor()).add(uv1).mul(256).add(vec2(0,480))
 const lineUV=vec2(index.mod(8),index.div(8).floor()).add(uv1).mul(vec2(384,64))
 const ink=texture(lettering(),blade.select(square,lineUV).div(vec2(3072,1792))).a
 const plates=plaques(streets)
 const address=texture(plates.image,tint.rg.mul(255).round().add(uv1).div(vec2(plates.columns,plates.rows))).rgb
 const letters=label.select(address,tint.rgb)
 glazing.maskNode=label.or(decal.not()).or(ink.greaterThan(.31)).and(arch.not().or(arc.lessThan(.505)))
 const roomSeed=sin(o.x.add(o.z).mul(43.6).add(o.y.mul(18.7)))
 const tinting=mix(vec3(.013,.022,.032),vec3(.057,.082,.098),roomSeed.mul(.43).add(.5))
 const blinds=sin(positionWorld.y.mul(62)).mul(.12).add(.88)
 const scan=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y).mul(.125)
 const ripple=texture(maps.detail,scan).depth(float(9).toInt()).rg.sub(.5).mul(.005)
 const viewN=normal.add(across.mul(ripple.x)).add(up.mul(ripple.y)).normalize()
 // Project the reflected ray across a street canyon. The opponent's storey
 // grid has a stable world-space origin. Ripples bend it in the glass.
 const out=view.negate().reflect(viewN)
 const incidence=view.dot(viewN).max(.08)
 const ray=out.mul(float(13).div(incidence))
 const dest=positionWorld.add(ray)
 const run=vec2(dest.dot(across),dest.y)
 const floor=run.mul(vec2(.373,.272))
 const window=floor.fract().sub(.5).abs()
 const facing=sin(floor.floor().dot(vec2(7.71,35.7)))
 const shadow=smoothstep(.217,.347,window.x).max(smoothstep(.257,.367,window.y))
 const glowMask=smoothstep(.967,.982,facing)
 const shade=mix(vec3(.037,.042,.047),vec3(.721,.432,.247),glowMask)
 const masonry=mix(shade,vec3(.397,.316,.253),shadow)
 const join=smoothstep(.433,.482,window.y)
 const heights=sin(run.x.mul(.03).floor().mul(23.727)).mul(3).add(19)
 const reflection=mix(masonry.add(join.mul(.086)),vec3(.653,.599,.592),smoothstep(heights,heights.add(.87),ray.y))
 const fresnel=incidence.oneMinus().pow(3).mul(.396).add(.152)
 const gleam=reflection.mul(fresnel).mul(frame.oneMinus())
 const shadeHeight=roomSeed.mul(.212).add(.254)
 const fabric=smoothstep(shadeHeight,shadeHeight.add(.018),uv1.y).oneMinus().mul(roomSeed.abs())
 const depthShade=mix(vec3(.097,.083,.076),vec3(.216,.157,.109),fabric).mul(blinds)
 const recess=sideMask(uv1)
 function sideMask(t:typeof uv1){return smoothstep(.01,.15,t.x.min(t.x.oneMinus())).mul(.35).add(.65)}
 const lightLoss=mix(.27,1,smoothstep(.05,.84,incidence))
 glazing.normalNode=viewN.transformDirection(cameraViewMatrix)
 const glass=mix(tinting.mul(.27).add(depthShade.mul(.45)),tint.rgb.mul(.59),frame)
 glazing.colorNode=decal.select(letters,shop.select(room.mul(.131),glass))
 glazing.roughnessNode=decal.select(.31,shop.select(.318,frame.mul(.51).add(.321)))
 glazing.metalnessNode=decal.select(.54,shop.select(.115,mix(.195,.087,frame)))
 const glow=mix(vec3(1.31,.756,.38),vec3(.86,.824,.65),roomSeed.mul(.45).add(.5))
 const sideLight=smoothstep(.02,.51,edge.x).mul(-.5).add(1)
 const light=glow.mul(blinds).mul(frame.oneMinus()).mul(sideLight).mul(.545).mul(fabric.mul(-.56).add(.98))
 const reflectionColour=gleam.mul(curtain.select(1.32,.81))
 glazing.emissiveNode=decal.select(letters.mul(.382),shop.select(room.mul(.997).mul(recess).mul(lightLoss).add(reflection.mul(fresnel).mul(.573)),warm.select(light,depthShade.mul(.14)).add(reflectionColour)))
 return {boxes,glazing}
}

export function architecture(streets:string[]=[]){
 const {display,ready}=interiors()
 const stock=materials(display,streets)
 return Object.assign((parent:T.Mesh,fronts:Elevations,p:{x:number,z:number})=>{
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
 },{ready})
}
