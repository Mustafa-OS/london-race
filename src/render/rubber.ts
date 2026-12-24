import * as T from 'three/webgpu'
import {roadLevel} from '../move/suspension'
import type {Car} from '../move/car'
import type {Design} from '../game/garage'
import {waterFilm} from './climate'

// Hold two tyre tracks in world space. Reuse a bounded set of strips and
// restart on every discontinuity so a recovery cannot draw across the city.
export function tread(scene:T.Scene,c:Car){
 const n=256,per=8
 const g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(n*per*3),3).setUsage(T.DynamicDrawUsage)
 const col=new T.BufferAttribute(new Float32Array(n*per*4),4).setUsage(T.DynamicDrawUsage)
 const uv=new Float32Array(2*per*n)
 const ix:number[]=[]
 for(let i=0;i<n*per;i+=4){
  ix.push(i,i+1,i+2,i+2,i+1,i+3)
  uv.set([0,0,1,0,0,1,1,1],i*2)
 }
 g.setAttribute('position',pos);g.setAttribute('color',col);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix)
 const data=new Uint8Array(128*4)
 for(let i=0;i<128;i++){
  const a=T.MathUtils.smoothstep(Math.min(i,127-i),0,14)
  const b=Math.min(...[21,49,80,106].map(x=>Math.abs(i-x)))
  data.set([255,255,255,a*(b<3?43:213+37*Math.sin(i*23))],i*4)
 }
 const profile=new T.DataTexture(data,128,1)
 profile.needsUpdate=true;profile.magFilter=T.LinearFilter
 const m=new T.MeshBasicMaterial({transparent:true,vertexColors:true,color:0x0a0b0e,
  map:profile,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 m.forceSinglePass=true
 const mesh=new T.Mesh(g,m)
 mesh.layers.set(1)
 mesh.frustumCulled=false;mesh.visible=false;mesh.name='Tyre traces';scene.add(mesh)
 const alpha=new Float32Array(n),born=new Float64Array(n)
 let head=0,age=0,length=0,connected=false
 const last=new T.Vector3()
 const pair=[new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3()]
 const next=pair.map(()=>new T.Vector3())
 return (d:Design,dt:number)=>{
  const p=c.position
  if(dt<=0||connected&&p.distanceToSquared(last)>36){
   connected=false;length=head=0;mesh.visible=false;last.copy(p)
   return
  }
  age+=dt
  const slip=T.MathUtils.smoothstep(Math.abs(c.slip),.044,.44)
  const braking=T.MathUtils.smoothstep(-c.longitudinal,10,16)
  const speed=T.MathUtils.smoothstep(c.speed,4,12)
  const strength=Math.max(slip,braking*.42)*speed*(.68-.42*waterFilm.value)
  if(strength<.016)connected=false
  else if(!connected||p.distanceToSquared(last)>.046){
   const cos=Math.cos(c.angle),sin=Math.sin(c.angle)
   for(let i=0;i<4;i++){
    const dx=(i<2?-1:1)*(d.w-.131)+(i%2?.127:-.127)
    next[i].set(p.x+dx*cos+d.axle*sin,roadLevel(c,dx,d.axle)+.032,p.z-dx*sin+d.axle*cos)
   }
   if(connected&&next.every((v,i)=>Math.abs(v.y-pair[i].y)<.18)){
    for(let k=0;k<4;k++){
     const j=head*per+Math.floor(k/2)*4+(k%2)
     pos.setXYZ(j,...pair[k].toArray())
     pos.setXYZ(j+2,...next[k].toArray())
    }
    born[head]=age;alpha[head]=strength
    head=(head+1)%n;length=Math.min(n,length+1)
    pos.needsUpdate=true
   }
   for(let i=0;i<4;i++)pair[i].copy(next[i])
   connected=true;last.copy(p)
  }
  if(!length)return
  let alive=false
  for(let k=0;k<length;k++){
   if(!alpha[k])continue
   const a=alpha[k]*(1-T.MathUtils.smoothstep(age-born[k],8,18))
   for(let i=0;i<per;i++)col.setXYZW(k*per+i,1,1,1,a)
   if(a>0)alive=true
   else alpha[k]=0
  }
  mesh.visible=alive
  if(!alive)head=length=0
  col.needsUpdate=true
  g.setDrawRange(0,length*12)
 }
}
