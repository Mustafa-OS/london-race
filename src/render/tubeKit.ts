import * as T from 'three/webgpu'
import {cameraPosition,positionWorld,positionLocal,texture,uv,vec3,smoothstep} from 'three/tsl'
import {Skin,type Aperture,type Point3,type Rect,type Surface} from './tubeMesh'
import {tubePrint} from './tubePrint'

export const both=[-1,1] as const
export const thresholds=[-6,-2,2,6] as const
export const benches=[-7.95,-4,0,4,7.95] as const
export const seatBanks=[-7.725,-4,0,4,7.725] as const
export const rubber=0x242630,chrome=0xd8d9d8,alloy=0x969ba4,graphite=0x474a52,white=0xffffff
export const red=0xae172a,navy=0x132952
const coats={side:T.DoubleSide,vertexColors:true}
function polishedFloor(old:boolean,floor:T.Texture){
 const m=new T.MeshStandardNodeMaterial({...coats,roughness:.49,metalness:.025,map:floor})
 const ray=positionWorld.sub(cameraPosition).normalize()
 const finish=texture(floor,uv()).r
 // Project the actual strip lamps into the lightly polished vinyl.
 // The sheen is broken up by aggregate and softens at grazing angles.
 const lamp=positionLocal.add(ray.mul(2.143).div(ray.y.abs().max(.15)))
 const offset=lamp.x.add(finish.sub(.5).mul(.193)).abs().sub(.406).abs()
 const diffuse=smoothstep(.016,.33,offset).oneMinus()
 const spec=smoothstep(.046,.135,offset).oneMinus()
 const lens=diffuse.mul(.027).add(spec.mul(.054))
 const seam=smoothstep(.001,.042,lamp.z.mul(old?.889:1).fract()).mul(.33).add(.67)
 const edge=smoothstep(8.28,9.05,lamp.z.abs()).oneMinus()
 const power=lens.mul(seam).mul(edge).mul(finish.add(.43))
 m.emissiveNode=power.mul(old?vec3(.87,.95,1):vec3(1,.93,.77))
 return m
}
export function finishes(old:boolean){
 const print=tubePrint(old)
 const basic=(map?:T.Texture)=>new T.MeshBasicMaterial({...coats,map:map??null,toneMapped:false})
 const polymer=(roughness:number,metalness:number,map?:T.Texture)=>
  new T.MeshStandardMaterial({...coats,roughness,metalness,map:map??null})
 const innerGlass=new T.MeshStandardMaterial({side:T.DoubleSide,transparent:true,opacity:.095,
  depthWrite:false,color:0xb9d3da,metalness:.17,roughness:.16})
 innerGlass.forceSinglePass=true
 const frontGlass=new T.MeshStandardMaterial({side:T.DoubleSide,transparent:true,opacity:.39,
  depthWrite:false,color:0x344654,metalness:.34,roughness:.136,vertexColors:true})
 frontGlass.forceSinglePass=true
 const materials={
  body:polymer(.46,.035),steel:polymer(.29,.57),grip:polymer(.205,.18),
  glass:print.glass.material,shield:innerGlass,windshield:frontGlass,
  cloth:polymer(.958,0,print.cloth),priority:polymer(.965,0,print.priority),lino:polishedFloor(old,print.floor),
  bulb:basic(),ink:basic(print.posters.atlas),display:basic(print.led.display),front:basic(print.cab.display)
 }
 return {old,print,materials,lining:old?0xeee4ce:0xebe6d9,rail:old?0x294698:0x9ca5af,
  trim:old?0x575861:0xccc7b8,arm:old?0xaa1e21:0x1c2b48}
}
type Finishes=ReturnType<typeof finishes>
export function bodywork(f:Finishes){
 const parts=Object.fromEntries(Object.entries(f.materials).map(([k,m])=>[k,new Skin(m)])) as Record<keyof Finishes['materials'],Skin>
 // Soft ambient loss beneath the seat edge, inside the rebates and
 // at the distant bulkheads. A warm bounce from the cream panels
 // counters the colder daylight leaking in from the concourse.
 function ambient(x:number,y:number,z:number){
  const a=Math.abs(x),b=Math.abs(z)
  if(y<0)return .72
  if(a>1.25)return .945
  const height=.45+.55*T.MathUtils.smoothstep(y,.035,1.37)
  const wash=.94+.055*Math.cos(Math.PI*2*z)
  const end=1-.28*T.MathUtils.smoothstep(b,8.58,9.18)
  const cove=1-.15*T.MathUtils.smoothstep(a,.68,1.17)
  return Math.min(1,height*wash*end*cove)
 }
 function flush(parent:T.Group,name:string){
  parts.body.tint(ambient,1,.952,.864)
  parts.steel.tint(ambient,.991,.974,.944)
  parts.grip.tint(ambient,1,.99,.95)
  for(const [key,surface] of Object.entries(parts))surface.append(parent,name+' '+key)
 }
 return {...f,...parts,flush,art:f.print.posters}
}
export type Kit=ReturnType<typeof bodywork>

// Cards stand slightly proud of the glazing or panel carrying them.
// Horizontal represents the direction of increasing printed x.
export function card(ink:Skin,uv:Rect,centre:Point3,horizontal:Point3,vertical:Point3,light=.88){
 ink.grid(1,1,white,(u,v)=>[
  centre[0]+(u-.5)*horizontal[0]+(v-.5)*vertical[0],
  centre[1]+(u-.5)*horizontal[1]+(v-.5)*vertical[1],
  centre[2]+(u-.5)*horizontal[2]+(v-.5)*vertical[2]
 ],uv,()=>light)
}
export function profile(skin:Skin,colour:number,side:number,z:number,d:number,
 points:[number,number,number?][],uv?:Rect){
 skin.grid(1,points.length-1,colour,(u,v,i,j)=>[points[j][0]*side,points[j][1],z+(u-.5)*d],
  uv,(_,v,i,j)=>points[j][2]??1)
}

// Pressed panel, tapered lip, gasket, through rebate and a single pane.
// The same construction fits a carriage window, an end wall or a leaf.
export function lightwell(k:Kit,outer:Aperture,pane:Aperture,map:Surface,inside:number,outside:number,
  colours:[number,number],light=false,glass=k.glass){
 const [z,y,w,h,r]=pane
 const rebated:Aperture=[z,y,w+.066,h+.066,r+.033]
 const seal:Aperture=[z,y,w+.028,h+.028,r+.014]
 const n=light?2:6
 for(const s of both){
  const a=s<0?inside:outside,c=colours[s<0?0:1]
  k.body.ring(c,map,outer,rebated,a,a,1,.9,n)
  k.body.ring(c,map,rebated,seal,a,a-s*.014,.9,.58,n)
  k.body.ring(rubber,map,seal,pane,a-s*.014,a-s*.017,1,.64,n)
 }
 k.body.ring(rubber,map,pane,pane,inside+.017,outside-.017,.7,.82,n)
 // The glass is a little larger than the daylight opening. Its square
 // corners sit invisibly between the two solid skins.
 const mid=(inside+outside)*.5
 glass.grid(1,2,white,(u,v)=>map(z+w*(u-.5),y+h*(v-.5),mid))
}
