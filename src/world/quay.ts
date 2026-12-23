import * as T from 'three/webgpu'
import type {TileWorld} from './tiles'
import {Parts} from './fittings'

type Span={x:number,y:number,z:number,u:number,v:number,d:number,rise:number,lamp?:boolean,open?:boolean}
const installed=new WeakMap<TileWorld,Map<number,Span[]>>()

// A transverse section in the original cast iron and granite colours.
// The span is sheared to follow the measured paving, not a mean bank level.
function rail(){
 const p=new Parts(true)
 const iron=0x243036,metal=0x415050,gilt=0xb99655
 p.box(0,-.113,0,2.495,.489,.47,0xb7ae9c,3)
 p.box(0,.152,0,2.49,.052,.494,0xd4cbbd,3,.973)
 p.box(0,-.423,.116,2.498,.193,.273,0x70675c,3)
 p.box(0,-.48,.239,2.493,.055,.076,0x998872,3)
 for(const y of [.342,.986,1.152]){
  p.rod([-1.25,y,0],[1.25,y,0],y>1?.051:.028,iron,0,8)
 }
 for(let i=-6;i<=6;i++){
  const x=i*2.5/13
  p.box(x,.662,0,.022,.636,.032,metal)
  p.box(x,.422,0,.045,.068,.046,iron)
 }
 p.turn(-1.247,0,[[.169,.137],[.26,.137],[.297,.102],[.34,.087],[.38,.087],[.41,.063],
  [.943,.062],[.978,.085],[1.084,.085],[1.118,.104],[1.187,.104],[1.225,.058],[1.275,0]],10,iron)
 for(const y of [.298,1.1])p.turn(-1.247,0,[[y,.088],[y+.023,.088]],10,gilt,1)
 p.turn(0,0,[[-.058,0],[-.058,.139],[-.043,.169],[.043,.169],[.058,.139],[.058,0]],14,iron,0,.681)
 for(const z of [-.059,.059]){
  p.turn(0,0,[[z,z>0?.116:.096],[z,z>0?.096:.116]],16,gilt,1,.681)
  for(const sign of [-1,1])p.rod([0,.751,z],[sign*.072,.679,z],.013,gilt,1)
  p.rod([0,.744,z],[0,.586,z],.013,gilt,1)
 }
 return p.geometry()
}
function globe(){
 const p=new Parts(true),green=0x253735,brass=0xb49452
 p.turn(0,-.17,[[.08,.252],[.27,.252],[.306,.201],[.42,.179],[.895,.16],[1.12,.174],
  [1.32,.192],[1.385,.148],[1.47,.102],[2.86,.081],[2.963,.124],[3.031,.098],[3.09,.215],[3.17,.221]],14,green)
 for(const y of [.294,1.36,3.11])p.turn(0,-.17,[[y,.209],[y+.027,.209]],14,brass,1)
 for(const side of [-1,1]){
  for(let k=0;k<10;k++){
   const x=(t:number)=>side*(.117+.171*Math.sin(t))
   const y=(t:number)=>2.53-.374*Math.cos(t)
   const a=k*Math.PI*.1,b=a+Math.PI*.1
   p.rod([x(a),y(a),-.17],[x(b),y(b),-.17],.032,green)
  }
 }
 p.turn(0,-.17,[[3.14,.178],[3.21,.285],[3.41,.36],[3.56,.355],[3.738,.247],[3.823,.09]],16,0xffecd5,12)
 p.turn(0,-.17,[[3.795,.174],[3.84,.165],[3.909,.045],[4.023,0]],12,green)
 return p.geometry()
}

