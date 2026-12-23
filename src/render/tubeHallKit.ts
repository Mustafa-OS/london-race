import * as T from 'three/webgpu'
import {lines} from '../game/transit'

export type Line='Jubilee'|'Piccadilly'
export type XYZ=[number,number,number]
export const dark=0x151f38,ivory=0xfff9e9,gold=0xffc245,ink=0x161b21,pewter=0x69747c
export const steel=0xb3c0c6,chrome=0xd4dcdf,iron=0x404953,black=0x171b20
export const sides=[-1,1],pi=Math.PI
const {cos,sin}=Math
const navy='#151f38',milk='#fff9e9',amber='#ffc245'
export function scheme(name:string,line:Line){
 const modern=line==='Jubilee'&&name!=='Green Park'
 const tint=line==='Jubilee'?0x858e9a:0x2646a7
 const accent:Record<string,number>={
  'Green Park':line==='Jubilee'?0x96532c:0x315878,'Piccadilly Circus':0x783136,'Hyde Park Corner':0x315951,
  Westminster:0x324369,Waterloo:0x236c7a,Southwark:0x285c99,'London Bridge':0x824437
 }
 return {modern,tint,trim:accent[name]??tint,west:name==='Westminster',picc:name==='Piccadilly Circus'}
}
export type Scheme=ReturnType<typeof scheme>

