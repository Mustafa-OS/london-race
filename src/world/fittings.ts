import {FallingInstances} from '../render/fallen'
import type {Fall} from './breakaways'
import * as T from 'three/webgpu'
import type {TileWorld} from './tiles'

type Prop=[kind:string,x:number,y:number,z:number,angle:number,span:number,rise?:number]
type XYZ=[number,number,number]
const pi=Math.PI
const iron=0x22292e,black=0x10141a,steel=0xa9adb0,brass=0xd9aa58,red=0xcb1d20,ivory=0xfff0d6
const enamel=0,alloy=1,timber=2,matte=3
const telephone=4,collections=5,litter=6,flag=7,timetable=8,routes=9,notice=10,hire=11
const light=12,push=13,departures=14,menu=15

// Opposing approaches use the same junction offset plus 20 seconds. Leave a
// second of all-red between the amber and the opposing red + amber stage.
export function signalPhase(seconds:number,offset=0){
 const t=((seconds+offset)%40+40)%40
 return t<14?'green':t<17?'amber':t<38?'red':'redAmber'
}

function randomStream(seed:number){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

// All panels and surface finishes share one atlas. Coordinates within a cell
// are 0..256. Pad the edges to keep neighbouring signs out of the mip levels.
function finish(){
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.22})
 if(typeof document==='undefined')return paint
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=1280
 const g=sheet.getContext('2d')!,random=randomStream(329)
 const ink='#202631',paper='#f9f3e5',ruby='#bd1924',gold='#ffac38'
 function rect(x:number,y:number,w:number,h:number,c:string){
  g.fillStyle=c;g.fillRect(x,y,w,h)
 }
 function start(tile:number,c:string){
  g.setTransform(1,0,0,1,tile%4*256,(tile>>2)*256)
  rect(0,0,256,256,c)
 }
 function text(s:string,y:number,h:number,c=ink,font='Arial',x=128,w=218){
  g.font='bold '+h+'px '+font;g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=c;g.fillText(s,x,y,w)
 }
 for(const tile of [enamel,alloy,timber,matte]){
  start(tile,'#fafafa')
  for(let i=0;i<1100;i++){
   const wood=tile===timber
   rect(random()*256,random()*256,wood?random()*92:random()*3,random()*1.7,
    wood?'#6c3e221a':'#4f454228')
  }
 }
 start(telephone,'#fff3cf')
 text('TELEPHONE',135,172,'#26191a','Georgia')
 start(collections,paper)
 rect(9,9,238,39,ruby);text('COLLECTIONS',31,24,paper)
 text('Monday to Friday',70,18);text('6.30 pm',98,32)
 rect(30,121,196,2,ink);text('Saturday',141,18);text('12.00 pm',170,32)
 rect(30,195,196,2,ink);text('Last collection',213,14)
 text('No collections on Sunday',231,13)
 start(litter,'#1b2226')
 text('L I T T E R',134,132,'#edc477','Georgia')
 start(flag,paper)
 rect(0,0,256,101,ruby);text('BUS',52,83,paper)
 text('STOP',132,57,ruby)
 rect(13,168,230,74,ink);text('8    31    44',189,35,paper);text('65    N23',224,32,paper)
 start(timetable,paper)
 rect(0,0,256,40,ruby);text('Bus times',26,19,paper)
 for(let i=0;i<4;i++){
  const y=43+i*50
  rect(12,y,232,13,ink);text(['8','31','44','65'][i],y+7,13,paper,'Arial',32)
  for(let b=0;b<4;b++){
   if(b%2===0)rect(12,y+14+b*8,232,8,'#cbd4dc')
   for(let a=0;a<7;a++)text(String(10+((7*i+5*a+6*b)%49)),y+18+b*8,8,ink,'Arial',27+a*33)
  }
 }
 start(routes,'#fff9e8')
 rect(0,0,256,40,ink);text('Local bus routes',24,21,paper)
 for(let i=0;i<20;i++){
  rect(0,40+i*11,256,2,'#dcd9cf');rect(8+i*13,40,2,216,'#dcd9cf')
 }
 for(let i=0;i<4;i++){
  const c=['#ba1f2e','#22806c','#c57c1a','#664b80'][i]
  const y=67+i*40,x=32+i*59
  rect(0,y,256,5,c);rect(x,40,5,216,c)
  for(let a=0;a<4;a++){
   rect(x,68+a*40,5,3,paper)
   rect(x+8,59+a*40,17+random()*26,3,ink)
  }
 }
 start(notice,'#ffca29')
 rect(12,12,232,232,ink);rect(17,17,222,222,'#ffca29')
 text('ADVANCE WARNING',49,37);text('Road works',101,44)
 text('Footway open',150,35);text('08.00 – 18.00',203,37)
 start(hire,'#005e69')
 text('CYCLE',72,72,paper);text('HIRE',142,66,paper);text('Tap to unlock',212,26,paper)
 start(light,'#f8d7ac')
 const glass=g.createRadialGradient(128,132,12,128,130,160)
 glass.addColorStop(0,'#fffaeb');glass.addColorStop(1,'#ebb67e')
 g.fillStyle=glass;g.fillRect(0,0,256,256)
 start(push,ink)
 text('WAIT',53,56,gold);text('Push button',114,27,paper);text('for signal',145,26,paper)
 start(departures,'#151819')
 text('8    City          3 min',74,72,gold,'monospace')
 text('31   West End      8 min',186,72,gold,'monospace')
 start(menu,'#f2ead6')
 text('Café',49,49,ink,'Georgia');text('COFFEE',110,33)
 text('TEA',151,32);text('PASTRIES',201,30)

 for(const [tile,value] of [[16,'20'],[17,'30']] as const){
  start(tile,ruby)
  g.fillStyle=paper;g.beginPath();g.arc(128,128,93,0,2*pi);g.fill()
  text(value,139,136,ink,'Arial',128,148)
 }
 start(18,paper)
 rect(16,16,224,224,'#1459a5')
 g.fillStyle=paper;g.beginPath()
 g.moveTo(56,120);g.lineTo(128,43);g.lineTo(200,120);g.closePath();g.fill()
 rect(98,115,60,96,paper)
 start(19,ruby);rect(36,102,184,52,paper)

 const emission=document.createElement('canvas')
 emission.width=512;emission.height=640
 const e=emission.getContext('2d')!
 e.fillStyle='#000';e.fillRect(0,0,512,640)
 for(const tile of [telephone,light,routes,departures,push]){
  const x=tile%4*128,y=(tile>>2)*128
  e.globalAlpha=(tile===routes||tile===push) ? .45 : tile===telephone?.46:tile===light?.716:1
  e.drawImage(sheet,x*2,y*2,256,256,x,y,128,128)
 }
 paint.map=new T.CanvasTexture(sheet);paint.map.colorSpace=T.SRGBColorSpace
 paint.emissiveMap=new T.CanvasTexture(emission);paint.emissiveMap.colorSpace=T.SRGBColorSpace
 paint.map.anisotropy=paint.emissiveMap.anisotropy=4
 paint.emissiveMap.channel=1
 paint.emissive.setScalar(1.75)
 // DataTexture rows start at the bottom, whereas the canvas origin is at the top.
 const channels=new Uint8Array(4*5*4)
 for(let i=0;i<20;i++){
  const rough=[78,69,145,193][i]??108,metal=[40,172,0,0][i]??10
  channels.set([0,rough,metal,255],4*((4-(i>>2))*4+i%4))
 }
 const surface=new T.DataTexture(channels,4,5)
 surface.needsUpdate=true
 paint.roughnessMap=paint.metalnessMap=surface
 paint.roughness=paint.metalness=1
 return paint
}

