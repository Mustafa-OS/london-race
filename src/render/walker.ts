import * as T from 'three/webgpu'
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {damp,lerp,smoothstep,clamp}=T.MathUtils
// The hoodie rig stands 1.863 m from sole to crown, looking along +Z.
const scale=1.75/1.863

// A millimetre per texel on the front of the hoodie rig's head. Paint the
// features on the skin so they follow the jaw and can't float off in profile.
const atlasWidth=384
function portrait(pixels:Uint8Array){
 const skin=new T.Color(0xc7865f)
 for(let i=128;i<pixels.length/4;i++){
  if(i%atlasWidth<128)continue
  pixels[4*i]=Math.round(skin.r*255)
  pixels[4*i+1]=Math.round(skin.g*255)
  pixels[4*i+2]=Math.round(skin.b*255)
 }
 // Elliptical brush with a curved centre line for tapered brows and lips.
 function stroke(cx:number,cy:number,rx:number,ry:number,hex:number,alpha=1,bend=0,tilt=0,soft=false){
  const c=new T.Color(hex)
  for(let x=Math.ceil(cx-rx);x<=cx+rx;x++){
   const u=(x-cx)/rx,mid=cy+bend*u*u+tilt*u
   for(let y=Math.ceil(mid-ry);y<=mid+ry;y++){
    const r=u*u+((y-mid)/ry)**2
    if(r>=1)continue
    const a=alpha*(soft?(1-r)**2:Math.min(1,ry*(1-r)))
    const i=(y*atlasWidth+x+256)*4
    pixels[i]=Math.round(lerp(pixels[i],255*c.r,a))
    pixels[i+1]=Math.round(lerp(pixels[i+1],255*c.g,a))
    pixels[i+2]=Math.round(lerp(pixels[i+2],255*c.b,a))
   }
  }
 }
 stroke(0,42,61,31,0x5e3a31,.28,8,0,true)
 stroke(0,202,94,40,0x663122,.47,-34,0,true)
 for(const side of [-1,1]){
  const x=side*37
  stroke(side*46,111,30,24,0xe76e52,.40,0,0,true)
  stroke(side*96,132,11,23,0xea9272,.84,-2,9*side,true)
  stroke(side*96,136,8,14,0x893e30,.86,-4,8*side)
  stroke(side*95,131,5,13,0xd68c63,.98,-5,7*side)
  stroke(side*95,130,3,7,0x9a4337,.8,0,4*side)
  stroke(x,149,31,22,0x633525,.52,-4,0,true)
  stroke(x,134,22,10,0xb56847,.7,6,0,true)
  stroke(x,139,17,7.9,0x774231,1,-2,side)
  stroke(x,139,16,6.8,0xf5ebda,1,-2,side)
  stroke(x,139,7.3,7.2,0x3d2923)
  stroke(x,139,6.2,6.1,0x88613b)
  stroke(x,140,4.6,5.2,0x1e171b)
  stroke(x,145.5,17.8,2.1,0x3e251e,1,-7.3,side)
  stroke(x-2,142,1.8,1.8,0xfff7dc)
  stroke(side*39,158,23,4.4,0x462b20,1,-5.2,-side*1.3)
  stroke(side*9,97,3.7,1.9,0x733927,.68,0,side*.8)
 }
 stroke(0,95,17,6,0x703620,.39,1,0,true)
 stroke(0,72,24,4,0xae543e,.75,2)
 stroke(0,66,20,4,0xdd8361,.86,5)
 stroke(0,69,26,2.4,0x612e29,1,5,1)
 stroke(0,58,18,4,0x79352b,.42,1,0,true)
}

// Bind-space cloth shading and rubber tread. The imported rig only has
// vertex colours. Keep the weave and creases fixed to the moving sleeves.
function fabric(){
 const texels=new Uint8Array(atlasWidth*256*4).fill(255)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  let value=1
  if(x<60){
   const u=(x-30)/25,v=(y-4)/120
   const stripe=(12*v+.32*Math.abs(u))%1
   const width=.59+.17*smoothstep(v,.43,.62)
   if(Math.abs(u)<width&&v>.038&&v<.93){
    const arch=v>.28&&v<.46
    value=arch?.57:stripe<.2||Math.abs(u)<.071?.28:.105
   }
  }else if(x>64){
   const arm=(x-66)/60,angle=(y-64)*Math.PI/62
   const fold=arm*46+1.28*Math.sin(angle+arm*14)
   const bunch=Math.exp(-((arm-.56)**2)/.013)+.86*smoothstep(arm,.78,.91)
   value=.93+.04*Math.sin(2.4*x)*Math.cos(2.4*y)
         -bunch*(.12+.19*Math.cos(fold)+.09*Math.cos(2*fold))
  }
  const offset=(y*atlasWidth+x)*4
  texels[offset]=texels[offset+1]=texels[offset+2]=Math.min(255,Math.round(255*value))
  const hair=offset+128*atlasWidth*4
  const curl=x+.075*y+1.8*Math.sin(.047*y+.34*x)
  texels[hair]=texels[hair+1]=texels[hair+2]=187+30*Math.sin(curl*1.34)+18*Math.sin(curl*2.6)
 }
 portrait(texels)
 const map=new T.DataTexture(texels,atlasWidth,256)
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

