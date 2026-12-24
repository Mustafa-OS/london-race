import * as T from 'three/webgpu'

// One repeating field above the scanned aggregate. R is the tone of each
// repair, G its sealed edges and B the pale stone exposed by traffic. Wrap
// every brush stroke so seams can cross the boundary of the texture.
export function resurfacing(){
 const n=512,data=new Uint8Array(n*n*4)
 let seed=0x24123
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const index=(x:number,y:number)=>4*((x&511)+n*(y&511))
 for(let i=0;i<data.length;i+=4){
  data[i]=128
  data[i+2]=Math.floor(255*rand()**12)
  data[i+3]=255
 }
 // Cold patches. Ragged edges, pooled tar and weathered centres.
 for(let patch=0;patch<27;patch++){
  const cx=Math.floor(rand()*n),cy=Math.floor(rand()*n)
  const rx=6+rand()*53,ry=4+rand()*21
  const phase=rand()*6.28,c=Math.cos(phase),s=Math.sin(phase)
  const limit=Math.ceil(Math.max(rx,ry)*1.32),tone=rand()<.7?32:183
  for(let y=-limit;y<=limit;y++)for(let x=-limit;x<=limit;x++){
   const u=(c*x-s*y)/rx,v=(s*x+c*y)/ry
   const d=u*u*u*u+v*v*v*v
   if(d>2.5)continue
   const edge=d+.31*Math.sin(v*8+phase)*Math.cos(u*12-phase)+rand()*.33
   if(edge>1.25)continue
   const i=index(x+cx,y+cy)
   data[i]=tone+rand()*28
   data[i+1]=edge>.927?155+rand()*99:rand()*47
  }
 }
 // A few long wandering repairs split into short fissures. Vary brush
 // pressure over a stroke so the tar bead alternates between matt and shiny.
 function seam(x:number,y:number,a:number,steps:number,branch:boolean){
  let turn=0
  for(let j=0;j<steps;j++){
   if(j%7===0)turn=(rand()-.5)*.21
   a+=turn
   x+=Math.cos(a)+rand()-.5;y+=Math.sin(a)+rand()-.5
   const i=index(Math.floor(x),Math.floor(y))
   const strength=(.49+.51*rand())*(branch?.53:1)
   data[i]=Math.max(0,data[i]-strength*98)
   data[i+1]=Math.max(data[i+1],Math.floor(strength*255))
   if(!branch&&rand()<.034)seam(x,y,a+(rand()<.5?-1:1),7+rand()*32,true)
  }
 }
 for(let j=0;j<40;j++)seam(rand()*n,rand()*n,rand()*Math.PI*2,18+rand()*141,false)
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4
 map.needsUpdate=true
 return map
}
