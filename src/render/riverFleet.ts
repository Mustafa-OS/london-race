import * as T from 'three/webgpu'
import type {Channel,Flight,Passage} from '../world/riverLife'

type XYZ=[number,number,number]
const {cos,sin,PI,abs,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const sides=[-1,1]
const blue=0x10314a,ink=0x10202c,teal=0x078b90,mint=0x60daca,ivory=0xf3eee1
const steel=0xb4c3c8,stone=0x71838d,tyre=0x23242a,wood=0xb87542,black=0x141a1e
const jade=0x174a41,cream=0xf8e6bc,red=0xbb3630,rust=0x89352b,orange=0xf07227
const pane=0x5485a0,lamp=0xffd489,yellow=0xffc251
const gloss=0,metal=1,light=2,matte=3
const titles=[
 ['SKYLARK','#123047'],['RIVER EXPRESS','#096466'],['WESTMINSTER','#11212b'],
 ['LARKSPUR','#153e37'],['RIVER CRUISES','#892c26'],['EASTERN REACH','#c45221'],
 ['HARBOUR WORKS','#263640']
]

const atlasHeight=2048
const decks=[
 {w:5.716,d:16.814,z:1.146}, // upper promenade
 {w:5.61,d:16.618,z:1.152},  // dining saloon
 {w:5.947,d:16.327,z:1.495}, // catamaran roof
 {w:4.798,d:14.285,z:-.3775} // work deck
]
const deckTop=(slot:number)=>704+slot*192

// Paint contact shading into the existing lettering sheet. It moves with
// each boat even between updates of the landscape shadow map.
function planking(g:CanvasRenderingContext2D,slot:number){
 const {w,d,z:mid}=decks[slot]
 g.save()
 g.translate(256,deckTop(slot)+96)
 g.beginPath();g.rect(-254,-94,508,188);g.clip()
 g.scale(496/d,176/w);g.translate(-mid,0)
 g.fillStyle=['#dfceb8','#909299','#c1c6ce','#c9cbcf'][slot]
 g.fillRect(-15,-4,30,8)
 function shade(x:number,z:number,rx:number,rz:number,alpha:number){
  g.save();g.translate(z,x);g.scale(rz,rx)
  const fade=g.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'rgba(12,16,24,'+alpha+')')
  fade.addColorStop(.46,'rgba(18,20,29,'+alpha*.76+')')
  fade.addColorStop(1,'rgba(24,28,35,0)')
  g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
 }
 if(slot===0){
  for(let i=-16;i<=16;i++){
   g.fillStyle='rgba(40,27,19,.38)';g.fillRect(-10,i*.187,22,.018)
   for(let k=-2;k<3;k++)g.fillRect(4.23*k+i%3*1.32,i*.187,.012,.187)
  }
  shade(0,-5.137,3,3.21,.81);shade(0,4.76,1.77,2.43,.86)
  for(const side of sides)for(let j=0;j<9;j++){
   const z=-2.669+j*1.249,x=side*1.746
   shade(x,z,.992,.796,.73)
   for(const t of sides)shade(x+.462*t,z+.149,.182,.226,.76)
  }
 }else if(slot===1){
  for(const s of sides)for(let i=0;i<9;i++)shade(s*1.981,-6.518+1.431*i,.956,1.063,.75)
 }else if(slot===2){
  for(let i=-1;i<=1;i++)shade(i*1.536,.465,.983,5.362,.73)
  for(const s of sides){
   shade(s*2.056,5.824,1.064,2.579,.77);shade(s*1.248,8.33,.611,1.31,.9)
  }
  shade(0,-5.67,3.457,3.403,.89)
 }else{
  for(let k=-4;k<=4;k++)shade(0,-1.413+k*.566,2.566,1.527,.641)
  shade(0,-5.987,1.16,1.149,.831);shade(0,2.159,1.957,1.667,.866)
  for(const s of sides){
   shade(s*1.566,5.796,.504,.61,.78);shade(s*.847,-5.029,.321,.628,.8)
  }
 }
 for(const s of sides)for(let i=-10;i<=10;i++)shade(s*w*.53,i,.624,1.521,.59)
 g.restore()
}

// The first four rows select surface finishes. The remaining rows hold
// original painted nameboards and destination blinds in the same draw.
function finishes(){
 const values=new Uint8Array(16*4),emission=new Uint8Array(16*4)
 for(let i=0;i<16;i++){
  values.set([255,i===metal?56:i===matte?183:87,i===metal?190:i===matte?6:39,255],4*i)
  if(i===light)emission.set([255,183,100,255],4*i)
 }
 const orm=new T.DataTexture(values,1,16),glow=new T.DataTexture(emission,1,16)
 orm.needsUpdate=glow.needsUpdate=true
 const paint=new T.MeshStandardMaterial({
  vertexColors:true,side:T.DoubleSide,roughness:1,metalness:1,roughnessMap:orm,
  metalnessMap:orm,emissive:0xfff2dc,emissiveIntensity:1.94,emissiveMap:glow
 })
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas')
  c.width=512;c.height=atlasHeight
  const g=c.getContext('2d')!
  g.fillStyle='#fff';g.fillRect(0,0,512,atlasHeight)
  for(let slot=0;slot<decks.length;slot++)planking(g,slot)
  g.textAlign='center';g.textBaseline='middle'
  for(let i=0;i<titles.length;i++){
   const [name,colour]=titles[i],y=i*96
   g.fillStyle=colour;g.fillRect(0,y,512,96)
   g.fillStyle=i===2?'#ffc457':'#fffaed'
   g.font=i===2?'bold 62px monospace':'bold 54px Arial'
   g.fillText(name,256,y+50,464)
  }
  paint.map=new T.CanvasTexture(c);paint.map.colorSpace=T.SRGBColorSpace
  paint.map.anisotropy=4
 }
 const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.52,
  roughness:.112,metalness:.34,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.31})
 glass.forceSinglePass=true
 return {paint,glass}
}

function tools(){
 return {
  box:new T.BoxGeometry(),rail:new T.CylinderGeometry(1,1,1,5,1,true),
  tube:new T.CylinderGeometry(1,1,1,10),tyre:new T.TorusGeometry(.72,.28,6,16),
  ring:new T.TorusGeometry(.81,.19,6,20),egg:new T.SphereGeometry(1,9,6),small:new T.SphereGeometry(1,6,4)
 }
}
type Tools=ReturnType<typeof tools>
const up=new T.Vector3(0,1,0)