// Use on a fresh hoodie.glb instance before posing the walker or cyclist.
export function runningKit(person:T.SkinnedMesh){
 const {position,color,normal}=person.geometry.attributes
 const uv=new T.BufferAttribute(new Float32Array(2*position.count),2)
 const at=(i:number,u:number,v:number)=>uv.setXY(i,u/atlasWidth,v/256)
 const dye=new T.Color()
 const n=new T.Vector3(),forward=new T.Vector3(0,0,1)
 const replaced=new Uint8Array(position.count)
 // Re-dye the existing panels in bind space, keeping the cuffs and trainer soles separate.
 for(let i=0;i<position.count;i++){
  const signed=position.getX(i),x=Math.abs(signed),y=position.getY(i),z=position.getZ(i)
  at(i,62,1)
  switch(dye.fromBufferAttribute(color,i).getHex()){
   case 0x47385c:
    dye.setHex(y<.15?0xd06035:y<1.05||x>.54?0x173d48:0x2b6873)
    if(x>.15&&y>1.34)at(i,66+(x-.15)*128,64+Math.atan2(z-.064,y-1.457)*19)
    if(z<0&&x<.145&&y>1)dye.multiplyScalar(.8)
    if(y<.15&&z<.035)dye.setHex(0x854133)
    break
   case 0x492e16:
    at(i,64+signed*400+75*(z-.04),192+(y-1.75)*390+68*z)
    dye.setHex(0x5e3825).multiplyScalar(.48+.89*smoothstep(y,1.64,1.83)+.20*Math.sin(140*x+88*z+55*y))
    position.setX(i,signed+.009*smoothstep(y,1.74,1.86))
    break
   case 0x3d352a: // The source uses separate cuboids for eyes and eyebrows.
   case 0x32261c: replaced[i]=1;continue
   case 0x324047: dye.setHex(y<.65?0x394253:0x202b3c); break
   case 0xb4b4b4:
    dye.setHex(y<.025?0xdbd9c9:0xd0c9b8)
    if(y<.025)at(i,clamp(30+(x-.121)*384,1,59),4+z*416)
    break
   case 0xc7865f:
    if(y<.68)dye.setHex(y<.165?0x4c5361:0x303542)
    else if(y>1.5&&x<.12){
     dye.setHex(0xffffff)
     const front=z>.1||(x>.066&&z>.07&&normal.getZ(i)>.8)
     at(i,256+1000*signed,front?clamp((y-1.55)*1000,4,252):5)
     // Round the blocky nose tip and blend the bridge into the forehead.
     if(x<.012&&z>.15&&y>1.64&&y<1.702){
      n.fromBufferAttribute(normal,i).lerp(forward,y>1.69?.76:.36).normalize()
      normal.setXYZ(i,n.x,n.y,n.z)
      if(z>.17)position.setXYZ(i,signed, y+.003,z-x*.46)
     }
     if(x>.094&&z>.06&&z<.085)position.setZ(i,z-(x-.094)*.47)
    }
    else continue
    break
   default: continue
  }
  color.setXYZ(i,dye.r,dye.g,dye.b)
 }
 const index=person.geometry.index!
 person.geometry.setIndex(new T.BufferAttribute(index.array.filter(i=>!replaced[i]),1))
 person.geometry.setAttribute('uv',uv)
 const material=person.material as T.MeshStandardMaterial
 material.map=fabric()
 person.receiveShadow=true
 // The playable rig is near the camera. Avoid calculating skinned bounds on first use.
 person.frustumCulled=false
}

