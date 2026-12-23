import * as T from 'three/webgpu'
import {attribute,ivec2,mix,positionGeometry,smoothstep,texture,textureLoad,transformNormalToView,varying,vec3,vertexIndex} from 'three/tsl'
import type {Baked} from './crowd.worker'

export type CrowdMember={
 x:number,y:number,z:number,yaw:number,scale:number,style:number,
 phase:number,pace:number,slopeX?:number,slopeZ?:number,pose?:'seated'|'pole'
}
// Return a floor origin for a rider's right hand around a 34 mm pole.
export function poleStance(xPole:number,zPole:number,yaw:number,scale=.94){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:xPole+scale*(.165*c-.59*s),z:zPole-scale*(.165*s+.59*c),yaw,scale,pose:'pole' as const}
}
const names=['casual-f','casual','formal','hoodie','suit-f','suit','worker-f','worker','punk-f','punk']
const styles=[0,1,4,5,2,3,1,0,3,4,5,2,6,7,8,9,4,1,2,5,3,0,4,5]
// First frame of each sequence baked in crowd.worker.ts. Each frame
// consumes one block of positions followed by a block of normals.
const walkStart=4,runStart=20,seatStart=32,poleStart=34
const swatches=[
 [0x234169,0x933e34,0xc69a5b,0x1d615e,0x454c58,0x8b6444,0xe4d6c3,0x7b3e56,0x96779a,0x24364b],
 [0x4f4250,0x27354b,0x403e42,0x5a564b,0x243945,0x222329,0x3e4549,0x493433,0x214446,0x30364a],
 [0xb9632a,0x1c4b65,0x2a5450,0xae5728],
 [0x652462,0x1b2b36,0x222223,0x732337,0x294761]
].map(row=>row.map(c=>new T.Color(c)))