// Static geometry is welded into one indexed hull and one pane batch per
// design. Thin handrails omit the hidden end caps. LODs share the lofts.
class Yard{
 private p:number[]=[]
 private color:number[]=[]
 private uv:number[]=[]
 private ids:number[]=[]
 private rgb=new T.Color()
 private point=new T.Vector3()
 private q=new T.Quaternion()
 private euler=new T.Euler()
 t:Tools
 far:boolean
 constructor(t:Tools,far=false){this.t=t;this.far=far}
 private vertex(x:number,y:number,z:number,tint:number,finish:number,u=.5,v=(finish+.5)/16){
  const c=this.rgb.setHex(tint)
  this.p.push(x,y,z)
  this.color.push(c.r,c.g,c.b)
  this.uv.push(u,v)
 }
 private surface(point:XYZ,tint:number,finish:number,slot?:number){
  if(slot===undefined){this.vertex(...point,tint,finish);return}
  const {w,d,z}=decks[slot]
  this.vertex(...point,tint,finish,(256+496*(point[2]-z)/d)/512,1-(deckTop(slot)+96+176*point[0]/w)/atlasHeight)
 }
 private solid(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint:number,finish:number,q?:T.Quaternion){
  const start=this.p.length/3,{position:a}=g.attributes
  for(let i=0;i<a.count;i++){
   const v=this.point.set(a.getX(i)*w,a.getY(i)*h,a.getZ(i)*d)
   if(q)v.applyQuaternion(q)
   this.vertex(x+v.x,y+v.y,z+v.z,tint,finish)
  }
  for(let i=0;i<g.index!.count;i++)this.ids.push(start+g.index!.getX(i))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,finish=gloss,rx=0,rz=0){
  const q=rx||rz?this.q.setFromEuler(this.euler.set(rx,0,rz)):undefined
  this.solid(this.t.box,x,y,z,w,h,d,tint,finish,q)
 }
 oval(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,finish=matte,rx=0){
  this.solid(Math.max(w,h,d)<.084?this.t.small:this.t.egg,x,y,z,w,h,d,tint,finish,this.q.setFromEuler(this.euler.set(rx,0,0)))
 }
 // Rolled roof edges and rounded plan corners. A single continuous rim
 // separates the top panel, its bevel, the fascia and the shaded soffit.
 roof(x:number,y:number,z:number,w:number,h:number,d:number,r:number,tint:number,deck?:number){
  if(this.far){this.box(x,y,z,w,h,d,tint);return}
  const points:XYZ[]=[]
  for(let i=0;i<4;i++)for(let j=0;j<=4;j++){
   const angle=(i+j/4)*PI/2
   points.push([x+(i===0||i===3?1:-1)*(w/2-r),angle,z+(i<2?1:-1)*(d/2-r)])
  }
  const rim=(u:number,offset:number,lift:number):XYZ=>{
   const [cx,a,cz]=points[Math.round(u*points.length)%points.length]
   return [cx+cos(a)*(r-offset),y+lift*h,cz+sin(a)*(r-offset)]
  }
  const lip=Math.min(h*.23,r*.32,.056)
  this.sweep(points.length,(u,f)=>rim(u,0,-.5+(1-lip/h)*f),tint)
  this.sweep(points.length,(u,f)=>rim(u,lip*f,.5+(f-1)*lip/h),tint)
  for(const s of sides){
   const k=this.p.length/3
   const slot=s>0?deck:undefined
   this.surface([x,y+s*h/2,z],tint,gloss,slot)
   for(let i=0;i<points.length;i++){
    this.surface(rim(i/points.length,s===1?lip:0,s*.5),tint,gloss,slot)
    this.ids.push(k,k+i+1,k+1+(i+1)%points.length)
   }
  }
 }
 pin(x:number,y:number,z:number,r:number,h:number,tint:number,finish=gloss){
  this.solid(this.t.tube,x,y,z,r,h,r,tint,finish)
 }
 rod(a:XYZ,b:XYZ,r:number,tint=steel,finish=metal){
  const axis=this.point.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=axis.length()
  const q=this.q.setFromUnitVectors(up,axis.normalize())
  this.solid(r<.075?this.t.rail:this.t.tube,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,tint,finish,q)
 }
 ring(x:number,y:number,z:number,r:number,tint:number,side=true,life=false){
  const q=this.q.setFromEuler(this.euler.set(0,side?PI/2:0,0))
  this.solid(life?this.t.ring:this.t.tyre,x,y,z,r,r,r,tint,matte,q)
  if(life)for(let i=0;i<4;i++){
   const delta=.8*r*cos(i*PI/2),h=.8*r*sin(i*PI/2)
   this.box(x+(side?0:delta),y+h,z+(side?delta:0),.44*r,.44*r,.44*r,ivory)
  }
 }
 patch(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:number,finish=gloss){
  const k=this.p.length/3
  for(const p of [a,b,c,d])this.vertex(...p,tint,finish)
  this.ids.push(k,k+1,k+2,k+2,k+3,k)
 }
 // A continuous strip of quadrilaterals with smooth longitudinal normals.
 sweep(n:number,at:(u:number,side:number)=>XYZ,tint:number,finish=gloss,deck?:number){
  for(let i=0;i<=n;i++){
   const k=this.p.length/3
   this.surface(at(i/n,0),tint,finish,deck);this.surface(at(i/n,1),tint,finish,deck)
   if(i)this.ids.push(k-2,k,k-1,k-1,k,k+1)
  }
 }
 label(x:number,y:number,z:number,w:number,h:number,id:number,side:number){
  if(this.far)return
  const k=this.p.length/3
  for(const b of [0,1])for(const a of [0,1]){
   const offset=(a-.5)*w
   this.vertex(x+(side?0:-offset),y+(b-.5)*h,z-side*offset,0xffffff,0,
    .014+.972*a,1-(96*id+6+(1-b)*84)/atlasHeight)
  }
  this.ids.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.ids);g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
}

function railing(y:Yard,x:number,z:number,u:number,v:number,level:number,h=.88,tint=ivory){
 if(y.far)return
 const n=Math.ceil(hypot(x-u,z-v)/1.53)
  for(let i=0;i<=n;i++){
   const a=x+(u-x)*i/n,b=z+(v-z)*i/n
   y.rod([a,level-.051,b],[a,level+h,b],.028,tint,gloss)
   y.box(a,level+.042,b,.076,.113,.076,steel,metal)
  }
 for(const f of [.42,1])y.rod([x,level+h*f,z],[u,level+h*f,v],f===1?.034:.016,tint)
}

