import * as T from 'three/webgpu'

// A band-limited, periodic water depth field. The same stain always occupies
// the same square of the road, independently of the camera or resolution.
export function depthField(){
 const n=256,data=new Float32Array(n*n)
 let seed=16097
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5
 const mix=(a:number,b:number,x:number)=>a+(b-a)*x*x*(3-2*x)
 for(const [period,weight] of [[5,.46],[9,.34],[23,.26],[39,.2],[71,.14],[121,.11],[232,.09]]){
  const samples=Float32Array.from({length:period*period},rand)
  const at=(i:number,j:number)=>samples[i%period+j%period*period]
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=i/n*period,z=j/n*period,u=Math.floor(x),v=Math.floor(z)
   const a=mix(at(u,v),at(u+1,v),x-u)
   const b=mix(at(u,v+1),at(u+1,v+1),x-u)
   data[i+j*n]+=mix(a,b,z-v)*weight
  }
 }
 const map=new T.DataTexture(Uint8Array.from(data,v=>255*Math.min(1,Math.max(0,.48+v))),n,n,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