// Transparent paint over the original skin tones. UVs are projected onto
// the head in bind space, so the details stay with the animated face.
function tailoring(){
 const size=1024,pixels=new Uint8Array(size*512*4)
 function brush(x:number,y:number,w:number,h:number,hex:number,opacity=1,curve=0,tilt=0){
  const c=new T.Color(hex)
  for(let i=-w;i<=w;i++){
   const u=i/w,v=Math.round(curve*u*u+tilt*u)
   for(let j=-h;j<=h;j++){
    const a=opacity*T.MathUtils.clamp((1-u*u-j*j/(h*h))*h,0,1)
    if(!a)continue
    const k=((j+v+y)*size+i+x+128)*4
    const background=pixels[k+3]/255*(1-a),total=background+a
    pixels[k]=(pixels[k]*background+255*c.r*a)/total
    pixels[k+1]=(pixels[k+1]*background+255*c.g*a)/total
    pixels[k+2]=(pixels[k+2]*background+255*c.b*a)/total
    pixels[k+3]=255*total
   }
  }
 }
 for(const side of [-1,1]){
  const x=side*37
  brush(x,147,27,16,0x512519,.17,-1,side)
  brush(47*side,113,22,11,0xda6750,.046,1,side)
  brush(97*side,134,7,14,0x702f28,.47,-2,4*side)
  brush(x,139,15,7,0x5b3026,1,-2,side)
  brush(x,139,14,6,0xe0d8d2,1,-2,side)
  brush(x,139,7,7,0x40291d)
  brush(x,140,5,5,0x231a17)
  brush(x,144,16,2,0x361f18,1,-6,side)
  brush(x-2,142,2,2,0xffecd6)
  brush(39*side,158,23,4,0x39281f,1,-5,-side)
  brush(9*side,97,4,2,0x61291b,.57,0,side)
 }
 brush(0,70,24,6,0xb05e53,.44,4)
 brush(0,70,25,2,0x522a27,.92,5,1)
 brush(0,58,17,4,0x74392c,.26,1)
 // The other three columns are projected in bind space onto jackets,
 // hoodies and T-shirts. Lapel edges, pocket welts and stitched seams
 // follow the fabric as it bends at the waist.
 function stitch(column:number,x:number,y:number,u:number,v:number,r:number,hex:number,alpha:number){
  const n=Math.ceil(Math.hypot(x-u,y-v))
  for(let i=0;i<=n;i++){
   brush(column*256+Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),r,r,hex,alpha)
  }
 }
 const ink=0x18141c,linen=0xb5af9d
 for(const sign of [-1,1]){
  stitch(1,sign*36,474,sign*73,425,3,ink,.22)
  stitch(1,sign*73,425,sign*53,412,3,ink,.26)
  stitch(1,sign*53,412,sign*68,406,3,ink,.26)
  stitch(1,sign*68,406,0,194,3,ink,.21)
  stitch(1,sign*64,405,0,200,2,linen,.032)
  stitch(1,sign*48,109,sign*92,113,3,ink,.19)
  stitch(1,sign*48,105,sign*92,109,2,linen,.042)
  stitch(2,sign*89,79,sign*63,155,3,ink,.13)
  stitch(2,sign*90,75,sign*65,150,2,linen,.044)
  stitch(2,sign*63,155,0,157,2,ink,.11)
  const x=sign*29+512
  brush(x,419,6,8,0x272831)
  brush(x,419,5,6,0xc7bfab)
  stitch(2,sign*29,419,sign*26,331,3,linen,.64)
  stitch(2,sign*26,331,sign*29,282,3,linen,.64)
  stitch(2,sign*29,282,sign*29,268,3,ink,.6)
 }
 stitch(1,0,197,2,30,2,ink,.26)
 for(const y of [132,198]){
  brush(256,y,7,8,ink,.81)
  brush(256,y,5,6,0x59544c,.72)
  brush(255,y+3,2,2,linen,.56)
 }
 stitch(1,42,319,85,324,3,ink,.38)
 stitch(1,42,315,85,320,2,linen,.076)
 stitch(2,-88,75,88,75,2,ink,.13)
 for(const y of [293,311,341])stitch(3,-106,y,106,y,4,linen,.11)
 const t=new T.DataTexture(pixels,size,512)
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=t.needsUpdate=true
 return t
}

// Indexed geometry uses the original vertex number at both levels. Each
// frame occupies consecutive rows for position, followed by its normals.
function appearance(b:Baked,face:T.Texture){
 const atlas=new T.DataTexture(b.poses,2048,b.poses.length/8192,T.RGBAFormat,T.HalfFloatType)
 atlas.needsUpdate=true
 const m=new T.MeshStandardNodeMaterial({roughness:.78})
 const centre=attribute('feet','vec4'),pose=attribute('pose','vec4')
 const swatch=attribute('swatch','vec4'),pigment=attribute('pigment','vec4')
 const i=vertexIndex.toFloat()
 const col=i.mod(2048),row=i.div(2048).floor()
 const rows=b.stride/2048
 const sample=(offset:number)=>{
  const at=row.add(offset)
  const p=textureLoad(atlas,ivec2(col.toInt(),at.add(pose.z).toInt())).xyz
  const q=textureLoad(atlas,ivec2(col.toInt(),at.add(pose.w).toInt())).xyz
  const v=mix(p,q,swatch.w)
  return vec3(v.x.mul(pose.x).add(v.z.mul(pose.y)),v.y,v.z.mul(pose.x).sub(v.x.mul(pose.y)))
 }
 const hidden=pigment.a.lessThan(0).and(centre.w.lessThan(0))
 const seated=pose.z.greaterThanEqual(2*seatStart*rows).and(pose.z.lessThan(2*poleStart*rows))
 const point=sample(0),scale=centre.w.abs()
 // Sitting members use the floor directly beneath the seat centre.
 // Keep the soles at zero and the seat at .45 m for every body scale.
 const cushion=seated.select(point.y.min(.45).mul(scale.oneMinus()),0)
 const vertex=point.mul(scale).add(vec3(0,cushion,0))
 m.positionNode=hidden.select(vec3(0),vertex).add(centre.xyz)
 m.normalNode=varying(transformNormalToView(sample(rows))).normalize()
 const paint=texture(face)
 const colour=varying(mix(pigment.rgb,pigment.rgb.mul(swatch.rgb),pigment.a.max(0)))
 const front=varying(smoothstep(.048,.109,positionGeometry.z))
 m.colorNode=mix(colour,paint.rgb,paint.a.mul(front))
 return m
}