// Follow the long west-bank edges of the mapped Victoria Embankment. Keep
// the stone stairs and the working Westminster Pier gate open.
export function* spans(w:TileWorld):Generator<Span>{
 for(const poly of w.places.river)for(let j=0;j<poly.length;j++){
  const [x,z]=poly[j],[a,b]=poly[(j+1)%poly.length]
  if(x< -170||x> -139||z> -51||z< -319||b> -51||b< -321)continue
  const length=Math.hypot(x-a,z-b)
  if(length<23||Math.abs(x-a)>length*.25)continue
  const n=Math.round(length/2.5),d=length/n
  const u=(a-x)/length,v=(b-z)/length
  for(let i=0;i<n;i++){
   const cx=x+(i+.5)*d*u+.218*v,cz=z+(i+.5)*d*v-.218*u
   if(Math.abs(cz+131.6)<d*.5+1.45)continue
   const left=w.contact(cx-d*.5*u,cz-d*.5*v)
   const right=w.contact(cx+d*.5*u,cz+d*.5*v)
   if(!left||!right||Math.abs(right.y-left.y)>.46)continue
   yield {x:cx,z:cz,y:(left.y+right.y)/2,u,v,d,rise:right.y-left.y}
  }
 }
}
export function guardAt(w:TileWorld,x:number,y:number,z:number,r:number,h:number){
 if(x< -348-r||x>3530+r||z>315+r||z< -1256-r)return false
 const cache=installed.get(w)
 if(!cache)return false
 for(let k=Math.floor((z-r)/8);k<=Math.floor((z+r)/8);k++){
  for(const s of cache.get(k)??[]){
   if(s.open)continue
   const dx=x-s.x,dz=z-s.z,t=dx*s.u+dz*s.v
   if(Math.abs(t)>s.d*.5+r)continue
   if(s.lamp&&y<s.y+4.04&&y+h>s.y&&Math.hypot(dx-.17*s.v,dz+.17*s.u)<r+(y>s.y+2.97?.37:.224))return true
   const base=s.y+s.rise*t/s.d
   if(y>base+1.212||y+h<base-.45)continue
   if(Math.abs(dx*s.v-dz*s.u)<r+(y-base<.192?.244:.1))return true
  }
 }
 return false
}
export function quay(scene:T.Scene,w:TileWorld,material:T.Material){
 const cache=new Map<number,Span[]>()
 installed.set(w,cache)
 const banks=waterfront(scene,w,material,cache)
 let built=false
 const group=new T.Group()
 group.name='Victoria Embankment';scene.add(group)
 return (p:T.Vector3)=>{
  if(w.expanded)banks(p)
  group.visible=Math.hypot(p.x+155,p.z+180)<580
  if(!group.visible||built||!w.pavement(-1,-1)||!w.pavement(-1,-2))return
  built=true
  const parts=Array.from(spans(w))
  if(!parts.length)return
  const spansMesh=new T.InstancedMesh(rail(),material,parts.length)
  const lamps=new T.InstancedMesh(globe(),material,parts.length)
  lamps.count=0
  const m=new T.Matrix4()
  parts.forEach((s,i)=>{
   const {x,y,z,u,v,d,rise}=s
   m.set(u*d/2.5,0,-v,x,rise/2.5,1,0,y,v*d/2.5,0,u,z,0,0,0,1)
   spansMesh.setMatrixAt(i,m)
   if(i%9===5){
    s.lamp=true
    m.makeRotationY(-Math.atan2(v,u)).setPosition(x,y,z)
    lamps.setMatrixAt(lamps.count++,m)
   }
   for(let j=Math.floor((z-2)/8);j<=Math.floor((z+2)/8);j++){
    if(!cache.has(j))cache.set(j,[])
    cache.get(j)!.push(s)
   }
  })
  for(const mesh of [spansMesh,lamps]){
   mesh.castShadow=mesh.receiveShadow=true
   group.add(mesh)
  }
 }
}

// Gangways are fitted against the loaded pavement. Their gates may be
// registered either before or after the first visible section of the quay.
type Gate=[number,number,number?,number?]
const openings=new WeakMap<TileWorld,Gate[]>()
// Landward end and unit direction of each fixed gangway in waterfront.py.
// The river edge crosses these up to 2.2 m from the start of the deck.
const walks:Gate[]=[
 [-128.38,-432.94,.986728,.162382],[-130.95,-413.31,.986682,.162663],
 [595.31,-1135.52,.141844,.989889],[2760.77,-653.98,.259006,-.965876]
]