// Append parts directly into one indexed mesh per fitting. Flat faces keep
// their own normals. Turned profiles have smooth normals around each ring.
export class Parts{
 private positions:number[]=[]
 private normals:number[]=[]
 private colors:number[]=[]
 private uv:number[]=[]
 private litUV:number[]=[]
 private indices:number[]=[]
 private cos=1
 private sin=0
 private color=new T.Color()
 constructor(readonly close:boolean){}
 facing(yaw:number){this.cos=Math.cos(yaw);this.sin=Math.sin(yaw)}
 private vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,tile:number){
  const c=this.cos,s=this.sin
  this.positions.push(c*x+s*z,y,c*z-s*x)
  this.normals.push(c*nx+s*nz,ny,c*nz-s*nx)
  const ao=.72+.28*Math.min(1,Math.max(0,y*2.1))
  this.colors.push(this.color.r*ao,this.color.g*ao,this.color.b*ao)
  const s0=(tile%4+.04+.92*u)/4,t0=(4-(tile>>2)+.04+.92*v)/5
  this.uv.push(s0,t0)
  // A distant picket can be less than a pixel wide. Keep its derivatives
  // out of the emission atlas so white sign mips never light up the iron.
  if(tile===telephone||tile===light||tile===routes||tile===departures||tile===push)this.litUV.push(s0,t0)
  else this.litUV.push(.125,.9)
 }
 quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,color:number,tile=enamel){
  const k=this.positions.length/3
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],p=d[0]-a[0],q=d[1]-a[1],r=d[2]-a[2]
  const x=v*r-w*q,y=w*p-u*r,z=u*q-v*p,l=Math.hypot(x,y,z)
  this.color.setHex(color)
  const du=tile>matte ? .5 : Math.min(.5,Math.hypot(u,v,w)*.58)
  const dv=tile>matte ? .5 : Math.min(.5,Math.hypot(p,q,r)*.58)
  this.vertex(...a,x/l,y/l,z/l,.5-du,.5-dv,tile);this.vertex(...b,x/l,y/l,z/l,.5+du,.5-dv,tile)
  this.vertex(...c,x/l,y/l,z/l,.5+du,.5+dv,tile);this.vertex(...d,x/l,y/l,z/l,.5-du,.5+dv,tile)
  this.indices.push(k,k+1,k+2,k+2,k+3,k)
 }
 panel(x:number,y:number,z:number,w:number,h:number,tile:number,color=0xffffff){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
  this.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],color,tile)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,tile=enamel,topScale=1){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,a=z-d/2
  const L=x-w*topScale/2,R=x+w*topScale/2,F=z+d*topScale/2,A=z-d*topScale/2
  this.quad([l,b,f],[r,b,f],[R,t,F],[L,t,F],color,tile)
  this.quad([r,b,a],[l,b,a],[L,t,A],[R,t,A],color,tile)
  this.quad([r,b,f],[r,b,a],[R,t,A],[R,t,F],color,tile)
  this.quad([l,b,a],[l,b,f],[L,t,F],[L,t,A],color,tile)
  this.quad([L,t,F],[R,t,F],[R,t,A],[L,t,A],color,tile)
  this.quad([l,b,a],[r,b,a],[r,b,f],[l,b,f],color,tile)
 }
 // Profile points are [height, radius]. Front-facing profiles use depth
 // instead of height, e.g. lenses and the open, semicircular signal hoods.
 turn(x:number,z:number,profile:[number,number][],n:number,color:number,tile=enamel,frontY?:number,arc=pi*2,aspect=1){
  this.color.setHex(color)
  for(let j=1;j<profile.length;j++){
   const [a,r]=profile[j-1],[b,s]=profile[j]
   const l=Math.hypot(b-a,r-s),ny=(r-s)/l,nr=(b-a)/l
   const du=Math.min(1,arc*Math.max(r,s)),dv=Math.min(1,l)
   for(let i=0;i<=n;i++){
    const k=this.positions.length/3,angle=pi+(i/n-.5)*arc
    const u=Math.sin(angle),v=Math.cos(angle)
    for(let end=0;end<2;end++){
     const h=end?b:a,t=end?s:r,tx=.5+(i/n-.5)*du,ty=.5+(end-.5)*dv
     if(frontY===undefined)this.vertex(x+t*u,h,z+t*v,u*nr,ny,v*nr,tx,ty,tile)
     else {
      const len=Math.hypot(u*nr,v*nr/aspect,ny)
      this.vertex(x+t*u,frontY-t*v*aspect,z+h,u*nr/len,-v*nr/aspect/len,ny/len,tx,ty,tile)
     }
    }
    if(i&&r)this.indices.push(k-2,k,k+1)
    if(i&&s)this.indices.push(k+1,k-1,k-2)
   }
  }
 }
 rod(a:XYZ,b:XYZ,r:number,color:number,tile=enamel,n=this.close?6:4){
  this.color.setHex(color)
  const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  const u=new T.Vector3(Math.abs(axis.x)<.8?1:0,Math.abs(axis.x)<.8?0:1,0).cross(axis).normalize()
  const v=new T.Vector3().crossVectors(axis,u)
  const dv=Math.min(1,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))*.5
  for(let i=0;i<=n;i++){
   const k=this.positions.length/3,c=Math.cos(pi*2*i/n),s=Math.sin(pi*2*i/n)
   const x=u.x*c+v.x*s,y=u.y*c+v.y*s,z=u.z*c+v.z*s
   const tx=.5+(i/n-.5)*Math.min(1,2*pi*r)
   this.vertex(a[0]+r*x,a[1]+r*y,a[2]+r*z,x,y,z,tx,.5-dv,tile)
   this.vertex(b[0]+r*x,b[1]+r*y,b[2]+r*z,x,y,z,tx,.5+dv,tile)
   if(i)this.indices.push(k-2,k,k+1,k+1,k-1,k-2)
  }
 }
 disc(y:number,z:number,r:number,n:number,tile:number){
  const centre=this.positions.length/3
  this.color.setHex(0xffffff)
  this.vertex(0,y,z,0,0,1,.5,.5,tile)
  for(let k=0;k<=n;k++){
   const x=Math.cos(2*pi*k/n),v=Math.sin(2*pi*k/n)
   this.vertex(x*r,y+v*r,z,0,0,1,.5+x*.5,.5+v*.5,tile)
   if(k)this.indices.push(centre,centre+k,centre+k+1)
  }
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('uv1',new T.Float32BufferAttribute(this.litUV,2))
  g.setIndex(this.indices)
  g.computeBoundingSphere()
  return g
 }
}

