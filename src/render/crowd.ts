import * as T from 'three/webgpu'
import {attribute,ivec2,mix,positionGeometry,smoothstep,texture,textureLoad,transformNormalToView,varying,vec2,vec3,vertexIndex} from 'three/tsl'
import {day,night,rain,mist} from './climate'
import type {Baked} from './crowd.worker'

export type CrowdMember={
 x:number,y:number,z:number,yaw:number,scale:number,style:number,
 phase:number,pace:number,cheering?:number,slopeX?:number,slopeZ?:number,pose?:'seated'|'pole',carrying?:boolean
}
// Return a floor origin for a rider's right hand around a 34 mm pole.
export function poleStance(xPole:number,zPole:number,yaw:number,scale=.94){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:xPole+scale*(.165*c-.59*s),z:zPole-scale*(.165*s+.59*c),yaw,scale,pose:'pole' as const}
}
const names=['casual-f','casual','formal','hoodie','suit-f','suit','worker-f','worker','punk-f','punk']
const styles=[0,1,4,5,2,3,1,0,3,4,5,2,6,7,8,9,4,1,2,5,3,0,4,5]
export function rigOf(style:number){return styles[(style>>>0)%styles.length]}
export function luggage(style:number){
 const rig=rigOf(style)
 if(rig===0||rig===4||rig===5)return 'satchel'
 if(rig===1||rig===3||rig===9)return 'backpack'
}
// First frame of each sequence baked in crowd.worker.ts. Each frame
// consumes one block of positions followed by a block of normals.
const walkStart=4,runStart=20,seatStart=32,poleStart=34,cheerStart=36
const swatches=[
 [0x234169,0x933e34,0xb6894e,0x1d615e,0x454c58,0x8b6444,0xd8cfbf,0x7b3e56,0x89758c,0x24364b,0x9db1b9,0x3d5547],
 [0x4f4250,0x27354b,0x403e42,0x5a564b,0x243945,0x222329,0x3e4549,0x493433,0x214446,0x30364a],
 [0xb9632a,0x1c4b65,0x2a5450,0xae5728],
 [0x652462,0x1b2b36,0x222223,0x732337,0x294761],
 [0xe4ad89,0x814b38,0xad7151,0x643b2d,0xd28e68,0xc9886a,0xeab896,0xd2a381,0xe0aa8e,0xc3906a],
 [0x2a1f1a,0x66412d,0x76422e,0x40342d,0x8f7047,0x302624,0x1d1918,0x574337,0x857d73,0x493224],
 [0x343b44,0x253452,0x54423b,0x283047,0x3e4856,0x252224,0x5c5a51,0x565039,0x43556e,0x202931],
 [0x3c2a23,0x1b1b1f,0x553628,0x4a2630,0x28242a,0x303643,0x473632,0x2b3031,0x1e2226,0x304661,0x803b38,0xa8a498]
].map(row=>row.map(c=>new T.Color(c)))

type Look={rig:number,skin:T.Color,hair:T.Color,top:T.Color,trousers:T.Color,shoes:T.Color,face:number,width:number}
const looks=new Map<number,Look>()
// Keep the established role slots in the trains and platforms. Derive
// independent dyes from the same stable identifier in every scene.
export function wardrobe(style:number):Look{
 const cached=looks.get(style)
 if(cached)return cached
 const rig=rigOf(style)
 let seed=style
 function pick(n:number){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return (seed>>>8)%n
 }
 const tops=swatches[rig<4?0:rig<6?1:rig<8?2:3]
 const look={
  rig,skin:swatches[4][pick(10)],hair:swatches[5][pick(10)],
  top:tops[pick(tops.length)],trousers:swatches[6][pick(10)],
  shoes:swatches[7][pick(rig===1||rig===3?12:9)],
  face:pick(rig===2||names[rig].endsWith('-f')?6:8),width:.934+pick(16)*.009
 }
 if(looks.size>=1024)looks.clear()
 looks.set(style,look)
 return look
}

