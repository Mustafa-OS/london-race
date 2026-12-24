import * as T from 'three'
import {walkCycle} from './pedestrianStride'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshoptSimplifier} from 'meshoptimizer/simplifier'

// Skin, hair and coat swatches from the bind-space colours of each CC0 rig.
const swatches:Record<string,number[]>={
 'casual-f':[0xe8ac7e,0x8b7647,0x9e6238],
 casual:[0xefbe95,0x492e16,0x969083],
 formal:[0xd79b73,0x68220d,0x476842],
 hoodie:[0xc7865f,0x492e16,0x47385c],
 'punk-f':[0x75422a,0x322e2a,0x681c65],
 punk:[0xebbb9b,0x7c0d22,0x222222],
 'suit-f':[0xbf825f,0x8b7647,0x322e2a],
 suit:[0x824b35,0x492e16,0x22262e],
 'worker-f':[0xa3684d,0x492e16,0xb9632a],
 worker:[0xe2a775,0x704000,0xb9632a]
}
export type Baked={
 position:Float32Array,normal:Float32Array,colour:Float32Array,uv:Float32Array,
 near:Uint32Array,mid:Uint32Array,poses:Uint16Array,soles:Float32Array,stride:number,frames:number
 cheers:Uint16Array,cheerSoles:Float32Array
}

// The four-component colour stream stores linear albedo (or fold shading)
// and the swatch to use. Assign whole garments by source material. Splitting
// a single trouser leg by height used to leave an orange gradient at the hem.
const top=1,skinTone=2,hairTone=3,trousers=4,shoes=5
function fabricSlot(name:string,hex:number,y:number,coat:number){
 if(name==='casual-f'&&hex===0xb4b4b4)return top
 if(name==='casual-f'&&hex===coat||hex===0x324047||hex===0x766340)return trousers
 if(name==='formal'&&hex===0x68220d&&y<.3||name==='casual'&&hex===0x7d2635||
  name==='hoodie'&&hex===coat&&y<.3||hex===0x404040)return shoes
 if(hex===coat){
  // The women's suit uses the same dye in the shoes and jacket.
  if(name==='suit-f'&&y<.13||name==='punk'&&y<.3)return shoes
  return top
 }
 return 0
}

// Bind optional commuting kit to the same spine joints. Encode it in
// the existing vertex stream so a satchel adds no draw calls or textures.
function commuterKit(name:string){
 const xyz:number[]=[],norm:number[]=[],colour:number[]=[],index:number[]=[]
 function add(g:T.BufferGeometry,hex:number){
  const c=new T.Color(hex),start=xyz.length/3
  const {position,normal}=g.attributes
  for(let i=0;i<position.count;i++){
   xyz.push(position.getX(i),position.getY(i),position.getZ(i))
   norm.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   colour.push(c.r,c.g,c.b,-1)
  }
  for(const i of g.index!.array)index.push(start+i)
 }
 function panel(x:number,y:number,z:number,w:number,h:number,d:number,r:number,hex:number){
  const g=r?mergeVertices(new RoundedBoxGeometry(w,h,d,1,r)):new T.BoxGeometry(w,h,d)
  add(g.translate(x,y,z),hex)
 }
 function strap(points:number[][],hex:number){
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
  add(new T.TubeGeometry(curve,16,.014,5),hex)
 }
 if(name==='casual'||name==='hoodie'||name==='punk'){
  const canvas=name==='casual'?0x456047:name==='hoodie'?0x265166:0x443535
  panel(0,1.263,-.116,.268,.355,.152,.042,canvas)
  panel(0,1.183,-.194,.215,.147,.047,.023,0x283543)
  panel(0,1.245,-.218,.164,.009,.004,0,0xaaa99f)
  panel(-.064,1.229,-.222,.012,.032,.005,0,0x94603a)
  panel(0,1.354,-.193,.043,.043,.005,0,0xb37a46)
  for(const s of [-1,1]){
   strap([[-.087,1.353,-.137],[-.114,1.494,-.068],[-.119,1.531,.027],[-.118,1.526,.09],
    [-.117,1.477,.145],[-.128,1.402,.158],[-.129,1.282,.146],[-.148,1.171,.109],
    [-.145,1.11,-.012],[-.103,1.136,-.139]].map(([x,y,z])=>[s*x,y,z]),0x1b2431)
   panel(s*.128,1.324,.157,.038,.019,.012,0,0x8d948d)
  }
 }else if(name.startsWith('suit')||name==='casual-f'){
  const leather=name==='suit'?0x553628:0x6b4231
  panel(.006,1.125,-.106,.282,.253,.106,.022,leather)
  panel(.006,1.183,-.159,.279,.142,.023,.011,0x704937)
  for(const side of [-1,1]){
   panel(.006+side*.087,1.123,-.174,.024,.12,.01,0,0x3a281f)
   panel(.006+side*.087,1.122,-.181,.032,.022,.006,0,0xab884b)
  }
  strap([[-.096,1.232,-.108],[-.115,1.396,-.053],[-.116,1.488,.001],
   [-.107,1.513,.074],[-.087,1.468,.144],[-.048,1.385,name==='suit'?.177:.199],
   [.024,1.277,.178],[.107,1.165,.157],[.145,1.115,.062],[.134,1.082,-.009],
   [.096,1.055,-.109]],0x412d25)
 }
 return {xyz,norm,colour,index}
}

