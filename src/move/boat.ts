import * as T from 'three/webgpu'
import {helmsman,rim,station} from '../render/helmsman'
import type {Car} from './car'

type XYZ=[number,number,number]
const {PI,sin,cos,abs,pow}=Math
const {lerp,smoothstep,damp,clamp}=T.MathUtils
const navy=0x16425d,band=0x0a243a,white=0xf4efe3,gold=0xd7a65b,chrome=0xe1e4e6
const rubber=0x161d28,carbon=0x252f3a,copper=0xac512c,leather=0xd68248,cream=0xf7dcae
const up=new T.Vector3(0,1,0)
const tube=new T.CylinderGeometry(1,1,1,10),dial=new T.CylinderGeometry(1,1,1,32),block=new T.BoxGeometry()
const sides=[-1,1]

// Reuse the topology and corner normals for the entire upholstery kit.
function rounded(divisions:number){
 const g=new T.BoxGeometry(1,1,1,divisions,divisions,divisions)
 const {position,normal}=g.attributes,n=new T.Vector3()
 const bevel=(x:number)=>Math.sign(x)*Math.max(0,abs(x)-.5/divisions)
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  n.set(bevel(x),bevel(y),bevel(z)).normalize()
  position.setXYZ(i,Math.sign(x)*.5,Math.sign(y)*.5,Math.sign(z)*.5)
  normal.setXYZ(i,n.x,n.y,n.z)
 }
 return g
}
const fillet=rounded(3),bolster=rounded(5)

// One indexed batch per finish. The hull, glass and coamings are lofts over
// the same stations. Hardware normals stay independent of the parent shell.
class Skin{
 private p:number[]=[]
 private n:number[]=[]
 private c:number[]=[]
 private ix:number[]=[]
 private rgb=new T.Color()
 private point=new T.Vector3()
 private rotation=new T.Quaternion()
 add(g:T.BufferGeometry,tint:number,x=0,y=0,z=0,w=1,h=1,d=1,q?:T.Quaternion,r=0){
  const {position,normal}=g.attributes,count=position.count,start=this.p.length/3
  const v=this.point,c=this.rgb.setHex(tint)
  for(let i=0;i<count;i++){
   v.set(position.getX(i)*w,position.getY(i)*h,position.getZ(i)*d)
   if(r){
    v.x+=normal.getX(i)*r;v.y+=normal.getY(i)*r;v.z+=normal.getZ(i)*r
   }
   if(q)v.applyQuaternion(q)
   this.p.push(v.x+x,v.y+y,v.z+z)
   v.fromBufferAttribute(normal,i)
   if(q)v.applyQuaternion(q)
   this.n.push(v.x,v.y,v.z)
   this.c.push(c.r,c.g,c.b)
  }
  if(g.index)for(let i=0;i<g.index.count;i++)this.ix.push(start+g.index.getX(i))
  else for(let i=0;i<count;i++)this.ix.push(start+i)
 }
 patch(m:number,n:number,tint:number,fn:(u:number,v:number)=>XYZ){
  const coords=new Float32Array((m+1)*(n+1)*3),ids:number[]=[]
  for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
   const k=i*(n+1)+j
   coords.set(fn(i/m,j/n),k*3)
   if(i<m&&j<n)ids.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(coords,3))
  g.setIndex(ids);g.computeVertexNormals()
  this.add(g,tint)
 }
 pad(x:number,y:number,z:number,w:number,h:number,d:number,r:number,tint:number,rx=0,ry=0){
  const q=rx||ry?this.rotation.setFromEuler(new T.Euler(rx,ry,0,'YXZ')):undefined
  r=Math.min(r,w*.5,h*.5,d*.5)
  this.add(!r?block:r>.045?bolster:fillet,tint,x,y,z,w-2*r,h-2*r,d-2*r,q,r)
 }
 rod(a:XYZ,b:XYZ,r:number,tint=chrome){
  const v=this.point.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=v.length()
  this.rotation.setFromUnitVectors(up,v.normalize())
  this.add(r>=.035?dial:tube,tint,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,h,r,this.rotation)
 }
 pipe(path:XYZ[],r:number,tint=chrome,segments=12){
  const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  this.add(new T.TubeGeometry(line,segments,r,7),tint)
 }
 finish(group:T.Group,name:string,material:T.Material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  g.setIndex(this.ix)
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=!material.transparent
  group.add(mesh)
  return mesh
 }
}