// Transparent paint over the original skin tones. UVs are projected onto
// the head in bind space, so the details stay with the animated face.
function tailoring(){
 const size=1024,pixels=new Uint8Array(size*size*4)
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
 // Eight 256 px portraits in the upper half. Subtle sockets, lids,
 // cheek flush and reflected pin lights keep the features legible at dusk.
 for(let id=0;id<8;id++){
  const u=id%4*256,v=512+Math.floor(id/4)*256
  const brow=[0x473229,0x3c2821,0x684533,0x2b201b][id%4]
  const iris=[0x483026,0x384b4c,0x504337,0x30221d][id%4]
  const space=[36,37,34,39,35,36,37,35][id],rise=[2,5,1,4,6,3,1,4][id]
  for(const side of [-1,1]){
   const x=u+side*space,y=v+137+id%3,h=id%3===0?6:7
   for(let k=0;k<8;k++){
    brush(x,y+6,30-k,20-k,0x512519,.043,-1,side)
    brush(u+47*side,v+113,29-k,18-k,0xd4523c,.012,1,side)
    brush(u+14*side,v+111,8,21-k,0x642b1d,.021,0,side)
   }
   brush(u+91*side,v+134,7,14,0x702f28,.47,-2,4*side)
   brush(x,y,16,h,0x5b3026,1,-2,side)
   brush(x,y,15,h-1,0xe0d8d2,1,-2,side)
   brush(x,y,7,h,iris)
   brush(x,y+1,4,4,0x201814)
   brush(x,y+5,16,2,0x361f18,1,-6,side)
   brush(x,y+9,16,1,0x633b2a,.47,-6,side)
   brush(x-2,y+3,2,2,0xffecd6)
   brush(x+side,v+156+rise,23,id>5?5:4,brow,.91,-rise,-side)
   brush(u+9*side,v+97,4,2,0x61291b,.57,0,side)
   if(id===1||id===5){
    for(let t=0;t<140;t++){
     const a=t*Math.PI/70
     brush(x+Math.round(27*Math.sin(a)),y-2+Math.round(19*Math.cos(a)),2,2,0x272127,.78)
    }
    brush(x+side*38,y+4,12,2,0x352b27,.91)
    brush(x-12,y+10,7,2,0xf7f4e3,.39,0,2)
   }
   if(id>=6){
    brush(u+15*side,v+82,20,6,brow,.61,-4,-side*3)
    if(id===6)for(let k=0;k<9;k++){
     brush(u+45*side,v+69,18-k,39-k,brow,.094,0,side*17)
     brush(u+19*side,v+43,27-k,15-k,brow,.13,2,side*8)
    }
   }
  }
  if(id===1||id===5)brush(u,v+142,12,2,0x2d2523,.95,-3)
  const curve=id%3===0?1:5
  brush(u,v+70,24+id%4,6,0xa54c45,id===4?.72:.46,curve)
  brush(u,v+71,25+id%4,2,0x522a27,.91,curve,1)
  brush(u,v+58,17,4,0x74392c,.28,1)
 }
 // A fine lock pattern in bind space, including alternating ribbons of
 // shine. It modulates each person's own hair colour on all sides.
 for(let j=2;j<510;j++)for(let i=2;i<254;i++){
  const wave=i+9*Math.sin(.014*j+i*.006)+4*Math.sin(.031*j)
  const level=123+16*Math.sin(wave*.37)+23*Math.sin(wave*1.62)+11*Math.sin(wave*2.84)
  const k=4*(size*j+i)
  pixels[k]=pixels[k+1]=pixels[k+2]=level;pixels[k+3]=255
 }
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
 const t=new T.DataTexture(pixels,size,size)
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=t.needsUpdate=true
 return t
}

