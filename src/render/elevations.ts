import * as T from 'three/webgpu'
import {attribute,positionGeometry,positionWorld,cameraPosition,normalWorldGeometry as normal,
 cameraViewMatrix,vec2,vec3,vec4,output,float,texture,uv,mix,max,min,smoothstep,sin,cos,varying} from 'three/tsl'
import type {Elevations} from '../world/facades'
import {interiors,lettering,plaques} from './shopfronts'
import {neighbours} from './neighbours'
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

function materials(display:T.Texture,upper:T.Texture,streets:string[],field:T.Texture){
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
 const square=vec2(index.mod(12),index.div(12).floor()).add(uv1).mul(256).add(vec2(0,512))
 const lineUV=vec2(index.mod(8),index.div(8).floor()).add(uv1).mul(vec2(384,64))
 const etching=id.greaterThanEqual(211)
 const hours=uv1.mul(vec2(256,216)).add(vec2(id.sub(211).mul(256).add(1024),1824))
 const ink=texture(lettering(),etching.select(hours,blade.select(square,lineUV)).div(vec2(3072,2048))).a
 const plates=plaques(streets)
 const address=texture(plates.image,tint.rg.mul(255).round().add(uv1).div(vec2(plates.columns,plates.rows))).rgb
 const letters=label.select(address,tint.rgb)
 glazing.maskNode=label.or(decal.not()).or(ink.greaterThan(.31)).and(arch.not().or(arc.lessThan(.505)))
 // Hash only at vertices. Perspective interpolation of large world
 // coordinates is enough to select a different room at adjacent pixels.
 const variation=sin(o.x.mul(2.371).add(o.z.mul(3.126)).add(o.y.mul(1.474)))
 const roomSeed=varying(variation)
 const tinting=mix(vec3(.013,.022,.032),vec3(.057,.082,.098),roomSeed.mul(.43).add(.5))
 const blinds=sin(positionWorld.y.mul(91)).mul(.16).add(.84)
 const scan=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y).mul(.125)
 const ripple=texture(maps.detail,scan).depth(float(9).toInt()).rg.sub(.5).mul(.005)
 const viewN=normal.add(across.mul(ripple.x)).add(up.mul(ripple.y)).normalize()
 // Project the reflected ray across a street canyon. The opponent's storey
 // grid has a stable world-space origin. Ripples bend it in the glass.
 const out=view.negate().reflect(viewN)
 const incidence=view.dot(viewN).max(.08)
 // Ray from the actual eye through each pane into a 3.6 x 3.6 x 4.8 m
 // room. Transform the wall or ceiling hit to the Cycles camera at -1.8 m.
 const ray2=vec2(view.dot(across).negate(),view.y).div(incidence)
 const start=uv1.sub(.5).mul(vec2(o.w.min(3.45),axis.z.min(3.45)))
 const reach=vec2(1.8).sub(ray2.sign().mul(start)).div(ray2.abs().max(.001))
 const depth=min(min(reach.x,reach.y),4.8)
 const point=start.add(ray2.mul(depth))
 const projected=point.div(depth.add(1.8).mul(2)).add(.5).clamp(.009,.991)
 const office=curtain.or(metalGrid).or(district.equal(6))
 const suite=varying(variation.mul(167.271).fract().mul(7.997).floor()).round().add(office.select(8,0))
 const roomCoord=vec2(suite.mod(4),suite.div(4).floor()).add(projected).div(4)
 const upstairs=texture(upper,roomCoord).rgb
 // March through the footprint distance field, starting beyond our own
 // elevation. The last sample identifies the actual reflector's neighbour.
 let travel=float(2.24).div(incidence.max(.185))
 const origin=vec2(4096,2176),scale=vec2(1/8192,1/3072)
 const hit=(distance:typeof travel)=>texture(field,positionWorld.xz.add(out.xz.mul(distance)).add(origin).mul(scale)).level(float(0)).mul(255).round()
 for(let k=0;k<6;k++){
  const step=hit(travel).a.mod(32)
  travel=travel.add(step.greaterThan(1).select(step.mul(.891),0)).toVar()
 }
 const face=hit(travel)
 const family=face.a.div(32).floor()
 const angle=face.r.mul(Math.PI/256)
 const direction=vec2(cos(angle),sin(angle))
 // Resolve to the sub-texel plane rather than letting the reflected windows
 // snap between street cells as the camera moves.
 const location=positionWorld.add(out.mul(travel))
 const perpendicular=location.xz.dot(direction).sub(face.g.mul(.25)).div(64).add(.5).fract().sub(.5).mul(64)
 const velocity=out.xz.dot(direction)
 const correction=perpendicular.mul(velocity.sign()).div(velocity.abs().max(.12)).clamp(-5,5)
 const dest=location.sub(out.mul(correction))
 const run=vec2(dest.xz.dot(vec2(direction.y.negate(),direction.x)),dest.y.sub(face.b))
 const modern=family.equal(5)
 const red=family.equal(1).or(family.equal(2)).or(family.equal(7))
 const floor=run.mul(vec2(modern.select(.607,.378),.285)).add(vec2(.137,.163))
 const window=floor.fract().sub(.5).abs()
 const facing=sin(floor.floor().dot(vec2(7.71,35.7)))
 const edgeX=modern.select(.451,.243)
 const edgeY=modern.select(.416,.322)
 const shadow=smoothstep(edgeX.sub(.046),edgeX.add(.03),window.x).max(smoothstep(edgeY.sub(.042),edgeY.add(.028),window.y))
 const glowMask=smoothstep(.939,.989,facing)
 const shade=mix(vec3(.018,.026,.039).mul(facing.mul(.54).add(1)),vec3(.596,.353,.216),glowMask)
 const join=smoothstep(.467,.497,window.y)
 const stone=family.equal(0).select(vec3(.41,.37,.34),vec3(.259,.225,.197))
 const masonry=mix(shade,red.select(vec3(.146,.071,.045),modern.select(vec3(.099,.107,.14),stone)),shadow)
 const opening=smoothstep(-.42,.44,run.y).max(smoothstep(3,11,face.a.mod(32)))
 const sky=mix(vec3(.673,.466,.382),vec3(.323,.441,.629),smoothstep(.008,.381,out.y))
 const reflection=mix(masonry.add(join.mul(.058)),sky,opening)
 const fresnel=incidence.oneMinus().pow(3).mul(.417).add(.149)
 const gleam=reflection.mul(fresnel).mul(frame.oneMinus())
 const shadeHeight=roomSeed.mul(.79).add(.254)
 const stripe=smoothstep(shadeHeight,shadeHeight.add(.018),uv1.y).oneMinus()
 const folds=sin(uv1.x.mul(103)).mul(.139).add(.842)
 const drawn=smoothstep(roomSeed.mul(.17).add(.267),roomSeed.mul(.17).add(.311),edge.x.add(sin(uv1.y.mul(4)).mul(.024)))
 const fabric=office.select(stripe,drawn)
 const cloth=office.select(blinds,folds)
 const depthShade=mix(vec3(.027,.034,.044),vec3(.226,.181,.139),fabric).mul(cloth)
 const recess=sideMask(uv1)
 function sideMask(t:typeof uv1){return smoothstep(.01,.15,t.x.min(t.x.oneMinus())).mul(.35).add(.65)}
 const lightLoss=mix(.27,1,smoothstep(.05,.84,incidence))
 glazing.normalNode=viewN.transformDirection(cameraViewMatrix)
 const glass=mix(tinting.mul(.24).add(depthShade.mul(.29)),tint.rgb.mul(.59),frame)
 glazing.colorNode=decal.select(letters,shop.select(room.mul(.131),glass))
 glazing.roughnessNode=decal.select(.31,shop.select(.318,frame.mul(.51).add(.321)))
 glazing.metalnessNode=decal.select(.54,shop.select(.115,mix(.195,.087,frame)))
 const glow=mix(vec3(1.31,.756,.38),vec3(.86,.824,.65),roomSeed.mul(.45).add(.5))
 const sideLight=smoothstep(.02,.51,edge.x).mul(-.5).add(1)
 const lamp=warm.select(office.select(.758,1.15),office.select(.112,.129))
 const transmitted=mix(upstairs.mul(lamp),glow.mul(cloth).mul(warm.select(.232,.042)),fabric)
 const light=transmitted.mul(frame.oneMinus()).mul(sideLight).mul(lightLoss)
 const reflectionColour=gleam.mul(curtain.select(1.34,.836))
 // Local glare compression for glass, retaining visible rooms and mullions
 // in windows facing the extremely low sun.
 const glare=decal.select(0,shop.select(.186,.76))
 glazing.outputNode=vec4(output.rgb.div(output.rgb.mul(glare).add(1)),1)
 glazing.emissiveNode=decal.select(letters.mul(.382),shop.select(room.mul(.997).mul(recess).mul(lightLoss).add(reflection.mul(fresnel).mul(.73)),light.add(reflectionColour)))
 return {boxes,glazing}
}

export function architecture(streets:string[]=[]){
 const {display,upper,ready}=interiors()
 const neighboursMap=neighbours()
 const stock=materials(display,upper,streets,neighboursMap.field)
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
 },{ready:Promise.all([ready,neighboursMap.ready])})
}
