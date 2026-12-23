import * as T from 'three/webgpu'
import {attribute,cameraPosition,positionWorld,positionGeometry as p,uniform,vec2,vec3,sin,smoothstep,mix} from 'three/tsl'
import {underfoot,type Pavement} from '../world/pavement'

type Ground={pavement(i:number,j:number):Pavement|undefined,terrainVersion:number}
const radius=23
const capacity=(2*radius+1)**2

type Scalar=T.Node<'float'>
type Colour=T.Node<'vec3'>
// Shade the actual ground mesh so the worn patch follows the slope and ends
// cleanly at paths. The contact atlas already has a separate channel for roots.
export function parkGround(base:Colour,detail:Colour,tone:Colour,ready:Scalar,
                           exposure:Scalar,damp:Scalar,bed:Scalar,canopy:Scalar){
 const x=positionWorld.x,z=positionWorld.z
 const distance=cameraPosition.sub(positionWorld).length()
 const near=smoothstep(38,53,distance).oneMinus()
 const moisture=exposure.mul(.73).add(damp.mul(.27))
 const patches=smoothstep(.346,.547,moisture)
 const turf=mix(vec3(.569,.671,.683),vec3(1.73,1.248,.841),patches)
 // Adjacent passes of the mower catch light differently. Fade the bands
 // through dry grass and in the shadow cast by the outer branches.
 const stripe=sin(x.mul(1.24).add(z.mul(.74)).add(sin(z.mul(.065)).mul(.65)))
 const cut=stripe.mul(.154).mul(patches).add(.997)
 // Leave long, warm seams of uncut grass in the shade of grouped trees.
 // Variation follows the stationary world-space damp map, including at LOD changes.
 const edge=smoothstep(.064,.38,canopy).mul(damp.mul(1.36).add(.203))
 const straw=smoothstep(.467,.732,moisture.add(edge.mul(.167)))
 const shade=canopy.mul(smoothstep(100,162,distance).oneMinus())
 const grass=mix(detail,vec3(1),.352).mul(tone).mul(turf).mul(cut)
 const fleck=detail.r.sub(1).clamp(-1,1)
 const mulch=smoothstep(.054,.265,bed.mul(near).mul(fleck.mul(.49).add(damp).add(.52)))
 const earth=vec3(.135,.082,.044).mul(fleck.mul(.49).add(1))
 const surface=mix(mix(grass,vec3(.194,.152,.048).mul(detail),straw.mul(.391)),earth,mulch)
 return mix(base,surface,ready).mul(shade.mul(.93).oneMinus())
}

// One patch of curved blades. Each patch has its own orientation, grade and
// vigour. Dark roots give way to lighter, narrower tips that bend in a breeze.
export function tuft(){
 const g=new T.InstancedBufferGeometry()
 const points:number[]=[],colors:number[]=[],normals:number[]=[],index:number[]=[]
 let seed=9020
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let n=0;n<47;n++){
  const x=(random()-.5)*.932,z=(random()-.5)*.932
  const h=.031+.061*random(),size=.63+.59*random()
  const hay=random()>.954
  for(let blade=0;blade<3;blade++){
   const a=random()*Math.PI*2
   const dx=Math.cos(a),dz=Math.sin(a),reach=.024+.072*random()
   const w=.0035+.0045*random(),j=points.length/3
   for(const [level,offset,tone] of [[0,-1,.373],[0,1,.373],[.63,-.62,.84],[.63,.62,.84],[1,0,1.36]]){
    const forward=level*level*reach
    points.push(x+forward*dx-offset*w*dz,h*level,z+forward*dz+offset*w*dx)
    normals.push(dx*.187,.9824,dz*.187)
    if(hay)colors.push(size*tone*.23,size*tone*.18,size*tone*.07)
    else colors.push(size*tone*.089,size*tone*.153,size*tone*.045)
   }
   index.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)
  }
 }
 // Reuse the lawn draw for small wildflowers and folded fallen leaves.
 // Keep the original triangle budget by exchanging four grass clusters.
 const features:number[]=Array(points.length/3).fill(0)
 function vertex(kind:number,x:number,y:number,z:number,r:number,g:number,b:number){
  features.push(kind)
  points.push(x,y,z)
  colors.push(r,g,b)
  normals.push(0,1,0)
 }
 for(let n=0;n<3;n++){
  const x=.08+.16*random(),z=.08+.2*random(),y=.078+.061*random()
  const start=points.length/3
  vertex(1,x-.003,0,z,.033,.062,.017)
  vertex(1,x+.003,0,z,.033,.062,.017)
  vertex(1,x,y,z,.78,.47,.053)
  index.push(start,start+1,start+2)
  for(let j=0;j<5;j++){
   for(const a of [j*1.257,j*1.257+.94]){
    index.push(points.length/3)
    vertex(1,x+.021*Math.cos(a),y+.008*random(),z+.021*Math.sin(a),.96,.86,.68)
   }
   index.push(start+2)
  }
 }
 for(let n=0;n<2;n++){
  const x=-.39+random()*.65,z=-.07-.21*random(),j=points.length/3
  for(const [dx,dz,h,b] of [[-.068,0,.008,.61],[-.013,.036,.022,1],[.019,.034,.016,.75],[.059,0,.008,.81],[0,-.032,.025,.72],[0,0,.011,.59]]){
   vertex(2,x+dx,h,z+dz,.41*b,.205*b,.067*b)
  }
  for(let k=0;k<5;k++)index.push(j+k,j+(k+1)%5,j+5)
 }
 g.setAttribute('feature',new T.Float32BufferAttribute(features,1))
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index)
 return g
}

