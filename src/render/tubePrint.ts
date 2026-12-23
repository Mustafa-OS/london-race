import * as T from 'three/webgpu'
import {positionWorld,cameraPosition,texture,vec2,mix,vec3,uniform} from 'three/tsl'
import type {Rect} from './tubeMesh'

type Ink=CanvasRenderingContext2D
const navy='#151f38',gold='#ffc245',ivory='#fff9e9',red='#b62135',paper='#fdfdf9'
function canvas(w:number,h:number){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d')!
}
function map(g:Ink,tile=false){
 const t=new T.CanvasTexture(g.canvas)
 t.colorSpace=T.SRGBColorSpace
 t.anisotropy=8
 if(tile)t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
function noise(){
 let x=46731
 return ()=>((x=Math.imul(1664525,x)+1013904223)>>>0)/4294967296
}
function rect(g:Ink,x:number,y:number,w:number,h:number,fill:string,r=0){
 g.fillStyle=fill
 if(!r)g.fillRect(x,y,w,h)
 else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
}
function label(g:Ink,text:string,x:number,y:number,size:number,fill:string,width?:number,align:CanvasTextAlign='left',bold=true){
 g.fillStyle=fill; g.font=(bold?'bold ':'')+size+'px Arial'
 g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y,width??2048)
}
function stroke(g:Ink,fill:string,w:number,...path:number[]){
 g.beginPath();g.moveTo(path[0],path[1])
 for(let i=2;i<path.length;i+=2)g.lineTo(path[i],path[i+1])
 g.strokeStyle=fill;g.lineWidth=w;g.stroke()
}
function disk(g:Ink,x:number,y:number,r:number,fill:string){
 g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
function emblem(g:Ink,x:number,y:number,r:number,fill:string){
 for(let i=0;i<3;i++)stroke(g,fill,r*.21,x+r*.3*i,y+r,x+r*(.33+.3*i),y)
}

// Two original woven repeats. The cooler cloth uses broken steps,
// the warmer one pairs small chevrons with contrasting seed stitches.
function woven(old:boolean){
 const g=canvas(512,512),rand=noise()
 const ink=old?['#0f1949','#14205d','#294793','#164e85','#2a286d','#145798','#4065a3']:
  ['#0f2346','#1b3767','#184485','#214a85','#293467','#203c85','#276195']
 rect(g,0,0,512,512,ink[0])
 for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=3){
  rect(g,x,y,3,4,ink[Math.floor((rand()**1.6)*ink.length)])
 }
 for(let j=-1;j<=8;j++)for(let i=-1;i<=8;i++){
  const x=i*64+(j&1)*32,y=j*64
  const odd=(i+j*2)&3
  if(old){
   const colour=['#eb5543','#95b6d6','#2f84c9','#d7ae61'][odd]
   for(let k=0;k<5;k++){
    rect(g,x+k*6,y+7+Math.abs(2-k)*7,5,12,colour)
    rect(g,x+32+k*6,y+32-Math.abs(2-k)*7,5,11,odd===2?'#b6cfe4':'#1974bc')
   }
   rect(g,x+12,y+43,7,10,'#0b0d35')
   rect(g,x+23,y+39,5,11,'#5993c7')
  }else{
   const colour=['#218ccc','#64a7cf','#699eb6','#de4148'][odd]
   for(let k=0;k<4;k++){
    rect(g,x+7*k,y+10+Math.floor(k/2)*12,6,16,colour)
    rect(g,x+26+7*k,y+48-Math.floor(k/2)*10,6,10,'#0d1740')
   }
   rect(g,x+39,y+10,12,5,'#7ca4ce'); rect(g,x+42,y+18,13,5,'#4574ab')
   rect(g,x+4,y+43,8,8,odd===2?'#d23241':'#63a6e1')
  }
 }
 for(let x=0;x<512;x+=2)rect(g,x,0,1,512,'rgba(2,4,12,.22)')
 for(let y=0;y<512;y+=4){
  rect(g,0,y,512,1,'rgba(255,254,235,.08)')
  rect(g,0,y+3,512,1,'rgba(0,0,12,.29)')
 }
 return map(g,true)
}
function priorityCloth(cloth:T.CanvasTexture){
 const g=canvas(512,512)
 rect(g,0,0,512,512,'#cabca8')
 g.globalAlpha=.63
 g.filter='saturate(.49) brightness(1.48)'
 g.drawImage(cloth.image,0,0)
 g.filter='none'
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const x=i*64+(j%2)*32,y=j*64
  rect(g,x+8,y+12,5,22,i%2?'#423336':'#753832')
  rect(g,x+15,y+21,5,17,i%2?'#423336':'#753832')
 }
 return map(g,true)
}
function lino(){
 const g=canvas(256,256),rand=noise()
 rect(g,0,0,256,256,'#c9c9c9')
 for(let i=0;i<16500;i++){
  const col=Math.floor(132+rand()*124)
  rect(g,rand()*256,rand()*256,1+rand()*1.8,rand()*2,'rgb('+[col,col,col].join(',')+')')
 }
 return map(g,true)
}

