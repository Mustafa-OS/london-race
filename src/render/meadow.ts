import * as T from 'three/webgpu'
import {attribute,cameraViewMatrix,cameraPosition,positionGeometry as p,uniform,vec2,vec3,sin,smoothstep,mix} from 'three/tsl'
import {underfoot,type Pavement} from '../world/pavement'

type Ground={pavement(i:number,j:number):Pavement|undefined,terrainVersion:number}
const radius=23
const capacity=(2*radius+1)**2

// One patch of curved blades. Each patch has its own orientation, grade and
// vigour. Dark roots give way to lighter, narrower tips that bend in a breeze.
export function tuft(){
 const g=new T.InstancedBufferGeometry()
 const points:number[]=[],colors:number[]=[],normals:number[]=[],index:number[]=[]
 let seed=9020
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let n=0;n<51;n++){
  const x=(random()-.5)*.932,z=(random()-.5)*.932
  const h=.037+.06*random(),size=.69+.34*random()
  for(let blade=0;blade<3;blade++){
   const a=random()*Math.PI*2
   const dx=Math.cos(a),dz=Math.sin(a),reach=.024+.072*random()
   const w=.0035+.0045*random(),j=points.length/3
   for(const [level,offset,tone] of [[0,-1,.14],[0,1,.14],[.63,-.62,.78],[.63,.62,.78],[1,0,1.25]]){
    const forward=level*level*reach
    points.push(x+forward*dx-offset*w*dz,h*level,z+forward*dz+offset*w*dx)
    normals.push(dx*.187,.9824,dz*.187)
    colors.push(size*tone*.179,size*tone*.239,size*tone*.041)
   }
   index.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)
  }
 }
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
 const height=p.y.mul(centre.w).mul(visible)
 const sway=sin(patch.x.mul(1.64).add(patch.y.mul(.893)).add(wave)).mul(height.pow(2))
 const stroke=patch.add(vec2(sway.mul(1.82),sway.mul(1.14)))
 const y=centre.y.add(local.dot(grade.xy)).add(height).sub(.009)
 const leaf=new T.MeshLambertNodeMaterial()
 leaf.positionNode=vec3(stroke.x,y,stroke.y)
 const colour=attribute('color','vec3')
 const light=centre.w.mul(.27).add(.49)
 leaf.colorNode=mix(colour,colour.mul(vec3(1.31,.957,.715)),sin(patch.x.mul(.537).add(patch.y.mul(.292))).mul(.45).add(.5)).mul(light)
 leaf.emissiveNode=vec3(.035,.056,.007).mul(colour.g).mul(2.45)
 leaf.normalNode=vec3(.025,1,.025).transformDirection(cameraViewMatrix)
 // Normals are tilted upward on both faces for transmitted skylight.
 leaf.side=T.DoubleSide
 const renderer=new T.Mesh(g,leaf)
 renderer.name='Wet grass'
 renderer.receiveShadow=true
 renderer.frustumCulled=false
 renderer.layers.set(1)
 const roots=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 const slopes=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 g.setAttribute('root',roots.setUsage(T.DynamicDrawUsage))
 g.setAttribute('slope',slopes.setUsage(T.DynamicDrawUsage))
 g.instanceCount=0
 renderer.visible=false
 return {renderer,roots,slopes,wave}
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

export function meadow(scene:T.Scene,s:Ground){
 const {renderer,roots,slopes,wave}=blades()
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
     const vigor=1.058+.275*Math.cos(x*.853+z*.52)+.18*Math.sin(seed*7.13)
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
  }
 }
}
