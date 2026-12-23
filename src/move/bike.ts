import * as T from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {cyclist,fit} from '../render/cyclist'
import type {Car} from './car'
type P=[number,number,number]
export function part(g:T.Object3D,a:P,b:P,r:number,color:number){
 const v=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(v)
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),12),new T.MeshStandardMaterial({color}))
 mesh.position.copy(v.lerp(end,.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(mesh)
 return mesh
}
const tau=Math.PI*2,axle=.586,radius=.344,tyre=.030
const jade=0x0eaa9a,deep=0x054a51,ink=0x19212b,rubber=0x25252a,slate=0x465564
const silver=0xb3bcc5,light=0xe4e5d8,gold=0xffac33
const up=new T.Vector3(0,1,0)

// Batch by moving assembly. All colour is baked into the vertices so a
// parked bike can also be flattened into one instanced street mesh.
class Parts{
 private p:number[]=[]
 private n:number[]=[]
 private c:number[]=[]
 private indices:number[]=[]
 readonly detail:boolean
 constructor(detail:boolean){this.detail=detail}
 add(g:T.BufferGeometry,hex:number){
  const {position,normal}=g.attributes,at=this.p.length/3,col=new T.Color(hex)
  for(let i=0;i<position.count;i++){
   this.p.push(position.getX(i),position.getY(i),position.getZ(i))
   this.n.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   this.c.push(col.r,col.g,col.b)
  }
  if(g.index)for(let i=0;i<g.index.count;i++)this.indices.push(at+g.index.getX(i))
  else for(let i=0;i<position.count;i++)this.indices.push(at+i)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,hex:number,round=0){
  const g=this.detail&&round?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d)
  this.add(g.translate(x,y,z),hex)
 }
 rod(a:P,b:P,r:number,hex:number,segments=10,open=false){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start)
  const g=new T.CylinderGeometry(r,r,v.length(),this.detail?segments:Math.min(5,segments),1,open)
  const mid=start.lerp(end,.5)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  this.add(g.translate(mid.x,mid.y,mid.z),hex)
 }
 tube(points:P[],r:number,hex:number,sections=12,sides=8){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  this.add(new T.TubeGeometry(path,this.detail?sections:points.length,r,this.detail?sides:4),hex)
 }
 ring(x:number,y:number,z:number,R:number,r:number,hex:number,radial=6,segments=48){
  const g=new T.TorusGeometry(R,r,this.detail?radial:Math.min(6,radial),this.detail?segments:20)
  this.add(g.rotateY(Math.PI/2).translate(x,y,z),hex)
 }
 mesh(name:string,metalness=.32,roughness=.32,paint=false){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  geo.setIndex(this.indices)
  const options={vertexColors:true,roughness,metalness}
  const m=paint&&this.detail?new T.MeshPhysicalMaterial({...options,clearcoat:.77,clearcoatRoughness:.18})
                            :new T.MeshStandardMaterial(options)
  const mesh=new T.Mesh(geo,m)
  mesh.name=name
  mesh.receiveShadow=true
  return mesh
 }
}

function wheel(front:boolean,detail:boolean){
 const axleGroup=new T.Group(),metal=new Parts(detail),tread=new Parts(detail)
 axleGroup.name=front?'Front wheel':'Rear wheel'
 axleGroup.position.set(0,radius,front?-axle:axle)
 tread.ring(0,0,0,radius-tyre,tyre,rubber,12,64)
 metal.ring(0,0,0,.289,.0125,silver,6,64)
 metal.rod([-.061,0,0],[.061,0,0],front?.037:.059,slate,20)
 const count=detail?32:12
 for(let i=0;i<count;i++){
  const a=i*tau/count,side=i%2?-1:1,hub=a+(i%4<2?.58:-.58)
  metal.rod([side*.032,.024*Math.sin(hub),.024*Math.cos(hub)],
            [0,.286*Math.sin(a),.286*Math.cos(a)],detail?.00145:.0028,silver,4,true)
 }
 for(const side of [-1,1]){
  metal.box(0,0,side*.214,.018,.072,.021,gold,.005)
  if(!detail)continue
  metal.ring(side*.029,0,0,.311,.003,light,4,64)
  metal.ring(side*.012,0,0,.286,.0035,ink,4,64)
  metal.rod([side*.041,0,0],[side*.048,0,0],.051,silver,20)
  metal.rod([side*.048,0,0],[side*.055,0,0],.045,ink,20)
  metal.rod([side*.056,0,0],[side*.074,0,0],.011,silver,6)
 }
 if(detail){
  // Stamped rotor and six mounting arms on the non-drive side.
  metal.ring(-.052,0,0,.077,.006,silver,5,40)
  for(let i=0;i<6;i++){
   const a=i*tau/6
   metal.rod([-.052,.033*Math.cos(a),.033*Math.sin(a)],[-.052,.074*Math.cos(a+.45),.074*Math.sin(a+.45)],.005,silver,5,true)
  }
  metal.rod([0,.26,.034],[0,.29,.038],.004,ink,6)
  // Thin raised shoulder grooves leave the smooth centreline on the road.
  for(let j=0;j<56;j++){
   const a=tau*j/56
   for(const s of [-1,1]){
    const g=new T.BoxGeometry(.014,.002,.007).rotateY(s*.48).translate(0,.0295,0)
    g.rotateZ(-s*.50).translate(0,radius-tyre,0)
    tread.add(g.rotateX(a),0x17191d)
   }
  }
 }
 axleGroup.add(tread.mesh('Tyre',.03,.64),metal.mesh('Rim and hub',.65,.28))
 return axleGroup
}