// Lay the chine, boot stripe, sheer, rub rail and deck around a common
// stem. The keel is set further aft so the bow cuts the water at a rake.
function shell(y:Yard,x:number,bow:number,stern:number,w:number,h:number,hull:number,band:number,power:number){
 const rows=y.far?[[0,0],[.86,.5],[1,1]]:[[0,0],[.58,.061],[.85,.24],[.941,.409],[.969,.458],[.999,.84],[1.024,.84],[1.024,.938],[1,.94],[1,1]]
 const paint=y.far?[ink,hull]:[ink,ink,rust,band,hull,tyre,tyre,steel,band]
 const point=(s:number,t:number,i:number):XYZ=>{
  const [width,height]=rows[i]
  const front=Math.max(0,(.59-t)/.59)**power
  const tail=smoothstep(t,.83,1)
  return [x+s*w*width*(1-.985*front-.087*tail),-.848+height*(h+.848+.27*front),
   bow+t*(stern-bow)+front*(1-height)*.96]
 }
 const n=y.far?10:30,last=rows.length-1
 for(const s of sides)for(let i=0;i<last;i++){
  y.sweep(n,(t,f)=>point(s,t,i+f),paint[i],!y.far&&i===6?matte:gloss)
 }
 for(const end of [0,1])y.sweep(last,(t,f)=>point(f*2-1,end,Math.round(t*last)),hull)
 y.sweep(n,(t,f)=>point(f*2-1,t,last),hull===blue?ivory:stone,gloss,hull===ink?3:undefined)
}

// Walls with a raked front and corner panes. Their uprights follow the
// same slant as the glass, including the surrounds on the bridge wings.
function saloon(y:Yard,g:Yard,w:number,bow:number,stern:number,base:number,top:number,rake:number,count:number,tint:number){
 const a=bow+.46,b=stern-.31,mid=(base+top)/2
 const paneY=y.far?y:g
 const glass=y.far?0x214053:pane
 const wrap=(x:number,f:number):XYZ=>[x,base+f*(top-base),bow+rake*f]
 for(const s of sides){
  const side=(i:number,f:number):XYZ=>[s*w,base+f*(top-base),a+(b-a)*i/count+rake*f*(1-i/count)]
  paneY.patch(wrap(s*(w-.41),0),wrap(s*(w-.41),1),side(0,1),side(0,0),glass)
  paneY.patch(side(0,0),side(0,1),side(count,1),side(count,0),glass)
  paneY.patch(side(count,0),side(count,1),[s*(w-.44),top,stern],[s*(w-.44),base,stern],glass)
  y.box(s*w,mid,b,.112,top-base,.175,tint)
  if(y.far)continue
  for(let j=0;j<=count;j++){
   y.rod(side(j,0),side(j,1),j===0||j===count?.084:.052,j===0?tint:ink,gloss)
  }
  y.rod(wrap(s*(w-.41),0),wrap(s*(w-.41),1),.064,tint)
  for(const f of [0,1])y.rod(side(0,f),side(count,f),.053,ink)
 }
 paneY.patch(wrap(-w+.41,0),wrap(w-.41,0),wrap(w-.41,1),wrap(-w+.41,1),glass)
 paneY.patch([-w+.44,base,stern],[w-.44,base,stern],[w-.44,top,stern],[-w+.44,top,stern],glass)
 if(y.far)return
 for(const x of [-.47,0,.47]){
  y.rod(wrap(x*w,0),wrap(x*w,1),.055,ink)
  y.box(x*w,mid,stern,.09,top-base,.083,tint)
 }
 for(const s of sides){
  const foot=wrap(.26*s*w,.027),tip=wrap(.12*s*w,.72)
  foot[2]-=.056;tip[2]-=.056
  y.rod(foot,tip,.02,black);y.rod([tip[0]-.28,tip[1],tip[2]],[tip[0]+.28,tip[1],tip[2]],.024,black)
 }
}

// Seated travellers and the watch on the bridge. All move with the hull.
function passenger(y:Yard,x:number,base:number,z:number,i:number,interior=false){
 const skin=[0xc58155,0x91543b,0xe5af80,0xad6b48,0xe2a082][i%5]
 const hair=[0x3b241f,0x221e1a,0x6c4a35,0x312426,0x9e6541][i%5]
 const coat=[blue,teal,red,yellow,stone,ivory,0x3d516e,0x924760][i%8]
 const sway=.067*sin(i*5.6),lean=.124*sin(i*2.72)-.083,h=1.16+.047*cos(i*3.7)
 const cx=x+sway,cz=z+lean
 y.oval(x+sway*.54,base+.749,z+lean*.47,.232,h-.817,.162,coat,matte,lean*1.35)
 y.oval(cx,base+h,cz,.111,.141,.126,skin)
 y.oval(cx,base+h+.074,cz+.037,.122,.096,.126,hair)
 if(interior){
  for(const s of sides){
   y.rod([cx+s*.147,base+.908,cz],[x+s*.216,base+.604,z-.112],.058,coat,matte)
   y.rod([x+s*.214,base+.615,z-.104],[x+s*.165,base+.635,z-.384],.047,coat,matte)
   y.rod([x+s*.105,base+.461,z],[x+s*.101,base+.438,z-.401],.069,blue,matte)
   y.rod([x+s*.101,base+.438,z-.401],[x+s*.134,base+.131,z-.35],.068,ink,matte)
  }
  return
 }
 y.rod([cx,base+h-.202,cz+.028],[cx,base+h-.063,cz],.064,skin,matte)
 const turn=.05*sin(i*1.37)
 if(i%4===2){
  y.oval(cx,base+h+.11,cz,.142,.065,.144,blue)
  y.oval(cx,base+h+.08,cz-.116,.114,.019,.119,blue)
 }else if(i%3===1)y.oval(cx,base+h-.022,cz+.138,.091,.186,.079,hair)
 if(i%5===4)y.box(cx,base+.98,cz,.31,.083,.248,cream,matte)
 for(const s of sides){
  const foot=.045*sin(i+2*s),hand:XYZ=[x+s*.135,base+.58+.046*cos(i),z-.316+foot]
  const elbow:XYZ=[x+s*.244+sway*.4,base+.658,z-.093+foot]
  y.rod([cx+s*.162,base+h-.234,cz+.025],elbow,.073,coat,matte)
  y.rod(elbow,hand,.06,coat,matte)
  y.oval(...hand,.046,.044,.072,skin)
  y.oval(cx+turn+s*.044,base+h+.018,cz-.112+turn*s*.48,.012,.011,.009,ink)
  y.rod([x+s*.104,base+.53,z],[x+s*.104,base+.474,z-.376],.09,ink,matte)
  y.rod([x+s*.104,base+.51,z-.353],[x+s*.103,base+.072,z-.348+foot],.076,ink,matte)
  y.box(x+s*.106,base+.061,z-.384+foot,.134,.108,.232,tyre,matte)
 }
}
function radar(y:Yard,x:number,base:number,z:number){
 y.pin(x,base+.248,z,.091,.51,steel,metal)
 y.box(x,base+.528,z,1.423,.13,.186,ivory)
 if(y.far)return
 y.pin(x,base+.62,z,.048,.19,ink)
 y.pin(x,base+.721,z,.062,.104,lamp,light)
 for(const s of sides){
  y.rod([x+s*.812,base,z+.443],[x+s*.883,base+.754,z+.523],.019,ink)
  y.pin(x+s*.812,base+.068,z+.443,.044,.138,steel)
 }
}
function lights(y:Yard,x:number,h:number,z:number){
 if(y.far)return
 for(const s of sides){
  y.box(s*x,h,z,.186,.149,.29,ink)
  y.box(s*(x+.071),h+.01,z-.074,.094,.087,.214,s===1?0x39e7a6:0xff332a)
 }
}
function cleat(y:Yard,x:number,h:number,z:number){
 y.box(x,h+.027,z,.239,.067,.658,steel)
 for(const s of sides){
  y.pin(x,h+.149,z+s*.176,.088,.241,ink)
  y.pin(x,h+.253,z+s*.176,.117,.045,steel)
 }
}