// A four-metre bay unrolled across the ceiling, saloon and floor.
// The print and cloth are the ones actually fitted to this line.
function liningMap(old:boolean,cloth:T.CanvasTexture,labels:T.CanvasTexture){
 const g=canvas(1024,1024),rand=noise()
 rect(g,0,0,1024,1024,'#676461')
 rect(g,0,0,1024,233,'#979792')
 const rail=old?'#284694':'#767a7c'
 for(const y of [73,151]){
  for(let i=0;i<4;i++)rect(g,i*256+5,y,246,21,'#ffffee',8)
  rect(g,0,y===73?52:185,1024,5,rail)
 }
 rect(g,0,233,1024,565,'#b5b3ac')
 for(let i=0;i<28;i++)rect(g,0,241+i*2,1024,1,'#464947')
 for(const x of [193,512]){
  g.drawImage(labels.image,0,0,2048,276,x,old?356:270,318,36)
  g.drawImage(labels.image,x===193?0:1024,288,1024,336,x+17,old?269:312,286,old?84:74)
  rect(g,x+13,412,293,170,'#6f7370',20)
  rect(g,x+19,416,282,159,'#1c1e29',18)
  rect(g,x+23,421,274,149,'#080b12',15)
  rect(g,x+8,575,299,4,'#bab2a5')
 }
 rect(g,192,650,640,146,'#333639')
 rect(g,192,771,640,8,'#868585')
 for(let i=0;i<5;i++){
  const x=222+i*116
  rect(g,x,583,114,123,'#40405a',8)
  g.drawImage(cloth.image,x+3,587,108,110)
  rect(g,x+1,665,115,13,'#1c2649',5)
  rect(g,x+2,678,113,20,'#355888',4)
  rect(g,x+113,644,5,37,'#858187')
  rect(g,x+106,640,16,14,old?red:'#202334',4)
 }
 for(const x of [0,839]){
  rect(g,x,298,185,499,old?'#8a8e91':'#afada7')
  rect(g,x,300,6,498,'#24242b');rect(g,x+179,300,6,498,'#24242b')
  rect(g,x+22,404,141,216,'#2e2f34',20)
  rect(g,x+26,410,133,208,'#070912',18)
  rect(g,x+28,385,128,12,'#bc902c')
  rect(g,x+12,714,161,78,'#484b50')
  rect(g,x+8,259,169,27,'#14121a')
  for(let i=0;i<16;i++)rect(g,x+34+i*8,266,6,12,'#b55b38')
 }
 for(const x of [211,809]){
  rect(g,x,216,8,578,rail)
  rect(g,x+6,220,2,568,'#f5f4ea')
 }
 rect(g,0,798,1024,226,'#4d4c48')
 rect(g,0,865,1024,3,'#7f8386');rect(g,0,954,1024,3,'#7f8386')
 // A small ghost of the first reflection on the outer pane.
 const soft=canvas(1024,1024)
 soft.filter='blur(2.1px)'
 soft.drawImage(g.canvas,0,0)
 soft.globalAlpha=.16
 soft.drawImage(g.canvas,6,3)
 soft.filter='none';soft.globalAlpha=.05
 for(let i=0;i<17000;i++){
  rect(soft,rand()*1024,rand()*1024,.6+rand()*1.5,rand()*4,i%2?navy:ivory)
 }
 return map(soft,true)
}
// Intersect a reflected view ray with that lining, including the floor
// on steep downward views. The same projection works on a moving leaf.
function reflectingPane(old:boolean,cloth:T.CanvasTexture,labels:T.CanvasTexture){
 const t=liningMap(old,cloth,labels)
 t.wrapT=T.ClampToEdgeWrapping
 const glass=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
 const eye=uniform(new T.Vector3())
 const view=positionWorld.sub(cameraPosition),ray=view.normalize()
 const front=ray.x.abs().max(.12)
 const pane=view.add(eye)
 const wall=pane.x.abs().add(1.1).div(front)
 const toRoof=pane.y.mul(-1).add(2.2).div(ray.y.max(.01))
 const toFloor=pane.y.div(ray.y.negate().max(.01))
 const distance=wall.min(toRoof).min(toFloor)
 const hit=pane.add(ray.mul(distance))
 const overshoot=wall.sub(distance).mul(front).mul(.098)
 const v=hit.y.mul(.25).add(.22).add(overshoot.mul(ray.y.lessThan(0).select(-1,1)))
 const reflected=texture(t,vec2(hit.z.mul(.25).add(.5),v))
 const incidence=front.oneMinus().pow(2)
 const outer=pane.x.mul(ray.x).lessThan(0)
 const blue=vec3(.074,.116,.154)
 glass.colorNode=mix(reflected.rgb,blue,outer.select(.64,.19))
 glass.opacityNode=incidence.mul(.16).add(.081).add(reflected.g.mul(.116)).mul(outer.select(.8,1))
 glass.forceSinglePass=true
 return {material:glass,eye}
}