function roadSign(p:Parts,tile:number){
 const n=p.close?32:12,h=2.512
 p.turn(0,0,[[-.083,.043],[2.742,.043],[2.753,0]],p.close?10:5,0x474a49,alloy)
 if(tile===18){
  p.box(0,h,.071,.632,.632,.031,steel,alloy)
  p.panel(0,h,.088,.624,.624,tile)
 }else{
  p.turn(0,0,[[.056,0],[.056,.314],[.087,.314],[.089,.305]],n,steel,alloy,h)
  p.disc(h,.09,.306,n,tile)
 }
 if(p.close){
  p.turn(0,0,[[0,.061],[.112,.061],[.147,.042]],12,iron)
  for(const y of [h-.132,h+.132]){
   p.box(0,y,.05,.392,.041,.026,steel,alloy)
   p.turn(0,0,[[y-.014,.047],[y+.014,.047]],12,steel,alloy)
   p.turn(0,0,[[.091,.007],[.097,.007],[.098,0]],6,iron,alloy,y)
  }
 }
}
function postbox(p:Parts){
 const n=p.close?24:10
 p.turn(0,0,[[-.09,.245],[.2,.245],[.225,.229]],n,iron)
 p.turn(0,0,[[.225,.229],[1.234,.229],[1.25,.27],[1.3,.27],[1.34,.239],[1.37,.19],[1.4,0]],n,red)
 p.box(0,1.078,.214,.30,.094,.045,0x8f1718)
 p.panel(0,1.08,.238,.265,.056,matte,black)
 p.box(0,1.144,.21,.335,.044,.109,red)
 p.box(0,.848,.224,.172,.238,.037,0x94151b)
 p.panel(0,.848,.244,.15,.21,collections)
 if(!p.close)return
 for(const h of [.236,1.22,1.312])p.turn(0,0,[[h,.229],[h+.015,.249],[h+.026,.229]],n,0xb81b20)
 // Door inset, raised jambs, exposed hinge pins and a brass key plate.
 for(const s of [-1,1]){
  p.box(s*.18,.654,.143,.009,.797,.009,0x6b1317)
  p.box(s*.172,.65,.153,.012,.79,.01,red)
  p.turn(-.177,.15,[[.62+s*.254,.017],[.71+s*.254,.017],[.71+s*.254,0]],8,0xa31a1c)
 }
 p.turn(.159,.154,[[0,.023],[.022,.023],[.022,0]],10,brass,alloy,.654)
 p.panel(.159,.654,.178,.006,.022,matte,black)
 p.box(0,.61,.228,.079,.087,.014,0x9b1014)
 p.panel(0,.61,.236,.06,.064,matte,ivory)
 for(const x of [-.051,.051])p.box(x,.612,.223,.013,.11,.012,red)
}