function skins(){
 return {paint:new Skin(),metal:new Skin(),hide:new Skin(),glow:new Skin(),glass:new Skin(),dark:new Skin(),timber:new Skin()}
}
type Kit=ReturnType<typeof skins>
const bow=-3.399,aft=2.397
const fore=(z:number)=>clamp((-.21-z)/(-.21-bow),0,1)
const beam=(z:number)=>1.126-1.099*pow(fore(z),2.52)-.084*pow(Math.max(0,z/aft),2)
const sheer=(z:number)=>.891+.142*fore(z)**2-.087*smoothstep(z,.46,aft)
const crown=(z:number,t:number)=>sheer(z)+.043+.052*(1-t*t)
const timbers=[0xb47949,0xc88c56,0xaa663e,0xb67949,0xc3824b]
const sole={y:.227,halfWidth:.9285,bow:-.773,stern:2.419}

function hull({paint,metal,hide,glow,dark,timber}:Kit,far=false){
 // From centre keel through reverse chine and spray rail to the rolled lip.
 // The stem sweeps aft below the waterline. Two inlaid stripes follow the sheer.
 const sections=[
  [0,0,band],[.4,.094,band],[.765,.224,band],[.883,.278,white],[.891,.296,navy],
  [.866,.325,navy],
  [.987,.79,gold],[.989,.799,navy],[.991,.822,white],[.996,.87,white],
  [1,.933,band],[1.004,.958,chrome],[1,.977,white],[.996,1,white]
 ]
 const spot=(z:number,t:number,h:number,side:number):XYZ=>{
  const stem=pow(fore(z),4),keel=-.461+stem*.95+.06*smoothstep(z,1,aft)
  return [side*beam(z)*t,lerp(keel,sheer(z),h),z+stem*(1-h)*.5]
 }
 for(const side of sides){
  for(let k=1;k<sections.length;k++){
   const [x,y,color]=sections[k-1],[u,v]=sections[k]
   const batch=color===chrome||color===gold?metal:paint
   const topside=y===.325
   const flare=(t:number)=>lerp(x,u,topside?t*(1.69-.69*t):t)
   batch.patch(far?14:44,topside?(far?2:9):1,color,(s,t)=>spot(lerp(bow,aft,s),flare(t),lerp(y,v,t),side))
   for(const z of [bow,aft]){
    paint.patch(1,topside?(far?2:9):1,navy,(s,t)=>spot(z,s*flare(t),lerp(y,v,t),side))
   }
  }
  // Roll inwards to an upholstered cockpit side. The low foredeck camber
  // and radiused return of the rail meet along the entire length.
  paint.patch(far?14:40,far?1:6,white,(s,t)=>{
   const z=lerp(bow,aft,s),w=beam(z),a=t*PI/2
   return [side*w*(.947+.049*cos(a)),sheer(z)+.043*sin(a),z]
  })
  paint.patch(far?9:26,far?1:4,white,(s,t)=>{
   const z=lerp(-.715,aft,s)
   return [side*beam(z)*(.947-.131*t),crown(z,1)-.029*pow(t,5),z]
  })
  hide.patch(far?9:26,far?1:4,white,(s,t)=>{
   const z=lerp(-.715,aft,s)
   return [side*beam(z)*(.816-.041*sin(PI*t)),lerp(crown(z,1)-.029,.213,t),z]
  })
  if(far)continue
  // Stainless rub strip, bow grab rails, low navigation lights and cleats.
  function rail(z:number,rise:number):XYZ{return [side*beam(z)*.836,sheer(z)+.061+rise,z]}
  for(const z of [-2.83,-2.25,-1.54,-.928])metal.rod(rail(z,-.027),rail(z,.122),.014)
  metal.pipe([rail(-2.958,-.025),rail(-2.918,.083),rail(-2.83,.122),rail(-2.25,.122),
   rail(-1.54,.122),rail(-.928,.122),rail(-.864,.074),rail(-.828,-.032)],.018,chrome,20)
  for(const z of [-1.417,.641,2.065]){
   const x=side*beam(z)*.89,y=sheer(z)+.044
   metal.pad(x,y+.008,z,.078,.026,.186,.011,chrome)
   for(const e of sides)metal.rod([x,y,z+e*.039],[x,y+.062,z+e*.039],.014)
   metal.rod([x,y+.057,z-.123],[x,y+.057,z+.123],.014)
  }
  const x=side*beam(-1.64)*.954,y=sheer(-1.64)+.054
  metal.pad(x,y,-1.64,.081,.053,.211,.025,chrome,0,-side*.218)
  glow.pad(x+side*.016,y+.028,-1.64,.066,.041,.157,.018,side>0?0x20ffab:0xff2413,0,-side*.218)
  // Aft quarter vents in a polished surround beneath the rub strip.
  const offset=(z:number)=>beam(z)*.971
  const angled=-side*.049
  metal.pad(side*offset(1.69),.421,1.69,.063,.194,.621,.029,chrome,0,angled)
  dark.pad(side*(offset(1.69)+.033),.421,1.69,.026,.166,.589,.013,rubber,0,angled)
  for(let j=0;j<5;j++){
   const z=1.455+j*.102
   const x=side*(offset(z)+.047)
   metal.rod([x,.493,z],[x-side*.002,.349,z+.05],.011,0xaab4b8)
  }
 }
 const deck=(u:number,v:number,h:number):XYZ=>{
  const z=lerp(bow,-.715,u)
  return [v*.947*beam(z),crown(z,v)+h,z]
 }
 if(far){
  timber.patch(14,3,0xb47949,(s,t)=>deck(s,t*2-1,0))
  return
 }
 paint.patch(34,10,white,(s,t)=>deck(s,t*2-1,0))
 hide.patch(30,6,0x503325,(s,t)=>deck(s,.73*(2*t-1),.006))
 for(let j=-7;j<=7;j++){
  timber.patch(30,1,timbers[(7+j)%5],(s,t)=>deck(s,(j+t-.5)*.096+.003-.006*t,.012))
 }
 metal.rod([0,.993,-3.384],[0,1.084,-3.384],.024)
 metal.pad(0,1.089,-3.365,.104,.043,.14,.019,chrome)
 // Sole, teak footboards and the transom bridge.
 dark.pad(0,sole.y-.027,(sole.stern+sole.bow)/2,2*sole.halfWidth,.054,sole.stern-sole.bow,.019,rubber)
 for(let j=-8;j<=8;j++)timber.pad(j*.101,.232,.812,.097,.014,3.14,0,timbers[(j+8)%5])
 paint.pad(0,.529,2.302,1.866,.631,.198,.073,white)
 paint.pad(0,.718,2.328,2.044,.258,.17,.052,white)
 dark.pad(0,.738,2.416,1.981,.043,.036,.016,band)
 metal.pad(0,.754,2.435,1.975,.012,.012,.005,chrome)
 for(const side of sides){
  metal.pad(.939*side,.744,2.421,.056,.109,.039,.014,chrome)
  dark.pad(.939*side,.738,2.443,.024,.059,.008,.004,rubber)
  paint.pad(.849*side,.286,2.548,.464,.161,.615,.074,white)
  for(let j=0;j<5;j++)timber.pad((.681+j*.081)*side,.369,2.566,.076,.012,.48,0,timbers[j])
  dark.pad(.853*side,.259,2.852,.287,.081,.017,.007,rubber)
  glow.pad(.853*side,.263,2.863,.23,.027,.013,.006,0xffd9ae)
 }
}