function commuter(y:Yard,g:Yard){
 for(const s of sides)shell(y,s*2.647,-13.52,11.93,1.074,1.09,blue,mint,2.36)
 // Bridge deck and tapered fairing between the two wave-piercing bows.
 y.roof(0,1.174,.657,7.387,.52,21.594,.385,ivory)
 y.box(0,.911,.674,5.179,.13,21.319,ink)
 y.roof(0,1.694,.078,6.692,.54,19.587,.46,teal)
 y.roof(0,1.952,.078,6.739,.087,19.657,.46,ink)
 saloon(y,g,3.262,-9.655,9.786,1.954,3.397,1.184,12,ivory)
 y.roof(0,3.445,.716,6.832,.199,18.794,.651,ivory)
 y.roof(0,3.59,1.495,5.947,.117,16.327,.49,stone,2)
 y.roof(0,3.742,-5.673,4.08,.408,4.124,.45,blue)
 saloon(y,g,1.968,-7.709,-3.64,3.925,4.969,-.302,4,ivory)
 y.roof(0,4.99,-5.756,4.37,.152,4.764,.498,ivory)
 y.roof(0,5.096,-5.672,3.792,.093,4.176,.367,teal)
 radar(y,0,5.149,-5.856)
 lights(y,3.337,3.474,-8.151)
 for(const s of sides){
  y.box(s*3.711,1.09,.689,.129,.404,21.077,blue)
  y.box(s*3.747,1.119,.689,.073,.052,21.083,mint)
  y.box(s*3.265,2.657,8.912,.14,1.628,1.582,teal)
  y.patch([s*3.422,1.422,7.326],[s*3.423,1.422,10.68],[s*3.422,3.549,9.521],[s*3.422,3.549,8.407],ivory)
  y.patch([s*3.428,1.421,7.758],[s*3.428,1.421,9.381],[s*3.428,3.55,8.947],[s*3.428,3.55,8.653],teal)
  y.patch([s*3.433,1.421,9.518],[s*3.433,1.421,10.19],[s*3.433,3.55,9.359],[s*3.433,3.55,9.114],mint)
  y.box(s*2.056,3.848,5.824,1.162,.379,2.849,ivory)
  if(y.far)continue
  const x=s*2.635
  y.label(s*3.356,1.688,-3.207,2.281,.378,0,s)
  y.label(s*3.353,1.688,.628,3.442,.426,1,s)
  y.box(x,1.325,-11.208,.776,.086,1.346,blue)
  cleat(y,x,1.368,-11.462);cleat(y,x,1.434,11.046)
  railing(y,x,-11.611,x,-10.102,1.345,.816)
  railing(y,x,-10.08,s*3.59,-9.569,1.43)
  railing(y,s*3.592,-9.582,s*3.592,-6.527,1.43)
  railing(y,s*3.592,8.854,s*3.592,11.316,1.43)
  railing(y,s*3.592,11.316,s*.68,11.316,1.43)
  for(let j=0;j<5;j++){
   const z=-1.68+j*1.16
   y.box(s*2.454,3.714,z,1.196,.148,.921,blue)
   for(const t of sides)y.box(s*2.454,3.802,z+t*.253,1.102,.031,.383,0x294766,metal)
  }
  for(let j=0;j<8;j++)y.box(s*2.056,4.042,4.759+j*.31,.901,.018,.143,stone)
  for(const z of [-4.997,5.649]){
   y.box(s*3.285,2.483,z,.104,2.08,1.272,ivory)
   y.box(s*3.35,2.402,z,.049,1.929,1.075,teal)
   for(const t of sides){
    y.box(s*3.382,2.657,z+t*.266,.027,.951,.432,blue)
    y.box(s*3.417,2.202,z+t*.137,.034,.236,.039,steel)
   }
   y.box(s*3.509,1.45,z,.382,.056,1.53,yellow)
  }
  y.ring(s*3.418,2.282,6.772,.365,orange,true,true)
  y.ring(s*1.87,1.949,11.37,.355,orange,false,true)
  for(let j=0;j<13;j++){
   const z=-6.38+j*1.164
   y.box(s*2.228,1.931,z,1.527,.173,.563,blue)
   y.box(s*2.228,2.225,z+.27,1.521,.805,.148,blue,matte,.133)
   if([0,2,4,7,10].includes(j))passenger(y,s*2.652,1.787,z,j+(s===1?3:0),true)
  }
  y.box(s*2.512,3.323,.927,.074,.048,16.683,lamp,light)
  y.box(s*1.61,3.294,3.112,.109,.122,10.666,stone)
  y.box(s*1.61,3.227,3.112,.078,.021,10.518,lamp,light)
  // Cylindrical flotation pods with strapped covers.
  y.rod([s*1.248,3.937,7.682],[s*1.248,3.937,8.966],.288,ivory)
  for(const z of [7.889,8.708])y.rod([s*1.248,3.932,z],[s*1.248,3.932,z+.082],.303,ink)
  for(const z of [11.98,12.11])y.rod([s*2.655,.173,z],[s*2.655,.173,z+.065],.394,stone,metal)
  y.rod([s*2.655,.173,11.492],[s*2.655,.173,12.208],.336,tyre)
  y.box(s*2.654,.789,11.935,.403,.109,.092,steel)
  y.box(s*2.654,.789,11.985,.344,.073,.039,lamp,light)
  y.box(s*1.393,2.371,9.385,.065,1.808,.726,blue)
 }
 if(y.far)return
 y.box(0,2.371,-8.178,4.749,.902,.485,blue)
 y.box(0,2.677,-8.46,2.395,.441,.136,ink)
 y.label(0,2.695,-8.54,2.346,.411,2,0)
 y.box(0,4.049,-7.317,3.67,.521,.451,ink)
 passenger(y,.397,3.553,-6.55,0)
 y.box(0,2.337,9.857,1.468,1.807,.075,ivory)
 y.box(0,2.632,9.901,1.214,.898,.042,blue)
 y.box(0,1.747,9.912,.793,.033,.048,steel)
 y.box(0,1.45,10.798,1.458,.044,1.324,stone)
 for(let j=0;j<8;j++)y.box(0,1.477,10.211+.163*j,1.323,.022,.085,blue)
 for(let i=0;i<6;i++)y.box(0,3.697,-2.85+i*1.17,3.112,.117,1.011,0x334451,metal)
}