function phonebox(p:Parts){
 const dark=0x9c161a
 p.box(0,.008,0,.927,.188,.927,iron)
 p.box(0,.178,0,.902,.17,.902,red)
 p.box(0,1.151,-.417,.819,1.78,.043,dark)
 // The rear is a solid casting with recessed service doors, hinge straps
 // and ventilation slots. Never place a fourth pane through the telephone.
 for(const x of [-.321,.321])p.box(x,1.151,-.448,.041,1.712,.031,red)
 for(const y of [.338,.881,1.964])p.box(0,y,-.448,.654,.044,.031,red)
 for(const [y,h] of [[.61,.438],[1.427,.96]]){
  p.box(0,y,-.447,.545,h,.028,red)
  if(p.close){
   for(const s of [-1,1]){
    p.box(.239*s,y,-.462,.018,h-.066,.009,dark)
    p.box(0,y+s*(h*.5-.039),-.462,.484,.018,.009,dark)
    p.box(.272,y+s*(h*.5-.081),-.47,.078,.026,.021,dark)
   }
  }
 }
 if(p.close){
  for(let i=0;i<5;i++){
   p.box(0,.511+i*.052,-.462,.339,.019,.012,0x59161a)
   p.box(0,.521+i*.052,-.471,.356,.011,.023,red)
  }
  p.box(0,1.278,-.464,.285,.129,.021,dark)
  p.box(0,1.278,-.478,.22,.089,.009,brass,alloy)
 }
 for(const x of [-.412,.412])for(const z of [-.412,.412]){
  p.box(x,1.15,z,.09,1.782,.09,red)
  if(p.close)p.box(x,2.033,z,.106,.074,.106,dark)
 }
 // Kiosk lights are divided into eight courses, with a wider centre pane.
 for(const a of [0,pi/2,-pi/2]){
  p.facing(a)
  for(const x of [-.213,.213])p.box(x,1.149,.428,.026,1.775,.047,red)
  for(let k=0;k<=8;k++)p.box(0,.28+k*.216,.431,.734,.026,.039,red)
  if(p.close){
   for(const x of [-.341,.341])p.box(x,1.145,.437,.052,1.786,.045,red)
   p.box(0,.28,.451,.72,.048,.027,dark)
  }
 }
 p.facing(0)
 p.box(0,2.131,0,.907,.206,.907,red)
 for(let i=0;i<4;i++){
  p.facing(pi*i/2)
  p.panel(0,2.138,.455,.736,.146,matte,dark)
  p.panel(0,2.139,.457,.71,.122,telephone)
  if(p.close){
   for(const y of [2.048,2.225])p.box(0,y,.455,.936,.018,.029,dark)
   for(const x of [-.38,.38])p.box(x,2.132,.45,.02,.159,.028,red)
  }
 }
 p.facing(0)
 p.box(0,2.25,0,.94,.04,.94,red)
 p.box(0,2.292,0,.914,.044,.914,red,enamel,.889)
 p.box(0,2.339,0,.812,.05,.812,red,enamel,.674)
 p.box(0,2.379,0,.547,.03,.547,red,enamel,.44)
 p.box(0,2.008,0,.434,.034,.3,ivory,light)
 p.box(0,1.329,-.333,.376,.527,.128,iron)
 p.box(0,.987,-.283,.695,.045,.25,0x373131,timber)
 if(!p.close)return
 p.box(.339,1.207,.491,.024,.223,.021,brass,alloy)
 for(const y of [1.108,1.306])p.box(.339,y,.472,.049,.033,.063,brass,alloy)
 for(const y of [.428,1.72])p.turn(-.367,.465,[[y,.018],[y+.093,.018],[y+.093,0]],8,brass,alloy)
 p.panel(.053,1.335,-.268,.231,.437,alloy,steel)
 p.panel(.052,1.474,-.265,.168,.064,matte,0x38484b)
 for(let i=0;i<12;i++)p.box(.008+(i%3)*.042,1.368-Math.floor(i/3)*.045,-.259,.035,.032,.018,black)
 // Receiver, cradle and the slack loop of armoured flex.
 p.rod([-.129,1.18,-.202],[-.129,1.432,-.202],.027,black)
 for(const y of [1.201,1.429])p.rod([-.129,y,-.194],[-.129,y,-.285],.044,black)
 for(let i=0;i<9;i++){
  const pt=(j:number):XYZ=>[-.148+j*.037,1.189-.152*Math.sin(pi*j/9),-.205-j*.006]
  p.rod(pt(i),pt(i+1),.007,steel,alloy,4)
 }
 p.panel(0,1.797,-.391,.282,.314,matte,ivory)
 p.panel(0,1.917,-.39,.245,.018,matte,red)
 for(let i=0;i<7;i++)p.panel(0,1.88-i*.029,-.39,.2+Math.sin(i)*.033,.005,matte,iron)
}

function phoneGlass(p:Parts){
 for(const a of [0,pi/2,-pi/2]){
  p.facing(a)
  p.panel(0,1.143,.428,.744,1.746,matte)
 }
}

function bollard(p:Parts){
 const n=p.close?12:5
 p.turn(0,0,p.close?[[-.095,.101],[.087,.101],[.107,.085],[.194,.085],[.213,.071],[.708,.066],[.736,.083],[.761,.083]]
  :[[-.095,.096],[.761,.073]],n,iron)
 p.turn(0,0,[[.761,.075],[.833,.075]],n,0xe6ded1,alloy)
 p.turn(0,0,p.close?[[.833,.082],[.852,.082],[.866,.069],[.909,.069],[.953,.046],[.965,0]]
  :[[.833,.076],[.923,.072],[.969,0]],n,iron)
 if(p.close)for(const y of [.095,.728,.836])p.turn(0,0,[[y,.086],[y+.01,.086]],n,brass,alloy)
}

function bin(p:Parts){
 const n=p.close?20:8
 p.turn(0,0,[[-.076,.249],[.085,.265],[.127,.282],[.631,.282],[.655,.288]],n,iron)
 p.turn(0,0,[[.655,.288],[.681,.288]],n,brass,alloy)
 p.turn(0,0,[[.681,.288],[.851,.286],[.953,.247],[1.015,.153],[1.043,0]],n,iron)
 for(const a of [0,pi]){
  p.facing(a)
  // Pierced cap, raised lip and a small brass label on the door.
  p.turn(0,.238,[[0,.139],[.054,.154],[.06,.133],[.06,0]],p.close?16:7,black,matte,.842,pi*2,.605)
  if(!p.close)continue
  p.turn(0,.295,[[0,.145],[.007,.139],[.006,.127]],16,0x505454,alloy,.842,pi*2,.605)
  p.panel(0,.553,.284,.193,.057,litter)
  p.turn(0,.28,[[0,.02],[.009,.02],[.011,0]],8,brass,alloy,.405)
  p.panel(0,.405,.293,.004,.019,matte,black)
  for(const x of [-.211,.211])p.box(x,.377,.189,.014,.485,.014,black)
 }
 p.facing(0)
 if(p.close){
  p.turn(0,0,[[.124,.283],[.141,.283]],n,brass,alloy)
  for(const y of [.06,.168,.616,.708])p.turn(0,0,[[y,.256],[y+.013,.295],[y+.02,.256]],n,iron)
 }
}

const lampY=[3.14,2.844,2.548]
function signal(p:Parts){
 p.turn(0,-.145,[[-.12,.068],[.08,.05],[3.306,.046],[3.306,0]],p.close?10:6,iron)
 p.box(0,2.842,-.043,.458,1.003,.042,0x5f635f)
 p.panel(0,2.842,-.02,.43,.977,matte,0xe7e5d9)
 p.box(0,2.842,.006,.371,.93,.055,black)
 for(const y of lampY){
  p.turn(0,0,[[.028,.131],[.065,.113],[.065,0]],p.close?16:8,0x25292a,enamel,y)
  // The visor is hollow so the active lens stays visible down the approach.
  p.turn(0,0,[[.034,.134],[.237,.128],[.237,.12],[.034,.126]],p.close?10:5,iron,enamel,y,pi*1.14)
 }
 p.box(0,1.101,-.035,.162,.272,.128,0xffb415)
 p.panel(0,1.101,.031,.135,.246,push)
 if(!p.close)return
 p.turn(0,.035,[[0,.032],[.015,.032],[.022,0]],12,steel,alloy,1.031)
 for(const y of [2.432,3.248]){
  p.box(0,y,-.113,.129,.044,.182,iron)
  p.turn(0,-.145,[[y-.025,.055],[y+.025,.055]],10,steel,alloy)
 }
 p.turn(0,-.145,[[.12,.056],[.137,.056]],10,steel,alloy)
}