// Trim the ironwork and its collision to the sides of the ramp. A ferry
// landing is normal to the shore and 2.7 m wide. A ship walk is 1.78 m.
export function fitRail(base:Span,gates:Gate[]){
 const {u,v,x,z,d,rise}=base
 let lo=-d*.5,hi=d*.5
 for(const gate of gates){
  const [a,b,c=-v,s=u]=gate
  if(Math.abs(a-x)>5||Math.abs(b-z)>5)continue
  const angle=c*v-s*u
  if(Math.abs(angle)<.52||Math.abs((a-x)*c+(b-z)*s)>3.6)continue
  const offset=((b-z)*c-(a-x)*s)/angle
  const radius=(gate.length===2?1.394:.927)/Math.abs(angle)
  if(offset+radius<=lo||offset-radius>=hi)continue
  if(offset<(lo+hi)*.5)lo=offset+radius
  else hi=offset-radius
 }
 if(hi-lo<.22)return {...base,open:true}
 if(hi-lo===d)return base
 const delta=(lo+hi)*.5
 return {...base,x:x+u*delta,z:z+v*delta,y:base.y+rise*delta/d,d:hi-lo,rise:rise*(hi-lo)/d,lamp:false}
}
export function pierGate(w:TileWorld,x:number,z:number){
 let gates=openings.get(w)
 if(!gates){gates=[...walks];openings.set(w,gates)}
 if(!gates.some(([a,b])=>Math.hypot(a-x,b-z)<.1))gates.push([x,z])
}

function waterside(){
 const parts=new Parts(true)
 const dark=0x263334,iron=0x3e4849
 parts.box(0,-.28,0,2.51,.79,.467,0xa09886,3)
 parts.box(0,.141,0,2.51,.119,.532,0xd6cbb6,3)
 parts.box(0,-.623,.144,2.51,.124,.217,0x675d50,3)
 for(const y of [.275,.937,1.092])parts.box(0,y,0,2.51,.053,y>1?.086:.042,dark)
 for(let i=-6;i<=6;i++)parts.box(i*2.5/13,.616,0,.034,.638,.034,iron)
 parts.box(-1.248,.688,0,.121,1.028,.121,dark)
 for(const y of [.316,1.03])parts.box(-1.248,y,0,.15,.058,.15,0xa98740,1)
 return parts.geometry()
}

type Plan=Omit<Span,'y'|'rise'> & {id:number}
function runs(w:TileWorld){
 const out:Plan[]=[]
 let id=0
 for(const ring of w.places.river)for(let j=0;j<ring.length;j++){
  const [a,b]=ring[j],[e,f]=ring[(j+1)%ring.length]
  const length=Math.hypot(a-e,b-f)
  if(length<4||Math.min(a,e)>3525||Math.max(a,e)< -356||Math.min(b,f)>322)continue
  if(a>=-170&&a<=-139&&b<=-51&&b>=-319&&f<=-51&&f>=-321&&length>=23&&Math.abs(a-e)<=length*.25)continue
  const u=(e-a)/length,v=(f-b)/length,n=Math.round(length/2.5),d=length/n
  for(let k=0;k<n;k++){
   const x=a+(k+.5)*d*u+.214*v,z=b+(k+.5)*d*v-.214*u
   if(x>3525||z>310||z< -1250||x< -340)continue
   // Leave the stone landings of the bespoke crossings and wheel clear.
   if(z> -27&&z<5&&x<221||Math.abs(x-110)<24&&Math.abs(z+293)<46||
      Math.abs((x-3173)*.9316+(z+615)*.3636)<14&&x>2870)continue
   out.push({id:++id,x,z,u,v,d})
  }
 }
 return out
}