function mudguard(parts:Parts,front:boolean){
 const z=front?-axle:axle,start=front?.40:.78,span=front?2.94:2.64
 const band=(x:number,r:number,thickness:number,width:number,hex:number)=>{
  const g=new T.TorusGeometry(r,thickness,parts.detail?8:4,parts.detail?40:13,span)
  g.rotateZ(start).rotateY(Math.PI/2).scale(width/thickness,1,1)
  parts.add(g.translate(x,radius,z),hex)
 }
 band(0,.373,.013,.046,ink)
 if(parts.detail){
  band(0,.383,.004,.032,front?jade:slate)
  for(const s of [-1,1]){
   band(.041*s,.374,.003,.004,silver)
   const anchor=front?3.02:2.91
   parts.rod([.046*s,radius,z],[.041*s,radius+.37*Math.sin(anchor),z-.37*Math.cos(anchor)],.0038,slate,6)
  }
 }
}

function saddle(parts:Parts){
 const top=fit.saddleY
 parts.rod([0,.609,.112],[0,top-.06,.183],.019,silver,16)
 parts.rod([0,.632,.121],[0,.661,.133],.031,ink,16)
 if(parts.detail)for(const s of [-1,1]){
  parts.tube([[s*.046,top-.034,.273],[s*.024,top-.064,.205],[s*.024,top-.062,.13],[s*.018,top-.04,.095]],.006,silver,9,6)
 }
 // Broad raised tail tapering to the narrow nose between the thighs.
 const rings=[[.045,.022,.016,-.028],[.063,.032,.021,-.021],[.127,.036,.024,-.022],
              [.203,.090,.032,-.031],[.256,.100,.035,-.028],[.298,.086,.032,-.025],[.315,.048,.021,-.026]]
 const v:number[]=[],tris:number[]=[],count=parts.detail?16:8
 rings.forEach(([z,w,h,drop],i)=>{
  for(let j=0;j<count;j++){
   const a=tau*j/count
   v.push(w*Math.cos(a),top+drop+h*Math.sin(a),z)
   const k=i*count+j,next=i*count+(j+1)%count
   if(i>0)tris.push(k-count,next-count,k,k,next-count,next)
   if(j>0&&j<count-1&&i===0)tris.push(0,j+1,j)
   if(j>0&&j<count-1&&i===rings.length-1)tris.push(i*count,k,k+1)
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setIndex(tris);g.computeVertexNormals()
 parts.add(g,ink)
 if(parts.detail){
  parts.box(0,top-.026,.316,.078,.008,.004,light)
  for(const s of [-1,1])parts.tube(rings.map(([z,w,,drop])=>[s*w,top+drop,z]),.002,slate,20,5)
 }
}

function chassis(detail:boolean){
 const paint=new Parts(detail),hardware=new Parts(detail)
 const group=new T.Group()
 const step:P[]=[[0,.347,.04],[0,.39,-.063],[0,.495,-.147],[0,.711,-.266],[0,.838,-.465]]
 paint.tube(step,.059,jade,24,16)
 paint.rod([0,fit.crankY,0],[0,.633,.122],.045,jade,16)
 paint.rod([0,.751,-.465],[0,.935,-.465],.049,jade,16)
 hardware.rod([-.064,fit.crankY,0],[.064,fit.crankY,0],.054,ink,22)
 hardware.rod([0,.924,-.465],[0,.952,-.465],.048,ink,16)
 for(const s of [-1,1]){
  const hub:P=[s*.061,radius,axle]
  paint.tube([[s*.021,.341,0],[s*.058,.343,.208],hub],.019,deep)
  paint.tube([hub,[s*.059,.526,.328],[s*.019,.618,.122]],.017,jade)
  hardware.box(s*.062,radius,axle,.018,.058,.06,slate,.009)
  if(detail){
   paint.tube(step.map(([,y,z])=>[s*.057,y,z]),.0057,deep,24,6)
   for(const [start,end,col] of [[.2,.37,gold],[.45,.92,light]]){
    const p=(t:number):P=>[s*.061,.495+t*.216,-.147-t*.119]
    hardware.rod(p(start),p(end),.0031,col,6)
   }
   hardware.box(s*.045,.59,.098,.009,.021,.028,light,.003)
  }
 }
 // A flush battery hatch and two retained wires along the inside of the step.
 if(detail){
  hardware.tube([[0,.435,-.037],[0,.511,-.104],[0,.737,-.228],[0,.867,-.409]],.022,ink,18)
  for(const s of [-1,1]){
   hardware.tube([[s*.017,.385,.021],[s*.026,.434,-.043],[s*.026,.52,-.109],[s*.026,.738,-.223]],.0035,slate,12,5)
   hardware.rod([s*.059,.348,axle],[s*.084,.348,axle],.016,silver,6)
   hardware.rod([s*.081,.348,axle],[s*.086,.348,axle],.009,ink,6)
  }
  hardware.box(-.059,.395,.534,.029,.052,.044,ink,.007)
  hardware.box(0,.635,.118,.079,.037,.056,slate,.006)
  hardware.rod([-.045,.641,.117],[.045,.641,.117],.007,silver,6)
 }
 mudguard(hardware,false)
 saddle(hardware)
 // Rear carrier with a welded perimeter and a recessed lamp housing.
 for(const s of [-1,1]){
  hardware.rod([s*.059,radius,axle],[s*.078,.742,.738],.009,ink,8)
  hardware.rod([s*.078,.742,.303],[s*.078,.742,.791],.011,ink,8)
  hardware.rod([s*.021,.638,.123],[s*.078,.742,.303],.008,slate,8)
 }
 hardware.box(0,.743,.551,.15,.019,.441,deep,.008)
 hardware.box(0,.717,.788,.164,.057,.05,ink,.012)
 hardware.box(0,.721,.814,.132,.025,.006,0xf54b38,.003)
 if(detail){
  for(const x of [-.054,0,.054])hardware.box(x,.753,.548,.014,.007,.406,slate)
  for(const z of [.331,.736])hardware.rod([-.078,.754,z],[.078,.754,z],.008,ink,8)
  hardware.box(0,.413,.963,.073,.043,.018,ink,.006)
  hardware.box(0,.413,.974,.064,.032,.008,0xd73538,.004)
  for(const s of [-1,1])hardware.box(s*.078,.719,.755,.01,.02,.053,0xdd4a39,.004)
 }
 group.add(paint.mesh('Step-through chassis',.43,.23,true),hardware.mesh('Saddle, carrier and hardware',.28,.44))
 return group
}

function basket(detail:boolean){
 const b=new Parts(detail),front=-.876,back=-.572
 b.box(0,.802,-.719,.365,.032,.288,deep,.014)
 b.box(0,.831,-.845,.357,.073,.043,jade,.014)
 // Open top, slotted tapered sides and a shallow moulded floor.
 for(const s of [-1,1]){
  b.box(s*.128,.828,-.725,.012,.019,.254,slate)
  b.rod([s*.138,.795,-.642],[s*.035,.888,-.473],.012,ink)
  b.rod([s*.201,1.016,front+.02],[s*.201,1.016,back-.02],.012,ink)
  b.rod([s*.172,.827,-.838],[s*.19,1.016,front+.008],.016,deep)
  b.rod([s*.173,.809,-.59],[s*.19,1.016,back-.008],.016,deep)
  for(const z of [front,back]){
   const d=z===front?1:-1
   b.tube([[s*.201,1.016,z+.024*d],[s*.192,1.016,z+.006*d],[s*.181,1.016,z]],.012,ink,6)
  }
  const slots=detail?8:4
  for(let i=1;i<slots;i++){
   const z=front+(back-front)*i/slots
   b.rod([s*.174,.81,z+.012],[s*.202,1.017,z],detail?.006:.009,slate,6,true)
  }
  b.box(s*.183,.864,-.726,.016,.074,.26,jade,.006)
  if(detail){
   b.box(s*.193,.858,-.759,.004,.013,.13,light)
   b.box(s*.193,.858,-.661,.004,.013,.037,gold)
   b.rod([s*.193,.95,-.856],[s*.193,.95,back],.005,ink)
   b.rod([s*.181,.905,front+.022],[s*.181,.905,front+.006],.006,silver,6)
   b.tube([[s*.183,1.014,front+.014],[s*.034,.975+s*.005,-.691],[-s*.148,1.016,back]],.0043,rubber,12,6)
   b.rod([s*.11,.945,back],[s*.028,.884,-.477],.009,deep,8)
  }
 }
 for(const z of [front,back]){
  b.rod([-.185,1.016,z],[.185,1.016,z],.012,ink)
  const count=detail?12:5
  for(let i=1;i<count;i++){
   const x=i/count-.5
   b.rod([.35*x,.816,z===front?-.843:z-.015],[.408*x,1.017,z],.0065,slate,6,true)
  }
  if(detail)b.rod([-.19,.945,z===front?z+.012:z],[.19,.945,z===front?z+.012:z],.0055,ink)
 }
 if(detail)for(let i=-3;i<=3;i++)b.box(i*.039,.82,-.722,.012,.006,.228,ink)
 b.rod([0,.865,-.833],[0,.865,-.891],.05,ink,24)
 b.rod([0,.865,-.891],[0,.865,-.898],.041,silver,24)
 b.rod([0,.865,-.898],[0,.865,-.902],.035,0xfff0cc,24)
 return b.mesh('Basket',.27,.33)
}

function steering(detail:boolean){
 const pivot=new T.Group(),assembly=new T.Group()
 pivot.name='Steering'
 pivot.position.z=fit.stemZ
 assembly.position.z=-fit.stemZ
 pivot.add(assembly)
 const front=wheel(true,detail)
 const fork=new Parts(detail),bars=new Parts(detail)
 fork.rod([0,.678,-.51],[0,.762,-.465],.032,deep)
 bars.rod([0,.922,-.466],[0,1.052,-.488],.024,slate,16)
 bars.rod([0,.978,-.479],[0,1.035,-.487],.027,ink)
 bars.rod([-.094,1.047,-.489],[.094,1.047,-.489],.015,silver,12)
 for(const s of [-1,1]){
  const hub:P=[s*.062,radius,-axle]
  fork.rod(hub,[s*.067,.582,-.531],.022,jade,14)
  fork.tube([[s*.067,.635,-.519],[s*.065,.694,-.505],[s*.022,.738,-.469]],.022,deep,10,12)
  bars.rod([s*.067,.554,-.538],[s*.067,.659,-.513],.014,silver,12)
  bars.rod([s*.067,.56,-.536],[s*.067,.585,-.53],.025,ink,12)
  bars.tube([[s*.081,1.047,-.489],[s*.122,1.053,-.483],[s*.159,fit.gripY,fit.gripZ],[s*.221,fit.gripY,fit.gripZ]],.014,silver,12,10)
  bars.rod([s*.17,fit.gripY,fit.gripZ],[s*.319,fit.gripY,fit.gripZ],.017,rubber,16)
  bars.rod([s*.15,fit.gripY,fit.gripZ],[s*.18,fit.gripY,fit.gripZ],.023,ink)
  const grip=new T.Group()
  grip.name=s<0?'GripL':'GripR'
  grip.position.set(s*fit.gripX,fit.gripY,fit.gripZ)
  assembly.add(grip)
  if(!detail)continue
  bars.rod([s*.313,fit.gripY,fit.gripZ],[s*.324,fit.gripY,fit.gripZ],.019,slate)
  bars.rod([s*.324,fit.gripY,fit.gripZ],[s*.327,fit.gripY,fit.gripZ],.012,ink,12)
  bars.rod([s*.327,fit.gripY,fit.gripZ],[s*.328,fit.gripY,fit.gripZ],.004,silver,6)
  bars.rod([s*.174,fit.gripY,fit.gripZ],[s*.183,fit.gripY,fit.gripZ],.024,gold)
  bars.tube([[s*.164,1.065,-.457],[s*.174,1.038,-.498],[s*.24,1.038,-.506],[s*.299,1.042,-.49]],.006,silver,12,6)
  bars.tube([[s*.161,1.048,-.49],[s*.092,1.02,-.526],[-s*.065,.886,-.549],[-s*.068,.811,-.47],[-s*.035,.758,-.456]],.0036,ink,20,6)
  bars.box(s*.084,.495,-.549,.017,.082,.024,ink,.005)
  bars.box(s*.093,.495,-.549,.004,.068,.019,light,.002)
  bars.rod([s*.077,radius,-axle],[s*.089,radius,-axle],.013,silver,6)
  bars.rod([s*.086,radius,-axle],[s*.092,radius,-axle],.008,slate,6)
  bars.box(s*.165,1.052,-.458,.028,.028,.034,ink,.006)
  bars.rod([s*.165,1.066,-.464],[s*.165,1.071,-.464],.006,silver,6)
 }
 if(detail){
  bars.box(-.062,.401,-.534,.03,.065,.034,ink,.012)
  bars.box(0,1.056,-.475,.10,.04,.082,ink,.015)
  bars.box(0,1.078,-.475,.076,.006,.052,deep)
  for(let i=0;i<4;i++)bars.box(-.021+i*.014,1.082,-.462,.009,.003,.011,jade)
  bars.box(.147,1.076,-.434,.023,.023,.032,gold,.005)
  bars.tube([[-.041,.767,-.484],[-.082,.62,-.508],[-.069,.419,-.535]],.003,ink,14,5)
 }
 mudguard(bars,true)
 assembly.add(front,fork.mesh('Fork',.45,.22,true),bars.mesh('Handlebar, brake levers and cables',.34,.32))
 return {pivot,front}
}

function drivetrain(root:T.Group,detail:boolean){
 const crank=new T.Group(),parts=new Parts(detail),chain=new Parts(detail)
 crank.name='Crank'
 crank.position.y=fit.crankY
 parts.rod([-.067,0,0],[.067,0,0],.025,slate)
 parts.rod([.043,0,0],[.052,0,0],.096,deep,detail?48:12)
 parts.ring(.053,0,0,.089,.006,slate,5,40)
 chain.rod([.046,radius,axle],[.054,radius,axle],.05,deep,28)
 for(const s of [-1,1]){
  const y=-s*fit.throw
  parts.rod([s*.062,0,0],[s*.064,y,0],.014,silver,8)
  parts.rod([s*.059,y,0],[s*.147,y,0],.009,slate)
  parts.rod([s*.062,0,0],[s*.074,0,0],.012,ink,6)
  chain.rod([.049,fit.crankY+.095*s,0],[.049,radius+.047*s,axle],.006,rubber,6)
  if(detail){
   parts.rod([s*.074,0,0],[s*.078,0,0],.007,silver,6)
   chain.rod([.055,fit.crankY+.106*s,0],[.055,radius+.059*s,axle],.01,slate)
  }
 }
 if(detail)for(let i=0;i<6;i++){
  const a=i*tau/6,y=Math.sin(a),z=Math.cos(a)
  parts.rod([.053,.013*y,.013*z],[.053,.086*y,.086*z],.007,slate)
  parts.rod([.056,.069*y,.069*z],[.061,.069*y,.069*z],.006,silver,6)
 }
 if(detail){
  chain.ring(.051,fit.crankY,0,.104,.009,slate)
  chain.ring(.049,radius,axle,.058,.008,slate,6,32)
  for(const s of [-1,1]){
   parts.rod([s*.063,-s*.038,0],[s*.063,-s*.123,0],.015,slate)
   parts.rod([s*.06,-s*fit.throw,0],[s*.076,-s*fit.throw,0],.015,ink,8)
  }
 }
 const pedals=[-1,1].map(s=>{
  const pad=new Parts(detail)
  pad.box(0,0,0,.099,.02,.089,ink,.005)
  for(const sign of [-1,1]){
   pad.box(0,0,sign*.045,.071,.012,.004,gold)
   if(detail)pad.box(0,.01,sign*.027,.09,.004,.012,rubber)
  }
  const m=pad.mesh(s<0?'PedalL':'PedalR',.21,.51)
  m.position.set(s*fit.pedalX,-s*fit.throw,0)
  crank.add(m)
  return m
 })
 crank.add(parts.mesh('Crank arms and ring',.52,.29))
 root.add(crank,chain.mesh('Enclosed chain',.35,.39))
 return {crank,pedals}
}

function frame(detail:boolean){
 const root=chassis(detail),rear=wheel(false,detail),{pivot,front}=steering(detail)
 const {crank,pedals}=drivetrain(root,detail)
 root.name='Hire bicycle'
 root.add(basket(detail),pivot,rear)
 return {root,rear,pivot,front,crank,pedals}
}

export function parkedBike(){
 return frame(false).root
}

function pool(w:number,l:number,z:number,color:number,opacity:number,shadow=false){
 const g=new T.PlaneGeometry(w,l,16,shadow?40:20)
 const p=g.attributes.position,c=new T.BufferAttribute(new Float32Array(4*p.count),4)
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i)
  const d=(u/w)**2+(v/l)**2
  const base=Math.exp(-17*d)*(1-T.MathUtils.smoothstep(d,.065,.25))
  const patch=shadow?.57*Math.exp(-210*u*u-48*(Math.abs(v)-axle)**2):0
  c.setXYZW(i,1,1,1,base*(shadow?.53:1)+patch)
 }
 g.setAttribute('color',c)
 const plane=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,color,transparent:true,depthWrite:false,
  opacity,blending:shadow?T.NormalBlending:T.AdditiveBlending}))
 plane.rotation.x=-Math.PI/2
 plane.position.set(0,shadow?.014:.019,z)
 return plane
}