// Raked wraparound screen with two small side returns and a stainless frame.
function screen(t:number,h:number):XYZ{
 const u=abs(t),x=Math.sin(t*PI*.5)*(.993-.089*h)
 const z=lerp(-1.09,-.654,h)+(1.506-.533*h)*pow(u,3.28)
 const y=lerp(.992-.067*u*u,1.427-.476*pow(u,3.32),h)
 return [x,y,z]
}
function cockpit({paint,metal,hide,dark,glass,glow}:Kit){
 glass.patch(48,3,0x92bcc8,(u,v)=>screen(2*u-1,v))
 for(const h of [0,1]){
  const edge=Array.from({length:23},(_,i)=>screen((i-11)/11,h))
  if(!h)dark.pipe(edge,.032,rubber,52)
  metal.pipe(edge,.021,chrome,52)
 }
 for(const t of [-1,-.614,0,.614,1]){
  metal.rod(screen(t,0),screen(t,1),t===0?.014:.018)
 }
 // A watertight bulkhead beneath a two-tone facia and raked footrests.
 dark.pad(0,.55,-.642,1.859,.682,.121,.038,band)
 for(const side of sides){
  dark.pad(side*station,.326,-.447,.684,.231,.049,.022,rubber,-.564)
  for(let j=0;j<4;j++){
   metal.rod([side*station-.238,.267+.043*j,-.389-.027*j],[side*station+.238,.267+.043*j,-.389-.027*j],.007)
  }
 }
 paint.pad(0,.886,-.677,1.836,.104,.162,.038,white)
 paint.pad(0,.768,-.654,1.746,.414,.34,.097,white)
 dark.pad(0,.91,-.419,1.741,.257,.551,.102,carbon)
 hide.pad(0,.823,-.208,1.633,.231,.115,.054,copper,-.24)
 dark.pad(.379,1.006,-.278,.826,.257,.321,.099,rubber)
 dark.pad(-.38,.921,-.179,.649,.165,.086,.038,band)
 metal.pad(-.378,.954,-.126,.123,.027,.034,.008,chrome)
 metal.rod([-.707,.822,-.093],[-.131,.822,-.093],.017)
 for(const x of [-.699,-.139])metal.rod([x,.825,-.094],[x,.853,-.228],.018)
 for(const x of [.171,.411,.641]){
  const r=x===.411?.101:.072,y=1.012
  metal.rod([x,y,-.151],[x,y,-.103],r)
  dark.rod([x,y,-.108],[x,y,-.096],r*.88,rubber)
  for(let k=0;k<12;k++){
   const a=(k-5.5)*.428
   glow.rod([x+sin(a)*r*.613,y+cos(a)*r*.613,-.093],[x+sin(a)*r*.752,y+cos(a)*r*.752,-.093],.0025,0xb1e9ea)
  }
  glow.rod([x,y,-.091],[x-.55*r,y+.19*r,-.091],.004,0xfd5736)
 }
 for(let j=0;j<6;j++){
  const x=.148+j*.092
  dark.pad(x,.849,-.137,.059,.049,.028,.007,rubber)
  glow.pad(x,.86,-.12,.036,.007,.006,0,j<2?0xff9a47:0x7cd4cd)
 }
 // Recessed course monitor with a river trace and a heading caret.
 dark.pad(-.056,.981,-.124,.185,.14,.04,.017,rubber)
 dark.pad(-.056,.985,-.102,.159,.104,.012,.006,0x16495b)
 for(const y of [.964,.998])glow.rod([-.13,y,-.094],[.018,y,-.094],.0011,0x92cbce)
 glow.pipe([[-.125,1.009,-.093],[-.099,1.002,-.093],[-.065,.961,-.093],[-.031,.971,-.093],[.013,1.014,-.093]],.004,0x4bd0ef)
 for(const side of sides)glow.rod([-.059,.989,-.087],[-.059+side*.009,.969,-.087],.0028,0xffb548)
 // Adjustable throttle, a storage recess and lined cup holders.
 for(const side of sides){
  const x=.765*side
  hide.pad(side*.849,.643,.75,.123,.359,1.91,.049,copper)
  hide.pad(side*.835,.753,.626,.155,.106,1.584,.037,cream)
  dark.pad(side*.754,.571,.81,.056,.102,.651,.028,rubber)
  metal.rod([side*.716,.569,.559],[side*.716,.569,.994],.014)
  for(const z of [.039,1.23]){
   metal.rod([x,.796,z],[x,.818,z],.051)
   dark.rod([x,.817,z],[x,.82,z],.043,rubber)
  }
 }
 dark.pad(.793,.824,.296,.095,.052,.241,.021,rubber)
 metal.rod([.788,.832,.302],[.788,.967,.249],.015)
 dark.rod([.741,.97,.25],[.826,.97,.25],.024,rubber)
 metal.rod([station,.975,-.153],[station,1.04,.038],.038)
}