function blades(){
 const g=tuft()
 const wave=uniform(0)
 const centre=attribute('root','vec4'),grade=attribute('slope','vec4')
 const local=vec2(p.x.mul(grade.z).add(p.z.mul(grade.w)),p.z.mul(grade.z).sub(p.x.mul(grade.w)))
 const patch=centre.xz.add(local)
 const visible=smoothstep(12,21,cameraPosition.xz.sub(patch).length()).oneMinus()
 const feature=attribute('feature','float'),scatter=attribute('scatter','vec2')
 const growth=feature.equal(0).select(centre.w,feature.equal(1).select(scatter.x,scatter.y))
 const height=p.y.mul(growth).mul(visible)
 const sway=sin(patch.x.mul(1.64).add(patch.y.mul(.893)).add(wave)).mul(height.pow(2))
 const stroke=patch.add(vec2(sway.mul(1.82),sway.mul(1.14)))
 const y=centre.y.add(local.dot(grade.xy)).add(height).sub(.009)
 const leaf=new T.MeshBasicNodeMaterial()
 leaf.positionNode=vec3(stroke.x,y,stroke.y)
 const colour=attribute('color','vec3')
 const light=centre.w.mul(.21).add(.58)
 leaf.colorNode=mix(colour,colour.mul(vec3(1.31,.957,.715)),sin(patch.x.mul(.537).add(patch.y.mul(.292))).mul(.45).add(.5)).mul(light)
 // Backlit grass transmits diffuse light through either face.
 leaf.side=T.DoubleSide
 const renderer=new T.Mesh(g,leaf)
 renderer.name='Wet grass'
 renderer.receiveShadow=true
 renderer.frustumCulled=false
 renderer.layers.set(1)
 const roots=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 const slopes=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 const features=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
 g.setAttribute('root',roots.setUsage(T.DynamicDrawUsage))
 g.setAttribute('slope',slopes.setUsage(T.DynamicDrawUsage))
 g.setAttribute('scatter',features.setUsage(T.DynamicDrawUsage))
 g.instanceCount=0
 renderer.visible=false
 return {renderer,roots,slopes,features,wave}
}

export function lawn(s:Ground,x:number,z:number){
 const i=Math.floor(x/250),j=Math.floor(z/250)
 const floor=s.pavement(i,j)
 if(!floor?.grass)return
 const a=x-250*i,b=z-250*j
 const result=underfoot(floor,a,b)
 if(result?.finish!==16)return
 for(const dx of [-.456,.456])for(const dz of [-.456,.456]){
  const pt=underfoot(floor,a+dx,b+dz)
  if(pt?.finish!==16||Math.abs(pt.y-result.y-result.slopeX*dx-result.slopeZ*dz)>.034)return
 }
 return result
}

export function meadow(scene:T.Scene,s:Ground,rootShade:(x:number,z:number)=>number){
 const {renderer,roots,slopes,features,wave}=blades()
 scene.add(renderer)
 let x0=Infinity,z0=Infinity,revision=-1
 return (position:T.Vector3,dt:number)=>{
  wave.value+=dt*2.7
  if(Math.hypot(position.x-x0,position.z-z0)<2.11&&revision===s.terrainVersion)return
  revision=s.terrainVersion
  x0=position.x;z0=position.z
  let count=0
  for(let i=Math.floor((x0-radius)/250);i<=Math.floor((x0+radius)/250);i++){
   for(let j=Math.floor((z0-radius)/250);j<=Math.floor((z0+radius)/250);j++){
    if(!s.pavement(i,j)?.grass)continue
    const minX=Math.max(i*250,Math.floor(x0)-radius)
    const maxX=Math.min(i*250+249,Math.floor(x0)+radius)
    const minZ=Math.max(j*250,Math.floor(z0)-radius)
    const maxZ=Math.min(j*250+249,Math.floor(z0)+radius)
    for(let x=minX+.5;x<maxX+1;x++)for(let z=minZ+.5;z<maxZ+1;z++){
     if((x-x0)**2+(z-z0)**2>radius*radius)continue
     const place=lawn(s,x,z)
     if(!place||Math.abs(position.y-place.y)>13)continue
     const seed=Math.sin(x*18.514+z*39.82)*47
     const shade=rootShade(x,z)
     const scatter=Math.sin(seed*7.13)
     const vigor=(1.113+.33*Math.cos(x*.853+z*.52)+.263*scatter)*(1-.946*shade)
     const flowers=shade<.21&&scatter+.57*Math.cos(x*.5-z*.37)>.986
     const litter=shade>.03||Math.cos(seed*3.164)>.981
     features.setXY(count,flowers?vigor:0,litter?1:0)
     roots.setXYZW(count,x,place.y,z,vigor)
     slopes.setXYZW(count++,place.slopeX,place.slopeZ,Math.cos(seed),Math.sin(seed))
    }
   }
  }
  renderer.visible=count>0
  renderer.geometry.instanceCount=count
  if(count){
   roots.needsUpdate=true
   slopes.needsUpdate=true
   features.needsUpdate=true
  }
 }
}