function stop(p:Parts){
 const n=p.close?10:5
 p.turn(0,0,[[-.083,.049],[.231,.049],[.234,.033],[3.375,.033],[3.375,0]],n,0x838e92,alloy)
 p.box(0,2.953,0,.577,.78,.102,0x9d141e)
 p.box(0,1.438,0,.412,.724,.117,steel,alloy)
 for(const angle of [0,pi]){
  p.facing(angle)
  p.panel(0,2.956,.053,.553,.756,flag)
  p.panel(0,1.438,.06,.385,.699,timetable)
 }
 if(p.close){
  for(const h of [.239,1.023,1.846,2.471])p.turn(0,0,[[h,.038],[h+.032,.038]],n,iron)
  p.turn(0,0,[[3.373,.056],[3.388,.056],[3.429,0]],n,red)
 }
}

function shelter(p:Parts){
 // Raised red fascia, slim solar roof and illuminated internal strip.
 p.box(0,2.452,0,3.791,.125,1.408,red)
 p.box(0,2.551,0,3.742,.076,1.372,0x383e44,enamel,.948)
 p.box(0,2.379,-.02,3.67,.027,1.25,0xa0a7a4,alloy)
 p.box(-.35,2.349,-.191,2.468,.036,.122,ivory,light)
 for(const x of [-1.732,-.57,.57,1.732]){
  p.box(x,1.145,-.536,.071,2.452,.09,iron)
  if(p.close){
   p.box(x,.092,-.536,.115,.213,.137,0x41484c)
   p.box(x,2.32,0,.062,.083,1.169,steel,alloy)
   p.rod([x,2.044,-.523],[x,2.296,.226],.024,0x7c8283,alloy)
  }
 }
 for(const h of [.18,2.26])p.box(0,h,-.536,3.481,.05,.05,iron)
 // Glass return on one end, a double-sided route map case on the other.
 p.box(-1.732,1.145,.51,.07,2.452,.068,iron)
 p.box(-1.732,.18,0,.042,.05,1.069,iron)
 p.box(1.732,1.145,.51,.07,2.452,.068,iron)
 p.box(1.732,1.236,0,.124,2.135,1.021,iron)
 for(const a of [-1,1]){
  p.facing(a*pi/2)
  p.panel(0,1.213,1.732*a+.064,.904,1.87,routes)
 }
 p.facing(0)
 p.box(-.456,.491,-.265,2.193,.086,.328,0x94181b)
 p.box(-.456,.536,-.265,2.176,.027,.31,red)
 for(const x of [-1.384,.472])p.box(x,.22,-.284,.092,.541,.22,iron)
 if(!p.close)return
 p.box(1.031,2.129,-.427,1.029,.313,.112,iron)
 p.panel(1.031,2.129,-.369,.951,.245,departures)
 p.box(1.033,1.356,-.493,.739,.903,.051,iron)
 p.panel(1.033,1.356,-.464,.693,.847,timetable)
 for(const x of [-1.53,-.812,-.096,.622]){
  p.rod([x,.488,-.113],[x,.649,-.264],.021,iron)
  p.rod([x,.649,-.264],[x,.649,-.526],.021,iron)
 }
 for(const h of [.956,1.356]){
  p.box(-.577,h,-.532,2.307,.024,.017,ivory)
  p.box(-1.732,h,0,.017,.024,1.041,ivory)
 }
 for(let i=-3;i<=3;i++)p.box(i*.48,2.598,0,.415,.015,1.116,0x354454,alloy)
}

function shelterGlass(p:Parts){
 p.panel(0,1.215,-.536,3.458,2.079,matte)
 p.facing(-pi/2)
 p.panel(0,1.215,1.732,1.046,2.079,matte)
}

function bench(p:Parts){
 for(let i=0;i<5;i++){
  const k=(i-2)
  p.box(0,.433+.004*k*k,.052+k*.104,1.875,.044,.095,0x966644+(i%3)*0x050301,timber)
 }
 for(let i=0;i<4;i++)p.box(0,.59+i*.102,-.224-i*.021,1.875,.094,.047,0x9e6c4c-(i%3)*0x050402,timber)
 for(const x of [-.712,.712]){
  p.box(x,.404,.056,.055,.057,.502,iron)
  p.rod([x,-.095,-.087],[x,.922,-.321],.037,iron)
  p.rod([x,-.095,.251],[x,.411,.188],.036,iron)
  if(!p.close)continue
  p.rod([x,.449,.242],[x,.594,.224],.023,iron)
  p.rod([x,.594,.224],[x,.643,.18],.023,iron)
  p.rod([x,.643,.18],[x,.656,-.217],.023,iron)
  p.rod([x,.242,-.157],[x,.194,.217],.022,iron)
  for(const z of [-.109,.243])p.box(x,.021,z,.122,.052,.103,iron)
  for(let i=0;i<4;i++)p.turn(x,-.198-i*.021,[[0,.01],[.004,0]],6,steel,alloy,.59+i*.102)
 }
 if(p.close)p.rod([-.712,.23,-.149],[.712,.23,-.149],.017,iron)
}

function dock(p:Parts,count=6,terminal=true){
 const reach=(count-1)*.4
 p.box(0,-.032,0,count*.8-.029,.152,.482,iron)
 for(let i=0;i<count;i++){
  const x=.8*i-reach
  p.box(x,.396,0,.166,.713,.245,0x464f53,alloy)
  p.box(x,.765,0,.224,.202,.312,0x036c79)
  p.panel(x,.761,.158,.116,.109,matte,black)
  if(!p.close)continue
  p.box(x,.803,.159,.089,.016,.013,0x88e6af,light)
  p.box(x,.878,0,.217,.035,.31,iron,enamel,.84)
  p.box(x,.188,.081,.138,.261,.189,black)
  for(const side of [-1,1]){
   p.box(x+.078*side,.766,.17,.032,.146,.096,iron)
   p.box(x+.11*side,.079,0,.048,.073,.343,steel,alloy)
  }
 }
 if(!terminal)return
 p.box(-reach-.284,.79,-.123,.107,1.578,.103,iron)
 p.box(-reach-.194,1.453,-.109,.383,.521,.111,0x045661)
 p.panel(-reach-.194,1.453,-.05,.353,.492,hire)
}