function excursion(y:Yard,g:Yard){
 shell(y,0,-11.484,10.547,3.079,1.229,jade,cream,3.25)
 y.roof(0,1.48,1.152,5.61,.565,16.618,.456,cream,1)
 saloon(y,g,2.773,-7.115,9.462,1.752,3.134,.265,11,cream)
 y.roof(0,3.148,1.154,5.923,.211,16.841,.651,cream)
 y.roof(0,3.247,1.162,5.967,.145,16.885,.662,red)
 y.roof(0,3.346,1.146,5.716,.089,16.814,.454,wood,0)
 y.roof(0,3.672,-5.384,3.928,.563,3.419,.362,cream)
 saloon(y,g,1.921,-7.016,-3.731,3.944,4.999,-.185,4,cream)
 y.roof(0,5.043,-5.459,4.236,.171,3.938,.512,jade)
 y.roof(0,5.136,-5.459,4.257,.046,3.958,.526,cream)
 radar(y,0,5.159,-5.58)
 lights(y,2.896,3.256,-6.893)
 y.box(0,3.912,4.734,1.95,1.043,3.062,cream)
 y.box(0,4.476,4.734,2.071,.162,3.244,jade)
 y.pin(0,5.054,4.443,.519,1.21,yellow)
 y.pin(0,5.531,4.443,.539,.272,ink)
 y.pin(0,5.66,4.443,.384,.031,black)
 y.pin(0,5.218,4.443,.529,.17,red)
 for(const s of sides){
  y.box(s*2.804,2.405,7.885,.16,1.504,2.942,cream)
  y.box(s*2.949,3.552,4.434,.038,.481,4.541,jade)
  if(y.far)continue
  y.label(s*2.831,1.528,-3.113,2.372,.357,3,s)
  y.label(s*2.977,3.552,4.434,4.404,.453,4,s)
  y.box(s*2.899,2.438,7.727,.081,1.888,1.159,jade)
  y.box(s*2.948,2.671,7.727,.045,.797,.781,ink)
  y.ring(s*2.976,2.251,8.824,.369,orange,true,true)
  railing(y,s*2.797,-7.109,s*2.797,9.448,3.381,.976)
  railing(y,s*2.797,-7.109,s*1.998,-7.109,3.381,.976)
  railing(y,s*2.913,9.516,s*2.743,10.394,1.239)
  railing(y,s*2.777,-7.118,s*1.526,-9.726,1.239)
  railing(y,s*1.526,-9.726,0,-11.342,1.239)
  cleat(y,s*1.953,1.24,9.957)
  cleat(y,s*1.264,1.24,-8.739)
  for(let j=0;j<9;j++){
   const z=-6.518+j*1.431
   y.box(s*2.531,3.024,z+.414,.082,.065,1.128,lamp,light)
   y.box(s*1.981,2.158,z,1.346,.712,.133,rust,matte,.143)
   y.box(s*1.981,2.526,z+.054,1.319,.091,.153,wood,matte)
   y.box(s*1.981,1.899,z-.286,1.352,.147,.513,red,matte)
   y.box(s*1.981,2.067,z+.526,1.096,.057,.462,wood)
   y.box(s*1.981,1.902,z+.526,.092,.306,.092,ink)
   if(j===2||j===5||j===7)passenger(y,s*2.309,1.561,z-.239,j+(s===1?3:1),true)
   if(j%2===0)y.pin(s*2.241,2.176,z+.493,.051,.168,ivory)
  }
  for(let i=0;i<10;i++){
   const z=-6.655+15.807*i/11
   y.rod([s*2.78,1.752,z],[s*2.78,3.134,z+.265*(1-i/11)],.069,cream,gloss)
  }
  for(let j=0;j<9;j++){
   const z=-2.669+j*1.249,x=s*1.746
   y.box(x,3.816,z,1.293,.106,.469,wood,matte)
   for(let k=0;k<3;k++)y.box(x,3.961+k*.119,z+.222+k*.024,1.313,.095,.057,wood,matte)
   for(const t of sides)y.box(x+.462*t,3.749,z+.149,.054,.738,.102,ink)
   if((j+(s===1?1:0))%3!==1)passenger(y,x+s*(.18+.223*cos(j*2.31)),3.39,z,j+(s===1?0:3))
  }
  for(const z of [-4.574,4.013,7.665]){
   y.ring(s*3.083,.82,z,.406,tyre)
   y.rod([s*3.111,1.122,z],[s*2.807,1.647,z+.112],.027,tyre)
  }
  y.ring(s*2.82,3.871,-3.846,.367,orange,true,true)
 }
 if(y.far)return
 railing(y,-2.79,9.439,2.79,9.439,3.39,.976)
 railing(y,-2.779,10.332,2.779,10.332,1.235)
 y.ring(0,3.945,9.498,.363,orange,false,true)
 y.box(0,4.097,-6.77,3.54,.477,.384,ink)
 passenger(y,-.539,3.51,-5.918,0)
 y.pin(0,1.522,-9.747,.37,.559,steel)
 y.pin(0,1.821,-9.747,.441,.06,ink)
}