// Both body proportions use the same train fittings. Aim the lower arm
// at a wrist landmark and rotate the palm separately so the fingers can
// wrap around a vertical bar, or lie gently on the thigh.
function hand(skeleton:T.Skeleton,side:string,target:T.Vector3,grip:boolean,turn=0){
 const wrist=skeleton.getBoneByName('Wrist'+side)!
 const elbow=wrist.parent!
 const at=elbow.getWorldPosition(new T.Vector3())
 const current=wrist.getWorldPosition(new T.Vector3()).sub(at).normalize()
 const aim=target.clone().sub(at).normalize()
 const rotation=new T.Quaternion().setFromUnitVectors(current,aim)
 rotation.multiply(elbow.getWorldQuaternion(new T.Quaternion()))
 elbow.quaternion.copy(elbow.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
 elbow.updateWorldMatrix(true,false)
 wrist.position.copy(elbow.worldToLocal(target))
 const x=grip?new T.Vector3(0,-1,0):new T.Vector3(-Math.cos(turn),0,Math.sin(turn))
 const y=grip?new T.Vector3(0,0,1):new T.Vector3(Math.sin(turn),-.118,Math.cos(turn)).normalize()
 const pose=new T.Matrix4().makeBasis(x,y,new T.Vector3().crossVectors(x,y))
 wrist.quaternion.setFromRotationMatrix(pose).premultiply(elbow.getWorldQuaternion(new T.Quaternion()).invert())
}

// The exported shoe controls are children of Root, independent of the
// shins. Turn each shin toward the new ankle and keep its shoe level.
function settleFoot(skeleton:T.Skeleton,side:string,dx:number,dz:number,turn:number){
 const ankle=skeleton.getBoneByName('Foot'+side)!,shin=skeleton.getBoneByName('LowerLeg'+side)!
 const knee=shin.getWorldPosition(new T.Vector3()),foot=ankle.getWorldPosition(new T.Vector3())
 const target=foot.clone().add(new T.Vector3(dx,0,dz))
 const bend=new T.Quaternion().setFromUnitVectors(foot.sub(knee).normalize(),target.clone().sub(knee).normalize())
 bend.multiply(shin.getWorldQuaternion(new T.Quaternion()))
 shin.quaternion.copy(shin.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(bend))
 ankle.position.copy(ankle.parent!.worldToLocal(target))
 ankle.rotateOnWorldAxis(new T.Vector3(0,1,0),turn)
}

// Two 74 cm steps. The foot controls on these rigs are siblings of the
// pelvis. Solve each knee against the stance foot, preserving the thigh
// and lower leg lengths, instead of stretching a shin to move a shoe.
function walkingPose(skeleton:T.Skeleton,frame:number,support:number[][],accent:number){
 const body=skeleton.getBoneByName('Body')!
 // Keep the high point at mid-stance without the exaggerated vertical
 // excursion of the source clip. Support alternates every eight samples.
 const lift=[.017,.024,.032,.024,.005,-.011,-.009,.003]
 body.position.y+=lift[frame%8]
 const forward=new T.Vector3(0,0,1)
 const direction=(joint:T.Bone,original:T.Vector3,target:T.Vector3)=>{
  const rotation=new T.Quaternion().setFromUnitVectors(original.normalize(),target.normalize())
  rotation.multiply(joint.getWorldQuaternion(new T.Quaternion()))
  joint.quaternion.copy(joint.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
 }
 for(const [i,side] of ['R','L'].entries()){
  const sign=i?1:-1,j=(frame+(i?0:8))%16
  const foot=skeleton.getBoneByName('Foot'+side)!,shin=skeleton.getBoneByName('LowerLeg'+side)!
  const thigh=shin.parent! as T.Bone
  const at=(b:T.Bone)=>b.getWorldPosition(new T.Vector3())
  const hip=at(thigh),knee=at(shin)
  const ankle=new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[skeleton.bones.indexOf(foot)].clone().invert())
  const restKnee=new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[skeleton.bones.indexOf(shin)].clone().invert())
  const leg=ankle.distanceTo(restKnee)
  const d=hip.distanceTo(knee)
  const pitch=[-.205,-.05,0,0,0,0,.097,.31,.576,.797,.815,.68,.426,.129,-.108,-.22][j]
  const clear=[0,0,0,0,0,0,0,0,0,.032,.052,.05,.036,.03,.034,.025][j]
  const reach=j<=8?.375-j*walkCycle/16:[-.37,-.32,-.21,-.08,.079,.241,.38][j-9]
  const toe=.081+accent*.045
  const yaw=sign*toe
  const roll=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
  // The heel and the toe have different pivots. Transform the actual
  // outsole contour to keep the low edge fixed while the ankle rolls.
  let lowest=Infinity,pivot=0
  for(let k=0;k<support[i].length;k+=2){
   const y=support[i][k]-ankle.y,z=support[i][k+1]-ankle.z
   const height=y*Math.cos(pitch)-z*Math.sin(pitch)
   if(height<lowest){lowest=height;pivot=y*Math.sin(pitch)+z*(Math.cos(pitch)-1)}
  }
  const target=new T.Vector3(sign*(Math.abs(ankle.x)*.72+.003+.022*Math.sin(Math.PI*Math.max(0,j-8)/8)),
   clear-lowest,reach-pivot)
  const axis=target.clone().sub(hip),r=axis.length()
  axis.normalize()
  const along=Math.min(d-.0006,(d*d-leg*leg+r*r)/(2*r))
  const bend=Math.sqrt(d*d-along*along)
  const outward=forward.clone().setX(sign*.083)
  outward.addScaledVector(axis,-axis.dot(outward)).normalize()
  const joint=hip.clone().addScaledVector(axis,along).addScaledVector(outward,bend)
  const local=ankle.clone().sub(restKnee)
  const bind=skeleton.boneInverses[skeleton.bones.indexOf(shin)]
  local.transformDirection(bind)
  direction(thigh,knee.sub(hip),joint.clone().sub(hip))
  direction(shin,local.applyQuaternion(shin.getWorldQuaternion(new T.Quaternion())),target.clone().sub(joint))
  foot.position.copy(foot.parent!.worldToLocal(target))
  const sole=skeleton.boneInverses[skeleton.bones.indexOf(foot)]
  foot.quaternion.setFromRotationMatrix(sole).invert().premultiply(roll)
  foot.quaternion.premultiply(foot.parent!.getWorldQuaternion(new T.Quaternion()).invert())
  // Relax the expansive arm swing and keep hands clear of the hips.
  const arm=skeleton.getBoneByName('UpperArm'+side)!
  const swing=Math.cos(j*Math.PI/8)
  const shoulder=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),swing*(-.16-accent*.065))
  shoulder.multiply(arm.getWorldQuaternion(new T.Quaternion()))
  arm.quaternion.copy(arm.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(shoulder))
 }
}