function cycle(p:Parts){
 for(const end of [-1,1]){
  for(const side of [-1,1]){
   p.rod([end*.409,-.085,side*.33+.823],[end*.409,.73,side*.33+.823],.03,steel,alloy)
  }
  p.rod([end*.409,.73,.493],[end*.409,.73,1.153],.034,steel,alloy)
 }
}

function railing(p:Parts){
 // A 2.5 m bay. Share the top and bottom rails across all the pickets.
 p.box(0,.152,0,2.5,.044,.047,iron)
 p.box(0,.89,0,2.5,.044,.058,iron)
 for(const x of [-1.221,1.221]){
  p.box(x,.417,0,.054,1.172,.054,iron)
  if(p.close){
   p.box(x,.993,0,.077,.056,.077,iron)
   p.turn(x,0,[[1.018,.019],[1.055,.049],[1.083,.041],[1.118,0]],7,iron)
   p.box(x,.081,0,.089,.163,.089,iron)
  }
 }
 for(let i=-7;i<=7;i++){
  const x=i*.152
  p.rod([x,.161,0],[x,1.002,0],.014,iron,enamel,p.close?5:3)
  if(p.close)p.turn(x,0,[[.974,.014],[.993,.032],[1.071,0]],4,iron)
 }
}

function cafe(p:Parts){
 const n=p.close?24:9
 p.turn(0,0,[[-.044,.241],[.041,.241],[.094,.055],[.688,.041],[.711,.135]],n,iron)
 p.turn(0,0,[[.711,0],[.711,.34],[.751,.34],[.751,0]],n,0xd7c3a5,matte)
 for(const s of [-1,1]){
  const x=.648*s
  for(const z of [-.187,.187]){
   p.rod([x+.193*s,-.045,z],[x-.156*s,.474,z],.018,iron)
   p.rod([x-.19*s,-.045,z],[x+.175*s,.464,z],.018,iron)
   p.rod([x+.154*s,.42,z],[x+.261*s,.879,z],.017,iron)
  }
  for(let i=0;i<4;i++)p.box(x+(i-1.5)*.092,.464,0,.085,.027,.427,0x974e34,timber)
  for(let i=0;i<2;i++)p.box(x+(.214+i*.025)*s,.713+i*.098,0,.031,.079,.454,0xb86b47,timber)
  if(!p.close)continue
  p.rod([x+.133*s,.088,-.192],[x+.133*s,.088,.192],.012,iron)
  for(const z of [-.187,.187])p.box(x,.436,z,.371,.021,.026,iron)
 }
 if(!p.close)return
 p.turn(0,0,[[.715,.341],[.74,.341]],n,brass,alloy)
 p.box(.053,.835,-.137,.126,.168,.029,0x733e28,timber)
 p.panel(.053,.835,-.12,.114,.155,menu)
 p.turn(-.152,.057,[[.751,.072],[.766,.083],[.767,0]],14,ivory,matte)
 p.turn(-.152,.057,[[.767,.029],[.845,.044],[.845,.037],[.837,.037]],14,ivory,matte)
 p.turn(-.152,.057,[[.837,.037],[.837,0]],14,0x402a21,matte)
 p.rod([-.117,.823,.057],[-.085,.823,.057],.007,ivory)
 p.rod([-.085,.823,.057],[-.102,.785,.057],.007,ivory)
 p.rod([-.102,.785,.057],[-.127,.785,.057],.007,ivory)
}

function planter(p:Parts){
 p.box(0,-.012,0,1.243,.18,.514,iron)
 p.box(0,.304,0,1.279,.477,.541,0x81503c,timber,1.194)
 p.box(0,.546,0,1.547,.052,.666,0x613b2c,timber)
 p.box(0,.573,0,1.452,.009,.583,0x30271d,matte)
 if(p.close){
  for(const a of [0,pi]){
   p.facing(a)
   for(let i=0;i<5;i++)p.box(0,.118+i*.093,.281+i*.01,1.31+i*.052,.083,.018,0x915a3e+i*0x020301,timber)
   for(const side of [-1,1]){
    p.rod([side*.626,.06,.273],[side*.754,.554,.323],.021,0x433830,alloy)
    for(const h of [.139,.468])p.turn(side*(.605+h*.26),.285+h*.104,[[0,.012],[.012,0]],7,brass,alloy,h)
   }
  }
  p.facing(0)
 }
 // A clipped shrub under loose sprays of leaves. Keep the same outer
 // silhouette at both densities. Vary individual heights, azimuths and tips.
 const greens=[0x3b5631,0x566933,0x325039,0x49603e,0x254637,0x779149,0x6f8243]
 const random=randomStream(613)
 for(let i=0;i<8;i++){
  const x=-.534+Math.floor(i/2)*.356,z=i%2 ? .096 : -.096
  const h=.921+.132*random()
  p.turn(x,z,[[.569,.137],[.739,.223],[h-.075,.192],[h,.108],[h+.014,0]],p.close?8:5,greens[i%5],matte)
 }
 if(!p.close)return
 for(let i=0;i<544;i++){
  const angle=random()*2*pi,side=i%3!==0
  const c=Math.cos(angle),s=Math.sin(angle),width=.024+random()*.027
  const x=-.534+(i%4)*.356+c*(side ? .166 : .083)
  const z=(s<0?-.096:.096)+s*(side ? .166 : .053)
  const h=side ? .672+random()*.191 : .851+random()*.104
  const len=.084+random()*.029,up=side ? random()*.17-.08 : .072+random()*.081
  const a:XYZ=[x,h-.042,z],b:XYZ=[x+c*len*.79-s*width,h+up*.54,z+s*len*.79+c*width]
  const d:XYZ=[b[0]+2*s*width,b[1]-.021,b[2]-2*c*width],tip:XYZ=[x+c*len,h+up,z+s*len]
  const color=greens[Math.floor(random()*greens.length)]
  p.quad(a,b,tip,d,color,matte);p.quad(a,d,tip,b,color,matte)
 }
}