async function loadPeople(){
 const face=tailoring()
 const rigs=await Promise.all(names.map(async name=>{
  const r=await fetch('/materials/people/'+name+'.glb')
  if(!r.ok)throw Error(name+' '+r.status)
  return r.arrayBuffer()
 }))
 const worker=typeof Worker==='undefined'?undefined:new Worker(new URL('./crowd.worker.ts',import.meta.url),{type:'module'})
 async function load(bytes:ArrayBuffer,name:string){
  if(!worker)return (await import('./crowd.worker')).bake(bytes,name)
  return new Promise<Baked>((resolve,reject)=>{
   worker.onerror=()=>reject(new Error('Could not prepare '+name))
   worker.onmessage=({data:{packet,error}})=>error?reject(new Error(error)):resolve(packet)
   worker.postMessage({bytes,name},[bytes])
  })
 }
 try{
  const costumes=[]
  for(let i=0;i<rigs.length;i++){
   const b=await load(rigs[i],names[i])
   // Share static buffers across both levels and every station or train.
   const attributes={
    position:new T.BufferAttribute(b.position,3),normal:new T.BufferAttribute(b.normal,3),
    pigment:new T.BufferAttribute(b.colour,4),uv:new T.BufferAttribute(b.uv,2)
   }
   costumes.push({stride:b.stride,material:appearance(b,face),attributes,
    near:new T.BufferAttribute(b.near,1),mid:new T.BufferAttribute(b.mid,1)})
  }
  return costumes
 }finally{worker?.terminate()}
}
let people:ReturnType<typeof loadPeople>|undefined

type Costume=Awaited<ReturnType<typeof loadPeople>>[number]
function batch(b:Costume,near:boolean,capacity:number){
 const g=new T.InstancedBufferGeometry()
 g.setIndex(near?b.near:b.mid)
 for(const [name,attribute] of Object.entries(b.attributes))g.setAttribute(name,attribute)
 const instance=new T.InstancedInterleavedBuffer(new Float32Array(capacity*12),12)
 instance.setUsage(T.DynamicDrawUsage)
 g.setAttribute('feet',new T.InterleavedBufferAttribute(instance,4,0))
 g.setAttribute('pose',new T.InterleavedBufferAttribute(instance,4,4))
 g.setAttribute('swatch',new T.InterleavedBufferAttribute(instance,4,8))
 g.instanceCount=0
 const mesh=new T.Mesh(g,b.material)
 mesh.receiveShadow=true
 mesh.frustumCulled=false
 mesh.name=near?'Street faces':'Passing crowd'
 function write(p:CrowdMember,c:T.Color){
  const j=g.instanceCount++*12,a=instance.array
  const carrying=p.pose!=='seated'&&(p.style&256)!==0
  a[j]=p.x;a[j+1]=p.y;a[j+2]=p.z;a[j+3]=carrying?p.scale:-p.scale
  a[j+4]=Math.cos(p.yaw);a[j+5]=Math.sin(p.yaw)
  // Interpolate neighbouring samples. During starts and stops blend
  // between the two gaits at the same point in the planted-foot cycle.
  const idle=p.pace<.12,run=p.pace>2.35
  const n=idle?4:run?12:16,base=idle?0:run?runStart:walkStart
  const cycle=p.phase-Math.floor(p.phase)
  const phase=cycle*n,f=Math.floor(phase)
  let one=base+f,two=base+(f+1)%n,t=phase-f
  if(p.pose){
   one=p.pose==='seated'?seatStart:poleStart;two=one+1;t=.5-.5*Math.cos(2*Math.PI*cycle)
  }else if(!idle&&p.pace<.9){
   one=Math.floor(cycle*4)%4;two=walkStart+Math.round(phase)%16
   t=T.MathUtils.smoothstep(p.pace,.12,.9)
  }else if(!run&&p.pace>1.88){
   one=walkStart+Math.round(phase)%16;two=runStart+Math.round(cycle*12)%12
   t=T.MathUtils.smoothstep(p.pace,1.88,2.35)
  }
  a[j+6]=one*b.stride/1024;a[j+7]=two*b.stride/1024
  a[j+8]=c.r;a[j+9]=c.g;a[j+10]=c.b;a[j+11]=t
 }
 return {mesh,write,flush(){
  mesh.visible=g.instanceCount>0
  if(mesh.visible)instance.needsUpdate=true
 }}
}