// Rotate the shoulder and elbow in world space. Wrist and finger
// transforms follow the original bones. The middle pose keeps elbows
// away from the body as the idle stance blends into a raised arm.
function cheer(skeleton:T.Skeleton,frame:number,bias:number){
 const stage=frame%3
 const both=frame>=3
 const reach=stage===0?0:stage===1?-1:1
 const up=stage===0?.02:.58+.14*reach
 const arm=both?.57:.83
 function aim(joint:T.Bone,child:T.Bone,x:number,y:number,z:number){
  const axis=child.getWorldPosition(new T.Vector3()).sub(joint.getWorldPosition(new T.Vector3()))
  const rotation=new T.Quaternion().setFromUnitVectors(axis.normalize(),new T.Vector3(x,y,z).normalize())
  rotation.multiply(joint.getWorldQuaternion(new T.Quaternion()))
  joint.quaternion.copy(joint.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
 }
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1
  if(!both&&sign*bias<0)continue
  const wrist=skeleton.getBoneByName('Wrist'+side)!
  const elbow=wrist.parent! as T.Bone
  const upper=elbow.parent! as T.Bone
  aim(upper,elbow,arm*sign,up,.4)
  aim(elbow,wrist,sign*(stage===0?.28:both?-.18+.15*reach:.52*reach),.98,stage===0?.96:.21)
 }
}