function tug(y:Yard,g:Yard){
 shell(y,0,-7.52,6.765,2.399,1.124,ink,orange,5.48)
 y.roof(0,1.795,-1.416,3.65,1.364,5.314,.162,orange)
 y.roof(0,2.491,-1.441,3.858,.124,5.496,.203,cream)
 y.roof(0,2.881,-2.112,3.31,.71,3.898,.204,ivory)
 saloon(y,g,1.893,-4.196,-.061,3.201,4.447,-.324,4,ink)
 y.roof(0,3.21,-2.124,3.834,.145,4.212,.391,ink)
 y.roof(0,4.495,-2.219,4.067,.185,4.878,.437,orange)
 y.roof(0,4.633,-2.214,3.48,.109,4.077,.333,ivory)
 radar(y,0,4.692,-2.822)
 lights(y,1.997,4.487,-4.152)
 y.pin(0,1.411,-5.99,.527,.524,yellow)
 y.pin(0,1.707,-5.99,.632,.145,ink)
 y.rod([-.984,1.801,2.17],[.984,1.801,2.17],.524,stone)
 y.box(0,1.262,2.15,2.652,.311,1.438,tyre)
 for(const s of sides){
  y.box(s*1.45,3.048,.661,.634,1.714,.866,tyre)
  y.rod([s*1.451,3.854,.66],[s*1.451,4.133,1.037],.216,ink)
  y.box(s*2.347,.918,1.161,.217,.365,8.342,tyre,matte)
  y.box(s*1.101,1.848,2.141,.241,1.009,1.235,orange)
  y.pin(s*1.566,1.547,5.796,.168,.852,yellow)
  if(y.far)continue
  y.pin(s*1.566,1.931,5.796,.224,.13,ink)
  y.label(s*1.685,2.881,-2.102,2.873,.532,5,s)
  y.label(s*1.842,1.627,-1.808,2.304,.329,6,s)
  y.box(s*1.832,1.83,.294,.066,1.144,.721,cream)
  y.box(s*1.888,2.009,.294,.054,.446,.477,ink)
  y.box(s*1.896,1.653,.161,.049,.048,.193,steel)
  y.box(s*1.83,1.836,-3.57,.076,.839,.632,ink)
  y.ring(s*1.936,1.859,-3.57,.39,orange,true,true)
  y.box(s*1.083,1.805,-4.069,1.029,.768,.062,tyre)
  for(let i=0;i<7;i++)y.box(s*1.082,1.551+i*.091,-4.117,.903,.025,.054,stone)
  y.box(s*.564,4.364,-.76,.082,.106,.987,lamp,light)
  y.box(s*1.037,2.201,-4.128,.38,.112,.118,ink)
  y.box(s*1.037,2.202,-4.194,.302,.062,.044,lamp,light)
  for(let i=0;i<4;i++)y.rod([s*.237,1.358+i*.231,-4.147],[s*.237,1.529+i*.231,-4.147],.03,steel)
  for(let i=0;i<4;i++){
   const z=-2.71+i*.638
   y.rod([s*1.828,2.064,z],[s*1.886,2.064,z],.201,steel)
   y.rod([s*1.88,2.064,z],[s*1.91,2.064,z],.149,blue)
  }
  railing(y,s*2.211,-3.411,s*2.211,4.965,1.125,.808,yellow)
  railing(y,s*2.211,-3.411,s*1.577,-5.963,1.125,.808,yellow)
  railing(y,s*1.577,-5.963,0,-7.095,1.125,.808,yellow)
  for(let i=0;i<6;i++){
   const z=-3.042+i*1.571
   y.ring(s*2.484,.666,z,.531,tyre)
   for(const t of sides){
    y.rod([s*2.557,.954,z+t*.19],[s*2.163,1.168,z+t*.349],.036,stone)
    y.box(s*2.132,1.155,z+t*.349,.188,.085,.142,steel)
   }
  }
  y.rod([s*.826,1.788,2.177],[s*.943,1.788,2.177],.709,ink)
  cleat(y,s*.847,1.124,-5.029)
 }
 if(y.far)return
 for(let i=-5;i<=5;i++){
  const z=2.174
  y.rod([i*.148-.052,1.801,z],[i*.148+.052,1.801,z],.551,wood)
 }
 for(let i=0;i<12;i++)y.rod([-1.846,1.153,3.146+i*.21],[1.846,1.153,3.146+i*.21],.031,stone)
 for(const z of [4.074,4.998])y.rod([-1.57,1.254,z],[1.57,1.254,z],.118,ink)
 y.rod([-1.565,1.954,5.79],[1.565,1.954,5.79],.124,yellow)
 y.box(0,3.424,-3.888,3.367,.496,.469,blue)
 y.box(0,3.651,-3.692,1.792,.208,.23,black)
 for(let i=-1;i<=1;i++)y.box(.522*i,3.68,-3.56,.404,.143,.02,teal)
 for(let i=0;i<4;i++)y.rod([-.237,1.358+i*.231,-4.147],[.237,1.358+i*.231,-4.147],.033,steel)
 y.label(0,2.876,-4.083,2.526,.447,5,0)
 passenger(y,0,2.956,-3.122,4)
 y.ring(0,1.699,1.281,.381,orange,false,true)
 for(let i=-3;i<=3;i++){
  const x=.498*i,z=-7.323+.349*x*x
  y.rod([x,.33,z],[x,1.445,z+.11],.295,tyre,matte)
  y.pin(x,1.449,z+.11,.137,.023,black,matte)
  y.pin(x,1.008,z+.067,.313,.108,ink,matte)
  y.rod([x,1.237,z+.063],[x,1.217,z+.808],.074,tyre)
 }
}

// One mesh per visible design and detail level. The common transforms also
// place the glass. No per-vessel object trees or shadow map invalidations.
function batch(group:T.Group,name:string,g:T.BufferGeometry,m:T.Material,capacity=16,receiveShadow=false){
 const mesh=new T.InstancedMesh(g,m,capacity)
 mesh.name=name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false
 mesh.receiveShadow=receiveShadow
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 group.add(mesh)
 return {
  reset(){mesh.count=0},
  put(matrix:T.Matrix4){
   if(mesh.count<capacity)mesh.setMatrixAt(mesh.count++,matrix)
  },
  finish(){
   mesh.visible=mesh.count>0
   if(!mesh.visible)return
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
}
type Batch=ReturnType<typeof batch>

// Generate a tileable, broken foam texture once. No image requests,
// scroll-independent alpha falloff across each ribbon.
function foam(){
 const n=128,data=new Uint8Array(n*n*4)
 let seed=40588
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const values=Float32Array.from({length:n*n},noise)
 function cloud(x:number,y:number,period:number){
  const u=x*period/n,v=y*period/n
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const s=i%period,t=j%period,r=(i+1)%period,w=(j+1)%period
  return (values[n*t+s]*(1-a)+values[n*t+r]*a)*(1-b)+(values[n*w+s]*(1-a)+values[n*w+r]*a)*b
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/(n-1),grain=cloud(i,j,8)*.31+cloud(i,j,17)*.25+cloud(i,j,42)*.24+noise()*.2
  const alpha=smoothstep(grain,.387,.684)*sin(PI*x)**1.27
  data.set([236,249,255,Math.round(255*alpha)],4*(n*j+i))
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}

const bow=[13.05,10.77,6.92],stern=[11.89,10.318,6.57],beam=[3.427,2.931,2.332]

// The planar reflection alone leaves a bright gap under an overhanging
// deck. Add a shallow contact penumbra, independently for both demi-hulls.
function waterline(group:T.Group,water:number){
 const g=new T.PlaneGeometry(2,2,12,20).rotateX(-PI/2)
 const {position}=g.attributes,colors=new Float32Array(position.count*4)
 for(let j=0;j<position.count;j++){
  const x=position.getX(j),z=position.getZ(j)
  const f=1-smoothstep(abs(x),.39,1),v=1-smoothstep(abs(z),.64,1)
  colors.set([.015,.035,.052,.74*f*v],j*4)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,4))
 const shade=batch(group,'River contact',g,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false
 }),24)
 const o=new T.Object3D()
 return {reset:shade.reset,finish:shade.finish,put(b:Passage){
  const k=b.kind,t=(stern[k]-bow[k])*.49,l=(stern[k]+bow[k])*.57
  o.rotation.y=b.yaw
  o.scale.set(k===0?2.245:beam[k]*1.51,1,l)
  for(const side of sides){
   const x=k?0:side*2.647
   o.position.set(b.p.x+x*cos(b.yaw)+t*sin(b.yaw),water+.018,b.p.z-x*sin(b.yaw)+t*cos(b.yaw))
   o.updateMatrix();shade.put(o.matrix)
   if(k)break
  }
 }}
}