function board(old:boolean){
 const g=canvas(2048,2048)
 const line=old?'Piccadilly':'Jubilee',tint=old?'#2646a7':'#858e9a'
 rect(g,0,0,2048,2048,paper)
 function panel(x:number,y:number,w:number,h:number,fill:string,draw:()=>void):Rect{
  g.save(); g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
  rect(g,0,0,w,h,fill)
  draw()
  g.restore()
  return [(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048]
 }
 const route=panel(0,0,2048,276,paper,()=>{
  rect(g,0,0,2048,15,tint)
  emblem(g,31,37,36,navy)
  label(g,line+' line',82,56,42,navy)
  label(g,'Central London',2000,51,26,navy,216,'right',false)
  const stations=old?['Knightsbridge','Hyde Park Corner','Green Park','Piccadilly Circus','Leicester Square','Covent Garden','Holborn','Russell Square']:
   ['Bond Street','Green Park','Westminster','Waterloo','Southwark','London Bridge','Bermondsey','Canada Water']
  const connections=old?[[],[],['#84b0d5','#87888e'],['#95522e'],['#141621'],[],['#c82032'],[]]:
   [['#dc2528','#7b4892'],['#2646a7','#84b0d5'],['#347742','#edc634'],['#95522e','#141621'],[],['#141621'],[],['#dd671a']]
  stroke(g,tint,16,0,137,2048,137)
  stations.forEach((s,i)=>{
   const x=(i+.5)*256
   if(connections[i].length){
    disk(g,x,137,17,navy);disk(g,x,137,11,paper)
    connections[i].forEach((v,j)=>rect(g,x+(j+.5-connections[i].length/2)*49-21,217,40,13,v,4))
   }else rect(g,x-6,137,12,17,tint)
   label(g,s,x,184,26,navy,236,'center')
  })
 })
 const river=panel(0,288,1024,336,'#114167',()=>{
  for(let i=0;i<19;i++){
   const y=185+i*11
   stroke(g,i%2?'#e49662':'#edbd87',5,0,y,1030,y-i*5)
  }
  disk(g,757,124,91,'#f9c364')
  for(let i=0;i<70;i++){
   const y=200+Math.sin(i*23)*19+(i%16===0?-45:0)
   rect(g,i*16,y,15,239-y,'#1e304d')
  }
  for(const x of [611,873]){
   rect(g,x,89,35,184,navy)
   stroke(g,navy,8,x+1,102,x+1,74,x+16,45,x+31,74,x+31,102)
  }
  stroke(g,navy,18,628,121,892,121)
  stroke(g,navy,13,412,223,1024,223)
  label(g,'RIVERLIGHT',40,75,74,ivory)
  label(g,'Late nights on the Thames',43,145,38,'#efca8e',438,'left',false)
  label(g,'SOUTH BANK     /     FRIDAYS FROM SIX',43,295,21,ivory)
 })
 const garden=panel(1024,288,1024,336,'#144b45',()=>{
  for(let i=0;i<70;i++){
   g.save();g.translate(727+262*Math.cos(i*1.19)+i*1.42,172+136*Math.sin(i*.48));g.rotate(i*1.78)
   g.fillStyle=['#d7a58a','#488967','#275f4a','#c9574c','#efc783'][i%5]
   g.beginPath();g.ellipse(0,0,32,70,0,0,2*Math.PI);g.fill();g.restore()
  }
  label(g,'GROW WILD',39,88,75,'#ffedca')
  label(g,'Urban gardens weekend',42,166,37,'#d6eace',444,'left',false)
  label(g,'Free entry    •    Hampstead',42,281,25,'#ffd49f')
 })
 const print=panel(0,640,1024,336,'#df5547',()=>{
  for(let i=0;i<10;i++)disk(g,866,147,274-i*26,[ivory,'#273451','#f9bb66','#ce403b'][i%4])
  label(g,'EDITIONS',43,103,96,ivory)
  label(g,'The London print fair',49,188,39,navy)
  label(g,'Design hall   /   Shoreditch',50,277,29,ivory,460,'left',false)
 })
 const walk=panel(1024,640,1024,336,'#fbf2dd',()=>{
  for(let i=0;i<36;i++){
   const a=i*.43
   stroke(g,['#245675','#438694','#dc8451','#882e49'][i%4],13,606+i*14,0,648+Math.sin(a)*92,176,824+i*4,340)
  }
  label(g,'City walks',42,83,88,navy)
  label(g,'Find a different way home.',44,175,35,'#27484b',437,'left',false)
  label(g,'NORTH  /  EAST  /  SOUTH  /  WEST',46,275,24,'#a7483c')
 })
 const seat=panel(0,992,448,396,navy,()=>{
  for(let i=0;i<3;i++){
   const x=72+i*141
   disk(g,x,72,24,paper);stroke(g,paper,39,x,111,x,176)
   stroke(g,paper,15,x-44,164,x-25,112,x+25,112,x+42,164)
   stroke(g,paper,17,x-12,168,x-12,225)
   stroke(g,paper,17,x+12,168,x+12,225)
   if(i===0)stroke(g,paper,8,x+42,160,x+42,226)
   if(i===1)disk(g,x+11,157,24,paper)
   if(i===2)disk(g,x+32,130,13,paper)
  }
  label(g,'Priority seat',224,279,52,paper,408,'center')
  label(g,'For anyone who needs it',224,345,32,paper,415,'center',false)
 })
 const alarm=panel(464,992,356,528,paper,()=>{
  rect(g,0,0,356,147,red)
  label(g,'Passenger',15,44,46,paper)
  label(g,'alarm',15,101,46,paper)
  label(g,'In an emergency',16,195,34,red)
  ;['Pull the handle.','Speak clearly to','the driver. Stay','on the train until','help arrives.'].forEach((s,i)=>label(g,s,17,256+i*44,36,navy,325,'left',false))
 })
 const door=panel(832,992,832,108,gold,()=>{
  stroke(g,navy,7,24,88,66,15,108,88,24,88)
  label(g,'!',66,61,46,navy,36,'center')
  label(g,'Keep clear of closing doors',131,56,47,navy,670)
 })
 const gap=panel(832,1112,832,100,navy,()=>{
  label(g,'Mind the gap',414,54,69,paper,745,'center')
 })
 const end=panel(832,1228,832,104,red,()=>{
  label(g,'Emergency use only',416,58,62,paper,795,'center')
 })
 const number=panel(832,1344,448,128,ivory,()=>{
  label(g,old?'286':'96134',224,71,101,navy,420,'center')
 })
 const lineboard=panel(1296,1344,744,164,navy,()=>{
  rect(g,0,147,744,17,tint)
  emblem(g,29,32,76,ivory)
  label(g,line+' line',135,80,86,ivory,561)
 })
 const vent=panel(0,1552,1024,480,'#5c6269',()=>{
  for(let i=0;i<24;i++){
   rect(g,2,1+i*20,1020,11,'#1c2026',4)
   rect(g,2,16+i*20,1020,4,'#a3a4a0',2)
  }
 })
 const speaker=panel(1040,1552,480,480,'#cfcfc7',()=>{
  disk(g,240,240,228,'#adaca9')
  disk(g,240,240,220,'#dadad1')
  for(let x=0;x<480;x+=17)for(let y=0;y<480;y+=17){
   if(Math.hypot(x-240,y-240)<190)disk(g,x,y,5,'#47454b')
  }
 })
 const caution=panel(1536,1552,496,480,paper,()=>{
  rect(g,0,0,496,100,navy)
  emblem(g,17,19,56,paper)
  label(g,'Safe travel',98,53,55,paper)
  ;['Keep hold of','a handrail.','Leave space for','others to board.'].forEach((s,i)=>label(g,s,19,166+i*72,54,navy,451,'left',false))
 })
 return {atlas:map(g),route,ads:[garden,river,print,walk],seat,alarm,door,gap,end,number,vent,speaker,caution,lineboard}
}
function matrix(){
 const g=canvas(1024,128)
 const display=map(g)
 let last=''
 function update(text:string){
  if(last===text)return
  last=text
  rect(g,0,0,1024,128,'#100f14')
  label(g,text,512,69,91,'#ffab42',982,'center')
  for(let i=1;i<1024;i+=5)rect(g,i,0,1.25,128,'#431c11')
  for(let i=1;i<128;i+=5)rect(g,0,i,1024,1.25,'#431c11')
  display.needsUpdate=true
 }
 return {display,update}
}
export function tubePrint(old:boolean){
 const cloth=woven(old),posters=board(old)
 return {floor:lino(),cloth,priority:old?cloth:priorityCloth(cloth),posters,
  glass:reflectingPane(old,cloth,posters.atlas),led:matrix(),cab:matrix()}
}
