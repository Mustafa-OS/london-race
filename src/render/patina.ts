import * as T from 'three/webgpu'
import {attribute,positionWorld as p,normalWorldGeometry as normal,cameraViewMatrix,texture,smoothstep,mix,float,vec2,vec3,cos,fwidth,uniform} from 'three/tsl'
import {night,day} from './climate'
import {cityMaps} from './surfaceAtlas'
import {depthField} from './puddles'

const treatments=new Map<string,T.MeshStandardNodeMaterial>()
const stains=depthField()
function treatment(source:T.MeshStandardMaterial,theme:string,flat:boolean){
 const key=[theme,source.roughness,source.metalness,source.side,flat].join('/')
 const previous=treatments.get(key)
 if(previous)return previous
 const maps=cityMaps()
 const paint=attribute('color','vec3')
 const metal=paint.g.greaterThan(paint.r.mul(1.3)).and(paint.g.greaterThan(.038))
 const dark=paint.b.greaterThan(paint.r.mul(1.2)).and(paint.b.lessThan(.25))
 const gold=paint.g.greaterThan(.26).and(paint.b.lessThan(.1)).and(paint.r.greaterThan(.64))
 const trim=gold.or(metal)
 const facing=normal.y.abs().greaterThan(.645)
 const side=normal.x.abs().greaterThan(.707)
 const uv=facing.select(vec2(p.x,p.z.negate()),vec2(side.select(p.z,p.x),p.y))
 const coating=theme==='steel'||theme==='wheel'
 // Vary finishes by uniform. Compiling separate materials as each new
 // landmark entered the scene and both mirrors stalled the moving car.
 const style=uniform(new T.Vector4(
  ['stone','wheel','steel','pier','bankside','tudor','minster'].indexOf(theme),
  coating?.36:source.roughness,theme==='steel'?.61:coating?.36:source.metalness,coating?.24:.45))
 const is=(index:number)=>style.x.equal(index)
 const mineral=is(1).select(p.y.lessThan(4.12).select(5,10),is(2).select(10,is(3).select(5,3)))
 const brick=paint.r.greaterThan(paint.b.mul(1.4)).and(paint.r.lessThan(.33))
 const grass=paint.g.greaterThan(paint.r.mul(1.12)).and(paint.r.greaterThan(paint.b.mul(1.3)))
 const surface=is(4).select(brick.select(0,10),is(5).select(brick.and(paint.r.greaterThan(.138)).select(2,3),mineral))
 const layer=trim.select(10,dark.select(9,surface))
 const id=is(5).and(grass).select(16,layer).toInt()
 const info=maps.lookup.element(id)
 const texcoord=uv.mul(info.x)
 const pattern=texture(maps.albedo,texcoord).depth(id).rgb.mul(info.y)
 const grain=texture(maps.detail,texcoord).depth(id).rgb
 const damp=texture(stains,uv.mul(vec2(.132,.054))).r
 const flake=texture(stains,uv.mul(vec2(1.15,.94))).r
 const chips=smoothstep(.68,.845,flake.mul(.78).add(damp.mul(.32)))
 const worn=trim.select(mix(paint,vec3(.127,.061,.026),chips.mul(.71)),paint)
 const stone=mix(vec3(1),pattern,info.z.mul(.81))
 const soot=mix(.7,1.03,damp)
 const tide=is(3).or(is(1)).select(smoothstep(1.1,3.8,p.y.add(damp.mul(.49))).mul(.68).add(.32),1)
 const shade=is(6).select(mix(worn,worn.mul(vec3(.85,.98,1.33)),.8),worn)
 const wetLead=dark.select(mix(shade,vec3(.063,.07,.075),.36),shade)
 const bump=grain.rg.mul(2).sub(1).mul(info.z)
 const du=facing.select(vec3(1,0,0),side.select(vec3(0,0,1),vec3(1,0,0)))
 const dv=facing.select(vec3(0,0,-1),vec3(0,1,0))
 const mat=new T.MeshStandardNodeMaterial({side:source.side,flatShading:flat})
 mat.name=key
 const base=wetLead.mul(stone).mul(soot).mul(tide)
 // Grooves run across the aluminium deck. Fade the fine profile once
 // its pitch is below pixel resolution to avoid shimmer in motion.
 const phase=p.z.mul(121.34)
 const stripe=cos(phase).mul(float(1).sub(smoothstep(.9,4,fwidth(phase))))
 mat.colorNode=base.mul(is(2).and(facing).select(stripe.mul(.16).add(.96),1))
 mat.normalNode=normal.add(du.mul(bump.x).add(dv.mul(bump.y)).mul(.74)).transformDirection(cameraViewMatrix)
 mat.roughnessNode=mix(style.y,grain.b,info.z.mul(style.w)).mul(trim.select(.8,1))
 mat.metalnessNode=gold.select(.62,metal.select(.28,style.z))
 // Shielded uplights at the base of the clock tower and along the
 // Palace, with a narrower beam on each stone buttress.
 if(theme==='minster'){
  const delta=p.xz.sub(vec2(-228.2,9.12))
  const tower=smoothstep(9.7,20,delta.length()).oneMinus()
  const reach=smoothstep(3,13,p.y).mul(smoothstep(24,62,p.y).oneMinus())
  const rib=cos(p.z.mul(1.08).add(p.x.mul(.112))).mul(.5).add(.5).pow(3)
  const arch=mix(reach.mul(rib.mul(.58).add(.24)),smoothstep(5,29,p.y).mul(smoothstep(64,106,p.y).oneMinus()).mul(1.63),tower)
  mat.emissiveNode=base.mul(vec3(1,.56,.196)).mul(arch).mul(night.mul(1.17).add(day.oneMinus().mul(.083)))
 }
 mat.aoNode=mix(.72,1,damp)
 treatments.set(key,mat)
 return mat
}

const opals=new WeakMap<T.MeshStandardMaterial,T.MeshStandardNodeMaterial>()
// Keep authored glass, signage, light sources and custom shaders intact.
export function patina(root:T.Object3D,theme='stone'){
 root.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  const light:T.MeshStandardMaterial=obj.material
  if(light.isMeshStandardMaterial&&light.emissive.getHex()&&!(light instanceof T.NodeMaterial)){
   let bulb=opals.get(light)
   if(!bulb){
    bulb=new T.MeshStandardNodeMaterial()
    bulb.copy(light)
    // Keep one shader across all lit glass colours, including distant LODs.
    bulb.emissiveNode=uniform(light.emissive.clone().multiplyScalar(light.emissiveIntensity)).mul(day.mul(-.987).add(1))
    bulb.colorNode=mix(uniform(light.color.clone()),vec3(.161,.198,.24),day.mul(.84))
    opals.set(light,bulb)
   }
   obj.material=bulb
   return
  }
  if(!obj.geometry.hasAttribute('color'))return
  const m=obj.material
  if(!m.isMeshStandardMaterial||m.emissive.getHex()||m.map||m.transparent)return
  obj.material=treatment(m,theme,!obj.geometry.hasAttribute('normal'))
 })
 return root
}