function waterfront(scene:T.Scene,w:TileWorld,material:T.Material,cache:Map<number,Span[]>){
 const pending=runs(w),built:Span[]=[],bases:Span[]=[]
 const pos=new T.Vector3(Infinity,0,0),m=new T.Matrix4()
 let version=-1,gates=-1,started=false
 let near:T.InstancedMesh,far:T.InstancedMesh,lights:T.InstancedMesh
 const insert=(s:Span)=>{
  for(let i=Math.floor((s.z-2)/8);i<=Math.floor((s.z+2)/8);i++){
   const list=cache.get(i)
   if(list)list.push(s)
   else cache.set(i,[s])
  }
 }
 function build(p:T.Vector3){
  let budget=64
  for(let i=pending.length-1;i>=0&&budget>0;i--){
   const plan=pending[i],{x,z,u,v,d,id}=plan
   if(Math.abs(p.x-x)>380||Math.abs(p.z-z)>380||!w.readyAt(plan)||!w.pavement(Math.floor(x/250),Math.floor(z/250)))continue
   budget--
   const s=w.surface(x,z)
   const a=w.contact(x-u*d*.48,z-v*d*.48,s.y),b=w.contact(x+u*d*.48,z+v*d*.48,s.y)
   if(!a||!b){
    if(!w.pavement(Math.floor((x-u*d*.48)/250),Math.floor((z-v*d*.48)/250))||
       !w.pavement(Math.floor((x+u*d*.48)/250),Math.floor((z+v*d*.48)/250)))continue
   }
   pending[i]=pending[pending.length-1];pending.pop()
   if(!a||!b||Math.abs(a.y-b.y)>.51||a.y>w.index.water+8.3||a.y<w.index.water+.38)continue
   if(w.wet(x,z)||!w.wet(x-v*.56,z+u*.56)||w.solid(x,z,.323))continue
   if(s.kind===1||s.kind===3&&!walks.some(([a,b])=>Math.hypot(x-a,z-b)<4))continue
   const piece={...plan,y:(a.y+b.y)*.5,rise:b.y-a.y,lamp:id%11===2}
   bases.push(piece)
   const fitted={...fitRail(piece,openings.get(w)??walks)}
   built.push(fitted);insert(fitted)
  }
  return budget===0
 }
 let again=false
 return (p:T.Vector3)=>{
  const holes=openings.get(w)??walks
  if(!again&&version===w.terrainVersion&&gates===holes.length&&p.distanceToSquared(pos)<18**2)return
  if(gates!==holes.length)for(let i=0;i<built.length;i++)Object.assign(built[i],fitRail(bases[i],holes))
  version=w.terrainVersion;pos.copy(p);gates=holes.length
  again=build(p)
  if(!built.length)return
  if(!started){
   const allocate=(g:T.BufferGeometry)=>{
    const mesh=new T.InstancedMesh(g,material,built.length+pending.length)
    mesh.name='Thames Path';mesh.frustumCulled=false;mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh);return mesh
   }
   near=allocate(rail());far=allocate(waterside());lights=allocate(globe())
   near.castShadow=lights.castShadow=true
   started=true
  }
  near.count=far.count=lights.count=0
  for(const s of built){
   const {x,y,z,u,v,d,rise}=s
   if(Math.abs(x-p.x)>440||Math.abs(z-p.z)>440)continue
   if(s.open)continue
   const distance=(x-p.x)**2+(z-p.z)**2
   if(distance>435**2)continue
   const mesh=distance<103**2?near:far
   m.set(u*d/2.5,0,-v,x,rise/2.5,1,0,y,v*d/2.5,0,u,z,0,0,0,1)
   mesh.setMatrixAt(mesh.count++,m)
   if(s.lamp){
    m.makeRotationY(-Math.atan2(v,u)).setPosition(x,y,z)
    lights.setMatrixAt(lights.count++,m)
   }
  }
  for(const mesh of [near,far,lights]){
   mesh.visible=!!mesh.count
   if(!mesh.visible)continue
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
}