// Gaze, inclination and wrist landmarks for each costume. Let the palms
// rest independently, across each other or on the fabric over the knee.
const seatedPose:Record<string,[number,number,number[],number[]]>={
 'suit-f':[.36,.218,[.078,.684,-.119,-.94],[-.073,.728,-.120,.99]],
 suit:[-.38,-.092,[.129,.628,-.081,-.16],[-.094,.63,-.1,.52]],
 formal:[.17,.10,[.079,.814,-.139,-1.04],[-.074,.768,-.145,.98]],
 hoodie:[-.16,.28,[.116,.658,-.132,-.21],[-.113,.647,-.093,.15]],
 casual:[.21,.302,[.119,.623,-.077,-.29],[-.096,.662,-.156,1]],
 'casual-f':[.55,.08,[.076,.687,-.085,-1.09],[-.071,.731,-.105,1.1]],
 punk:[-.48,-.02,[.083,.649,-.117,-.93],[-.081,.692,-.12,.92]],
 'punk-f':[.21,.20,[.093,.685,-.121,-.18],[-.105,.675,-.093,.21]],
 worker:[.13,-.10,[.112,.644,-.095,-.12],[-.118,.64,-.097,.1]],
 'worker-f':[-.39,.01,[.075,.681,-.108,-.85],[-.074,.727,-.126,.98]]
}