function lights(root:T.Group){
 const housing=new T.Group()
 housing.userData.effect=true
 const brake=new T.MeshBasicMaterial({color:0xff3421})
 const tail=new T.Mesh(new RoundedBoxGeometry(.115,.017,.007,1,.003),brake)
 tail.position.set(0,.722,.818)
 const head=new T.Mesh(new T.CircleGeometry(.031,24),new T.MeshBasicMaterial({color:new T.Color(3.4,2.94,2.16)}))
 head.rotation.y=Math.PI
 head.position.set(0,.865,-.903)
 const ground=new T.Group()
 const light=pool(1.9,4.4,-2.84,0xffe6b6,.13)
 const red=pool(.58,2.4,1.32,0xff1a09,.19)
 ground.add(pool(1.03,2.62,0,0x090811,.9,true),light,red)
 housing.add(head,tail,ground)
 root.add(housing)
 return (on:boolean,bank:number)=>{
  ground.rotation.z=-bank
  light.position.x=-Math.sin(bank)*1.31
  red.position.x=-Math.sin(bank)*.7
  red.material.opacity=on?.29:.086
  brake.color.setRGB(on?4.2:1.62,on?.16:.063,.028)
 }
}

export function bike(){
 const {root,rear,pivot,front,crank,pedals}=frame(true)
 const rider=cyclist(),illuminate=lights(root)
 root.add(rider.root)
 let angle=0
 return {root,ready:rider.ready,update(c:Car,dt:number,braking=false){
  const v=c.speed,ds=v*dt
  rear.rotation.x-=ds/radius
  front.rotation.x=rear.rotation.x
  // A progressively taller gear keeps the rider below 100 rpm at 13 m/s.
  if(!braking||v<0)angle=(angle+ds*(1.2-.034*Math.min(13,Math.abs(v))))%tau
  if(angle<0)angle+=tau
  crank.rotation.x=-angle
  for(const pad of pedals)pad.rotation.x=angle
  const turn=pivot.rotation.y=T.MathUtils.damp(pivot.rotation.y,-c.steer*.29/(1+.16*Math.abs(v)),16,dt)
  const bank=root.rotation.z=T.MathUtils.damp(root.rotation.z,T.MathUtils.clamp(-c.steer*v*.028,-.29,.29),8,dt)
  // Lean around the road contact. The fork also displaces the front axle
  // sideways as the bars turn, so compensate its vertical travel separately.
  const s=Math.sin(bank),h=Math.cos(bank)
  rear.position.y=radius-tyre+tyre/h
  const offset=(-axle-fit.stemZ)*Math.sin(turn)
  front.position.y=((radius-tyre)*Math.sqrt(1-(s*Math.cos(turn))**2)+tyre-offset*s)/h
  rider.update(angle/tau,turn)
  illuminate(braking,bank)
 }}
}