function works(p:Parts){
 const orange=0xd84017
 for(const s of [-1,1]){
  const x=s*.755
  p.box(x,.021,0,.204,.147,.636,iron)
  p.box(x,.602,0,.074,1.077,.079,orange)
  p.turn(x,0,[[1.144,.071],[1.238,.061],[1.25,0]],p.close?10:6,0xf6a620,light)
 }
 for(const y of [.354,1.014]){
  p.box(0,y,0,1.946,.159,.094,orange)
  for(let i=-2;i<=2;i++)p.box(.396*i,y,0,.194,.119,.099,ivory,matte)
 }
 p.box(0,.715,.097,1.038,.671,.059,iron)
 p.panel(0,.715,.129,1.003,.636,notice)
 for(const s of [-1,1]){
  const x=s*.921
  p.box(x,.003,.187,.254,.09,.25,iron)
  const n=p.close?9:5
  p.turn(x,.187,[[.048,.116],[.28,.072]],n,orange)
  p.turn(x,.187,[[.28,.072],[.422,.047]],n,ivory,matte)
  p.turn(x,.187,[[.422,.047],[.563,.022],[.563,0]],n,orange)
  if(p.close){
   p.rod([s*.754,.551,-.033],[s*.754,.051,-.228],.017,steel,alloy)
   for(const y of [.251,.486,.9])p.box(s*.754,y,0,.091,.052,.091,iron)
   p.box(s*.386,.682,.044,.036,.564,.04,steel,alloy)
  }
 }
}

function scaffold(p:Parts){
 // The first working platform is raised, leaving a clear through path.
 const silver=0x979b9a,yellow=0xf3bc2f
 for(const x of [-2.398,0,2.398])for(const z of [-.659,.659]){
  p.box(x,-.027,z,.184,.159,.173,0x62503a,timber)
  p.rod([x,.029,z],[x,8.515,z],.027,silver,alloy)
  p.turn(x,z,[[.094,.052],[2.11,.052],[2.11,.028]],p.close?7:4,yellow)
  if(p.close){
   p.box(x,.063,z,.141,.038,.12,iron)
   for(const h of [.311,1.265,1.943])p.turn(x,z,[[h,.054],[h+.086,.054]],7,iron)
  }
 }
 for(let i=0;i<3;i++){
  const y=3.083+i*2.145
  p.box(0,y,0,4.962,.092,1.268,0xa58059,timber)
  p.box(0,y+.121,.652,4.927,.166,.029,0x765038,timber)
  for(const z of [-.667,.667]){
   for(const h of [-.063,.581,1.029])p.rod([-2.48,y+h,z],[2.48,y+h,z],.027,silver,alloy)
  }
  for(const x of [-2.399,2.399])p.rod([x,y+.993,-.729],[x,y+.993,.729],.022,silver,alloy)
  for(const x of [-2.391,0,2.391]){
   p.rod([x,y-.119,-.744],[x,y-.119,.744],.028,silver,alloy)
   if(p.close){
    for(const h of [-.083,.579,1.034])p.box(x,y+h,.667,.084,.097,.096,0x676b65,alloy)
    p.rod([x,y-.58,-.66],[x,y-.12,-.252],.019,silver,alloy)
   }
  }
  if(i>0){
   for(const side of [-1,1])p.rod([side*2.398,y+.12,.704],[0,y-2.118,.704],.025,silver,alloy)
   p.box(0,y+.587,.626,4.775,.921,.018,0x254d76,matte)
   if(p.close)for(let j=-9;j<=9;j++)p.box(j*.244,y+.56,.643,.012,.904,.016,0x345985,matte)
  }
  if(p.close)for(let j=-2;j<=2;j++)p.box(0,y+.052,j*.245,4.919,.014,.238,0xa77a4e+j*0x050303,timber)
 }
}

const designs=new Map<string,(p:Parts)=>void>(Object.entries({
 twenty:(p:Parts)=>roadSign(p,16),thirty:(p:Parts)=>roadSign(p,17),oneway:(p:Parts)=>roadSign(p,18),noentry:(p:Parts)=>roadSign(p,19),
 postbox,phonebox,stop,shelter,signal,bollard,bin,bench,dock,dock2:(p:Parts)=>dock(p,2),extension:(p:Parts)=>dock(p,2,false),cycle,railing,planter,cafe,works,scaffold
}))

// InstancedMesh capacity cannot grow in place. Retain its buffers across
// movements and tile swaps, growing geometrically on new high-water marks.
class Batch{
 private mesh?:T.InstancedMesh
 readonly triangles:number
 readonly geometry:T.BufferGeometry
 count=0
 constructor(private scene:T.Scene,private name:string,private material:T.Material,source:Parts|T.BufferGeometry){
  this.geometry=source instanceof Parts?source.geometry():source
  this.triangles=this.geometry.index!.count/3
 }
 reserve(count:number){
  if(this.mesh&&this.mesh.instanceMatrix.count>=count)return
  this.mesh?.removeFromParent()
  this.mesh?.dispose()
  const size=2**Math.ceil(Math.log2(Math.max(8,count)))
  const m=this.mesh=new T.InstancedMesh(this.geometry,this.material,size)
  m.name='fittings/'+this.name
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.castShadow=m.receiveShadow=!this.material.transparent&&this.material instanceof T.MeshStandardMaterial
  this.scene.add(m)
 }
 write(matrix:T.Matrix4,color?:T.Color,falling?:FallingInstances,hit?:Fall){
  const m=this.mesh!
  if(hit)falling?.attach(m,this.count,hit,matrix)
  m.setMatrixAt(this.count,matrix)
  if(color)m.setColorAt(this.count,color)
  this.count++
 }
 upload(){
  const m=this.mesh
  if(!m)return
  m.count=this.count
  m.visible=this.count>0
  if(!m.visible)return
  m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
  m.computeBoundingSphere()
 }
}