// Indexed geometry uses the original vertex number at both levels. Each
// frame occupies consecutive rows for position, followed by its normals.
function appearance(b:Baked,face:T.Texture){
 const frames=new Uint16Array(b.poses.buffer,b.poses.byteOffset,b.poses.length+b.cheers.length)
 const atlas=new T.DataTexture(frames,2048,frames.length/8192,T.RGBAFormat,T.HalfFloatType)
 atlas.needsUpdate=true
 const m=new T.MeshStandardNodeMaterial({roughness:.78})
 const centre=attribute('feet','vec4'),pose=attribute('pose','vec4')
 const swatch=attribute('swatch','vec4'),pigment=attribute('pigment','vec4')
 const skin=attribute('skinTone','vec4'),hair=attribute('hairTone','vec4')
 const trousers=attribute('trousers','vec4'),shoes=attribute('shoes','vec4')
 const fit=attribute('fit','vec3')
 const i=vertexIndex.toFloat()
 const col=i.mod(2048),row=i.div(2048).floor()
 const rows=b.stride/2048
 const sample=(offset:number)=>{
  const at=row.add(offset)
  const p=textureLoad(atlas,ivec2(col.toInt(),at.add(pose.z).toInt())).xyz
  const q=textureLoad(atlas,ivec2(col.toInt(),at.add(pose.w).toInt())).xyz
  const v=mix(p,q,swatch.w)
  const x=offset?v.x.div(fit.x):v.x.mul(fit.x)
  return vec3(x.mul(pose.x).add(v.z.mul(pose.y)),v.y,v.z.mul(pose.x).sub(x.mul(pose.y)))
 }
 const hidden=pigment.a.lessThan(0).and(centre.w.lessThan(0))
 const seated=pose.z.greaterThanEqual(2*seatStart*rows).and(pose.z.lessThan(2*poleStart*rows))
 const point=sample(0),scale=centre.w.abs()
 // Sitting members use the floor directly beneath the seat centre.
 // Keep the soles at zero and the seat at .45 m for every body scale.
 const cushion=seated.select(point.y.min(.45).mul(scale.oneMinus()),0)
 // Follow the actual grade under both shoes, tapering to zero at the
 // hips. The upper body stays upright even on the arched bridges.
 const grade=point.x.mul(fit.y).add(point.z.mul(fit.z)).mul(scale)
 const elevation=grade.mul(smoothstep(.12,.96,point.y).oneMinus()).add(cushion)
 const vertex=point.mul(scale).add(vec3(0,elevation,0))
 m.positionNode=hidden.select(vec3(0),vertex).add(centre.xyz)
 m.normalNode=varying(transformNormalToView(sample(rows))).normalize()
 const slot=pigment.a
 const dye=slot.equal(1).select(swatch.rgb,slot.equal(2).select(skin.rgb,slot.equal(3).select(hair.rgb,
  slot.equal(4).select(trousers.rgb,slot.equal(5).select(shoes.rgb,vec3(1))))))
 const colour=varying(pigment.rgb.mul(dye))
 const uv=attribute('uv','vec2')
 const portrait=uv.y.greaterThan(.5)
 const coords=varying(portrait.select(uv.add(vec2(skin.w,hair.w)),uv))
 const paint=texture(face,coords)
 const isHair=slot.equal(3)
 const front=varying(isHair.select(1,uv.x.greaterThan(0).select(smoothstep(.054,.112,positionGeometry.z),0)))
 const strands=varying(isHair.select(1,0))
 m.colorNode=mix(colour,mix(paint.rgb,colour.mul(paint.rgb).mul(2),strands),paint.a.mul(front))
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
   costumes.push({stride:b.stride,soles:new Float32Array(b.soles.buffer,b.soles.byteOffset,b.soles.length+b.cheerSoles.length),material:appearance(b,face),attributes,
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
 const stride=31
 const instance=new T.InstancedInterleavedBuffer(new Float32Array(capacity*stride),stride)
 instance.setUsage(T.DynamicDrawUsage)
 g.setAttribute('feet',new T.InterleavedBufferAttribute(instance,4,0))
 g.setAttribute('pose',new T.InterleavedBufferAttribute(instance,4,4))
 g.setAttribute('swatch',new T.InterleavedBufferAttribute(instance,4,8))
 g.setAttribute('skinTone',new T.InterleavedBufferAttribute(instance,4,12))
 g.setAttribute('hairTone',new T.InterleavedBufferAttribute(instance,4,16))
 g.setAttribute('trousers',new T.InterleavedBufferAttribute(instance,4,20))
 g.setAttribute('shoes',new T.InterleavedBufferAttribute(instance,4,24))
 g.setAttribute('fit',new T.InterleavedBufferAttribute(instance,3,28))
 g.instanceCount=0
 const mesh=new T.Mesh(g,b.material)
 mesh.receiveShadow=true
 mesh.frustumCulled=false
 mesh.name=near?'Street faces':'Passing crowd'
 function write(p:CrowdMember,look:Look,shadow:T.InstancedMesh,range:number){
  const j=g.instanceCount++*stride,a=instance.array
  const carrying=p.pose!=='seated'&&(p.carrying??(p.style&256)!==0)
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
  }else if(p.cheering&&p.pace<.47){
   const start=cheerStart+(p.style%3===0?3:0)
   const arm=2*T.MathUtils.smoothstep(p.cheering,0,.45)
   if(arm<1){one=0;two=start;t=arm}
   else if(arm<2){one=start;two=start+1;t=arm-1}
   else{
    one=start+1;two=start+2
    t=.5-.5*Math.cos((p.cheering-.45)*(7.2+(p.style%13)*.35))
   }
  }else if(!idle&&p.pace<.9){
   one=Math.floor(cycle*4)%4;two=walkStart+Math.round(phase)%16
   t=T.MathUtils.smoothstep(p.pace,.12,.9)
  }else if(!run&&p.pace>1.88){
   one=walkStart+Math.round(phase)%16;two=runStart+Math.round(cycle*12)%12
   t=T.MathUtils.smoothstep(p.pace,1.88,2.35)
  }
  a[j+6]=one*b.stride/1024;a[j+7]=two*b.stride/1024
  look.top.toArray(a,j+8);a[j+11]=t
  look.skin.toArray(a,j+12);a[j+15]=.25*(look.face%4)
  look.hair.toArray(a,j+16);a[j+19]=.25*Math.floor(look.face/4)
  look.trousers.toArray(a,j+20)
  look.shoes.toArray(a,j+24)
  const width=p.pose?1:look.width
  a[j+28]=width;a[j+29]=p.slopeX??0;a[j+30]=p.slopeZ??0
  if(range<55*55)footfalls(shadow,p,width,a[j+4],a[j+5],b.soles,one,two,t,range<26*26)
 }
 return {mesh,write,flush(){
  mesh.visible=g.instanceCount>0
  if(mesh.visible){
   // Each costume reserves enough room for the entire crowd. Upload
   // just the packed prefix occupied by this costume this frame.
   instance.clearUpdateRanges()
   instance.addUpdateRange(0,g.instanceCount*stride)
   instance.needsUpdate=true
  }
 }}
}

const shadowMatrix=new T.Matrix4()
function footfalls(mesh:T.InstancedMesh,p:CrowdMember,width:number,c:number,s:number,soles:Float32Array,
 one:number,two:number,t:number,near:boolean){
 const gradeX=p.slopeX??0,gradeZ=p.slopeZ??0
 const across=c*gradeX-s*gradeZ,along=s*gradeX+c*gradeZ
 function stamp(x:number,z:number,w:number,d:number){
  const dx=c*x+s*z,dz=c*z-s*x
  shadowMatrix.set(
   c*w,0,s*d,p.x+dx,
   across*w,1,along*d,p.y+.013+dx*gradeX+dz*gradeZ,
   -s*w,0,c*d,p.z+dz,
   0,0,0,1)
  mesh.setMatrixAt(mesh.count++,shadowMatrix)
 }
 const scale=p.scale
 // The broad penumbra sits beneath the pelvis and the space between
 // the feet. Long strides move it towards the supporting shoe. Keep
 // the two sharper shoe contacts separate for heel strike and toe-off.
 const idle=p.pace<.12
 let lead=0
 if(!p.pose&&!idle){
  const a=6*one,b=6*two
  const support=soles[a+1]<soles[a+4]?2:5,next=soles[b+1]<soles[b+4]?2:5
  lead=.22*(soles[a+support]*(1-t)+soles[b+next]*t)
 }
 stamp(0,p.pose==='seated'?.42*scale:lead*scale,1.13*scale,(idle?1.28:1.72)*scale)
 if(!near)return
 for(let side=0;side<2;side++){
  const a=6*one+side*3,b=6*two+side*3
  const y=soles[a+1]*(1-t)+soles[b+1]*t
  const weight=scale*(1-T.MathUtils.smoothstep(y,.006,.074))
  if(weight<.04)continue
  const x=(soles[a]*(1-t)+soles[b]*t)*scale*width
  const z=(soles[a+2]*(1-t)+soles[b+2]*t)*scale
  stamp(x,z,.456*weight,.664*weight)
 }
}
// One instanced penumbra per standing spectator, aligned to the same
// solar vector as the car. Use the local pavement grade on bridge ramps.
function projectSun(mesh:T.InstancedMesh,p:CrowdMember,range:number){
 const distanceFade=1-T.MathUtils.smoothstep(range,36*36,55*55)
 const gradeX=p.slopeX??0,gradeZ=p.slopeZ??0
 const scale=p.scale*distanceFade
 const d=day.value,k=(24+15*d)/97
 const length=scale*(2.81-.54*d)
 const width=scale*(p.cheering?1.06:.78)
 const offset=.444*length
 shadowMatrix.set(
  -k*width,0,length,p.x+offset,
  -(k*gradeX+gradeZ)*width,1,(gradeX-k*gradeZ)*length,p.y+.014+offset*(gradeX-k*gradeZ),
  -width,0,-k*length,p.z-k*offset,
  0,0,0,1)
 mesh.setMatrixAt(mesh.count++,shadowMatrix)
}
function shadows(capacity:number,cast=false){
 const g=new T.PlaneGeometry(1.08,1.27,8,8).rotateX(-Math.PI/2)
 const p=g.attributes.position,c=new T.BufferAttribute(new Float32Array(4*p.count),4)
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i)
  const breadth=.84+.19*Math.cos(8*(z-.17))
  const r=cast?18*(p.getX(i)/breadth)**2+12*z**4/.39:17*p.getX(i)**2+11*z**2
  const penumbra=cast?.85*Math.exp(-r*.55):.33*Math.exp(-r*.57)+.4*Math.exp(-r*1.43)
  c.setXYZW(i,1,1,1,penumbra*(1-T.MathUtils.smoothstep(r,2.85,4.32)))
 }
 g.setAttribute('color',c)
 const m=new T.MeshBasicMaterial({vertexColors:true,color:0x100f1b,transparent:true,depthWrite:false})
 const mesh=new T.InstancedMesh(g,m,cast?capacity:capacity*3)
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
 const shadow=shadows(capacity),sun=shadows(capacity,true)
 let loading:Promise<void>|undefined
 async function setup(){
  const costumes=await (people??=loadPeople())
  for(const costume of costumes){
   for(const near of [true,false]){
    const set=batch(costume,near,capacity)
    batches.push(set);root.add(set.mesh)
   }
  }
  root.add(shadow,sun)
 }
 function update(agents:readonly CrowdMember[],eye:T.Vector3){
  if(!batches.length)return
  shadow.count=sun.count=0
  sun.material.opacity=(.235+.325*day.value)*(1-night.value)*(1-rain.value)*(1-.94*mist.value)
  for(const b of batches)b.mesh.geometry.instanceCount=0
  for(let i=0;i<Math.min(capacity,agents.length);i++){
   const p=agents[i]
   const look=wardrobe(p.style)
   const range=(p.x-eye.x)**2+(p.z-eye.z)**2
   if(!p.pose&&range<55*55&&sun.material.opacity>.036)projectSun(sun,p,range)
   batches[2*look.rig+(range<26*26?0:1)].write(p,look,shadow,range)
  }
  sun.visible=sun.count>0
  if(sun.visible){
   sun.instanceMatrix.clearUpdateRanges()
   sun.instanceMatrix.addUpdateRange(0,sun.count*16)
   sun.instanceMatrix.needsUpdate=true
  }
  shadow.visible=shadow.count>0
  if(shadow.visible){
   shadow.instanceMatrix.clearUpdateRanges()
   shadow.instanceMatrix.addUpdateRange(0,shadow.count*16)
   shadow.instanceMatrix.needsUpdate=true
  }
  for(const b of batches)b.flush()
 }
 return {root,ready:()=>loading??=setup(),update}
}