function shadows(capacity:number){
 const g=new T.PlaneGeometry(1.08,1.27,8,8).rotateX(-Math.PI/2)
 const p=g.attributes.position,c=new T.BufferAttribute(new Float32Array(4*p.count),4)
 for(let i=0;i<p.count;i++){
  c.setXYZW(i,1,1,1,.54*Math.exp(-19*p.getX(i)**2-12*p.getZ(i)**2))
 }
 g.setAttribute('color',c)
 const m=new T.MeshBasicMaterial({vertexColors:true,color:0x100f1b,transparent:true,depthWrite:false})
 const mesh=new T.InstancedMesh(g,m,capacity)
 mesh.frustumCulled=false
 mesh.count=0
 mesh.name='Footfalls'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return mesh
}

// This renderer can also feed station occupants. The supplied phase is a
// fractional cycle, the pace in metres per second, yaw zero looks down +Z.
export function crowd(scene:T.Object3D,capacity=96){
 const root=new T.Group()
 root.name='Pedestrians'
 scene.add(root)
 const batches:ReturnType<typeof batch>[]=[]
 const shadow=shadows(capacity),matrix=new T.Matrix4()
 let loading:Promise<void>|undefined
 async function setup(){
  const costumes=await (people??=loadPeople())
  for(const costume of costumes){
   for(const near of [true,false]){
    const set=batch(costume,near,capacity)
    batches.push(set);root.add(set.mesh)
   }
  }
  root.add(shadow)
 }
 function update(agents:readonly CrowdMember[],eye:T.Vector3){
  if(!batches.length)return
  shadow.count=0
  for(const b of batches)b.mesh.geometry.instanceCount=0
  for(let i=0;i<Math.min(capacity,agents.length);i++){
   const p=agents[i]
   const style=p.style>>>0
   const id=styles[style%styles.length]
   const dyes=swatches[id<4?0:id<6?1:id<8?2:3]
   const dye=dyes[Math.floor(style/styles.length)%dyes.length]
   const range=(p.x-eye.x)**2+(p.z-eye.z)**2
   batches[2*id+(range<26*26?0:1)].write(p,dye)
   if(range<55*55){
    matrix.makeRotationY(p.yaw)
    const a=matrix.elements
    a[1]=a[0]*(p.slopeX??0)+a[2]*(p.slopeZ??0)
    a[9]=a[8]*(p.slopeX??0)+a[10]*(p.slopeZ??0)
    const d=p.pose==='seated'?.42*p.scale:0
    shadow.setMatrixAt(shadow.count++,matrix.setPosition(p.x+d*a[8],p.y+.016,p.z+d*a[10]))
   }
  }
  shadow.visible=shadow.count>0
  if(shadow.visible)shadow.instanceMatrix.needsUpdate=true
  for(const b of batches)b.flush()
 }
 return {root,ready:()=>loading??=setup(),update}
}