type Model={near:Batch,far:Batch,glass?:Batch,width:number}
type Cell={id:string,i:number,j:number,props?:Prop[]}
type Placement={prop:Prop,model:Model,d2:number,body:Batch}
const radius=198,detail=58
export function fittings(scene:T.Scene,w:TileWorld){
 const falling=new FallingInstances()
 const paint=finish()
 const glass=new T.MeshStandardMaterial({color:0x96bfc7,roughness:.14,metalness:.17,side:T.DoubleSide,
  transparent:true,opacity:.28,depthWrite:false})
 glass.forceSinglePass=true
 const matrix=new T.Matrix4(),scale=new T.Vector3(1,1,1)
 const models=new Map<string,Model>()
 const batches:Batch[]=[]
 function modelFor(kind:string){
  const existing=models.get(kind)
  if(existing)return existing
  const build=designs.get(kind)
  if(!build)return
  const near=new Parts(true),far=new Parts(false)
  build(near);build(far)
  const model:Model={
   near:new Batch(scene,kind+'/near',paint,near),
   far:new Batch(scene,kind+'/far',paint,far),
   width:kind==='scaffold'?5:kind==='railing'?2.5:0
  }
  batches.push(model.near,model.far)
  if(kind==='phonebox'||kind==='shelter'){
   const windows=new Parts(true)
   if(kind==='phonebox')phoneGlass(windows)
   else shelterGlass(windows)
   model.glass=new Batch(scene,kind+'/glass',glass,windows)
   batches.push(model.glass)
  }
  models.set(kind,model)
  return model
 }
 // Prepare templates at scene construction so the first drive through a
 // dense tile only has to populate the visible instance buffers.
 for(const kind of designs.keys())modelFor(kind)

 // Only the illuminated disks change with simulation time. The black
 // backboards, hoods, dark lenses and crossing boxes stay in static batches.
 const lit=new Batch(scene,'signal/lit',new T.MeshBasicMaterial(),new T.CircleGeometry(.098,20))
 const lamps=[new T.Color(5.3,.07,.016),new T.Color(5.6,1.9,.025),new T.Color(.035,4.6,1.73)]
 const signals:Prop[]=[],phases:ReturnType<typeof signalPhase>[]=[]
 function lights(seconds:number,dirty:boolean){
  for(let i=0;i<signals.length;i++){
   const phase=signalPhase(seconds,signals[i][5])
   if(phase!==phases[i])dirty=true
   phases[i]=phase
  }
  if(!dirty)return
  lit.count=0
  if(signals.length)lit.reserve(2*signals.length)
  for(let i=0;i<signals.length;i++){
   const [,x,y,z,a]=signals[i],phase=phases[i]
   matrix.makeRotationY(a)
   for(let k=0;k<3;k++){
    if(k===0&&phase!=='red'&&phase!=='redAmber')continue
    if(k===1&&phase!=='amber'&&phase!=='redAmber')continue
    if(k===2&&phase!=='green')continue
    lit.write(matrix.setPosition(x+.069*Math.sin(a),y+lampY[k],z+.069*Math.cos(a)),lamps[k])
   }
  }
  lit.upload()
 }

 const cells:Cell[]=[],items:Placement[]=[]
 const origin=new T.Vector3(Infinity,0,Infinity)
 function observe(p:T.Vector3){
  let dirty=false
  if((origin.x-p.x)**2+(origin.z-p.z)**2>64){
   origin.copy(p)
   cells.length=0
   for(let i=Math.floor((p.x-radius)/250);i<=Math.floor((p.x+radius)/250);i++){
    for(let j=Math.floor((p.z-radius)/250);j<=Math.floor((p.z+radius)/250);j++){
     cells.push({id:i+'_'+j,i,j})
    }
   }
   dirty=true
  }
  // Check only the nearby tile references. A replacement can leave the
  // total loaded.size unchanged, including when the player is stationary.
  for(const cell of cells){
   const props=(w.loaded.get(cell.id) as {props?:Prop[]}|undefined)?.props
   if(cell.props!==props){cell.props=props;dirty=true}
  }
  return dirty
 }
 function rebuild(){
  falling.rebuild(w.damage)
  let count=0
  signals.length=0
  for(const b of batches)b.count=0
  for(const {i,j,props} of cells){
   if(!props)continue
   for(const prop of props){
    const [kind,x,,z]=prop
    const d2=(x-origin.x)**2+(z-origin.z)**2
    if(d2>radius*radius||i!==Math.floor(x/250)||j!==Math.floor(z/250))continue
    if(w.raceBridge&&w.raceDeck(x,z))continue
    const model=modelFor(kind)
    if(!model)continue
    const item=items[count]??(items[count]={prop,model,d2,body:model.far})
    item.prop=prop;item.model=model;item.d2=d2;item.body=model.far
    count++
   }
  }
  items.length=count
  items.sort((a,b)=>a.d2-b.d2)
  // Cover the street with full silhouettes before spending the remaining
  // geometry budget on small details, nearest first. Include paired lamps.
  let left=198000
  for(let i=0;i<items.length;i++){
   const {model,prop}=items[i]
   left-=model.far.triangles+(model.glass?.triangles??0)+(prop[0]==='signal'?2*lit.triangles:0)
   if(left<0){items.length=i;break}
  }
  for(const item of items){
   const {model,d2}=item,extra=model.near.triangles-model.far.triangles
   if(d2<detail*detail&&extra<=left){item.body=model.near;left-=extra}
   item.body.count++
   if(model.glass)model.glass.count++
  }
  for(const batch of batches){
   if(batch.count)batch.reserve(batch.count)
   batch.count=0
  }
  for(const {prop,body,model} of items){
   const [kind,x,y,z,a,span]=prop
   matrix.makeRotationY(a).setPosition(x,y,z)
   if(model.width&&span>0){scale.x=span/model.width;matrix.scale(scale)}
   if(kind==='railing'&&prop[6])matrix.elements[1]=prop[6]/2.5
   const hit=w.damage?.get(kind,x,z)
   body.write(matrix,undefined,falling,hit)
   model.glass?.write(matrix)
   if(kind==='signal'&&!hit)signals.push(prop)
  }
  for(const b of batches)b.upload()
 }
 return {
  update(pos:T.Vector3,seconds:number){
   const changed=observe(pos)||falling.changed(w.damage)
   if(changed)rebuild()
   falling.animate(w.damage)
   lights(seconds,changed)
  },
  paint,glassSample:()=>new T.InstancedMesh(models.get('phonebox')!.glass!.geometry,glass,8),async ready(){}
 }
}