// Trail stations are sampled on the fairway behind each vessel. They do
// not pivot with the bow as the ferry rounds the bend at Embankment.
function wakes(group:T.Group,path:Channel,water:number){
 const n=40,capacity=12,points=capacity*8*(n+1)*2
 const pos=new T.BufferAttribute(new Float32Array(3*points),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(2*points),2).setUsage(T.DynamicDrawUsage)
 const rgba=new T.BufferAttribute(new Float32Array(4*points),4).setUsage(T.DynamicDrawUsage)
 const indices:number[]=[]
 for(let k=0;k<points;k+=2*(n+1))for(let j=k;j<k+n*2;j+=2)indices.push(j,j+1,j+2,j+2,j+1,j+3)
 const geo=new T.BufferGeometry()
 geo.setIndex(indices);geo.setAttribute('position',pos);geo.setAttribute('color',rgba);geo.setAttribute('uv',uv)
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,map:foam(),side:T.DoubleSide,depthWrite:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.name='River wakes';mesh.visible=false
 group.add(mesh)
 const history=Array.from({length:n+1},()=>path.sample(0,1))
 let next=0
 function put(b:Passage,time:number,distance:number){
  if(next>=points||b.speed<.2||distance>=691)return
  const kind=b.kind,cat=kind===0
  const from=-bow[kind],len=stern[kind]-from+16+b.speed*4.95
  const density=smoothstep(b.speed,0,5)*(1-smoothstep(distance,431,691))
  for(let j=0;j<=n;j++){
   const z=from+len*j/n
   const p=history[j]
   path.sample(b.d-b.dir*z,b.dir,b.shift*(1-smoothstep(z,13,55)),p)
   // Blend the first few metres back to the exact heading of the hull.
   const f=1-smoothstep(z,7,27)
   p.x+=f*(b.p.x+z*sin(b.yaw)-p.x);p.z+=f*(b.p.z+z*cos(b.yaw)-p.z)
  }
  for(const s of sides)for(let layer=0;layer<4;layer++){
   const jet=layer===0
   for(let i=0;i<=n;i++){
    const p=history[i],f=i/n,z=from+len*f
    const age=jet?z-stern[kind]+2.5:len*f
    const fan=Math.max(0,age)
    const wave=sin(1.63*z-4.4*time+s)+.46*cos(.737*z-2.1*time-s)
    const pulse=.55+.45*sin(.807*z-2.51*time+layer*1.36+s)
    const cut=cat?2.66+.987*smoothstep(fan,0,9):beam[kind]*(1-Math.max(0,1-fan/(kind===1?13:8))**3)
    const aft=Math.max(0,z-stern[kind])
    let radius=cut,spread=.43+.237*pulse,alpha=1
    if(jet){
     radius=(cat?2.631:.45)+fan*.039
     spread=.85+.071*fan
     alpha=.931
    }else if(layer===1){
     radius+=.18*fan+.163*wave
     spread+=.037*fan
     alpha=.45+.31*pulse
    }else if(layer===2){
     radius+=.064*fan+.132*aft+.22*wave
     spread+=.064*fan
     alpha=.26+.24*pulse
    }else{
     radius+=.19+.217*wave+.22*aft
     spread+=.274*pulse
     alpha=.993*(1-smoothstep(aft,0,12))
    }
    alpha*=density*smoothstep(age,0,jet?2.86:3.11)*(1-smoothstep(f,.272,1))
    const lift=water+.032+layer*.009+Math.max(0,(layer===3?.159:.062)*wave)*(1-f)
    for(const edge of sides){
     const offset=s*(radius+spread*edge)
     pos.setXYZ(next,p.x-p.fz*offset,lift,p.z+p.fx*offset)
     uv.setXY(next,(edge+1)/2,(z-time*(jet?4.27:1.78))*(.159+.016*layer)+layer*.352+s*.217)
     rgba.setXYZW(next,.803,.94,1,alpha)
     next++
    }
   }
  }
 }
 function finish(){
  mesh.visible=next>0
  if(!mesh.visible)return
  geo.setDrawRange(0,indices.length*next/points)
  for(const attr of [pos,rgba,uv]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,next*attr.itemSize);attr.needsUpdate=true
  }
 }
 return {reset(){next=0},put,finish}
}

function bird(t:Tools,dove:boolean){
 const y=new Yard(t)
 const feather=dove?0x798293:0xf9f8ef
 y.oval(0,.003,.022,.082,.087,.227,feather)
 y.oval(0,.039,-.107,.069,.081,.142,dove?0x365960:feather)
 y.oval(0,.084,-.212,.062,.066,.086,dove?0x444757:feather)
 y.oval(0,.049,.078,.069,.053,.163,dove?0x5e6375:0xadbac6)
 for(const s of sides){
  y.oval(s*.058,.103,-.227,.009,.009,.009,black)
  for(let j=0;j<4;j++){
   const tip=(a:number):XYZ=>[s*.123*a,.041+.015*a,.348-.047*a*a]
   const a=j/4,b=(j+1)/4
   y.patch([s*a*.047,.034,.141],[s*b*.047,.034,.141],tip(b),tip(a),dove?ink:j%2?ivory:feather)
  }
  y.patch([s*.018,.069,-.27],[0,.101,-.263],[0,.076,-.367],[0,.062,-.339],dove?stone:yellow)
  y.rod([s*.028,-.044,.113],[s*.041,-.032,.232],.008,dove?red:orange)
 }
 return y.geometry()
}

