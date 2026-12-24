import {posts,address} from '../world/breakaways'
import type {Places,Point} from '../world/tiles'
type Lights=Pick<Places,'lamps'|'trees'|'shops'>
type Tile={walls:Point[][],props?:[string,number,number,number,number,number][]}
const sign:[number,number,number]=[.418,.069,.81]
const marks:Record<string,[number,number,number]>={
 twenty:sign,thirty:sign,oneway:sign,noentry:sign,
 bin:[.74,.32,.73],planter:[.56,.84,.77],works:[.57,1.06,.66],phonebox:[1.12,.3,.91],
 bollard:[.43,.12,.88],postbox:[.631,.14,.89],signal:[.456,.126,.77],bench:[.71,.75,.58],
 stop:[.429,.09,.77],shelter:[1.22,1.89,.46],cafe:[.772,.853,.45],cycle:[.873,.921,.34],
 dock:[.68,2.34,.84],tree:[1.16,.194,.86],lamp:[.491,.087,.94],railing:[.371,1.16,.66],
 scaffold:[.97,2.39,.41]
}


export function lightMaps(places:Lights){
 const bins=new Map<string,[string,number,number][]>()
 function add(k:string,x:number,z:number){
  const id=Math.floor(x/250)+'_'+Math.floor(z/250)
  if(!bins.has(id))bins.set(id,[])
  bins.get(id)!.push([k,x,z])
 }
 for(const [x,z] of places.trees)add('tree',x,z)
 for(const [x,z] of places.lamps)add('lamp',x,z)
 const lamps=places.lamps.map(([x,z])=>[x,z,0,8,.78])
 for(const post of posts)if(post.kind==='bridgeLamp')lamps.push([post.x,post.z,0,9,1])
 let fallen=new Set<string>()
 const loaded=new Map<string,Tile>()
 return function bake(x:number,z:number,tiles:{key:string,data?:Tile}[],removed?:string[]){
  if(removed)fallen=new Set(removed)
  const origin={x,y:z}
  const m=6,n=768,half=n/2
  const pixels=new Uint8Array(n*n*2)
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
    const k=(j*n+i)*2+channel
    pixels[k]=Math.max(pixels[k],f*255*(1-d)**2/(1+3.7*d))
   }
  }
  function stamp(k:string,x:number,z:number,angle:number){
   if(Math.abs(x-origin.x)>68||Math.abs(z-origin.y)>68||!marks[k])return
   if(fallen.size&&fallen.has(address(k,x,z)))return
   const [r,l,f]=marks[k],dx=Math.cos(angle)*l,dz=-Math.sin(angle)*l
   line(x-dx,z-dz,x+dx,z+dz,r,f)
   if(k==='tree'){
    line(x,z,x,z,2.08,.83,1)
    line(x,z,x+2.23,z-.57,4.63,.286)
   }
  }
  for(const {key,data} of tiles){
   if(data)loaded.set(key,data)
   const d=loaded.get(key)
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
  for(const k of loaded.keys())if(!tiles.some(v=>v.key===k))loaded.delete(k)
  return {pixels,bytes:light(x,z)}
 }
 function light(x:number,z:number){
  const origin={x,y:z},size=384,half=size/2
  const bytes=new Uint8Array(size*size*4)
  function splat(x:number,z:number,channel:number,r:number,energy:number){
   const cx=x-origin.x+half,cz=z-origin.y+half
   if(cx<r+1||cz<r+1||cx>size-r-2||cz>size-r-2)return
   for(let j=Math.floor(cz-r);j<=cz+r;j++){
    for(let i=Math.floor(cx-r);i<=cx+r;i++){
     const d=((i+.5-cx)**2+(j+.5-cz)**2)/(r*r)
     if(d>=1)continue
     const at=4*(i+j*size)+channel
     bytes[at]=Math.min(255,bytes[at]+255*energy*(1-d)**2/(1+4*d))
    }
   }
  }
  // The spare fourth channel holds broad sky occlusion beyond the precise
  // contact field. Lobes lean east-northeast with the late sun.
  for(const [x,z] of places.trees){
   if(Math.abs(x-origin.x)>192||Math.abs(z-origin.y)>192)continue
   const reach=6.6+1.86*Math.cos(x+z)
   splat(x,z,3,reach*.93,.545)
   splat(x+3.35,z-.81,3,reach,.33)
   splat(x+7.25,z-1.81,3,reach*1.04,.157)
  }
  for(const [x,z,c,r,e] of lamps){
   if(Math.abs(x-origin.x)>192||Math.abs(z-origin.y)>192)continue
   if(fallen.size&&fallen.has(address(r===9?'bridgeLamp':'lamp',x,z)))continue
   splat(x,z,c,r,e)
  }
  for(const [x,z,t] of places.shops??[])splat(x,z,t==='cool'?2:1,5.1,t==='cool'?.31:.59)
  return bytes
 }
}
