import {artificial,night,day} from './climate'
import * as T from 'three/webgpu'
import {attribute,positionGeometry,positionWorld,cameraPosition,normalWorldGeometry as normal,
 cameraViewMatrix,vec2,vec3,vec4,output,float,texture,uv,mix,max,min,smoothstep,sin,cos,varying} from 'three/tsl'
import type {Elevations} from '../world/facades'
import {interiors,lettering,plaques,windowDisplays} from './shopfronts'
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
 const awning=id.equal(26)
 const x=awning.select(local.x,local.x.mul(cos(turn)).sub(local.y.mul(sin(turn))))
 const y=awning.select(local.y.sub(local.z.mul(turn)),local.x.mul(sin(turn)).add(local.y.mul(cos(turn))))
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
 // Rain leaves vertical runs below a drip edge. Sample a second, much
 // taller patch in world space so adjacent mouldings share the stain.
 const streak=texture(maps.detail,st.mul(vec2(.77,.082))).depth(layer).b
 const damp=smoothstep(.37,.79,streak).mul(.215).add(.775)
 const porous=id.lessThan(9)
 const grain=mix(vec3(1),surface.mul(porous.select(damp,1)),textured)
 const metal=id.equal(10).or(id.equal(9))
 boxes.colorNode=tint.rgb.mul(grain).mul(id.lessThan(3).select(.39,id.lessThan(18).select(.64,.81)))
 boxes.roughnessNode=metal.select(.391,mix(.55,detail.b.max(.427),textured))
 boxes.metalnessNode=metal.select(.66,.04)
 boxes.emissiveNode=id.equal(25).select(tint.rgb.mul(2).mul(artificial),vec3(0))
 // Preserve the hue of the low sun as it grazes a sill. Compress
 // only highlights, keeping the lamp panels at their real luminance.
 const peak=max(max(output.r,output.g),output.b)
 const shoulder=peak.sub(.64).max(0).mul(id.equal(25).select(0,.647))
 boxes.outputNode=vec4(output.rgb.div(shoulder.add(1)),1)
 const glazing=new T.MeshStandardNodeMaterial({flatShading:true})
 glazing.positionNode=vertex(local.x,local.y)
 const label=id.equal(210)
 const decal=id.greaterThanEqual(80),blade=id.greaterThanEqual(144)
 const groundOffice=id.greaterThanEqual(56).and(id.lessThan(80))
 const shop=id.greaterThanEqual(16).and(id.lessThan(36)).or(groundOffice)
 const door=id.equal(32),fanlight=id.equal(33),lobby=id.equal(34).or(groundOffice.and(id.lessThan(64)))
 const arch=id.greaterThanEqual(40).and(id.lessThan(56))
 const type=arch.select(id.sub(40),id)
 const district=type.mod(8)
 const warm=type.greaterThanEqual(8).and(type.lessThan(16))
 const metalGrid=district.equal(3).or(district.equal(7))
 const factory=district.equal(7)
 const curtain=district.equal(5)
 // The joiner specifies a plain sash, single-light, six-over-six or a
 // steel casement. Filter to the pixel footprint on oblique elevations.
 const pattern=tint.b.mul(255).round().mod(4)
 const cols=pattern.equal(1).select(1,pattern.equal(2).select(3,pattern.equal(3).select(4,2)))
 const panes=vec2(factory.select(5,curtain.select(1,cols)),factory.select(6,curtain.select(1,pattern.greaterThan(1).select(4,2))))
 const uv1=uv().flipY()
 const line=uv1.mul(panes).add(.5).fract().sub(.5).abs()
 const pixel=uv1.fwidth().mul(panes).mul(.57).max(.003)
 const width=panes.mul(.012).div(vec2(o.w,axis.z))
 const bars=width.sub(line).div(pixel).mul(.5).add(.5).clamp(0,1).mul(width.div(pixel).mul(1.28).min(1))
 const edge=uv1.sub(.5).abs()
 const dist=cameraPosition.sub(positionWorld)
 const fade=smoothstep(48,205,dist.length()).oneMinus()
 const rise=float(.5).sub(uv1.y.mul(axis.z).div(o.w)).max(0)
 const arc=vec2(edge.x,rise).length()
 const frame=max(max(bars.x,bars.y).mul(.94),
  smoothstep(.464,.486,max(edge.x,edge.y))).max(arch.select(smoothstep(.454,.493,arc),0)).mul(fade)
 const view=dist.normalize()
 const up=vec3(0,1,0)
 const across=up.cross(normal)
 // Hash only at vertices. Perspective interpolation of large world
 // coordinates is enough to select a different room at adjacent pixels.
 const variation=sin(o.x.mul(2.371).add(o.z.mul(3.126)).add(o.y.mul(1.474)))
 const roomSeed=varying(variation)
 const openingSeed=varying(variation.mul(83.271).fract())
 const fabricSeed=varying(variation.mul(251.019).fract())
 // The baked display is 8.72 m wide at the opening, viewed from 13.08 m.
 // The pub counter is deeper than the clothes rail in a shop window.
 const pub=id.greaterThanEqual(28).and(id.lessThanEqual(30))
 const cafe=id.greaterThanEqual(25).and(id.lessThanEqual(27))
 const books=id.equal(21).or(id.equal(23))
 const stocked=pub.or(cafe).or(books)
 const publicRoom=groundOffice.or(lobby)
 const displaySet=lobby.select(15,id.lessThan(72).select(8,5))
 const scene=publicRoom.select(displaySet,id.sub(16).clamp(0,15))
 const film=uv1.sub(.5).mul(vec2(o.w,axis.z)).div(vec2(8.72,3.27)).add(tint.rg)
 const canopy=uv1.mul(vec2(.364,.341)).add(vec2(.318,.084))
 const setback=pub.select(3.31,cafe.select(2.415,books.select(2.01,publicRoom.select(1.65,1.09))))
 const tangent=vec2(view.dot(across).negate(),view.y)
 const slope=tangent.div(view.dot(normal).max(.532))
 const offset=tangent.mul(vec2(.115,.306)).mul(setback.div(view.dot(normal).max(stocked.select(.67,.83))))
 const sample=fanlight.select(canopy,film).sub(.5).add(offset).div(setback.div(13.08).add(1)).add(.5)
 const roomUV=vec2(scene.mod(4),scene.div(4).floor()).add(sample.clamp(.009,.991)).div(4)
 const back=texture(display,roomUV).rgb
 // At a sharp angle the ray hits a timber return before reaching the
 // back wall. Don't stretch the last row of bottles across this face.
 const corner=sample.sub(.5).abs()
 const returnWall=smoothstep(.439,.5,corner.x.max(corner.y))
 const panel=vec3(.092,.046,.029).mul(roomSeed.mul(.29).add(1))
 const behind=mix(back,panel,stocked.select(returnWall,0))
 // Intersect the same ray with the near worktop, before the back bar.
 // Use physical heights so the shelf stays level in tall and short bays.
 const floorHeight=float(1.639).sub(film.y.sub(.5).mul(3.27))
 const shelf=vec2(uv1.x.sub(.5).mul(o.w),float(2.4).sub(floorHeight))
 const nearUV=shelf.add(slope.mul(fabricSeed.mul(.218).add(.429))).div(vec2(4,2)).add(vec2(.5,0))
 const tray=openingSeed.mul(3.99).floor().add(pub.select(4,books.select(8,0)))
 // Clamp within the blank strips at each end. Only the continuous
 // counter lip and the pendant wires reach the boundaries of a cell.
 const counterUV=vec2(tray.mod(3),tray.div(3).floor()).add(nearUV.clamp(vec2(.139,.032),vec2(.861,.968))).div(vec2(3,4))
 // Most panes are upstairs. Keep those fragments on one empty texel,
 // with implicit derivatives still valid on both rendering backends.
 const counter=texture(windowDisplays(),stocked.select(counterUV,vec2(.05,.05)))
 const stock=mix(behind,counter.rgb,stocked.select(counter.a.mul(fade),0))
 const reed=sin(uv1.x.mul(o.w).mul(130)).mul(.019).add(.132)
 const reededGlass=vec3(.037,.043,.054).add(stock.mul(reed))
 const balanced=stock.mul(publicRoom.select(mix(vec3(.61,.865,1.26),vec3(.955,.93,.94),tint.b),vec3(1)))
 const room=fanlight.select(reededGlass,balanced.mul(door.select(.304,lobby.select(.93,groundOffice.select(.518,.727))))).mul(tint.b.mul(.914).add(.052))
 const index=id.sub(blade.select(144,80)).max(0)
 const square=vec2(index.mod(12),index.div(12).floor()).add(uv1).mul(256).add(vec2(0,512))
 const lineUV=vec2(index.mod(8),index.div(8).floor()).add(uv1).mul(vec2(384,64))
 const etching=id.greaterThanEqual(211)
 const hours=uv1.mul(vec2(256,216)).add(vec2(id.sub(211).mul(256).add(1024),1824))
 const numeral=uv1.mul(vec2(64,32)).add(vec2(id.sub(219).mul(64).add(1024),1792))
 const doorMark=id.greaterThanEqual(219).select(numeral,hours)
 const ink=texture(lettering(),etching.select(doorMark,blade.select(square,lineUV)).div(vec2(3072,2048))).a
 const plates=plaques(streets)
 const address=texture(plates.image,tint.rg.mul(255).round().add(uv1).div(vec2(plates.columns,plates.rows))).rgb
 const letters=label.select(address,tint.rgb)
 glazing.maskNode=label.or(decal.not()).or(ink.greaterThan(.31)).and(arch.not().or(arc.lessThan(.505)))
 const tinting=mix(vec3(.013,.022,.032),vec3(.057,.082,.098),roomSeed.mul(.43).add(.5))
 const blinds=sin(positionWorld.y.mul(135)).mul(.171).mul(smoothstep(.014,.047,positionWorld.y.fwidth()).oneMinus()).add(.819)
 const scan=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y).mul(.125)
 const ripple=texture(maps.detail,scan).depth(float(9).toInt()).rg.sub(.5).mul(.005)
 const viewN=normal.add(across.mul(ripple.x)).add(up.mul(ripple.y)).normalize()
 // Project the reflected ray across a street canyon. The opponent's storey
 // grid has a stable world-space origin. Ripples bend it in the glass.
 const out=view.negate().reflect(viewN)
 const incidence=view.dot(viewN).max(.08)
 // Ray from the actual eye through each pane into a 3.6 x 3.6 x 4.8 m
 // room. Transform the wall or ceiling hit to the Cycles camera at -1.8 m.
 const ray2=tangent.div(incidence)
 // Curtain walls have two panes per office. Scale both ray and origin
 // when the clear width of the two panes exceeds the baked opening.
 const lateral=curtain.select(tint.r.mul(255).round().sub(128).mul(.01),0)
 const spread=vec2(float(1.775).div(lateral.abs().add(o.w.mul(.5))).min(1),1)
 const roomRay=ray2.mul(spread)
 const start=uv1.sub(.5).mul(vec2(o.w,axis.z.min(3.45))).add(vec2(lateral,0)).mul(spread)
 const reach=vec2(1.8).sub(roomRay.sign().mul(start)).div(roomRay.abs().max(.001))
 const depth=min(min(reach.x,reach.y),4.8)
 const point=start.add(roomRay.mul(depth))
 const furnishing=curtain.select(tint.g.mul(255).round(),varying(variation.mul(167.271).fract().mul(255).floor()).round())
 const mirror=furnishing.mod(16).lessThan(8).select(-1,1)
 const office=curtain.or(metalGrid).or(district.equal(6))
 // The bake includes a close plant on the right of every office. Treat the
 // side walls independently from the back wall and ceiling. Most offices
 // use a clear return wall on both sides, preserving the desk at the back.
 const sideWall=reach.x.lessThan(min(reach.y,4.8)).and(office)
 const clearReturn=sideWall.and(furnishing.greaterThan(36))
 const localX=clearReturn.select(point.x.abs().negate(),point.x.mul(mirror))
 const projected=vec2(localX,point.y).div(depth.add(1.8).mul(2)).add(.5).clamp(.009,.991)
 const suite=furnishing.mod(8).add(office.select(8,0))
 const roomCoord=vec2(suite.mod(4),suite.div(4).floor()).add(projected).div(4)
 const upstairs=texture(upper,roomCoord).rgb.mul(sideWall.select(.597,1))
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
 const skyHeight=smoothstep(.008,.381,out.y)
 const evening=mix(vec3(.673,.466,.382),vec3(.323,.441,.629),skyHeight)
 const daylight=mix(vec3(.855,1.036,1.17),vec3(.178,.439,.721),skyHeight)
 const sky=mix(mix(evening,daylight,day),vec3(.01,.028,.077),night)
 const reflection=mix(masonry.add(join.mul(.058)).mul(day.mul(.32).add(1).sub(night.mul(.698))),sky,opening)
 const fresnel=incidence.oneMinus().pow(3).mul(.417).add(.149)
 const gleam=reflection.mul(fresnel).mul(frame.oneMinus())
 // Roller blinds stop at a mix of fully open, partial and closed heights.
 // Curtains hang behind the sash and shift with the eye, like the room.
 const shadeUV=uv1.add(ray2.clamp(-2,2).mul(.044).div(vec2(o.w,axis.z)))
 const shadeHeight=smoothstep(.244,.971,openingSeed).mul(1.17).sub(.103)
 const stripe=smoothstep(shadeHeight,shadeHeight.add(.012),shadeUV.y).oneMinus()
 const folds=sin(shadeUV.x.mul(o.w).mul(53).add(sin(shadeUV.y.mul(4)))).mul(.189).add(.804)
 const edgeShift=shadeUV.x.sub(.5).add(fabricSeed.sub(.5).mul(.139)).abs()
 const gap=openingSeed.mul(.656).sub(.057).add(sin(shadeUV.y.mul(4)).mul(.034))
 const drawn=smoothstep(gap,gap.add(.016),edgeShift)
 const roller=office.or(fabricSeed.lessThan(.241))
 const fabric=roller.select(stripe,drawn)
 const cloth=roller.select(fabricSeed.lessThan(.652).select(blinds,.894),folds)
 const dye=mix(vec3(.066,.083,.099),vec3(.321,.281,.207),fabricSeed)
 const linen=roller.select(dye,mix(vec3(.178,.058,.044),vec3(.436,.363,.264),fabricSeed))
 const depthShade=mix(vec3(.027,.034,.044),linen,fabric).mul(cloth)
 const recess=sideMask(uv1).mul(smoothstep(.015,.177,uv1.y).mul(.41).add(.59))
 function sideMask(t:typeof uv1){return smoothstep(.01,.15,t.x.min(t.x.oneMinus())).mul(.35).add(.65)}
 const lightLoss=mix(.27,1,smoothstep(.05,.84,incidence))
 glazing.normalNode=viewN.transformDirection(cameraViewMatrix)
 const surround=curtain.select(vec3(.83,.91,1).mul(tint.b),tint.rgb)
 const glass=mix(tinting.mul(.24).add(depthShade.mul(.362)),surround.mul(.59),frame)
 glazing.colorNode=decal.select(letters,shop.select(room.mul(.131),glass))
 glazing.roughnessNode=decal.select(.31,shop.select(publicRoom.select(.184,.318),frame.mul(.51).add(curtain.select(.176,.321))))
 glazing.metalnessNode=decal.select(.54,shop.select(.052,mix(.076,.087,frame)))
 const glow=mix(vec3(1.31,.756,.38),vec3(.86,.824,.65),roomSeed.mul(.45).add(.5))
 const sideLight=smoothstep(.02,.51,edge.x).mul(curtain.select(-.133,-.5)).add(1)
 const lamp=warm.select(office.select(.67,1.07),office.select(.119,.134)).mul(furnishing.mul(.003).add(.61))
 const transmitted=mix(upstairs.mul(lamp),glow.mul(cloth).mul(linen).mul(warm.select(1.23,.159)),fabric)
 const light=transmitted.mul(frame.oneMinus()).mul(sideLight).mul(lightLoss)
 const reflectionColour=gleam.mul(curtain.select(mix(1.08,.636,opening),.856))
 // Dotted manifestation bands sit on the street face of the glass and
 // remain fixed while the room moves in parallax behind them.
 const dots=uv1.x.sub(.5).mul(o.w).mul(8.5).fract().sub(.5).abs()
 const row=floorHeight.sub(1.184).abs().sub(.264).abs()
 const frost=smoothstep(.016,.033,row).oneMinus().mul(smoothstep(.165,.223,dots).oneMinus()).mul(fade)
 const etched=pub.and(floorHeight.lessThan(1.148))
 const inner=mix(room,vec3(.213,.198,.154),etched.select(.613,0))
 const screen=groundOffice.and(lobby.not()).and(tint.b.lessThan(.535))
 const filter=screen.select(smoothstep(.122,.137,shadeUV.y).oneMinus(),0)
 const displayLight=mix(inner,vec3(.124,.105,.091).mul(blinds),filter)
 const retail=displayLight.mul(day.mul(-.584).add(1).add(night.mul(.385))).mul(recess).mul(publicRoom.select(lightLoss.mul(.63).add(.375),lightLoss))
  .add(reflection.mul(fresnel).mul(door.select(1.26,publicRoom.select(.809,1.03))))
  .add(groundOffice.and(curtain).select(frost.mul(.173),0))
 const through=decal.select(letters.mul(.382),shop.select(retail,light.mul(day.mul(-.814).add(1).add(night.mul(.24))).add(reflectionColour)))
 glazing.emissiveNode=through
 // Compress the direct specular highlight separately, so even in the low
 // sun the projection retains contrast against the reflected street.
 const specular=output.rgb.sub(through).max(0)
 const glare=decal.select(0,publicRoom.or(curtain).select(4.5,shop.select(.66,1.11)))
 const surfaceLight=specular.div(specular.mul(glare).add(1))
 const compression=decal.select(0,shop.select(.228,.585))
 const exposed=surfaceLight.add(through.div(through.mul(compression).add(1)))
 // Even at a distance each panel has a slightly different alignment.
 // Preserve a broad solar streak without blowing out a full office block.
 const warp=roomSeed.mul(.17).add(.95)
 const farGlass=through.add(specular.div(specular.mul(warp.mul(1.86)).add(1)))
 glazing.outputNode=vec4(mix(exposed,curtain.select(farGlass,output.rgb),smoothstep(132,337,dist.length())),1)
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
