import * as T from 'three/webgpu'
import {positionWorld,texture,uniform} from 'three/tsl'
import type {TileWorld} from '../world/tiles'

const marks:Record<string,[number,number,number]>={
 bin:[.74,.32,.73],planter:[.56,.84,.77],works:[.57,1.06,.66],phonebox:[1.12,.3,.91],
 bollard:[.43,.12,.88],postbox:[.631,.14,.89],signal:[.456,.126,.77],bench:[.71,.75,.58],
 stop:[.429,.09,.77],shelter:[1.22,1.89,.46],cafe:[.772,.853,.45],cycle:[.873,.921,.34],
 dock:[.68,2.34,.84],tree:[1.16,.194,.86],lamp:[.491,.087,.94],railing:[.371,1.16,.66],
 scaffold:[.97,2.39,.41]
}

// Sub-metre contact and accumulated grime are separate from directional
// shadows. Only the horizontal surface under the objects reads this mask.
export function contact(w:TileWorld){
 const m=6,n=768,half=n/2
 const pixels=new Uint8Array(n*n*4)
 const atlas=new T.DataTexture(pixels,n,n)
 atlas.minFilter=atlas.magFilter=T.LinearFilter
 const origin=new T.Vector2(Infinity,Infinity)
 const sample=texture(atlas,positionWorld.xz.sub(uniform(origin)).mul(m/n).add(.5))
 const bins=new Map<string,[string,number,number][]>()
 function add(k:string,x:number,z:number){
  const id=Math.floor(x/250)+'_'+Math.floor(z/250)
  if(!bins.has(id))bins.set(id,[])
  bins.get(id)!.push([k,x,z])
 }
 for(const [x,z] of w.places.trees)add('tree',x,z)
 for(const [x,z] of w.places.lamps)add('lamp',x,z)
 function line(ax:number,az:number,bx:number,bz:number,r:number,f:number,channel=0){
  const x=(ax-origin.x)*m+half-.5,z=(az-origin.y)*m+half-.5
  const dx=(bx-ax)*m,dz=(bz-az)*m,R=r*m
  const x0=Math.max(1,Math.floor(x+Math.min(0,dx)-R)),x1=Math.min(n-2,Math.ceil(x+Math.max(0,dx)+R))
  const z0=Math.max(1,Math.floor(z+Math.min(0,dz)-R)),z1=Math.min(n-2,Math.ceil(z+Math.max(0,dz)+R))
  const inv=1/(dx*dx+dz*dz||1),rad=1/(R*R)
  if(x0>x1||z0>z1)return
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const t=Math.max(0,Math.min(1,((i-x)*dx+(j-z)*dz)*inv))
   const d=((x+t*dx-i)**2+(z+t*dz-j)**2)*rad
   if(d>=1)continue
   const k=(j*n+i)*4+channel
   pixels[k]=Math.max(pixels[k],f*255*(1-d)**2/(1+3.7*d))
  }
 }
 function stamp(k:string,x:number,z:number,angle:number){
  if(Math.abs(x-origin.x)>68||Math.abs(z-origin.y)>68||!marks[k])return
  const [r,l,f]=marks[k],dx=Math.cos(angle)*l,dz=-Math.sin(angle)*l
  line(x-dx,z-dz,x+dx,z+dz,r,f)
  if(k==='tree'){
   line(x,z,x,z,2.08,.83,1)
   line(x,z,x+2.23,z-.57,4.63,.286)
  }
 }
 let count=-1
 function update(p:T.Vector3){
  const x=Math.round(p.x),z=Math.round(p.z)
  if(Math.abs(x-origin.x)<10&&Math.abs(z-origin.y)<10&&count===w.loaded.size)return
  count=w.loaded.size;origin.set(x,z);pixels.fill(0)
  for(let i=Math.floor((x-72)/250);i<=Math.floor((x+72)/250);i++){
   for(let j=Math.floor((z-72)/250);j<=Math.floor((z+72)/250);j++){
    const key=i+'_'+j,d=w.loaded.get(key)
    if(!d)continue
    for(const [k,a,b] of bins.get(key)??[])stamp(k,a,b,0)
    for(const [k,a,,b,angle] of d.props??[])stamp(k,a,b,angle)
    for(const polygon of d.walls){
     let [u,v]=polygon[polygon.length-1]
     for(const [a,b] of polygon){
      line(a,b,u,v,1.524,.628)
      u=a;v=b
     }
    }
   }
  }
  atlas.needsUpdate=true
 }
 return {shade:sample.r,bed:sample.g,update}
}