// A small waxed-canvas pack. All dimensions are relative to the chest joint.
// Join the flap, pocket, webbing, clips and reflective tape into one draw.
export function daypack(){
 const panels:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,hex:number){
  const c=new T.Color(hex),n=g.attributes.position.count
  const color=new T.BufferAttribute(new Float32Array(3*n),3)
  for(let i=0;i<n;i++)color.setXYZ(i,c.r,c.g,c.b)
  panels.push(g.setAttribute('color',color))
 }
 function panel(x:number,y:number,z:number,w:number,h:number,d:number,r:number,hex:number){
  const g=r>0?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d).toNonIndexed()
  add(g.translate(x,y,z),hex)
 }
 const web=0x242732
 panel(0,-.139,-.151,.298,.377,.158,.055,0xbc6330)
 panel(0,-.296,-.151,.297,.072,.158,.032,0x593f38)
 panel(0,-.004,-.173,.307,.127,.148,.037,0xe88b41)
 panel(0,-.042,-.244,.241,.005,.004,0,0x964120)
 panel(0,-.208,-.229,.243,.136,.057,.026,0xb4572a)
 panel(0,-.164,-.257,.191,.008,.005,0,web)
 panel(.077,-.181,-.262,.009,.037,.007,0,0xc7bca6)
 panel(0,-.241,-.257,.159,.011,.005,0,0xe5dfc7)
 const loop=new T.TorusGeometry(.048,.007,6,20,Math.PI).scale(1,.72,1).translate(0,.052,-.172)
 add(loop.toNonIndexed(),web)
 for(const side of [-1,1]){
  // The eyelets and cords share the chest joint and draw with the pack.
  const end=side<0?-.027:-.009
  const eyelet=new T.TorusGeometry(.0065,.002,4,12).translate(.04*side,.138,.086)
  add(eyelet.toNonIndexed(),0xaca08b)
  const cord=new T.CatmullRomCurve3([
   [.04,.138,.085],[.042,.124,.10],[.034,.056,.126],[.036,end,.149]
  ].map(([x,y,z])=>new T.Vector3(x*side,y,z)))
  add(new T.TubeGeometry(cord,10,.0037,6).toNonIndexed(),0xc1bca7)
  const tip=new T.CylinderGeometry(.0045,.0045,.021,6).rotateX(-.27).translate(.036*side,end-.009,.151)
  add(tip.toNonIndexed(),0x33414a)
  const x=side*.083
  panel(x,-.037,-.247,.023,.123,.011,0,web)
  const tab=new T.TorusGeometry(.037,.0055,8,8,Math.PI/2)
  tab.rotateY(Math.PI/2).scale(2.35,1,1).translate(x,.022,-.210)
  add(tab.toNonIndexed(),web)
  panel(x,.059,-.165,.023,.011,.093,0,web)
  panel(x,-.096,-.235,.023,.069,.018,0,web)
  panel(x,-.081,-.254,.034,.039,.014,0,0x38363a)
  panel(x,-.081,-.261,.024,.009,.004,0,0xc1b8a8)
  panel(side*.103,-.026,.123,.029,.009,.006,0,0xdedac4)
  panel(side*.103,-.083,.121,.048,.026,.01,0,0x343842)
  panel(side*.146,-.248,-.135,.012,.038,.051,0,0x523f3a)
  // Flatten the cord into broad padded straps across the shoulders, then
  // sweep them beneath the arms and anchor in the lower side seams.
  const path=new T.CatmullRomCurve3([
   [0,-.155],[.108,-.094],[.166,-.045],[.166,.045],[.099,.099],
   [-.035,.114],[-.136,.111],[-.213,.064],[-.255,-.13]
  ].map(([y,z])=>new T.Vector3(0,y,z)))
  const strap=new T.TubeGeometry(path,34,.009,8).scale(2.5,1,1).toNonIndexed()
  const pos=strap.attributes.position
  for(let i=0;i<pos.count;i++){
   const underarm=smoothstep(-pos.getY(i),.058,.2)
   pos.setX(i,side*(.103+.044*underarm)+pos.getX(i)*(1-.6*underarm))
  }
  add(strap,web)
 }
 const bag=new T.Mesh(mergeGeometries(panels),new T.MeshStandardMaterial({vertexColors:true,roughness:.81}))
 bag.name='Daypack'
 bag.receiveShadow=true
 return bag
}

function contact(){
 const g=new T.PlaneGeometry(1.02,1.36,18,24)
 const p=g.attributes.position,c=new T.BufferAttribute(new Float32Array(4*p.count),4)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getY(i)
  const shade=Math.exp(-19*x*x-11*z*z)*(1-smoothstep(x*x+z*z,.07,.25))
  c.setXYZW(i,1,1,1,shade*.48)
 }
 g.setAttribute('color',c)
 const shadow=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,color:0x0e0e19,transparent:true,depthWrite:false}))
 shadow.name='Contact'
 shadow.rotation.x=-Math.PI/2
 shadow.position.y=.013
 return shadow
}

