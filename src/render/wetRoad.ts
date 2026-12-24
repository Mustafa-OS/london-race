import * as T from 'three/webgpu'
import {time,positionWorld as p,texture,screenUV,vec2,vec3,vec4,output,mix,cameraPosition,cameraViewMatrix,smoothstep,sin,fwidth,
 attribute,normalWorldGeometry as normal,uv as meshUV,max,min,float,uniform} from 'three/tsl'
import {waterFilm,artificial,night,day,rain} from './climate'
import type {Car} from '../move/car'
import {parkGround} from './meadow'
import {depthField} from './puddles'
import {resurfacing} from './resurfacing'
import {deck,bridge,type TileWorld} from '../world/tiles'
import {mirror,tex} from './materials'
import {ramps} from '../world/ramps'
import {water} from './water'
import {cityMaps} from './surfaceAtlas'
import {architecture} from './elevations'
import {streetLight} from './spill'

export function roadFinish(mesh:T.Mesh,mat:T.Material,col:number){
 const g=mesh.geometry,n=g.attributes.position.count
 // A few hundred quantised bridge vertices do not justify an extra
 // pipeline for the city-wide reflective material. Match a road tile's
 // layout at load time. The flat-shaded material uses geometric normals.
 if(g.attributes.position.normalized){
  const a=g.attributes.position,pos=new T.BufferAttribute(new Float32Array(3*n),3)
  for(let i=0;i<n;i++)pos.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i))
  g.setAttribute('position',pos)
  g.deleteAttribute('normal')
  g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(2*n),2,true))
 }
 const colors=new Uint8Array(4*n)
 for(let i=0;i<4*n;i+=4)colors.set([col>>16&255,col>>8&255,col&255,col>>>24],i)
 g.setAttribute('color',new T.BufferAttribute(colors,4,true))
 mesh.material=mat
}