// Two wing joints, with a delayed wrist and individual primary tips. The
// leading and trailing edges share vertices where the wrist flexes.
function birds(group:T.Group,t:Tools){
 const max=14,m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const gull=batch(group,'Herring gulls',bird(t,false),m,max)
 const pigeon=batch(group,'Wood pigeons',bird(t,true),m,max)
 const steps=16,perSide=(steps+1)*3
 const xyz=new T.BufferAttribute(new Float32Array(max*2*perSide*3),3).setUsage(T.DynamicDrawUsage)
 const rgb=new T.BufferAttribute(new Float32Array(xyz.count*3),3).setUsage(T.DynamicDrawUsage)
 const normals=new T.BufferAttribute(new Float32Array(xyz.count*3),3).setUsage(T.DynamicDrawUsage)
 const indices:number[]=[]
 for(let k=0;k<max*2;k++)for(let j=0;j<steps;j++)for(let a=0;a<2;a++){
  const i=k*perSide+j*3+a
  if(k%2)indices.push(i,i+1,i+3,i+1,i+4,i+3)
  else indices.push(i,i+3,i+1,i+1,i+3,i+4)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(indices);geo.setAttribute('position',xyz);geo.setAttribute('normal',normals);geo.setAttribute('color',rgb)
 const wings=new T.Mesh(geo,m)
 wings.frustumCulled=false;wings.visible=false;wings.name='Flight feathers';group.add(wings)
 const root=new T.Object3D(),point=new T.Vector3(),normal=new T.Vector3()
 const white=new T.Color(0xdddedd),tip=new T.Color(0x374056),back=new T.Color(0x848ca0)
 function draw(index:number,angle:number,wrist:number,park:boolean){
  let i=index*2*perSide
  for(const s of sides){
   const u=.333*cos(angle),v=.333*sin(angle)
   for(let j=0;j<=steps;j++){
    const f=j/steps,arm=Math.min(1,f/.4375),hand=Math.max(0,f-.4375)
    const theta=hand?wrist:angle
    const x=s*(.043+u*arm+.762*hand*cos(wrist))
    const y=.041+v*arm+.762*hand*sin(wrist)
    const lead=-.117-.047*arm+.311*hand+.466*hand**2
    const trailing=.136+.058*hand+(j>9&&j%2===0?.048:0)
    const width=(trailing-lead)*(1-smoothstep(f,.845,1))
    normal.set(-s*sin(theta),cos(theta),0).applyQuaternion(root.quaternion)
    for(let k=0;k<3;k++){
     point.set(x,y+(k===1?.027*(1-f*f):0),lead+k*width*.5).applyMatrix4(root.matrix)
     xyz.setXYZ(i,point.x,point.y,point.z)
     normals.setXYZ(i,normal.x,normal.y,normal.z)
     const c=park?(j===6||j===8||j>12?tip:back):f>.72&&(k!==2||j%2)?tip:white
     rgb.setXYZ(i++,c.r,c.g,c.b)
    }
   }
  }
 }
 return (sites:Flight[],player:T.Vector3,time:number)=>{
  gull.reset();pigeon.reset()
  let count=0
  for(const site of sites){
   const {x,z,base,radius:r,seed,park}=site
   if(count===max||isNaN(base)||abs(x-player.x)>300||abs(z-player.z)>300)continue
   const fade=1-smoothstep(hypot(x-player.x,z-player.z),162,255)
   if(!fade)continue
   for(let i=0;i<site.count&&count<max;i++){
    const phase=seed+i*1.971,rate=(park?8.5:9.7)/r
    const a=time*rate+seed+.178*i+.059*sin(phase+.174*time)
    const b=time*(park?28.63:17.1)+phase
    const flapping=smoothstep(sin(time*1.509+phase),-.38,.567)
    const d=r*(.79+i*.095),lift=time*.448+phase
    const alt=(park?16:8)+i*1.84+sin(lift)*2.74+.097*flapping*sin(b-.38)
    root.position.set(x+d*cos(a),base+alt,z+.757*d*sin(a))
    root.rotation.set(.134*cos(lift),Math.atan2(sin(a),-.757*cos(a)),.234+.11*sin(a*2),'YXZ')
    root.scale.setScalar(fade*(park?.613:1.081)*(1+.059*cos(phase)))
    root.updateMatrix()
    const body=park?pigeon:gull
    body.put(root.matrix)
    draw(count++,.148+.623*flapping*sin(b),-.09+.914*flapping*sin(b-.737),park)
   }
  }
  gull.finish();pigeon.finish()
  wings.visible=count>0
  if(!wings.visible)return
  geo.setDrawRange(0,indices.length*count/max)
  for(const a of [xyz,normals,rgb]){
   a.clearUpdateRanges();a.addUpdateRange(0,count*perSide*6);a.needsUpdate=true
  }
 }
}

function pause(){
 if(typeof requestIdleCallback==='function')return new Promise<void>(done=>requestIdleCallback(()=>done(),{timeout:55}))
 return Promise.resolve()
}

export async function riverFleet(scene:T.Scene,path:Channel,water:number){
 const group=new T.Group()
 group.name='River traffic'
 const t=tools(),m=finishes(),layers:Batch[]=[]
 const names=['Skylark','Larkspur','Eastern Reach']
 for(const [i,make] of [commuter,excursion,tug].entries()){
  await pause()
  const hull=new Yard(t),glass=new Yard(t),low=new Yard(t,true)
  make(hull,glass);make(low,low)
  layers.push(batch(group,names[i],hull.geometry(),m.paint,16,true),
   batch(group,names[i]+' glass',glass.geometry(),m.glass),
   batch(group,names[i]+' distant',low.geometry(),m.paint))
 }
 await pause()
 const shade=waterline(group,water),wash=wakes(group,path,water),fly=birds(group,t)
 const root=new T.Object3D()
 scene.add(group)
 return (at:T.Vector3,seconds:number,boats:Passage[],sites:Flight[])=>{
  for(const layer of layers)layer.reset()
  wash.reset();shade.reset()
  for(let i=0;i<boats.length;i++){
   const b=boats[i],{x,z}=b.p
   const dx=x-at.x,dz=z-at.z,d2=dx*dx+dz*dz
   if(d2>1260*1260)continue
   root.position.set(x,water+.048*sin(seconds*1.42+i),z)
   root.rotation.set(.006+.004*sin(1.61*seconds+i),b.yaw,.018*sin(seconds*1.82+i*1.7)-b.turn*.01,'YXZ')
   root.updateMatrix()
   const k=b.kind*3
   if(d2<226*226){
    layers[k].put(root.matrix);layers[k+1].put(root.matrix)
   }else layers[k+2].put(root.matrix)
   if(d2<691*691){shade.put(b);wash.put(b,seconds,Math.sqrt(d2))}
  }
  for(const layer of layers)layer.finish()
  shade.finish();wash.finish();fly(sites,at,seconds)
 }
}