function seating({paint,metal,hide,dark}:Kit){
 for(const side of sides){
  const x=side*station
  // The plinth, sprung seat pan and enveloping shell share the same rake.
  metal.rod([x,.238,.449],[x,.505,.449],.081)
  dark.rod([x,.231,.449],[x,.266,.449],.151,rubber)
  paint.pad(x,.498,.448,.662,.103,.62,.049,white)
  hide.pad(x,.55,.41,.603,.128,.531,.057,leather)
  paint.pad(x,.872,.737,.647,.723,.118,.056,white,.157)
  hide.pad(x,.858,.681,.609,.693,.148,.068,copper,.157)
  hide.pad(x,.86,.625,.428,.547,.086,.04,cream,.157)
  for(let j=-2;j<=2;j++){
   hide.pad(x+j*.081,.844,.597,.079,.459,.051,.023,leather,.157)
   hide.pad(x+j*.081,.616,.407,.079,.035,.388,.016,leather,.018)
  }
  for(const sign of sides){
   const u=x+.263*sign
   hide.pad(u,.602,.411,.117,.146,.565,.053,copper)
   hide.pad(u,.86,.583,.126,.559,.201,.058,copper,.182)
   hide.pipe([[u,.611,.134],[u,.671,.206],[u,.682,.401],[u,.756,.466],
    [u,1.042,.514],[u,1.121,.561],[u,1.155,.664]],.007,cream)
  }
  hide.pad(x,1.176,.719,.513,.174,.185,.083,leather,.152)
  hide.pad(x,1.142,.799,.402,.124,.044,.021,copper,.152)
  // Bellows pockets on the moulded backs. A folded chart in the port seat.
  hide.pad(x,.821,.818,.473,.314,.086,.039,copper,.157)
  dark.pad(x,.962,.842,.421,.016,.054,.007,rubber,.157)
  if(side<0){
   hide.pad(x-.039,.972,.843,.223,.088,.014,.006,cream,.167)
   hide.pad(x+.091,.98,.848,.104,.066,.014,.006,0x8db4b7,.167)
  }
  hide.pad(x,.892,.873,.431,.121,.027,.013,leather,.157)
  hide.rod([x-.201,.849,.882],[x+.201,.849,.882],.002,cream)
  for(const s of sides)metal.rod([x+s*.156,.874,.883],[x+s*.156,.874,.897],.011,gold)
  for(const s of sides)metal.rod([x+s*.128,1.059,.848],[x+s*.128,1.008,.789],.013)
  metal.rod([x-.138,1.059,.848],[x+.138,1.059,.848],.016)
 }
 // Aft lounge wraps into the side panels. Piping sits proud of the seams.
 paint.pad(0,.37,1.835,1.704,.314,.639,.066,white)
 hide.pad(0,.548,1.827,1.678,.156,.715,.074,copper)
 hide.pad(0,.768,2.128,1.673,.451,.181,.084,copper,.119)
 for(let j=-7;j<=7;j++){
  const x=j*.1
  hide.pad(x,.624,1.791,.099,.062,.499,.029,leather,.025)
  hide.pad(x,.779,2.052,.099,.321,.086,.042,leather,.12)
 }
 hide.pipe([[-.807,.61,1.568],[-.776,.628,1.501],[-.514,.634,1.484],[0,.635,1.484],
  [.514,.634,1.484],[.776,.628,1.501],[.807,.61,1.568]],.009,cream,18)
 hide.pad(0,.98,2.119,1.559,.058,.13,.027,cream,.11)
}