// Do not parse the rig, paint its kit and tessellate the pack in one long
// task when the player presses Play. Bound the wait on a busy street.
function nextSlice(){
 return new Promise<void>(resolve=>{
  if(typeof requestIdleCallback==='function')requestIdleCallback(()=>resolve(),{timeout:50})
  else setTimeout(resolve,0)
 })
}

function animate({scene:body,animations}:GLTF,root:T.Group){
 body.getObjectByName('Chest')!.add(daypack())
 body.scale.setScalar(scale)
 body.rotation.y=Math.PI
 body.position.set(0,.004,.056)
 const shadow=contact()
 root.add(body,shadow)
 const mixer=new T.AnimationMixer(body)
 const action=(name:string)=>mixer.clipAction(T.AnimationClip.findByName(animations,name)!).play()
 const idle=action('Idle'),walk=action('Walk'),run=action('Run'),jump=action('Jump')
 let phase=0,pace=0,air=0,bank=0
 return (dt:number,speed:number,grounded:boolean,vertical:number,turn:number,enter:boolean)=>{
  if(enter){pace=0;air=0;bank=0;phase=0}
  pace=damp(pace,Math.abs(speed),22,dt)
  const move=smoothstep(pace,.05,1.06),sprint=smoothstep(pace,1.9,3.5)
  air=damp(air,grounded?0:1,grounded?21:29,dt)
  // One cycle covers two footfalls. The run's left strike is at frame 11
  // of 24, vs frame 0 of 40 for walking. Keep them aligned as pace changes.
  const cadence=lerp(Math.min(1.22,pace/1.72),Math.min(1.94,1.02+.126*pace),sprint)
  phase=(phase+dt*cadence*(1-air))%1
  const push=smoothstep(pace,3,6.5)*.043
  const contactBias=push*(Math.sin(4*Math.PI*phase-Math.PI/3)+Math.sin(Math.PI/3))
  idle.time=(idle.time+dt)%idle.getClip().duration
  walk.time=phase*walk.getClip().duration
  // The right shoe hangs almost still in the source's first frame after
  // contact. Advance the whole pose half a frame around that instant.
  const rightStrike=(phase+contactBias)*24-13
  const correction=.53*Math.exp(-((rightStrike-1.2)**2)/1.6)
  run.time=((rightStrike+correction+24)%24)/24*run.getClip().duration
  // The jump clip contains a tuck but no root flight. Physics supplies
  // the trajectory, including early landings on raised surfaces.
  if(!grounded)jump.time=clamp(.5-vertical*.081,.08,.93)
  else jump.time=Math.min(.999,jump.time+dt*2.5)
  idle.weight=(1-air)*(1-move)
  walk.weight=(1-air)*move*(1-sprint)
  run.weight=(1-air)*move*sprint
  jump.weight=air
  mixer.update(0)
  bank=damp(bank,clamp(-turn*pace*.065,-.09,.09)*(1-air),10,dt)
  body.rotation.z=bank
  shadow.visible=grounded
 }
}

export function walker(scene:T.Scene){
 const root=new T.Group()
 root.name='Walker'
 root.visible=false
 scene.add(root)
 let pose:ReturnType<typeof animate>|undefined,loading:Promise<void>|undefined
 function ready(){
  return loading??=new GLTFLoader().loadAsync('/materials/people/hoodie.glb').then(async g=>{
   await nextSlice()
   runningKit(g.scene.getObjectByName('Person') as T.SkinnedMesh)
   await nextSlice()
   pose=animate(g,root)
  }).catch(error=>{
   loading=undefined
   throw error
  })
 }
 function update(dt:number,feet:T.Vector3,yaw:number,speed:number,grounded:boolean,vertical:number,visible:boolean){
  const enter=!root.visible
  root.visible=visible
  if(!visible)return
  root.position.copy(feet)
  const delta=yaw-root.rotation.y
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
  root.rotation.y=enter?yaw:root.rotation.y+turn*(1-Math.exp(-26*dt))
  if(!pose){
   if(enter&&!loading)void ready().catch(error=>console.warn('Walking model unavailable',error))
   return
  }
  pose(dt,speed,grounded,vertical,enter?0:turn,enter)
 }
 return {root,ready,update}
}