export async function surfaces(scene:T.Scene,world:TileWorld){
 const [grit,colour,rough]=await Promise.all([tex('asphalt_02-nor_gl'),tex('asphalt_02-diff',true),tex('asphalt_02-rough')])
 const lakeLevel=water(scene,grit,world)
 const maps=cityMaps(),spill=streetLight(world),ao=spill
 const rgb=attribute('color','vec4')
 const id=rgb.a.mul(255).round()
 // The crossing shares the footway contact slot, but has its own granite blocks.
 const table=id.equal(13).and(rgb.r.sub(57/255).abs().lessThan(.001))
 const layer=table.select(18,id.greaterThanEqual(28).and(id.lessThanEqual(31)).select(11,min(id,17))).toInt()
 const info=maps.lookup.element(layer)
 const ready=info.z
 const view=cameraPosition.sub(p).normalize()
 const ground=normal.y.abs().greaterThan(.64)
 const side=normal.x.abs().greaterThan(.707)
 const wallUV=vec2(side.select(p.z,p.x),p.y)
 const metres=ground.select(vec2(p.x,p.z.negate()),wallUV)
 const pavingAxis=vec2(metres.y.mul(.866).add(metres.x.mul(.5)),metres.y.mul(.5).sub(metres.x.mul(.866)))
 const st=table.select(pavingAxis,metres).mul(info.x)
 const sample=texture(maps.albedo,st).depth(layer).rgb
 const packed=texture(maps.detail,st).depth(layer).rgb
 const field=spill.light
 const lamp=field.r.mul(vec3(1,.57,.24)).add(field.g.mul(vec3(1,.67,.42))).add(field.b.mul(vec3(.46,.79,1))).mul(artificial)
 const wear=texture(rough,metres.mul(.107)).r
 const weather=depthField()
 const waterfilm=texture(weather,p.xz.mul(vec2(.058,.084))).r
 const coarse=texture(grit,p.xz.mul(.16)).rg.sub(.5)
 const pn=packed.rg.mul(2).sub(1)
 const tangent=ground.select(vec3(1,0,0),side.select(vec3(0,0,1),vec3(1,0,0)))
 const up=ground.select(vec3(0,0,-1),vec3(0,1,0))
 const mapped=tangent.mul(pn.x).add(up.mul(pn.y)).mul(ready)
 // Only the planar pass sees the street canyon. Adding an unoccluded sky
 // reflection from the environment on top would wash out wet surfaces.
 class Tarmac extends T.MeshStandardNodeMaterial{setupEnvironment(){return null}}
 const road=new Tarmac({flatShading:true,side:T.DoubleSide})
 const tile=new T.MeshStandardNodeMaterial({flatShading:true,side:T.DoubleSide})
 const m=mirror(scene,10.46)
 // Water accumulates in traffic grooves and low portions of the asphalt. Small
 // aggregates disturb broad reflections much more strongly on the drier bits.
 const slabs=id.equal(13).or(id.equal(14))
 const onDeck=id.equal(28)
 const cross=p.z.add(11.8).sub(p.x.add(35).mul(.019)).abs()
 const tracks=onDeck.select(sin(cross.mul(3)).mul(.116).add(smoothstep(6.8,9,cross).mul(.23)),float(0))
 // The repair field is deliberately out of register with the aggregate
 // and drainage fields. Sealed cracks are dark and hold a bead of water.
 const repairUV=vec2(p.x.mul(.927).add(p.z.mul(.375)),p.z.mul(.927).sub(p.x.mul(.375)))
 const repair=texture(resurfacing(),repairUV.mul(.0451)).rgb
 const tar=slabs.select(0,repair.g)
 const grain=repair.b.sub(.074)
 const patch=repair.r.sub(.502).mul(.67).add(grain.mul(.35)).add(1)
 const drainage=waterfilm.add(wear.mul(.49)).add(tracks).sub(.38).add(tar.mul(.186))
 const pool=smoothstep(.471,.735,drainage.add(rain.mul(.086))).mul(waterFilm)
 const smooth=mix(waterFilm.mul(-.23).add(.69),.105,pool)
 const normalMap=mix(coarse.mul(1.5),pn,ready).add(coarse.mul(slabs.select(.56,1.17)))
 const broken=normalMap.mul(vec2(.054,.408)).mul(pool.mul(-.92).add(1))
 // Short-lived concentric waves from raindrops. Fade them before their
 // projected footprint becomes smaller than a pixel.
 const drop=p.xz.mul(3.26)
 const seed=sin(drop.floor().dot(vec2(57.41,129.32))).mul(1648.3).fract()
 const phase=time.mul(seed.mul(.96).add(1.49)).add(seed.mul(7)).fract()
 const centre=drop.fract().sub(.5).add(vec2(seed.sub(.5),seed.mul(11.7).fract().sub(.5)).mul(.37))
 const wave=centre.length().sub(phase.mul(.33))
 const amplitude=wave.mul(84).sin().mul(wave.mul(wave).mul(-356).exp()).mul(phase.oneMinus())
 const near=smoothstep(4,14,cameraPosition.sub(p).length()).oneMinus()
 const ripple=amplitude.mul(rain).mul(near).mul(pool)
 const rings=centre.mul(ripple).mul(vec2(.105,.269))
 const uvMirror=screenUV.flipX().add(broken).add(rings)
 m.uvNode=uvMirror.clamp(.002,.998)
 // Share one reflected street pass. Broaden highlights down the view
 // direction on rough wet stone, retaining sharp images in deep pools.
 const spread=vec2(0,smooth.mul(grain.mul(.017).add(.018)).add(.0007))
 const streak=m.sample(uvMirror.add(spread).clamp(.002,.998)).rgb
   .add(m.sample(uvMirror.sub(spread).clamp(.002,.998)).rgb).mul(.5)
 const image=mix(m.rgb,streak,smooth.mul(.82))
 const grazing=view.y.abs().oneMinus().pow(3)
 const noise=texture(rough,p.xz.mul(.61)).r
 const wet=smoothstep(.65,.86,noise).mul(-.46).add(1.12)
 const joints=smoothstep(.08,.19,sample.r).mul(ready).add(ready.oneMinus())
 const gloss=waterFilm.mul(grazing.mul(.302).add(.095).mul(pool.mul(.84).add(.203)).mul(wet).mul(slabs.select(joints.mul(.74),1)))
 const gritColour=texture(colour,p.xz.mul(.186)).rgb
 const asphalt=mix(gritColour.mul(.56),sample.mul(gritColour.mul(7).add(.28)),ready).mul(slabs.select(1,patch))
 const fade=smoothstep(45,225,cameraPosition.sub(p).length()).oneMinus()
 // Filter the LIDAR triangle normals on shallow cambers. Wet highlights
 // otherwise reveal each triangulated face instead of the aggregate.
 const camber=normal.mul(vec3(.22,1,.22)).normalize()
 const nx=normalMap.x,nz=normalMap.y.negate()
 const local=table.select(vec3(nx.mul(.5).add(nz.mul(.866)),0,nz.mul(.5).sub(nx.mul(.866))),vec3(nx,0,nz))
 road.normalNode=camber.add(local.mul(smooth).mul(.69)).transformDirection(cameraViewMatrix)
 const slab=mix(rgb.rgb,sample.mul(info.y).mul(rgb.rgb),ready)
 const stains=texture(rough,p.xz.mul(1.094)).r.mul(.67).add(coarse.x.mul(.36)).add(wear.mul(.33))
 // Let the asphalt show through at coarse stones and faded patches.
 // Retain some pigment even where the surface has worn smooth.
 const intact=smoothstep(.695,.942,stains.add(noise.sub(.62).mul(.81)).add(coarse.y.mul(.52))).mul(.864).add(.136)
 const pigment=id.equal(31).select(mix(asphalt,rgb.rgb.mul(asphalt.mul(3).add(1.22)),intact),rgb.rgb.mul(asphalt.mul(5.2).add(.36)))
 const treated=id.greaterThanEqual(29).select(pigment,asphalt)
 road.colorNode=slabs.select(slab.mul(table.select(1.52,1)).mul(mix(.94,.56,pool)),treated.mul(mix(1.04,.53,pool))).mul(wear.mul(.43).add(.78)).mul(day.mul(.32).add(1))
 road.roughnessNode=smooth.add(mix(noise,packed.b,ready).mul(slabs.select(.29,.19))).sub(tar.mul(.15)).max(.083)
 const streetSpec=output.rgb.mul(slabs.select(1.07,id.equal(31).select(1.34,.78))).div(output.rgb.mul(id.equal(31).select(.56,1.9)).add(1))
 const reflected=image.mul(gloss.mul(fade)).mul(id.equal(30).select(.593,1)).add(ripple.abs().mul(.047))
 const contactShadow=ao.shade.mul(fade).mul(.915).oneMinus()
 const soil=ao.bed.mul(fade).mul(slabs.select(.897,0))
 const grate=sin(p.x.mul(54)).mul(sin(p.z.mul(54))).mul(.42).add(.571)
 const surround=smoothstep(.236,.274,soil).sub(smoothstep(.286,.312,soil))
 const ironwell=vec3(.043,.037,.033).mul(grate).add(surround.mul(vec3(.079,.07,.057))).add(.011)
 // Two low dipped beams and the brake spill use the same weather and
 // surface grain as the reflected roadway. Fade at the edge of the deck.
 const lampOrigin=uniform(new T.Vector3()),axes=uniform(new T.Vector2()),braking=uniform(0)
 const offset=p.sub(lampOrigin)
 const longitudinal=offset.xz.dot(axes)
 const across=offset.xz.dot(vec2(axes.y,axes.x.negate())).abs()
 const beamWidth=longitudinal.max(0).mul(.238).add(.62)
 const profile=across.sub(.805).div(beamWidth)
 const lobe=profile.mul(profile).negate().exp()
 const distance=longitudinal.div(23)
 const energy=distance.mul(distance).negate().exp().mul(smoothstep(1.7,4.3,longitudinal)).mul(smoothstep(38,56,longitudinal).oneMinus())
 const slabFade=smoothstep(.52,2.82,offset.y.abs()).oneMinus()
 const headlights=vec3(.74,.877,1).mul(energy).mul(lobe).mul(night.mul(.41).add(rain.mul(.119)).add(.008))
 const behind=longitudinal.add(2.69)
 const tail=across.sub(.71)
 const stop=behind.mul(behind).mul(.36).add(tail.mul(tail).mul(2.1)).negate().exp()
 const tailLine=behind.mul(behind).mul(.105).add(tail.mul(tail).mul(14)).negate().exp().mul(pool)
 const glow=vec3(1,.026,.009).mul(stop.add(tailLine.mul(.637))).mul(braking.mul(.52).add(.063)).mul(waterFilm)
 const spillLight=headlights.add(glow).mul(slabFade).mul(asphalt.mul(7.6).add(.296))
 const pavementLight=streetSpec.add(spillLight).add(reflected).add(lamp.mul(night.mul(.31).add(.18)).mul(asphalt.mul(5).add(.75))).mul(contactShadow)
 road.outputNode=vec4(mix(pavementLight,ironwell,smoothstep(.207,.234,soil)),1)

 // Shape detail and glazing have independent specular response. The per-vertex
 // palette also works during first paint while maps are still streaming.
 const is=(n:number)=>id.equal(n)
 const panes=meshUV().sub(.5).abs()
 const block=id.greaterThanEqual(40).and(id.lessThanEqual(47))
 const office=is(45)
 // A distant curtain wall is only a few pixels per floor. Filter the
 // transoms over the projected pixel footprint. Lights share the same
 // grid as their panes so they cannot leak through a mullion.
 const pitch=office.select(vec2(.578,.269),is(47).select(vec2(.412,.261),vec2(.362,.292)))
 const cell=wallUV.mul(pitch)
 const width=fwidth(cell).mul(.52).clamp(.015,.44)
 const opening=office.select(vec2(.463,.397),vec2(.309,.318))
 const edgeDist=cell.fract().sub(.5).abs().sub(opening)
 const glazing=smoothstep(width.negate(),width,edgeDist).oneMinus()
 const coverage=glazing.x.mul(glazing.y)
 const bay=cell.floor()
 const scatter=bay.dot(vec2(27.13,55.67)).sin()
 const suite=vec2(bay.x.mul(.25).floor(),bay.y).dot(vec2(6.97,2.147)).sin()
 const reflection=mix(vec3(.056,.071,.097),vec3(.243,.229,.22),smoothstep(13,105,p.y))
 // De-correlate adjoining runs of glass, tinting the upper floor bands
 // toward the sky. Desaturate and filter out subpixel venetian blinds.
 const bevel=cell.y.fract()
 const awning=smoothstep(.14,.29,bevel).mul(smoothstep(.83,.95,bevel).oneMinus())
 const resolution=smoothstep(.12,.39,width.y).oneMinus()
 const glassTone=mix(vec3(.64,.79,1),vec3(1,.919,.83),suite.mul(.5).add(.5))
 const skyline=reflection.mul(glassTone).mul(scatter.mul(.109).add(suite.mul(.14)).add(.84))
 const sheet=skyline.mul(mix(1,awning.mul(.33).add(.76),resolution))
 const desk=smoothstep(.68,.99,suite.mul(.65).add(scatter.mul(.38)))
 const distantLamp=vec3(.535,.355,.201).mul(coverage.mul(desk))
 const lit=is(21).or(is(26))
 const glass=is(20).or(lit).or(is(27)).or(block.and(office))
 const film=is(22).or(glass)
 const sash=max(panes.x.lessThan(.014).select(1,0),panes.y.lessThan(.012).select(1,0))
 const edge=max(panes.x,panes.y)
 const frame=max(sash.mul(.67),smoothstep(.454,.482,edge)).mul(is(26).or(is(27)).or(block).select(0,1))
 const blind=sin(p.y.mul(58)).mul(.075).add(.925)
 const room=p.x.add(p.z).mul(.83).floor().mul(19).add(p.y.mul(.31).floor()).sin()
 const windowColor=mix(vec3(.041,.061,.084).mul(room.mul(.23).add(1)),vec3(.48,.45,.39),frame)
 const litRoom=mix(vec3(1.1,.68,.36),vec3(1.14,.89,.7),room.mul(.5).add(.5)).mul(frame.oneMinus()).mul(blind).mul(smoothstep(.28,.49,edge).oneMinus().mul(.45).add(.48))
 const painted=id.greaterThanEqual(18)
 const detail=mix(vec3(1),sample.mul(info.y),ready)
 const variation=wear.mul(.28).add(.83)
 const scale=id.lessThan(3).select(.39,is(16).select(.5,.64))
 // Break up the lawn at three scales. The second, rotated sample keeps
 // the fine grass scan from repeating all the way across a park.
 const lawn=texture(maps.albedo,vec2(p.x.add(p.z),p.x.sub(p.z)).mul(.057)).depth(float(16).toInt()).rgb
 const meadow=smoothstep(.058,.185,lawn.g.add(coarse.x.mul(.75)))
 const meadowTone=mix(vec3(.056,.081,.022),vec3(.158,.191,.064),meadow)
 const sunbreak=texture(weather,p.xz.mul(vec2(.0061,.0075))).r
 const turf=parkGround(rgb.rgb,detail,meadowTone,ready,sunbreak,waterfilm,ao.bed,field.a)
 // Brick scans already contain a strong fired red. Vary oxidation by
 // their mortar value without turning every wall into saturated orange.
 const masonry=rgb.rgb.mul(detail).mul(scale)
 const mortar=masonry.dot(vec3(.299,.587,.114))
 const soot=smoothstep(.422,.758,wear)
 const brick=mix(masonry,vec3(mortar),soot.mul(.19).add(.178)).mul(vec3(.806,.906,.977))
 const finish=is(16).select(turf,painted.select(rgb.rgb.mul(block.select(.64,1)),id.lessThan(3).select(brick,masonry)))
 const paving=is(13).or(is(14)).or(is(15))
 const haze=mix(.59,packed.b,ready)
 const metal=is(9).or(is(10))
 const boost=is(11).or(is(12)).select(.55,1)
 const roughness=is(16).select(haze.mul(.17).add(.78),paving.select(haze.mul(.51).add(.11),haze.mul(.86).add(.06)))
 tile.maskNode=id.greaterThanEqual(13).and(id.lessThanEqual(16)).and(p.y.greaterThan(cameraPosition.y)).and(normal.y.lessThan(0)).not()
 tile.aoNode=film.select(.74,ground.select(.5,.61))
 const hazeStain=texture(rough,wallUV.mul(vec2(.113,.021))).r
 const shadowBand=hazeStain.sub(.62).mul(.84).add(.897).clamp(.58,1.05)
 const stain=ground.select(contactShadow,id.lessThan(9).select(shadowBand,1))
 const stone=mix(finish.mul(variation).mul(boost).mul(stain),ironwell,smoothstep(.207,.234,soil))
 tile.colorNode=block.select(mix(stone,sheet,coverage),glass.select(windowColor,stone))
 tile.normalNode=normal.add(mapped.mul(painted.select(0,.83))).transformDirection(cameraViewMatrix)
 tile.metalnessNode=metal.select(.55,film.select(.31,0))
 const distantFinish=mix(.62,scatter.mul(.047).add(suite.mul(.043)).add(.396),coverage)
 tile.roughnessNode=block.select(distantFinish,film.select(frame.mul(.42).add(room.mul(.027).add(.301)),painted.select(.58,roughness)))
 const falloff=ground.select(.27,.048)
 tile.emissiveNode=block.select(distantLamp.mul(artificial),lit.select(litRoom.mul(artificial),is(25).select(rgb.rgb.mul(2.2).mul(artificial),lamp.mul(falloff).mul(finish.add(.18)))))
 // Avoid a clipped fringe where sunlight hits a run of distant panes.
 const peak=max(max(output.r,output.g),output.b)
 const response=film.select(1.05,is(25).select(0,.423))
 const shaded=output.rgb.div(peak.sub(.84).max(0).mul(response).add(1))
 const panelLight=mix(.45,suite.mul(.067).add(scatter.mul(.043)).add(.84),coverage)
 const filtered=output.rgb.mul(panelLight).div(peak.sub(.31).max(0).mul(1.13).add(1))
 tile.outputNode=vec4(office.select(filtered,shaded),1)
 world.material=tile
 world.road=road
 scene.add(ramps(tile,road))
 for(const t of world.group.children){
  if(t.name==='Opening skyline')continue
  const mesh=t as T.Mesh
  mesh.material=mesh.geometry.groups.length?[tile,road]:tile
 }
 const bridgePaint=scene.getObjectByName('Bridge markings') as T.Mesh
 if(!Array.isArray(bridgePaint.material))bridgePaint.material.dispose()
 bridgePaint.material=road
 roadFinish(scene.getObjectByName('Deck') as T.Mesh,road,0x1c1c1c21)
 for(const side of [-1,1]){
  const g=new T.PlaneGeometry(250,2.97,128).rotateX(-Math.PI/2)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++)a.setY(i,deck(a.getX(i)-35)+.24)
  const slabs=new T.Mesh(g,tile)
  roadFinish(slabs,road,0x0d46413c)
  slabs.receiveShadow=true
  slabs.position.set(-35-side*.21,0,-11.8+side*11.04);slabs.rotation.y=-.019
  scene.add(slabs)
 }
 let requested=false
 return {async ready(){
  if(world.expanded&&!world.showFronts)world.showFronts=architecture(world.places.streetNames)
  await Promise.all([maps.start(),world.showFronts?.ready,spill.ready(),world.horizon()])
 },update(pos:T.Vector3,car:Car,stopping:boolean){
  lampOrigin.value.copy(car.position)
  axes.value.set(-Math.sin(car.angle),-Math.cos(car.angle))
  braking.value=stopping?1:0
  if(world.expanded&&!requested){requested=true;void maps.start();void world.horizon()}
  if(world.expanded&&!world.showFronts)world.showFronts=architecture(world.places.streetNames)
  world.detail(pos)
  spill.update(pos)
  lakeLevel(pos)
  const y=bridge(pos.x,pos.z)?deck(pos.x):world.surface(pos.x,pos.z,pos.y).y
  m.target.position.y=Math.min(pos.y-.25,y)
 }}
}