function wheelAssembly(body:T.Group){
 const group=new T.Group(),trim=new Skin(),grip=new Skin()
 group.name='Wheel'
 group.position.set(station,1.048,.062)
 group.rotation.x=-.338
 grip.add(new T.TorusGeometry(rim,.0175,9,40),rubber)
 trim.add(new T.TorusGeometry(rim,.004,6,40).translate(0,0,.016),gold)
 for(let i=0;i<3;i++){
  const angle=i*2*PI/3+PI/2
  const x=cos(angle),y=-sin(angle)
  for(const s of sides)trim.rod([x*.038-s*y*.016,y*.038+s*x*.016,0],[rim*x,rim*y,0],.009)
 }
 trim.rod([0,0,-.05],[0,0,.015],.052)
 grip.rod([0,0,.012],[0,0,.025],.039,band)
 trim.rod([0,0,.024],[0,0,.027],.017,gold)
 trim.finish(group,'Spokes',polish())
 grip.finish(group,'Wheel rim',standard(.46,.09))
 body.add(group)
 return group
}

// Each cowl is a stack of rounded, asymmetric sections. The two legs pivot
// together around their transom brackets, independently of the hull's bank.
function engines(body:T.Group,kit:Kit){
 const pivots:T.Group[]=[],cover=new Skin(),black=new Skin(),metal=new Skin()
 const profile=[
  [.212,.141,.231,.394],[.33,.187,.267,.386],[.39,.237,.315,.37],
  [.509,.25,.355,.374],[.763,.273,.376,.378],[.881,.269,.35,.369],
  [.944,.255,.316,.358],[.99,.213,.26,.349],[1.02,.102,.172,.341],[1.025,0,0,.333]
 ]
 const curve=(n:number)=>Math.sign(n)*pow(abs(n),.631)
 for(let j=1;j<=4;j++){
  const surface=j===2?black:j===3?metal:cover
  surface.patch(44,j===4?18:1,j===2?rubber:j===3?chrome:0x1e3242,(u,v)=>{
   const step=j-1+(j===4?profile.length-j:1)*v,index=Math.min(profile.length-2,Math.floor(step))
   const [a,b,c,d]=profile[index],[h,w,r,o]=profile[index+1],t=step-index
   const angle=u*2*PI
   return [curve(sin(angle))*lerp(b,w,t),lerp(a,h,t),curve(cos(angle))*lerp(c,r,t)+lerp(d,o,t)]
  })
 }
 // A folded intake above the cooling slots, plus a narrow brass reveal.
 black.pad(0,.773,.751,.386,.126,.057,.024,rubber)
 for(let j=0;j<4;j++)metal.rod([-.165,.73+.028*j,.782],[.165,.73+.028*j,.782],.006,0x838e99)
 metal.pipe([[-.26,.768,.467],[-.206,.794,.676],[-.149,.832,.75],[0,.838,.775],
  [.149,.832,.75],[.206,.794,.676],[.26,.768,.467]],.011,gold,18)
 black.pad(0,.613,.742,.212,.059,.019,.009,band)
 metal.pad(0,.612,.755,.141,.019,.008,.004,chrome)
 for(const s of sides){
  cover.pipe([[s*.098,.891,.086],[s*.094,.966,.098],[s*.088,1.012,.199],[s*.082,1.023,.34],
   [s*.068,1.017,.491],[s*.061,.982,.609],[s*.058,.912,.681]],.014,0x1f3b4e,16)
  black.pad(.268*s,.728,.39,.016,.146,.287,.008,rubber)
  for(let j=0;j<4;j++)metal.rod([s*.276,.665+.034*j,.289],[s*.276,.683+.034*j,.501],.006,chrome)
  metal.rod([s*.145,.416,.107],[s*.102,.051,.159],.024)
 }
 cover.pad(0,-.056,.359,.191,.852,.281,.081,carbon,.052)
 cover.pad(0,-.257,.398,.302,.028,.477,.012,band)
 metal.rod([0,-.463,.194],[0,-.463,.66],.085,0x66757b)
 cover.pad(0,-.549,.432,.046,.281,.191,.019,band)
 const family=new T.Group()
 cover.finish(family,'Ocean lacquer',lacquer())
 black.finish(family,'Engine intake',standard(.42,.215))
 metal.finish(family,'Cooling vanes',polish())
 for(const side of sides){
  const x=.349*side
  kit.dark.pad(x,.305,2.414,.307,.427,.112,.052,rubber)
  kit.metal.rod([x,-.024,2.432],[x,.432,2.432],.055)
  kit.dark.pipe([[x,.291,2.625],[x*.724,.403,2.538],[x*.388,.509,2.537],[x*.263,.577,2.395]],.035,rubber)
  const unit=side===1?family:family.clone()
  unit.name=side===1?'Starboard motor':'Port motor'
  unit.position.set(x,0,2.435);pivots.push(unit);body.add(unit)
 }
 return pivots
}

