import * as T from 'three/webgpu'
import type {TileWorld} from './tiles'
import {Parts} from './fittings'

type Span={x:number,y:number,z:number,u:number,v:number,d:number,rise:number,lamp?:boolean}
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
 if(x< -171-r||x> -138+r||z> -48-r||z< -323-r)return false
 const cache=installed.get(w)
 if(!cache)return false
 for(let k=Math.floor((z-r)/8);k<=Math.floor((z+r)/8);k++){
  for(const s of cache.get(k)??[]){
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
 let built=false
 const group=new T.Group()
 group.name='Victoria Embankment';scene.add(group)
 return (p:T.Vector3)=>{
  group.visible=Math.hypot(p.x+155,p.z+180)<580
  if(!group.visible||built||!w.pavement(-1,-1)||!w.pavement(-1,-2))return
  built=true
  const cache=new Map<number,Span[]>()
  installed.set(w,cache)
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
