import * as T from 'three/webgpu'
import {approach} from './ramps'
import {key} from './origin'
export type Point=[number,number]
export type Spot=[number,number,string]
export type Places={bounds:Point[],landmarks:Record<string,Point>,stations:Spot[],entrances:Spot[],docks:Spot[],piers:Spot[],trees:[number,number,number][],lamps:Spot[],river:Point[][],parks:Point[][],lakes:Point[][]}
type Index={tiles:string[],water:number}
type Data={walls:Point[][],roads:number[][],heights:number[]}
type Pos={x:number,z:number}
export function inside(x:number,z:number,p:Point[]){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[u,v]=p[j]
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)hit=!hit
 }
 return hit
}
export function towerCoords(x:number,z:number){
 return {u:.93156*(x-3173.07)+.36356*(z+615.04),s:-.36356*(x-3173.07)+.93156*(z+615.04)}
}
const footbridge=[[840,5.64],[864.6,7.96],[916,10.26],[935,11.19],[967,12.68],[980,13.05],[1005.64,13.35],[1026.18,13.62],[1053.55,13.91],[1087.77,14.12],[1108.3,14.17],[1121.8,13.78],[1155,12.55],[1189.27,11.26],[1250,10.48]]
export function guardSpeed(v:number,ready:boolean){return ready?v:Math.sign(v)*Math.max(0,Math.abs(v)-1)}
export function bridge(x:number,z:number){return x>=-160&&x<=90&&Math.abs(z+11.8-.019*(x+35))<12.8}
export const deck=(x:number)=>10.59-.000114*(x+40)**2
export async function request(path:string){
 const res=await fetch(path)
 if(!res.ok)throw Error(path+' '+res.status)
 return res.json()
}
async function retry<V>(fn:()=>Promise<V>){
 for(let i=0;;i++){
  try{return await fn()}catch(e){if(i>=2)throw e;await new Promise(r=>setTimeout(r,80*(i+1)))}
 }
}
function distance(x:number,z:number,r:number[]){
 const [a,b,u,v]=r,dx=u-a,dz=v-b
 const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
 return [Math.hypot(x-a-t*dx,z-b-t*dz),t]
}
export class TileWorld{
 loaded=new Map<string,Data>()
 private pending=new Map<string,Promise<void>>()
 private entries:{id:string,x:number,z:number}[]
 private desired=new Map<string,string>()
 private drawn=new Map<string,{level:string,mesh:T.Mesh}>()
 private queue:string[]=[]
 private active=0
 private last=new T.Vector3(Infinity,0,Infinity)
 material:T.Material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
 private failure?:unknown
 group=new T.Group()
 expanded=false
 expand(){if(!this.expanded){this.expanded=true;this.last.x=Infinity}}
 constructor(public index:Index,public places:Places,private read:(path:string)=>Promise<Data>=request,private visual=false){
  this.entries=index.tiles.map(id=>{const [x,z]=id.split('_').map(Number);return {id,x:x*250,z:z*250}})
 }
 static async create(){
  const [index,places]=await Promise.all([request('/tiles/index.json'),request('/map/places.json')])
  return new TileWorld(index,places,request,true)
 }
 readyAt(p:Pos){return this.loaded.has(key(p.x,p.z))}
 async settled(){
  await Promise.all(this.pending.values())
  while(this.active||this.queue.length)await new Promise(r=>setTimeout(r,20))
  if(this.failure)throw this.failure
 }
 update(p:Pos,v:Pos){
  if(Math.hypot(this.last.x-p.x,this.last.z-p.z)<30)return
  this.last.set(p.x,0,p.z)
  const list=this.entries.map(t=>{
   const dx=t.x+125-p.x,dz=t.z+125-p.z
   const dist=Math.hypot(dx,dz),ahead=Math.max(0,(dx*v.x+dz*v.z)/(dist||1))*6
   return {...t,d:dist-ahead}
  }).sort((a,b)=>a.d-b.d)
  this.queue=[]
  for(const {id,d} of list){
   if(d<850&&!this.pending.has(id)&&!this.loaded.has(id)){
    this.pending.set(id,retry(()=>this.read('/tiles/'+id+'/collision.bin')).then(data=>{this.loaded.set(id,data)})
     .catch(e=>{this.failure=e;this.last.x=Infinity}).finally(()=>{this.pending.delete(id)}))
   }else if(d>1000)this.loaded.delete(id)
   if(!this.visual)continue
   const level=d<500?'near':d<1500?'mid':d<5000&&this.expanded?'far':''
   this.desired.set(id,level)
   if(!level)this.release(id)
   else if(this.drawn.get(id)?.level!==level)this.queue.push(id)
  }
  this.pump()
 }
 private release(id:string){
  const old=this.drawn.get(id)
  if(old){
   old.mesh.removeFromParent()
   // Three r188 holds per-object renderer listeners on shared materials.
   // geometry.dispose() frees buffers but does not detach those listeners.
   old.mesh.dispose()
   old.mesh.geometry.dispose()
   this.drawn.delete(id)
  }
 }
 private pump(){
  while(this.queue.length&&this.active<8){
   const id=this.queue.shift()!,level=this.desired.get(id)!
   this.active++
   retry(async()=>{
    const res=await fetch('/tiles/'+id+'/'+level+'.glb')
    if(!res.ok)throw Error('Missing tile '+id)
    return res.arrayBuffer()
   }).then(data=>{
    if(this.desired.get(id)!==level||this.drawn.get(id)?.level===level)return
    // The pipeline writes one indexed primitive, without external buffers.
    const n=new DataView(data).getUint32(12,true)
    const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)))
    const offset=(i:number)=>28+n+doc.bufferViews[i].byteOffset
    const geo=new T.BufferGeometry(),count=doc.accessors[0].count
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(data,offset(0),3*count),3))
    const colors=new Uint8Array(data,offset(1),4*count)
    geo.setAttribute('color',new T.BufferAttribute(colors,4,true))
    // The two pane colours identify four consecutive vertices, from sill to lintel.
    // Reconstruct UVs here to avoid adding another attribute to the download.
    const uv=new Uint8Array(count*2)
    if(level==='near')for(let i=0;i+3<count;i++){
     const p=i*4
     if(colors[p]!==23&&colors[p]!==229)continue
     const code=colors[p]*65536+colors[p+1]*256+colors[p+2]
     if(code!==0x171d29&&code!==0xe59c49)continue
     uv[i*2+3]=uv[i*2+4]=uv[i*2+5]=uv[i*2+6]=255
     i+=3
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
    geo.setIndex(new T.BufferAttribute(new Uint32Array(data,offset(2),doc.accessors[2].count),1))
    const mesh=new T.Mesh(geo,this.material)
    const [i,j]=id.split('_').map(Number)
    mesh.castShadow=mesh.receiveShadow=level==='near'
    mesh.position.set(250*i,0,250*j)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate=false
    mesh.updateMatrixWorld()
    mesh.matrixWorldAutoUpdate=false
    this.release(id)
    this.group.add(mesh)
    this.drawn.set(id,{level,mesh})
   }).catch(e=>{this.failure=e;this.last.x=Infinity}).finally(()=>{this.active--;this.pump()})
  }
 }
 surface(x:number,z:number,previousY=Infinity){
  const data=this.loaded.get(key(x,z))
  if(!data)return {y:0,kind:9}
  if(bridge(x,z))return {y:deck(x),kind:1}
  const {u:across,s:along}=towerCoords(x,z)
  if(Math.abs(across)<8.7&&along>-163&&along<158)return {kind:1,y:13.64-.0137*Math.abs(along)-.0115*Math.max(0,along-46)}
  const ramp=approach(x,z,across,along)
  if(ramp!==undefined)return {kind:0,y:ramp}
  if(z<=-840&&z>=-1250&&(z<=-916?Math.abs(x-1552.312+.0144*(z+916))<2.1:x>1545&&x<1558)){
   const i=footbridge.findIndex(([s])=>s>=-z)
   const [s,h]=footbridge[i],[p,q]=footbridge[Math.max(0,i-1)]
   return {kind:3,y:q+(h-q)*(-z-p)/(s-p||1)}
  }
  let best=Infinity,y=0,kind=9
  for(const r of data.roads){
   const [d,t]=distance(x,z,r)
   if(d<r[4]&&d/r[4]<best){
    const level=r[6]+t*(r[7]-r[6])
    // A buried path often crosses a street. Only join from its own elevation.
    if(r[5]<0&&Math.abs(level-previousY)>1.8)continue
    best=d/r[4];kind=r[5];y=level
   }
  }
  if(kind!==9)return {y,kind}
  const h=data.heights,u=(x-250*Math.floor(x/250))/10,v=(z-250*Math.floor(z/250))/10
  const i=Math.floor(u)+26*Math.floor(v),s=u%1,t=v%1
  y=(h[i]*(1-s)+h[i+1]*s)*(1-t)+(h[i+26]*(1-s)+h[i+27]*s)*t
  return {y,kind}
 }
 heightAt(x:number,z:number){return this.surface(x,z).y}
 wet(x:number,z:number){return this.places.river.some(p=>inside(x,z,p))}
 solid(x:number,z:number,r=.75){
  const d=this.loaded.get(key(x,z))
  if(!d||!inside(x,z,this.places.bounds))return true
  const {u,s}=towerCoords(x,z)
  if(s>-158&&s<151&&Math.abs(u)>5.2&&Math.abs(u)<11&&r>=.75)return true
  return d.walls.some(poly=>inside(x,z,poly)||poly.some(([a,b],i)=>{
   const [u,v]=poly[(i+1)%poly.length]
   return x>Math.min(a,u)-r&&x<Math.max(a,u)+r&&z>Math.min(b,v)-r&&z<Math.max(b,v)+r&&distance(x,z,[a,b,u,v])[0]<r
  }))
 }
 safeSpotNear(x:number,z:number){
  for(let radius=0;radius<400;radius+=3){
   const n=Math.max(1,Math.ceil(radius*1.6))
   for(let i=0;i<n;i++){
    const a=x+Math.sin(i*6.283/n)*radius,b=z+Math.cos(i*6.283/n)*radius
    if(this.surface(a,b).kind===0&&!this.wet(a,b)&&!this.solid(a,b,2.2))return new T.Vector3(a,this.heightAt(a,b),b)
   }
  }
  throw Error('No clear road in loaded area')
 }
}
