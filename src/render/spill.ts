import * as T from 'three/webgpu'
import {positionWorld,texture,uniform} from 'three/tsl'
import type {TileWorld} from '../world/tiles'

// Rolling irradiance field, in metres. RGB encodes warm, neutral and cool
// sources. One texture sample replaces dozens of per-object point lights.
export function streetLight(w:TileWorld){
 const size=384,half=size/2,origin=new T.Vector2(Infinity,Infinity)
 const bytes=new Uint8Array(size*size*4)
 const field=new T.DataTexture(bytes,size,size)
 field.minFilter=field.magFilter=T.LinearFilter
 const anchor=uniform(origin)
 const uv=positionWorld.xz.sub(anchor).div(size).add(.5)
 const light=texture(field,uv).rgb
 const lamps=w.places.lamps.map(([x,z])=>[x,z,0,8,.78])
 for(let i=0;i<14;i++)for(const s of [-1,1]){
  const x=-35+(i-6.5)*125/7
  lamps.push([x,-11.8+.019*(x+35)+s*11.88,0,9,1])
 }
 function update(p:T.Vector3){
  if(Math.abs(p.x-origin.x)<18&&Math.abs(p.z-origin.y)<18)return
  origin.set(Math.round(p.x),Math.round(p.z))
  bytes.fill(0)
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
  for(const [x,z,c,r,e] of lamps)splat(x,z,c,r,e)
  for(const [x,z,t] of w.places.shops??[])splat(x,z,t==='cool'?2:1,5.1,t==='cool'?.31:.59)
  field.needsUpdate=true
 }
 return {update,light}
}