export async function bake(bytes:ArrayBuffer,name:string):Promise<Baked>{
 const g=await new GLTFLoader().parseAsync(bytes,'')
 const p=g.scene.getObjectByName('Person') as T.SkinnedMesh
 const {position,normal,color,skinWeight,skinIndex}=p.geometry.attributes
 const kit=commuterKit(name)
 const body=position.count+kit.xyz.length/3
 const [skin,hair,coat]=swatches[name]
 // The dress ends halfway along the thigh when the hips are flexed.
 // Continue its front hem over both knees just for the sitting poses.
 const hem:number[]=[]
 const c=new T.Color()
 if(name==='formal')for(let i=0;i<position.count;i++){
  if(position.getY(i)<.72&&position.getZ(i)>.03&&c.fromBufferAttribute(color,i).getHex()===coat)hem.push(i)
 }
 hem.sort((a,b)=>position.getX(a)-position.getX(b))
 const drape=[[.06,.017,.27],[.109,.059,.65],[.147,.124,1.12],[.149,.194,1.54]]
 const n=body+hem.length*drape.length
 const colour=new Float32Array(n*4),uv=new Float32Array(n*2)
 const removed=new Uint8Array(n)
 const joints=new Uint16Array(n*4),weights=new Float32Array(n*4)
 for(let i=0;i<position.count;i++){
  for(let j=0;j<4;j++){
   joints[4*i+j]=skinIndex.getComponent(i,j)*16
   weights[4*i+j]=skinWeight.getComponent(i,j)
  }
  c.fromBufferAttribute(color,i)
  const hex=c.getHex()
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  // Matching ankle socks cover the strip of skin below these cropped
  // trousers, including the part of the ankle inside the rolled hem.
  const sock=name==='casual-f'&&hex===skin&&y<.2
  const slot=sock?trousers:fabricSlot(name,hex,y,coat)
  // Replace the separate eye cuboids with a skin decal. Preserve the
  // similarly coloured sideburns and eyebrows outside the face.
  if((hex===0x32261c||hex===0x3d352a)&&y>1.65&&z>.12){
   removed[i]=1
  }else if((hex===skin||hex===0xdbae88)&&!sock){
   const head=y>1.5&&Math.abs(x)<.12
   const neck=head?1-T.MathUtils.smoothstep(y,1.55,1.65):0
   const shade=1-.3*neck+.064*normal.getY(i)
   c.setRGB(.94*shade,1.053*shade,1.09*shade)
   colour[4*i+3]=skinTone
   if(head){
    // Keep UVs continuous around both cheekbones. A front-facing mask
    // fades to zero before the markings can reach the back of the head.
    uv[2*i]=(128+x*1000)/1024
    uv[2*i+1]=(512+T.MathUtils.clamp((y-1.55)*1000,4,252))/1024
   }
  }else if((hex===hair&&y>1.51&&name!=='punk-f')||
   (name==='punk-f'&&hex===coat&&y>1.55)||(name==='punk'&&hex===0x7d2635)){
   const shade=.5+.68*T.MathUtils.smoothstep(y,1.54,1.85)+.106*Math.sin(127*x+66*z)
   c.setRGB(shade,shade,shade)
   colour[4*i+3]=hairTone
   // Project fine strokes from the crown down either side of each lock.
   uv[2*i]=(128+T.MathUtils.clamp((x-.74*z+.04)*493,-119,119))/1024
   uv[2*i+1]=T.MathUtils.clamp((y-1.5)*1024,6,504)/1024
  }else if(slot){
   const arm=Math.abs(x)
   const fold=Math.exp(-((arm-.42)**2)/.018)+.74*Math.exp(-((y-1.04)**2)/.006)
   const light=.89+.12*normal.getY(i)-.14*fold*(1+Math.sin(arm*119+y*92+z*74))-
    .26*(1-T.MathUtils.smoothstep(y,.02,.13))
   c.setRGB(light,light,light)
   colour[4*i+3]=slot
   if(slot===top&&(name.startsWith('suit')||name==='hoodie'||name.startsWith('casual'))){
    const column=name.startsWith('suit')?1:name==='hoodie'?2:3
    uv[2*i]=(column*256+128+T.MathUtils.clamp(x*666,-125,125))/1024
    uv[2*i+1]=T.MathUtils.clamp((y-.987)*924,4,508)/1024
   }
  }
  c.toArray(colour,4*i)
 }
 const indices=p.geometry.index!
 const kept:number[]=[]
 for(let i=0;i<indices.count;i+=3){
  const a=indices.getX(i),b=indices.getX(i+1),d=indices.getX(i+2)
  if(!removed[a]&&!removed[b]&&!removed[d])kept.push(a,b,d)
 }
 for(const i of kit.index)kept.push(position.count+i)
 const primary=Uint32Array.from(kept)
 const xyz=new Float32Array(n*3),norm=new Float32Array(n*3)
 xyz.set(position.array);norm.set(normal.array)
 // Soften hard splits between the sculpted locks with the curvature of
 // the whole haircut. Leave the tips, hats and shorter facial hair alone.
 const radial=new T.Vector3(),base=new T.Vector3()
 const feet:number[][]=[[],[]],support:number[][]=[[],[]]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  if(y<.11)feet[Number(x>0)].push(i)
  if(y<.032)support[Number(x>0)].push(y,z)
  if(colour[4*i+3]===skinTone&&y>1.56&&Math.abs(x)<.11&&z>.085){
   // Smooth the split normals on the bridge of the nose and chin while
   // retaining the strong angle beneath the jaw.
   radial.set(x,(y-1.68)*.67,z-.074).normalize()
   const bridge=1-T.MathUtils.smoothstep(Math.abs(x),.012,.034)
   base.fromBufferAttribute(normal,i)
   base.lerp(radial,.34+.31*bridge).normalize().toArray(norm,3*i)
  }
  if(colour[4*i+3]!==hairTone||name.startsWith('punk')||name==='worker')continue
  radial.set(x,(y-1.695)*.72,z-.039).normalize()
  base.fromBufferAttribute(normal,i)
  base.lerp(radial,.62*T.MathUtils.smoothstep(y,1.53,1.68)).normalize().toArray(norm,3*i)
 }
 xyz.set(kit.xyz,position.count*3);norm.set(kit.norm,position.count*3)
 colour.set(kit.colour,position.count*4)
 for(let i=position.count;i<body;i++){
  const high=T.MathUtils.smoothstep(xyz[3*i+1],1.19,1.44)
  joints[4*i]=4*16;joints[4*i+1]=5*16
  weights[4*i]=1-high;weights[4*i+1]=high
 }
 await MeshoptSimplifier.ready
 const [reduced]=MeshoptSimplifier.simplify(primary,xyz,3,3300,.016,['Permissive'])
 const fabric:number[]=[]
 for(let i=body;i<n;i++){
  const column=(i-body)%hem.length,source=hem[column]
  xyz.copyWithin(i*3,3*source,3*source+3)
  norm.copyWithin(i*3,3*source,3*source+3)
  colour.copyWithin(i*4,4*source,4*source+4)
  if(column===hem.length-1)continue
  const first=i-body<hem.length
  const a=first?source:i-hem.length,b=first?hem[column+1]:a+1
  fabric.push(a,i,b,b,i,i+1)
 }
 const finish=(indices:Uint32Array)=>fabric.length?Uint32Array.from([...indices,...fabric]):indices
 const near=finish(primary),mid=finish(reduced)
 // Every source rig has identity bind transforms. Bake its skin matrices
 // into a half-float vertex atlas once. No per-agent skeletons on the page.
 const mixer=new T.AnimationMixer(g.scene)
 const clips:[string,number][]=[['Idle',4],['Walk',16],['Run',12],['StandUp',2],['Interact',2]]
 const stride=2048*Math.ceil(n/2048),frames=clips.reduce((sum,c)=>sum+c[1],0)
 // Keep the 36-frame locomotion and transit atlas independent. The
 // spectator extension lives in adjacent storage for a single GPU upload.
 clips.push(['Cheer',6])
 const poses=new Uint16Array(8*stride*(frames+6))
 const soles=new Float32Array(6*(frames+6))
 const half=T.DataUtils.toHalfFloat
 const hands=p.skeleton.bones.filter(b=>b.name.startsWith('Wrist'))
 const head=p.skeleton.getBoneByName('Head')!,neck=p.skeleton.getBoneByName('Neck')!,chest=p.skeleton.getBoneByName('Chest')!
 const limbs=p.skeleton.bones.filter(b=>/^(Body|Foot|UpperLeg|LowerLeg|UpperArm)/.test(b.name))
 const jointsToRestore=[head,neck,chest,...limbs,...hands,...hands.map(wrist=>wrist.parent!)]
 const rest=jointsToRestore.map(()=>new T.Matrix4())
 const fingers=p.skeleton.bones.filter(b=>/^(Index|Middle|Ring|Pinky)[234]/.test(b.name))
 const original=fingers.map(()=>new T.Quaternion())
 let row=0
 for(const [clip,count] of clips){
  const seated=clip==='StandUp',pole=clip==='Interact'
  const spectator=clip==='Cheer'
  const action=mixer.clipAction(g.animations.find(c=>c.name===(spectator?'Idle':clip))!)
  action.play()
  for(let frame=0;frame<count;frame++){
   const t=seated||spectator?0:pole?.5:(frame/count+(clip==='Run'?11/24:0))%1
   action.time=action.getClip().duration*t
   mixer.update(0)
   for(let j=0;j<rest.length;j++){
    const b=jointsToRestore[j]
    rest[j].compose(b.position,b.quaternion,b.scale)
   }
   const [yaw,pitch,left,right]=seatedPose[name]
   if(seated||pole){
    const nod=frame===0?1:-1
    head.rotateY((seated?yaw:0)+nod*.14)
    neck.rotateX((seated?pitch*1.19:.025)+nod*.044)
    if(seated){
     chest.rotateX(nod*.024+pitch*.66)
     // Offset one heel and vary toe-out without narrowing the aisle.
     const retreat=.031+.04*Math.abs(yaw),turn=.062+.21*Math.abs(pitch)
     settleFoot(p.skeleton,'L',yaw*.031,yaw>0?-retreat:-.004,turn)
     settleFoot(p.skeleton,'R',yaw*.031,yaw<0?-retreat:-.004,-turn*.74)
     hand(p.skeleton,'L',new T.Vector3().fromArray(left),false,left[3])
     hand(p.skeleton,'R',new T.Vector3().fromArray(right),false,right[3])
    }else hand(p.skeleton,'R',new T.Vector3(-.198,1.354,.476),true)
   }else{
    const idle=clip==='Idle'||spectator
    if(clip==='Walk')walkingPose(p.skeleton,frame,support,yaw)
    if(idle){
     // Rest one foot slightly behind the other, keeping both soles down.
     // A slow transfer of weight and asymmetric arms break up the row of
     // matching neutral poses on platforms and at traffic lights.
     const transfer=Math.sin(t*2*Math.PI)*.012
     const weight=Math.sign(yaw)*.016+transfer
     p.skeleton.getBoneByName('Body')!.position.x+=weight
     settleFoot(p.skeleton,'L',-.014,yaw*.135,.09+.15*Math.abs(yaw))
     settleFoot(p.skeleton,'R',.014,-yaw*.135,-.11-.24*Math.abs(pitch))
     chest.rotateZ(weight*.65)
     chest.rotateY(yaw*.14)
     for(const wrist of hands){
      const side=wrist.name.endsWith('L')?1:-1
      const elbow=wrist.parent!
      const angle=(side*yaw>0?.24+Math.abs(yaw)*.62:.11)+transfer*side
      const bend=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-angle)
      bend.multiply(elbow.getWorldQuaternion(new T.Quaternion()))
      elbow.quaternion.copy(elbow.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(bend))
     }
     if(spectator){
      chest.rotateZ(yaw*(frame%3===1?.18:-.084))
      head.rotateX(.098)
      cheer(p.skeleton,frame,yaw)
     }
    }else if(clip==='Walk'){
     const turn=Math.sin(2*Math.PI*t)
     chest.rotateX(.052+pitch*.083)
     chest.rotateZ(turn*.026)
     head.rotateY(turn*.064)
    }
    head.rotateY(yaw*(idle?.69:.22)+(idle?.17*Math.sin(t*2*Math.PI):0))
    neck.rotateX(pitch*(idle?.46:.22))
   }
   // Relax the outstretched fingers. Restore local transforms immediately
   // after skinning, including joints with no keyframes of their own.
   for(const wrist of hands)wrist.scale.multiplyScalar(.805)
   for(let j=0;j<fingers.length;j++){
    const b=fingers[j]
    original[j].copy(b.quaternion)
    const grip=pole&&b.name.endsWith('R')
    b.rotateX(grip?(b.name.includes('2')?-.54:b.name.includes('3')?-.92:-.72):
     (b.name.startsWith('Index')?-.17:-.24)*(clip==='Run'?1.8:seated?.6:1))
   }
   g.scene.updateMatrixWorld(true)
   p.skeleton.update()
   for(let j=0;j<rest.length;j++){
    const b=jointsToRestore[j]
    rest[j].decompose(b.position,b.quaternion,b.scale)
   }
   for(let j=0;j<fingers.length;j++)fingers[j].quaternion.copy(original[j])
   const bone=p.skeleton.boneMatrices!
   let floor=Infinity,seat=Infinity
   for(let i=0;i<body;i++){
    const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2]
    const u=norm[3*i],v=norm[3*i+1],w=norm[3*i+2]
    let X=0,Y=0,Z=0,U=0,V=0,W=0
    for(let j=4*i;j<4*i+4;j++){
     const a=weights[j],k=joints[j]
     if(!a)continue
     X+=a*(bone[k]*x+bone[k+4]*y+bone[k+8]*z+bone[k+12])
     Y+=a*(bone[k+1]*x+bone[k+5]*y+bone[k+9]*z+bone[k+13])
     Z+=a*(bone[k+2]*x+bone[k+6]*y+bone[k+10]*z+bone[k+14])
     U+=a*(bone[k]*u+bone[k+4]*v+bone[k+8]*w)
     V+=a*(bone[k+1]*u+bone[k+5]*v+bone[k+9]*w)
     W+=a*(bone[k+2]*u+bone[k+6]*v+bone[k+10]*w)
    }
    if(seated){
     if(Z<-.15&&Y>.42&&Math.abs(X)<.18)seat=Math.min(seat,Y)
     Z+=.302
    }
    if(pole&&Y>1.25&&Y<1.45){
     const dx=X+.165,dz=Z-.59,d=Math.hypot(dx,dz)
     if(d<.017&&d>0){
      X=-.165+.017*dx/d;Z=.59+.017*dz/d
     }
    }
    const a=row+4*i,b=a+4*stride
    poses[a]=half(X);poses[a+1]=half(Y);poses[a+2]=half(Z)
    poses[b]=half(U);poses[b+1]=half(V);poses[b+2]=half(W)
    floor=Math.min(floor,Y)
   }
   for(let i=body;i<n;i++){
    const j=i-body,src=row+hem[j%hem.length]*4
    const a=row+4*i,b=a+4*stride
    poses.copyWithin(a,src,src+4)
    poses.copyWithin(b,src+4*stride,src+4*stride+4)
    if(!seated)continue
    const [forward,drop,roll]=drape[Math.floor(j/hem.length)]
    const edge=T.MathUtils.smoothstep(Math.abs(T.DataUtils.fromHalfFloat(poses[a])),.14,.212)
    poses[a+1]=half(T.DataUtils.fromHalfFloat(poses[a+1])-drop*(1-.83*edge))
    poses[a+2]=half(T.DataUtils.fromHalfFloat(poses[a+2])+forward*(1-.96*edge))
    poses[b+1]=half(Math.cos(roll));poses[b+2]=half(Math.sin(roll))
   }
   for(let i=row+1;i<row+4*n;i+=4){
    let y=T.DataUtils.fromHalfFloat(poses[i])-floor
    if(seated){
     const z=T.DataUtils.fromHalfFloat(poses[i+1])
     // Preserve shoe contact while settling the hips and draped fabric
     // onto the cushion. The front of the cushion ends at local Z +.21.
     y-=T.MathUtils.clamp(seat-floor-.45,-.01,.02)*T.MathUtils.smoothstep(y,.08,.45)
     if(z<.21&&y>.23)y=Math.max(.45,y)
    }
    poses[i]=half(y)
   }
   // Average just the lowest 15 mm, so the contact moves from heel to
   // toe as each foot rolls. Keep the height for fading a lifted foot.
   for(let side=0;side<2;side++){
    const at=row/(8*stride)*6+3*side
    let x=0,z=0,y=Infinity,count=0
    for(const i of feet[side])y=Math.min(y,T.DataUtils.fromHalfFloat(poses[row+4*i+1]))
    for(const i of feet[side]){
     const a=row+4*i
     if(T.DataUtils.fromHalfFloat(poses[a+1])>y+.015)continue
     x+=T.DataUtils.fromHalfFloat(poses[a]);z+=T.DataUtils.fromHalfFloat(poses[a+2])
     count++
    }
    soles[at]=x/count;soles[at+1]=y;soles[at+2]=z/count
   }
   row+=8*stride
  }
  action.stop()
 }
 return {position:xyz,normal:norm,near,mid,colour,uv,stride,frames,
  poses:poses.subarray(0,8*stride*frames),soles:soles.subarray(0,6*frames),
  cheers:poses.subarray(8*stride*frames),cheerSoles:soles.subarray(6*frames)}
}

if(typeof self!=='undefined'&&typeof document==='undefined'){
 self.onmessage=async({data:{bytes,name}})=>{
  try{
   const packet=await bake(bytes,name)
   self.postMessage({packet},{transfer:[...new Set(Object.values(packet).flatMap(v=>typeof v==='number'?[]:[v.buffer]))]})
  }catch(error){self.postMessage({error:String(error)})}
 }
}
