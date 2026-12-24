import * as T from 'three/webgpu'
import {day,night,rain} from './climate'
// Dynamic silhouettes must follow the moving car even when the much larger
// static city shadow map is held between sun or camera updates.
type P=[number,number]
export function shadowProfile(width:number,length:number,height:number,angle:number,stretch:number){
 const points:P[]=[]
 const a=Math.cos(angle),b=Math.sin(angle)
 const x=stretch*(a+.402*b),z=stretch*(b-.402*a)
 for(const [y,w,l] of [[.08,.99,.87],[.39,1,.984],[.6,.93,.93],[1,.69,.43]]){
  for(const s of [-1,1])for(const k of [-1,1]){
   const u=width*w*s+height*y*x,v=length*l*k+height*y*z
   points.push([u-.17*s,v],[u,v-.23*k])
  }
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const half=(points:P[])=>{
  const out:P[]=[]
  for(const c of points){
   while(out.length>=2){
    const a=out[out.length-2],b=out[out.length-1]
    if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))break
    out.pop()
   }
   out.push(c)
  }
  out.pop()
  return out
 }
 return [...half(points),...half(points.reverse())]
}

export function sunPatch(root:T.Group,w:number,l:number,height:number){
 const g=new T.BufferGeometry(),n=32
 const position=new T.BufferAttribute(new Float32Array(3*(2*n+1)),3).setUsage(T.DynamicDrawUsage)
 const rgb=new T.BufferAttribute(new Float32Array(4*(2*n+1)),4)
 const indices:number[]=[]
 for(let i=0;i<=n;i++){
  rgb.setXYZW(i,1,1,1,1)
  if(i)rgb.setXYZW(n+i,1,1,1,0)
 }
 const material=new T.MeshBasicMaterial({color:0x070e20,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
 material.forceSinglePass=true
 g.setAttribute('position',position);g.setAttribute('color',rgb)
 const patch=new T.Mesh(g,material)
 patch.userData.effect=true;patch.layers.set(1);patch.frustumCulled=false
 patch.renderOrder=-3;patch.name='Projected chassis'
 root.add(patch)
 let last=NaN,scale=0,count=0
 return (angle:number)=>{
  material.opacity=(.182+.416*day.value)*(1-night.value)*(1-rain.value)
  patch.visible=material.opacity>.014
  const stretch=Math.min(4.62,97/(7.51+40.8*day.value+69.6*night.value+15.6*rain.value))
  if(!patch.visible||(Math.abs(angle-last)<.001&&Math.abs(stretch-scale)<.013))return
  scale=stretch;last=angle
  const profile=shadowProfile(w,l,height,angle,stretch)
  const size=profile.length
  if(size!==count){
   indices.length=0
   for(let i=1;i<=size;i++){
    const j=i%size+1
    indices.push(0,i,j,i,j,j+n,j+n,i+n,i)
   }
   if(!g.index)g.setIndex(new T.BufferAttribute(new Uint16Array(9*n),1))
   g.index!.array.set(indices);g.index!.needsUpdate=true
   g.setDrawRange(0,indices.length)
   count=size
  }
  const cx=profile.reduce((sum,q)=>sum+q[0],0)/size
  const cz=profile.reduce((sum,q)=>sum+q[1],0)/size
  position.setXYZ(0,cx,.051,cz)
  for(let i=0;i<size;i++){
   const [x,z]=profile[i],dx=x-cx,dz=z-cz
   const f=(.136+stretch*.047)/Math.max(.1,Math.hypot(dx,dz))
   position.setXYZ(i+1,x,.047,z)
   position.setXYZ(i+1+n,x+dx*f,.047,z+dz*f)
  }
  position.needsUpdate=true
 }
}