const standard=(roughness:number,metalness:number)=>new T.MeshStandardMaterial({
 roughness,metalness,vertexColors:true,side:T.DoubleSide
})
const polish=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.156,metalness:.87,envMapIntensity:1.47,side:T.DoubleSide})
const lacquer=()=>new T.MeshPhysicalMaterial({
 vertexColors:true,roughness:.21,metalness:.31,clearcoat:1,clearcoatRoughness:.086,envMapIntensity:1.21,side:T.DoubleSide
})

function deckFinish(body:T.Group,timber:Skin){
 const m=standard(.55,.015)
 const mesh=timber.finish(body,'Varnished teak',m)
 const {position}=mesh.geometry.attributes
 const uv=new T.BufferAttribute(new Float32Array(position.count*2),2)
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)*3.1,position.getZ(i)*.84)
 mesh.geometry.setAttribute('uv',uv)
 const size=128,pixels=new Uint8Array(size*size*4)
 let seed=937401
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const grain=Float32Array.from({length:size},random)
 for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=4){
  const t=j*2*PI/size,lane=i+1.28*sin(t+.13*i)+.59*sin(t*2+.58*i)+.33*cos(t*4)
  const f=Math.floor(lane),value=lerp(grain[f&127],grain[(f+1)&127],lane-f)*.77+.23*random()
  pixels[k]=141+value*114
  pixels[k+1]=116+value*87
  pixels[k+3]=255
 }
 const grainMap=new T.DataTexture(pixels,size,size)
 grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping
 grainMap.generateMipmaps=grainMap.needsUpdate=true
 grainMap.magFilter=T.LinearFilter;grainMap.minFilter=T.LinearMipmapLinearFilter
 m.aoMap=m.roughnessMap=m.bumpMap=grainMap
 m.bumpScale=.00084
}

// Seamless, deterministic foam. Use the same flecks at water level and in
// the ballistic spray, without requesting art or creating a canvas.
function foam(mist:boolean){
 const size=128,rgba=new Uint8Array(size*size*4)
 let seed=4417
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const noise=Float32Array.from({length:64*64},random)
 const sample=(u:number,v:number,n:number)=>{
  const x=Math.floor(u*n),z=Math.floor(v*n),i=x%n,j=z%n,k=(x+1)%n,l=(z+1)%n
  const f=u*n-x,g=v*n-z
  return lerp(lerp(noise[j*64+i],noise[j*64+k],f),lerp(noise[l*64+i],noise[l*64+k],f),g)
 }
 for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k+=4){
  const u=x/size,v=y/size
  const f=sample(u,v,8)*.16+sample(u,v,16)*.29+sample(u,v,32)*.25+sample(u,v,64)*.16+random()*.14
  const a=mist?pow(Math.max(0,1-4*((u-.5)**2+(v-.5)**2)),1.81):1
  rgba[k]=rgba[k+1]=rgba[k+2]=255
  rgba[k+3]=255*a*smoothstep(f,mist?.317:.369,.655)
 }
 const map=new T.DataTexture(rgba,size,size)
 map.generateMipmaps=true;map.needsUpdate=true
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 return map
}

