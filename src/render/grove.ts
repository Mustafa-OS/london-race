import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The skyline tier is only a few pixels across. Keep a three dimensional
// distribution of the foliage so low angles still show branches and sky.
export function outerCrown(){
 const parts:T.BufferGeometry[]=[]
 function piece(g:T.BufferGeometry,wood:boolean,exposure:number){
  const {uv,position:p}=g.attributes
  const c=new T.Color(),colour=new Float32Array(3*p.count)
  for(let j=0;j<p.count;j++){
   const sun=Math.min(1.28,exposure*(.51+p.getY(j)*.071))
   c.setHex(wood?0x635342:0x859e60).multiplyScalar(sun).toArray(colour,j*3)
   if(wood)uv.setXY(j,.5,.5)
  }
  g.setAttribute('color',new T.BufferAttribute(colour,3))
  parts.push(g)
 }
 const up=new T.Vector3(0,1,0)
 function limb(x:number,y:number,z:number,base:number,w:number){
  const v=new T.Vector3(x,y-base,z)
  const g=new T.CylinderGeometry(w*.29,w,v.length(),4,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  piece(g.translate(.5*x,.5*(y+base),.5*z),true,.84)
 }
 limb(0,5.37,0,0,.254)
 for(let k=0;k<7;k++){
  const heading=2.4*k,extent=k===6?.28:1.87+.32*Math.sin(k*5)
  const x=Math.cos(heading)*extent,z=Math.sin(heading)*extent,y=5.22+k*.49
  limb(x,y,z,2.11+k*.25,.15)
  for(let j=0;j<7;j++){
   const azimuth=j*2.399+heading
   const lift=.87-j*.289
   const span=2.61+.74*Math.cos(azimuth*3.17)
   const r=Math.sqrt(1-lift*lift)*1.18
   const spray=new T.PlaneGeometry(span,span*1.12)
   spray.rotateZ(j*.91).rotateX(-lift).rotateY(azimuth+.76*Math.sin(heading))
   spray.translate(x+Math.sin(azimuth)*r,y+lift,z+Math.cos(azimuth)*r)
   piece(spray,false,.81+.17*Math.sin(azimuth*13)+lift*.18)
  }
 }
 return mergeGeometries(parts)
}

export function outerLeaves(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')!
 // Use opaque cutouts to keep depth, even through several hundred metres of park.
 let state=277
 const rand=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
 for(let j=0;j<28;j++){
  const a=j*2.399,r=Math.sqrt((j+.5)/28)*43
  const x=64+Math.sin(a)*r,y=64+Math.cos(a)*r
  for(let k=0;k<44;k++){
   const t=rand()*6.28,d=rand()*15
   ctx.fillStyle='hsl('+(62+34*rand())+' 25% '+(54+44*rand())+'%)'
   ctx.beginPath()
   ctx.ellipse(x+Math.sin(t)*d,y+Math.cos(t)*d,2.5,5,t,0,Math.PI*2)
   ctx.fill()
  }
 }
 // The woody stems share an opaque texel with the dense centre of each
 // spray. A separate square in a corner also shows up against the sky.
 ctx.fillStyle='white'
 ctx.fillRect(62,62,4,4)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.351,
  emissiveMap:map,emissive:0x29361f})
}