type C=CanvasRenderingContext2D
function sheet(w:number,h:number){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d')!
}
function texture(g:C){
 const t=new T.CanvasTexture(g.canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function rect(g:C,c:string,x:number,y:number,w:number,h:number){
 g.fillStyle=c;g.fillRect(x,y,w,h)
}
function disc(g:C,color:string,x:number,y:number,r:number){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill()
}
function text(g:C,t:string,x:number,y:number,h:number,color=milk,width=2048,align:CanvasTextAlign='left',font='bold'){
 g.font=font+' '+h+'px Arial';g.fillStyle=color;g.textAlign=align;g.textBaseline='middle'
 g.fillText(t,x,y,width)
}
function stroke(g:C,c:string,w:number,...p:number[]){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.stroke()
}
function bars(g:C,x:number,y:number,k:number,c:string){
 for(let i=0;i<3;i++)stroke(g,c,9*k,x+(i*15-6)*k,y+19*k,x+(i*15+6)*k,y-19*k)
}
function arrow(g:C,x:number,y:number,k:number,c:string){
 stroke(g,c,k*.17,x,y+k*.459,x,y-k*.433)
 stroke(g,c,k*.17,x-.431*k,y-.021*k,x,y-.446*k,x+.431*k,y-.021*k)
}
function random(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Each printed item has a single unambiguous size in the backlit sheet.
const signs={
 route:[0,0,1024,192],exit:[1024,0,1024,192],station:[0,192,1024,192],
 tickets:[0,384,768,128],info:[768,384,768,128],
 keys:[1536,384,102,128],screen:[1638,384,266,84],
 network:[0,512,1024,512],ticket:[1024,512,512,384],
 board:[1536,512,512,384],staff:[1024,896,512,128],help:[1536,896,512,128],
 gate:[0,1024,128,128],closed:[128,1024,128,128],tap:[256,1024,128,128],
 stand:[384,1024,512,128],notice:[896,1024,512,128],clock:[1408,1024,256,256],
 safety:[1664,1024,384,256],local:[0,1152,1408,128],
 show:[0,1280,408,768],river:[408,1280,408,768],garden:[816,1280,408,768],
 jazz:[1224,1280,408,768],book:[1632,1280,408,768]
} as const
export type Print=keyof typeof signs
export const adverts:Print[]=['show','river','garden','jazz','book']
const styles=['#9f2a3a','#1c5f77','#ddecb3','#292339','#e6af5b']
function poster(g:C,i:number){
 const c=styles[i],bright=i===2||i===4?navy:milk
 rect(g,c,0,0,408,768)
 const rng=random(41+i)
 if(i===0){
  for(let j=0;j<32;j++){
   const a=j*pi/16
   stroke(g,j%2?'#e59051':'#c55343',12,204,340,204+360*cos(a),340+272*sin(a))
  }
  // Two theatre masks set into a lattice of lights.
  for(const s of sides){
   g.save();g.translate(204+s*73,331+s*26);g.rotate(-s*.37)
   g.fillStyle=s===1?milk:navy;g.beginPath();g.moveTo(-88,-103);g.lineTo(88,-103)
   g.quadraticCurveTo(92,108,0,128);g.quadraticCurveTo(-92,108,-88,-103);g.fill()
   for(const t of sides)disc(g,c,t*41,-17,17)
   g.beginPath();g.strokeStyle=c;g.lineWidth=12;g.moveTo(-36,64);g.quadraticCurveTo(0,64+46*s,36,64);g.stroke()
   g.restore()
  }
 }else if(i===1){
  disc(g,'#ffc064',219,258,126)
  for(let j=0;j<29;j++){
   const h=114*rng()+44
   rect(g,'#233758',j*16,419-h,16,h)
   if(j%3===0)rect(g,'#233758',j*16+6,384-h,2,42)
  }
  for(let j=0;j<140;j++)rect(g,j%3?'#6db9ba':'#e9c36a',408*rng(),427+rng()*127,17+rng()*43,3)
  for(let j=0;j<5;j++)stroke(g,milk,5,-61+j*106,430,-40+j*106,400,j*106,387,40+j*106,400,61+j*106,430)
 }else if(i===2){
  for(let j=0;j<21;j++){
   g.save();g.translate(29+rng()*350,197+rng()*318);g.rotate(rng()*pi)
   for(let a=0;a<7;a++){
    g.rotate(2*pi/7);disc(g,['#eba245','#548c56','#44746b','#b54c3a'][j%4],0,31,19)
   }
   disc(g,navy,0,0,18);g.restore()
  }
 }else if(i===3){
  for(let j=0;j<24;j++)stroke(g,j%3?'#ed8159':'#f2bf69',7,0,156+j*9,214,327,408,369+j*8)
  for(const [x,y] of [[99,428],[264,328]]){
   disc(g,milk,x,y,46);rect(g,milk,x+31,y-183,15,190)
  }
  stroke(g,milk,30,131,247,309,137)
 }else{
  for(let j=0;j<10;j++){
   const y=497-j*35
   rect(g,j%2?navy:'#93443b',36+j%3*34,y,256,31)
   rect(g,milk,52+j%3*34,y+7,212,17)
   rect(g,'#bfad91',52+j%3*34,y+16,190,3)
  }
 }
 rect(g,c,0,0,408,106);rect(g,c,0,566,408,202)
 text(g,['CURTAIN UP','LOW WATER','BLOOM','NIGHT SET','OPEN BOOK'][i],204,53,53,bright,364,'center')
 text(g,['A West End revue','River sketches','Spring gardens','Soho sessions','Stories for all'][i],204,624,43,bright,369,'center','italic')
 stroke(g,bright,3,38,675,370,675)
 text(g,['STAGE 8   •   SOHO','QUAY GALLERY','THE GLASSHOUSE','BRASS ROOM','LONDON BOOK FAIR'][i],204,716,23,bright,338,'center')
}

function graphics(name:string,line:Line,destination:string){
 const g=sheet(2048,2048),stripe=line==='Jubilee'?'#858e9a':'#2646a7'
 const lineName=line+' line'
 const target=destination&&destination!==name?destination:''
 function panel(key:Print,bg:string,fn:(w:number,h:number)=>void){
  const [x,y,w,h]=signs[key]
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();rect(g,bg,0,0,w,h)
  fn(w,h);g.restore()
 }
 panel('route',navy,()=>{
  rect(g,stripe,0,0,1024,24);arrow(g,86,109,91,milk)
  text(g,lineName,179,82,65,milk,755)
  text(g,target?'Towards '+target:'Platforms',181,148,42,'#d2e0ee',793,'left','normal')
  bars(g,897,93,1.62,milk)
 })
 panel('exit','#101217',()=>{
  arrow(g,98,96,97,amber);text(g,'Way out',195,99,102,amber)
  text(g,name,968,101,42,milk,325,'right','normal')
 })
 panel('station',navy,()=>{
  bars(g,72,85,1.72,milk);text(g,name,189,87,91,milk,766)
  rect(g,stripe,0,169,1024,23)
 })
 for(const [key,label] of [['tickets','Tickets & travel cards'],['info','Travel information'],['staff','Staff only'],['help','Assistance'],['stand','Stand on the right'],['notice','Hold the handrail']] as const){
  panel(key,navy,w=>text(g,label,w/2,64,58,milk,w-56,'center'))
 }
 panel('network',milk,()=>{
  rect(g,navy,0,0,1024,94);bars(g,41,48,1,milk)
  text(g,'Central London',113,51,45);text(g,name,983,49,31,milk,384,'right')
  const interchange=278
  for(const [i,row] of lines.entries()){
   const y=i===0?219:335,colour=i?'#2646a7':'#858e9a'
   const x=(j:number)=>interchange+(i?214*(j-1):161*j)
   stroke(g,colour,17,x(0),y,x(row.stops.length-1),y)
   for(let k=0;k<row.stops.length;k++){
    const stop=row.stops[k]
    disc(g,navy,x(k),y,13);disc(g,stop===name?'#eb8d25':milk,x(k),y,9)
    const pos=k===0&&i===1?111:x(k)
    text(g,stop,pos,y+(i===0?-44:44),20,navy,i?164:150,'center')
   }
   rect(g,colour,45+i*212,453,52,13);text(g,row.name,109+i*212,459,24,navy)
  }
  const link=(x:number,a:number,b:number,c:string)=>{
   for(const [width,color] of [[26,navy],[16,c]] as const){
    stroke(g,color,width,x,a,x,b)
    disc(g,color,x,a,width*.5);disc(g,color,x,b,width*.5)
   }
  }
  link(interchange,219,335,name==='Green Park'?'#eb8d25':milk)
  stroke(g,'#c7bdab',2,43,418,980,418)
  link(499,451,468,milk);text(g,'Interchange',529,459,24,navy)
  disc(g,'#eb8d25',776,459,12);text(g,'You are here',809,459,24,navy)
 })
 panel('ticket',milk,()=>{
  rect(g,navy,0,0,512,79);text(g,'Plan your journey',26,41,35)
  text(g,'Choose a ticket',29,118,29,navy)
  for(let i=0;i<4;i++){
   const x=25+(i%2)*237,y=165+Math.floor(i/2)*105
   rect(g,i===0?'#176965':'#21467b',x,y,220,86)
   text(g,['Single','Return','Day ticket','Top up'][i],x+19,y+44,29)
  }
 })
 panel('board','#101418',()=>{
  text(g,'LINE STATUS',32,48,34,milk);stroke(g,'#566265',2,32,91,480,91)
  for(let i=0;i<2;i++){
   const y=140+78*i
   rect(g,lines[i].color,36,y-16,14,34)
   text(g,lines[i].name,70,y,30);text(g,'Good service',478,y,26,'#a1dbaf',184,'right')
  }
  text(g,target?'Trains for '+target:'End of the line',32,316,35,amber,448)
 })
 panel('keys',navy,()=>{
  for(let i=0;i<12;i++){
   const x=3+i%3*32,y=3+Math.floor(i/3)*30.5
   const c=i===9?'#dd4437':i===11?'#45be88':'#d5dbde'
   rect(g,c,x+3,y+3,26,24)
   rect(g,'#828997',x+4,y+26,25,3)
   text(g,i===9?'×':i===10?'0':i===11?'↵':String(i+1),x+16,y+16,20,navy,24,'center')
  }
 })
 panel('screen','#87b5a3',()=>{
  text(g,'Card payment',133,44,31,navy,241,'center')
 })
 panel('gate','#10211e',()=>arrow(g,64,63,87,'#72ffa4'))
 panel('closed','#281719',()=>{
  stroke(g,'#ff6657',14,26,26,102,102);stroke(g,'#ff6657',14,26,102,102,26)
 })
 panel('tap',amber,()=>{
  for(let i=0;i<4;i++){g.strokeStyle=navy;g.lineWidth=6;g.beginPath();g.arc(16,64,26+16*i,-.58,.58);g.stroke()}
 })
 panel('clock',milk,()=>{
  for(let i=0;i<60;i++){
   const a=i*pi/30,c=cos(a),s=sin(a),r=i%5?111:95
   stroke(g,navy,i%5?2:6,128+r*c,128+r*s,128+119*c,128+119*s)
  }
  stroke(g,navy,10,105,187,128,128,29,159);disc(g,'#be3930',128,128,11)
 })
 panel('safety',milk,()=>{
  rect(g,amber,0,0,384,81);text(g,'Take care',192,46,43,navy,338,'center')
  text(g,'Hold the handrail',192,133,34,navy,346,'center')
  text(g,'Stand on the right',192,192,32,navy,346,'center')
 })
 panel('local',navy,()=>{
  text(g,name.toUpperCase(),704,69,75,milk,1264,'center')
 })
 adverts.forEach((key,i)=>panel(key,milk,()=>poster(g,i)))
 return texture(g)
}

export enum Finish {Paint,Steel,Stone,Concrete,Glaze,Tread,Riser,Mesh,Tile,Flute,Floor,Glass,Cast,Grain,Grate,Enamel}
const atlasSize=256
let finishSheet:CanvasRenderingContext2D|undefined
function surfaces(){
 if(finishSheet)return texture(finishSheet)
 const g=sheet(1024,1024),rng=random(3801)
 const dots=sheet(256,256)
 const pixels=dots.createImageData(256,256)
 for(let i=0;i<pixels.data.length;i+=4){
  const n=128+Math.floor(126*(rng()-rng()))
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=n;pixels.data[i+3]=255
 }
 dots.putImageData(pixels,0,0)
 function grit(amount:number){
  g.globalAlpha=amount;g.globalCompositeOperation='overlay'
  g.drawImage(dots.canvas,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over'
 }
 function tonal(values:string[],horizontal=false){
  const gradient=g.createLinearGradient(0,0,horizontal?256:0,horizontal?0:256)
  values.forEach((c,i)=>gradient.addColorStop(i/(values.length-1),c))
  g.fillStyle=gradient;g.fillRect(0,0,256,256)
 }
 function tile(slot:number,fn:()=>void){
  g.save();g.translate(slot%4*256,Math.floor(slot/4)*256)
  g.beginPath();g.rect(0,0,256,256);g.clip();rect(g,'#fff',0,0,256,256)
  fn();g.restore()
 }
 tile(Finish.Paint,()=>{})
 tile(Finish.Steel,()=>{
  tonal(['#b6b8ba','#f2f4f4','#f9fafb','#b1b6b8','#eceeef','#adb2b4','#d2d2d2'])
  for(let j=0;j<430;j++)rect(g,'rgba(0,12,20,.054)',rng()*256-48,rng()*256,34+48*rng(),.45)
 })
 tile(Finish.Concrete,()=>{
  tonal(['#bcc1c5','#ecedeb','#e9eae7','#e5e6e2','#c6c9c3'])
  for(let i=0;i<41;i++)rect(g,'rgba(18,25,35,.034)',rng()*256,0,1+rng()*11,256)
  for(let i=0;i<1900;i++){
   const x=rng()*256,y=rng()*256,r=rng()**5*1.22+.23
   disc(g,'rgba(24,22,17,.28)',x,y,r)
  }
  grit(.31)
  for(const x of [35,221])for(const y of [41,215]){
   disc(g,'#fcfbf7',x,y+1,2.5);disc(g,'#82807b',x,y,2.38);disc(g,'#605e5b',x,y-.42,1.3)
  }
  g.strokeStyle='#747678';g.lineWidth=4;g.strokeRect(0,0,256,256)
 })
 tile(Finish.Stone,()=>{
  rect(g,'#cbcacb',0,0,256,256);grit(.48)
  for(let i=0;i<2800;i++)rect(g,i%2?'#999591':'#efece6',rng()*256,rng()*256,1.12*rng(),1.3*rng())
 })
 for(const n of [Finish.Glaze,Finish.Tile])tile(n,()=>{
  const h=n===Finish.Tile?64:32,w=64
  rect(g,'#696a66',0,0,256,256)
  for(let j=0;j<256/h;j++)for(let i=-1;i<4;i++){
   const x=i*w+(n===Finish.Tile?0:j%2*32),y=j*h
   const v=234+rng()*19
   rect(g,'#fff',x+.72,y+.72,w-1,h-1)
   rect(g,'#b6b4a9',x+1.43,y+1.47,w-1.76,h-1.65)
   rect(g,'rgb('+v+','+v+','+v+')',x+1.71,y+1.76,w-3.2,h-3.2)
  }
  grit(.114)
 })
 for(const t of [Finish.Tread,Finish.Riser])tile(t,()=>{
  tonal(t===Finish.Tread?['#6f777b','#e5e7ec','#aeb5bd']:['#25292e','#879198','#515b63'])
  for(let i=0;i<64;i++){
   rect(g,'#32393f',i*4,0,1.82,256)
   rect(g,'#eff1ef',i*4+2.1,0,.64,256)
  }
 })
 tile(Finish.Mesh,()=>{
  rect(g,'#20282b',0,0,256,256)
  for(let i=-256;i<512;i+=11){
   stroke(g,'#818487',2,i,0,i+256,256)
   stroke(g,'#727579',1.75,i,0,i-256,256)
  }
 })
 tile(Finish.Flute,()=>{
  rect(g,'#d7d6d3',0,0,256,256)
  for(let i=0;i<16;i++){
   rect(g,'#8d9397',i*16,0,6,256)
   rect(g,'#fff',i*16+6,0,2,256)
  }
  grit(.475)
 })
 tile(Finish.Floor,()=>{
  rect(g,'#d6d6d3',0,0,256,256);grit(.46)
  for(let i=0;i<4100;i++)rect(g,i%3?'#878480':'#f9f9f5',rng()*256,rng()*256,1.04,1.21)
  for(let i=0;i<=2;i++){
   rect(g,'#626060',i*128-1.64,0,2.97,256);rect(g,'#626060',0,i*128-1.64,256,2.97)
   rect(g,'#f8f7f4',i*128+1.45,0,1.07,256);rect(g,'#f8f7f4',0,i*128+1.45,256,1.07)
  }
 })
 tile(Finish.Glass,()=>{
  tonal(['#727b82','#d5dfe1','#eff9ff','#a6b2bb','#80989f','#b2bbc3'])
  for(let i=0;i<7;i++)rect(g,'rgba(235,239,244,.077)',i*36,0,13,256)
 })
 tile(Finish.Cast,()=>{
  rect(g,'#cacccf',0,0,256,256);grit(.237)
 })
 tile(Finish.Grain,()=>{
  tonal(['#bdc1c4','#e2e4e7','#f0f1f2','#d6d9dc','#eceeee','#b7bcc0'],true)
  for(let i=0;i<340;i++)rect(g,'rgba(0,0,0,.025)',rng()*256,rng()*256-47,rng()*1.85,112)
 })
 tile(Finish.Grate,()=>{
  for(let i=0;i<32;i++){
   rect(g,'#353d41',8*i,0,5.7,256);rect(g,'#151a1f',8*i,0,1.9,256)
  }
 })
 tile(Finish.Enamel,()=>tonal(['#fcfbf9','#e1e3e5','#f4f5f6','#d3d6da']))
 finishSheet=g
 return texture(g)
}

export function materials(){
 const mask=new Uint8Array(64)
 const factors=[[.48,.09],[.285,.64],[.62,.03],[.79,.03],[.25,.075],[.39,.58],[.51,.47],[.41,.61],
  [.285,.091],[.694,.08],[.327,.193],[.172,.54],[.622,.27],[.324,.521],[.47,.53],[.268,.207]]
 for(let i=0;i<16;i++)mask.set([255,factors[i][0]*255,factors[i][1]*255,255],4*(i%4+4*(3-Math.floor(i/4))))
 const orm=new T.DataTexture(mask,4,4)
 orm.needsUpdate=true
 const map=typeof document==='undefined'?null:surfaces()
 const base=new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,metalness:1,
  roughnessMap:orm,metalnessMap:orm,bumpMap:map,bumpScale:.018,side:T.DoubleSide})
 const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 return {base,lit}
}

const normal=new T.Vector3(),up=new T.Vector3(0,1,0)
const unit=new T.BoxGeometry(),pin=new T.CylinderGeometry(1,1,1,12)
const discShape=new T.CylinderGeometry(1,1,1,28)
const slim=new T.CylinderGeometry(1,1,1,6)
const bevel=new T.BoxGeometry(1,1,1,3,3,3)
for(let i=0;i<bevel.attributes.position.count;i++){
 const p=bevel.attributes.position,n=bevel.attributes.normal
 normal.set(Math.abs(p.getX(i))>.48?p.getX(i):0,Math.abs(p.getY(i))>.48?p.getY(i):0,Math.abs(p.getZ(i))>.48?p.getZ(i):0).normalize()
 p.setXYZ(i,.5*Math.sign(p.getX(i)),.5*Math.sign(p.getY(i)),.5*Math.sign(p.getZ(i)))
 n.setXYZ(i,normal.x,normal.y,normal.z)
}

export class Build{
 private vertices=0
 private indices=0
 private p:Float32Array
 private n:Float32Array
 private rgb:Float32Array
 private uv:Float32Array
 private tri:Uint32Array
 constructor(capacity=256){
  this.p=new Float32Array(3*capacity)
  this.n=new Float32Array(3*capacity)
  this.rgb=new Float32Array(3*capacity)
  this.uv=new Float32Array(2*capacity)
  this.tri=new Uint32Array(Math.ceil(2.25*capacity))
 }
 // A large station has over 170,000 vertices. Write directly to packed
 // arrays to avoid repeatedly moving millions of JS numbers as it grows.
 private room(vertices:number,indices:number){
  if(3*(this.vertices+vertices)>this.p.length){
   const size=Math.max(this.vertices+vertices,2*this.p.length/3)
   const resize=(old:Float32Array,width:number)=>{
    const result=new Float32Array(size*width)
    result.set(old)
    return result
   }
   this.p=resize(this.p,3);this.n=resize(this.n,3)
   this.rgb=resize(this.rgb,3);this.uv=resize(this.uv,2)
  }
  if(this.indices+indices>this.tri.length){
   const larger=new Uint32Array(Math.max(this.indices+indices,this.tri.length*2))
   larger.set(this.tri)
   this.tri=larger
  }
 }
 private colour=new T.Color()
 private tint=-1
 private scratch=new T.Vector3()
 private orientation=new T.Quaternion()
 private euler=new T.Euler()
 private vtx(x:number,y:number,z:number,n:T.Vector3,tint:number,f:Finish,u:number,v:number,value=1,print?:Print){
  const i=this.vertices*3,j=this.vertices*2
  this.vertices++
  this.p[i]=x;this.p[i+1]=y;this.p[i+2]=z
  this.n[i]=n.x;this.n[i+1]=n.y;this.n[i+2]=n.z
  // Nearly all adjacent vertices belong to the same bar or wall panel.
  // Convert its sRGB paint to linear light just once.
  if(tint!==this.tint){
   this.tint=tint
   this.colour.setHex(tint)
  }
  const c=this.colour
  this.rgb[i]=c.r*value;this.rgb[i+1]=c.g*value;this.rgb[i+2]=c.b*value
  if(print){
   const [a,b,w,h]=signs[print]
   this.uv[j]=(a+3+(w-6)*u)/2048;this.uv[j+1]=1-(b+3+(h-6)*(1-v))/2048
  }else{
   this.uv[j]=(f%4+.006+.988*u)/4;this.uv[j+1]=1-(Math.floor(f/4)+.006+.988*(1-v))/4
  }
 }
 private add(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint:number,f:Finish,q?:T.Quaternion,r=0){
  const start=this.vertices,{position:p,normal:n,uv}=g.attributes
  this.room(p.count,g.index!.count)
  for(let i=0;i<p.count;i++){
   normal.fromBufferAttribute(n,i)
   const v=this.scratch.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d)
   if(r)v.addScaledVector(normal,r)
   if(q){normal.applyQuaternion(q);v.applyQuaternion(q)}
   this.vtx(v.x+x,v.y+y,v.z+z,normal,tint,f,uv.getX(i),uv.getY(i))
  }
  for(let i=0;i<g.index!.count;i++)this.tri[this.indices++]=start+g.index!.getX(i)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,f=Finish.Paint,rz=0,r=0,rx=0){
  const q=rz||rx?this.orientation.setFromEuler(this.euler.set(rx,0,rz)):undefined
  const radius=Math.min(w*.495,h*.495,d*.495,r)
  this.add(r?bevel:unit,x,y,z,w-2*radius,h-2*radius,d-2*radius,tint,f,q,radius)
 }
 rod(a:XYZ,b:XYZ,r:number,tint=steel,f=Finish.Steel,round=false){
  const axis=this.scratch.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=axis.length()
  const q=this.orientation.setFromUnitVectors(up,axis.normalize())
  this.add(round?discShape:r<.049?slim:pin,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,tint,f,q)
 }
 face(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:number,f=Finish.Paint,light?:number[],print?:Print,uv?:[number,number,number,number]){
  const first=this.vertices
  this.room(4,6)
  this.scratch.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  normal.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]).cross(this.scratch).normalize().negate()
  const u=uv?.[0]??0,v=uv?.[1]??0,p=uv?.[2]??1,q=uv?.[3]??1
  this.vtx(...a,normal,tint,f,u,v,light?.[0],print)
  this.vtx(...b,normal,tint,f,p,v,light?.[1],print)
  this.vtx(...c,normal,tint,f,p,q,light?.[2],print)
  this.vtx(...d,normal,tint,f,u,q,light?.[3],print)
  const i=this.indices
  this.tri[i]=first;this.tri[i+1]=first+1;this.tri[i+2]=first+2
  this.tri[i+3]=first+2;this.tri[i+4]=first+3;this.tri[i+5]=first
  this.indices+=6
 }
 // The top and bottom edges can be inclined independently of the type.
 label(key:Print,x:number,y:number,z:number,w:number,h:number,nx:number,nz:number){
  const a=w*.5*nz,b=-w*.5*nx
  this.face([x-a,y-h/2,z-b],[x+a,y-h/2,z+b],[x+a,y+h/2,z+b],[x-a,y+h/2,z-b],0xffffff,Finish.Paint,undefined,key)
 }
 geometry(){
  const g=new T.BufferGeometry()
  const n=this.vertices
  g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,n*3),3))
  g.setAttribute('normal',new T.BufferAttribute(this.n.slice(0,n*3),3))
  g.setAttribute('color',new T.BufferAttribute(this.rgb.slice(0,n*3),3))
  g.setAttribute('uv',new T.BufferAttribute(this.uv.slice(0,n*2),2))
  const index=n>65535?this.tri.slice(0,this.indices):new Uint16Array(this.tri.subarray(0,this.indices))
  g.setIndex(new T.BufferAttribute(index,1))
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 }
 mesh(root:T.Group,name:string,material:T.Material){
  const mesh=new T.Mesh(this.geometry(),material)
  mesh.name=name;root.add(mesh)
  return mesh
 }
}

export function hallKit(name:string,line:Line,destination:string){
 const root=new T.Group()
 root.name=name+' station hall'
 const {base,lit}=materials()
 const art=new T.MeshBasicMaterial({map:typeof document==='undefined'?null:graphics(name,line,destination),
  side:T.DoubleSide,toneMapped:false})
 const look=scheme(name,line)
 const solid=new Build(look.modern?174000:100000),bulb=new Build(18000),print=new Build(352),glass=new Build(32)
 return {root,solid,bulb,print,glass,base,lit,look,name,line,destination,
  finish(){
   solid.mesh(root,'Concourse and escalator structure',base)
   bulb.mesh(root,'Station lighting',lit)
   print.mesh(root,'Wayfinding and posters',art)
   if(look.modern){
    const panel=new T.MeshStandardMaterial({color:0x799097,opacity:.36,metalness:.44,roughness:.191,
     transparent:true,depthWrite:false,side:T.DoubleSide})
    panel.forceSinglePass=true
    glass.mesh(root,'Smoke screens',panel)
   }
  }}
}
export type HallKit=ReturnType<typeof hallKit>