function trail(root:T.Group){
 // Store successive stern positions in map space. Re-project when turning,
 // so churned water stays where it was created, even once steering centres.
 const samples=53,columns=17
 const path=Array.from({length:samples},()=>({x:0,z:0,t:0,a:0}))
 const g=new T.BufferGeometry(),ids:number[]=[]
 const attr=(size:number)=>new T.BufferAttribute(new Float32Array(size*samples*columns),size).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),col=attr(4),uv=attr(2)
 for(let j=0;j<samples-1;j++)for(let k=0;k<columns-1;k++){
  const i=j*columns+k
  ids.push(i,i+columns,i+1,i+1,i+columns,i+columns+1)
 }
 g.setAttribute('position',pos);g.setAttribute('color',col);g.setAttribute('uv',uv);g.setIndex(ids)
 const material=new T.MeshBasicMaterial({map:foam(false),vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
 material.forceSinglePass=true
 const mesh=new T.Mesh(g,material)
 mesh.userData.effect=true;mesh.name='Prop wash'
 mesh.frustumCulled=mesh.visible=false;root.add(mesh)
 let first=0,count=0,distance=0
 return (car:Car,t:number)=>{
  const a=car.angle,c=cos(a),s=sin(a)
  const x=car.position.x+2.656*s,z=car.position.z+2.656*c
  const movement=Math.hypot(x-path[first].x,z-path[first].z)
  if(movement>4.2){count=0;distance=0}
  if(!count||movement>.398){
   first=(first+samples-1)%samples
   const p=path[first]
   p.x=x;p.z=z;p.t=t;p.a=a
   count=Math.min(count+1,samples)
   if(count>1)distance+=movement
  }
  mesh.visible=count>=2&&car.speed>.83
  if(!mesh.visible)return
  let px=x,pz=z,d=0
  const speed=smoothstep(car.speed,.83,17)
  for(let i=0;i<samples;i++){
   const p=path[(first+Math.min(count-1,Math.max(0,i-1)))%samples]
   const u=i?p.x:x,v=i?p.z:z,theta=a-(i?p.a:a)
   const cx=(u-x)*c-(v-z)*s,cz=(u-x)*s+(v-z)*c+2.656
   d+=Math.hypot(px-u,pz-v);px=u;pz=v
   const fade=(1-smoothstep(t-p.t,.4,1.77))*(1-smoothstep(i,25,samples-1))*(.39+.61*speed)
   const width=1.664+d*(.188+.066*speed)
   for(let k=0;k<columns;k++){
    const q=(k-8)/8,f=abs(q),j=i*columns+k
    const wave=sin(3*d-t*7+q*5)*.037+sin(6*d+q*21+t*4)*.033
    const edge=Math.exp(-((f-.746)**2)/.036),centre=(1-f)**2*Math.exp(-d*.155)
    const h=wave+.123*edge+.149*centre
    const w=q*(width+.141*sin(d*2.4+q*1.58-t*4))
    pos.setXYZ(j,cx+w*cos(theta),.032+speed*Math.max(0,h)*fade,cz+w*sin(theta))
    uv.setXY(j,q*width*.364,(d-distance)*.34-t*.171)
    col.setXYZW(j,.69,.841,.872,fade*(edge*.812+centre+.27)*(1-smoothstep(f,.84,1)))
   }
  }
  g.setDrawRange(0,Math.min(count,samples-1)*(columns-1)*6)
  pos.needsUpdate=col.needsUpdate=uv.needsUpdate=true
 }
}

function spray(root:T.Group){
 const n=254,g=new T.BufferGeometry(),ids:number[]=[]
 const pos=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 const col=new T.BufferAttribute(new Float32Array(n*16),4).setUsage(T.DynamicDrawUsage)
 const uv=new Float32Array(n*8)
 for(let j=0;j<n;j++){
  const i=j*4
  ids.push(i,i+1,i+2,i+2,i+3,i)
  uv.set([0,0,1,0,1,1,0,1],j*8)
 }
 g.setAttribute('position',pos);g.setAttribute('color',col);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ids)
 const mat=new T.MeshBasicMaterial({map:foam(true),transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(g,mat);mesh.name='Spray';mesh.userData.effect=true
 mesh.frustumCulled=mesh.visible=false;root.add(mesh)
 return (car:Car,t:number,enabled:boolean)=>{
  mesh.visible=enabled&&car.speed>3.3
  if(!mesh.visible)return
  const speed=smoothstep(car.speed,3.3,25)
  for(let i=0;i<n;i++){
   const j=i*4,side=i%2?1:-1,jet=i%3===0
   const scatter=i*.61803399%1,splash=i*.39113%1
   const lift=(1.01+scatter*1.91)*(.49+.51*speed)*(1-side*car.steer*.224)
   const life=2*lift/9.81
   const f=(t/life+i*.45433)%1,age=f*life
   const x=side*((jet?.37:1.019)+age*(jet?1.1:1.51+2.43*speed)*(.36+1.29*splash))
   const y=.07+age*(lift-4.905*age)
   const z=(jet?3.094:scatter*1.634-.781)+age*car.speed*(jet?.457:.682)
   const radius=(.104+scatter*.188+speed*f*.31)*(i%4===0?.184:1)
   const alpha=speed*(1-f)*.392
   pos.setXYZ(j,x-radius,y-radius,z)
   pos.setXYZ(j+1,x+radius,y-radius,z)
   pos.setXYZ(j+2,x+radius,y+radius,z+.21)
   pos.setXYZ(j+3,x-radius,y+radius,z+.21)
   for(let k=j;k<j+4;k++)col.setXYZW(k,.86,.932,1,alpha)
  }
  pos.needsUpdate=col.needsUpdate=true
 }
}

// Same profile as the moving launch. Keep far moorings out of the detailed
// upholstery, instruments, driver and effects batches.
function moored(){
 const skin=new Skin(),low=new T.Group()
 hull({paint:skin,metal:skin,hide:skin,glow:skin,glass:skin,dark:skin,timber:skin},true)
 skin.patch(16,2,0x778895,(u,v)=>screen(u*2-1,v))
 skin.pad(0,.215,.85,1.854,.056,3.108,0,0xb47949)
 skin.pad(0,.865,-.476,1.79,.317,.654,0,carbon)
 skin.pad(0,.572,2.308,1.888,.561,.204,0,white)
 skin.pad(0,.684,1.989,1.7,.559,.564,0,leather)
 for(const s of sides){
  skin.pad(s*station,.867,.71,.649,.751,.19,.036,white,.15)
  skin.pad(s*station,.581,.42,.645,.169,.586,0,leather)
  skin.pad(.849*s,.286,2.548,.464,.161,.615,0,white)
  skin.pad(s*.349,.587,2.83,.53,.888,.73,.044,band)
  skin.pad(s*.349,-.173,2.819,.219,.804,.269,0,carbon)
 }
 skin.finish(low,'Moored launch',standard(.32,.21))
 return low
}

export function boat(settings={spray:true}){
 const root=new T.Group(),body=new T.Group()
 root.name='Speedboat';body.name='Launch'
 root.add(body)
 const kit=skins()
 hull(kit);cockpit(kit);seating(kit)
 const motors=engines(body,kit),wheel=wheelAssembly(body)
 deckFinish(body,kit.timber)
 kit.paint.finish(body,'Deep V hull',lacquer())
 kit.metal.finish(body,'Polished fittings',polish())
 kit.hide.finish(body,'Teak and upholstery',standard(.397,.037))
 kit.dark.finish(body,'Cockpit and rub strips',standard(.431,.18))
 kit.glow.finish(body,'Navigation lamps',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
 kit.glass.finish(body,'Windscreen',new T.MeshPhysicalMaterial({
  vertexColors:true,transparent:true,opacity:.304,depthWrite:false,side:T.DoubleSide,
  clearcoat:1,clearcoatRoughness:.056,roughness:.092,metalness:.19,envMapIntensity:1.53
 }))
 const wash=trail(root),fan=spray(root)
 let load:Promise<void>|undefined,pilot:Awaited<ReturnType<typeof helmsman>>|undefined
 function ready(){
  return load??=helmsman(body,wheel).then(fn=>{pilot=fn}).catch(error=>{load=undefined;throw error})
 }
 let t=0,speed=0,bank=0,steer=0
 function update(c:Car,dt:number,braking=false){
  dt=clamp(dt,0,.1);t+=dt
  const plane=smoothstep(c.speed,1.5,17),thrust=clamp((c.speed-speed)*.061,-.035,.044)
  speed=damp(speed,c.speed,8,dt)
  steer=damp(steer,c.steer,12,dt)
  bank=damp(bank,-steer*plane*.163,5.3,dt)
  body.rotation.z=bank+.012*sin(t*2.7)+plane*.007*sin(t*9.6)
  body.rotation.x=damp(body.rotation.x,.042*plane+thrust-(braking?.021:0)+.009*sin(t*2.13)+plane*.017*sin(t*12),8,dt)
  // A turn under power immerses the inside chine. Add enough lift to
  // keep the low corner of the sole clear of the river even at full lock.
  const {x:pitch,z:roll}=body.rotation
  const low=(sole.y*cos(roll)-sole.halfWidth*abs(sin(roll)))*cos(pitch)
    -(pitch>0?sole.stern:sole.bow)*sin(pitch)
  const heave=.023*sin(t*1.92)+plane*(.132+.026*sin(t*11.8))
  body.position.y=Math.max(heave,.025-low)
  for(const motor of motors)motor.rotation.y=steer*.251
  wheel.rotation.z=-steer*.495
  pilot?.(t,steer,plane)
  wash(c,t);fan(c,t,settings.spray)
 }
 return {root,update,ready,low:moored()}
}
