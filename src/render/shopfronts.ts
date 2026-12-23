import * as T from 'three/webgpu'

// Original local trades. Each name has a horizontal inscription and a
// projecting square emblem. No image or type is taken from the references.
const names=[
 'SELWICK & LOFT','Rowan Walk','C A R L E Y','LINDEN • ROW','Mercer & Ash','WICKERLY',
 'WRENCHAM','GRAY BELL','Barton Vale','Bracken & Kite','LOWER COURT','Orris Hall',
 'W. FELL & DALE','KENTWICK','TWILL HOUSE','THORNE & COVE','Parson Lane','SEVEN REEDS',
 'OVEY & VALE','WALSEN','Dale Wood','SPARROW & ROW','Severn Yard','Old Loom',
 'HARTWELL PRESS','CEDAR & ROOK','Cresswell Yard','FLINTLEY','PARKER LODGE','MILLBRIGHT',
 'MERE & GROVE','WELDON HOUSE',
 'Bramble Table','Pears & Honey','RED OLIVE','Little Alder','Fig & Rye','COPPER PEAR','Slate Oven','EARLY BIRD',
 'Sloe & Lime','PINE DINING','Velvet Spoon','FINCH TABLE','June Kitchen','Vine Spoon','COFFEE YARD','CASK & CUP',
 'THE SABLE HARE','ROOK & STAG','THE GOLDEN FINCH','THE WREN & STAR',
 'LION AND QUILL','THE WELLER','THE COPPER HERON','THE BELL & CASK',
 'CITY POST','TOWN TOURS','NEWSDESK','GUIDED WALKS','TICKETS','CITY GUIDES','PAPERS','NIGHT EDITION'
]
function atlas(w:number,h:number){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')!
 const image=new T.CanvasTexture(canvas)
 image.anisotropy=8
 image.colorSpace=T.SRGBColorSpace
 image.minFilter=T.LinearMipMapLinearFilter
 image.flipY=false
 return {image,ctx}
}

export function lettering(){
 const {image,ctx:g}=atlas(3072,2048)
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='white';g.strokeStyle='white'
 for(const [i,label] of names.entries()){
  const font=i%3===1?'Georgia':i%3===2?'Arial':'Times New Roman'
  const width=384,height=64,x=i%8*width,y=Math.floor(i/8)*height
  g.letterSpacing=(i%2?2:3)+'px'
  g.font=(i%3?'':'bold ')+'37px '+font
  g.fillText(label,x+192,y+33,344)
  const u=i%12*256,v=512+Math.floor(i/12)*256
  g.lineWidth=3;g.strokeRect(u+12,v+12,232,232)
  g.lineWidth=1;g.strokeRect(u+19,v+19,218,218)
  g.font='bold 98px '+font;g.letterSpacing='0px'
  const parts=label.replace(/^THE /,'').split(' ')
  g.fillText((parts[0][0]+(parts.length>1?parts.at(-1)![0]:'')).toUpperCase(),u+128,v+100,185)
  g.font='22px '+font;g.fillText(label,u+128,v+182,198)
  g.fillRect(u+79,v+152,98,2)
 }
 // The last row has only four emblems. Use the remaining strip for
 // brass numbers on domestic doors, then the shop opening hours.
 g.letterSpacing='0px'
 g.font='bold 29px Georgia'
 for(let j=0;j<32;j++)g.fillText(String(1+j),1024+j*64+32,1809,55)
 const titles=['CLOTHIERS','SHOEMAKERS','BOOKS','GALLERY','BAKERY','KITCHEN','PUBLIC HOUSE','STUDIO']
 for(let j=0;j<8;j++){
  const x=1024+j*256,y=1824
  g.strokeStyle=g.fillStyle='#fff'
  g.lineWidth=4
  g.strokeRect(x+18,y+14,220,190)
  g.strokeRect(x+22,y+18,212,182)
  g.font='bold 24px Georgia'
  g.letterSpacing='2px'
  g.fillText(titles[j],x+128,y+53,193)
  g.fillRect(x+76,y+76,104,2)
  g.font='bold 17px Arial'
  g.fillText(j===6?'OPEN DAILY':'MONDAY – SATURDAY',x+128,y+109,195)
  g.font='bold 25px Georgia'
  g.letterSpacing='0px'
  g.fillText(j===6?'Noon – 11 pm':j===4?'7 am – 5 pm':j===5?'Noon – 10 pm':'10 am – 7 pm',x+128,y+141,186)
  for(const dx of [-14,0,14]){
   g.beginPath();g.arc(x+128+dx,y+177,dx?2:4,0,Math.PI*2);g.fill()
  }
 }
 return image
}

// Camera-facing interior captures are baked from original Blender sets.
// The worker gives individual panes the coordinates of their entire shop.
let sets:ReturnType<typeof loadRooms>|undefined
export function interiors(){return sets??=loadRooms()}

// Stock on the window-side counter. The glass shader looks through this
// transparent layer into the much deeper Blender room. The objects here
// are in centimetres, measured up from the shop floor. One cell covers
// 4 x 2 metres. Leave gutters for oblique filtering.
export function windowDisplays(){
 const {image,ctx:g}=atlas(1536,1024)
 image.name='Window displays'
 const ink='#251c1b',gold='#d8aa59',cream='#fff0cd',oak='#935937'
 const covers=['#7d2627','#467365','#c28842','#324755','#eedcb6','#412b24','#ac5e46']
 const bodies=['#174938','#723318','#30332f','#8f5717']
 function rect(x:number,y:number,w:number,h:number,c:string|CanvasGradient){
  g.fillStyle=c;g.fillRect(x,y,w,h)
 }
 function oval(x:number,y:number,w:number,h:number,c:string|CanvasGradient,a=0){
  g.beginPath()
  g.ellipse(x,y,w,h,a,0,Math.PI*2)
  g.fillStyle=c;g.fill()
 }
 function cylinder(x:number,y:number,w:number,h:number,c:string){
  const glass=g.createLinearGradient(x-w/2,y,x+w/2,y)
  glass.addColorStop(0,ink)
  glass.addColorStop(.13,c)
  glass.addColorStop(.23,'#fddeac')
  glass.addColorStop(.34,c)
  glass.addColorStop(.72,c)
  glass.addColorStop(1,'#211c1b')
  rect(x-w/2,y,w,h,glass)
  oval(x,y+h,w/2,Math.min(w/7,h*.18),c)
 }
 function bottle(x:number,y:number,i:number){
  const h=19+i%3*2,w=7+i%2,c=bodies[i%4]
  cylinder(x,y,w,h,c)
  oval(x,y+h,w/2,3,c)
  cylinder(x,y+h+1,w*.45,7,c)
  cylinder(x,y+h+7,w*.53,1.5,i%2?gold:ink)
  rect(x-w*.43,y+4,w*.86,9,i%3===2?'#b9894e':cream)
  rect(x-w*.26,y+10,w*.52,1,ink)
  oval(x,y+7,1.5,1.5,c)
 }
 function vase(x:number,y:number,n:number){
  for(let i=0;i<14;i++){
   const side=(i%2?1:-1),ox=side*(4+i*.66)
   const oy=13+Math.sin(i*2.14+n)*6+i*.71
   g.strokeStyle='#37442b';g.lineWidth=1
   g.beginPath();g.moveTo(x,y+4);g.lineTo(x+ox,y+oy);g.stroke()
   oval(x+ox,y+oy,6.8,2.4,i%3?'#456534':'#799941',side*.65)
   if(i%3===0){
    const c=n%2?'#ecb680':'#cd6351'
    for(let k=0;k<5;k++)oval(x+ox+2*Math.sin(k*1.256),y+oy+2*Math.cos(k*1.256),2.1,1.5,c)
    oval(x+ox,y+oy,1.65,1.8,'#f6ca62')
   }
  }
  cylinder(x,y,13,11,n%2?oak:'#ecdabb')
  cylinder(x,y+9,15,3,n%2?'#bd8156':cream)
 }
 function pastry(x:number,y:number,n:number){
  oval(x,y+1,9,1,'#351b15')
  oval(x,y+3,8.4,3.5,'#ad5728')
  for(let k=-2;k<=2;k++){
   const h=4.6-Math.abs(k)*1.15
   oval(x+k*3.2,y+2.4+k%2*.44,2.44,h,k%2?'#d67a32':'#eeac5c',k*.34)
   oval(x+k*3.2,y+1.41+h,1.85,.74,n%2?cream:'#ffbf62')
  }
 }
 function tray(x:number,y:number,i:number){
  cylinder(x,y+1,3,11,gold)
  cylinder(x,y,16,2,'#ad7541')
  cylinder(x,y+10,47,2.5,cream)
  for(const dx of [-11,10])pastry(x+dx,y+12,i)
  pastry(x,y+17,i+1)
  g.beginPath()
  g.moveTo(x-22,y+13)
  g.bezierCurveTo(x-22,y+41,x+22,y+41,x+22,y+13)
  g.fillStyle='rgba(236,245,248,0.12)';g.fill()
  g.strokeStyle='rgba(255,255,234,.75)';g.lineWidth=.85;g.stroke()
  oval(x-14,y+26,1.14,4.03,cream,-.59)
  cylinder(x,y+34,4,3,gold)
 }
 function cup(x:number,y:number){
  oval(x,y+2,9,1.5,cream)
  oval(x+6,y+7,3.1,3,cream)
  oval(x+6,y+7,1.7,1.6,ink)
  cylinder(x,y+3,11,7,'#e8dbc2')
  oval(x,y+10,4.5,.86,'#452b1a')
 }
 function board(x:number,y:number,n:number){
  rect(x-16,y,32,39,oak)
  rect(x-14.6,y+1.7,29.2,35.6,'#252824')
  rect(x-13,y+24,26,.44,'#cbaf77')
  g.save()
  g.translate(x,y+28);g.scale(1,-1)
  g.textAlign='center';g.font='bold 5.7px Georgia';g.fillStyle=cream
  g.fillText(n<4?'Today':'Kitchen',0,0,26)
  g.font='4.5px Georgia'
  const menu=n<4?['Coffee','Buns','Tea']:['Roast','Pie','Soup']
  menu.forEach((name,i)=>g.fillText(name,0,10+i*6,25))
  g.restore()
 }
 function light(x:number,y:number,i:number){
  rect(x-.65,y,1.3,236-y,ink)
  cylinder(x,y,4,8,gold)
  const warm=g.createRadialGradient(x-3,y-10,.4,x,y-8,12)
  warm.addColorStop(0,'#fffbeb')
  warm.addColorStop(.68,'#ffdf91')
  warm.addColorStop(1,'#bd7529')
  oval(x,y-9,10,10,warm)
  if(i%2){
   oval(x,y-5,14,7,i>3?'#275740':'#9a633f')
   cylinder(x,y-7,28,2.5,gold)
  }
  const haze=g.createRadialGradient(x,y-10,7,x,y-10,36)
  haze.addColorStop(0,'rgba(255,209,128,.27)')
  haze.addColorStop(1,'rgba(255,174,81,0)')
  oval(x,y-10,36,36,haze)
 }
 function books(x:number,y:number,n:number){
  let j=0
  for(let i=0;i<8;i++){
   const w=[2.9,4,3.1,4.7][(i+n)%4],h=19+(i*57+n*9)%16
   rect(x+j,y,w-.16,h,covers[(i+n)%7])
   rect(x+j+.42,y+h*.8,w-.94,.47,gold)
   rect(x+j+.42,y+h*.71,w-.94,.47,gold)
   rect(x+j+.42,y+2.8,w-.94,.87,cream)
   j+=w
  }
 }
 for(let i=0;i<12;i++){
  const col=i%3,row=Math.floor(i/3)
  g.save()
  g.setTransform(1.28,0,0,-1.28,col*512+256,row*256+307.2)
  g.beginPath();g.rect(-188,44,376,192);g.clip()
  const bar=i>=4&&i<8
  const y=bar?123:87+i%3*6
  const side=i%2?-1:1
  if(i%3!==2)light(side*(22+2*i),200+i%3*13,i)
  // A projecting lip, reflected strip of brass and a shadow under the rail.
  for(const dx of [-115,-42,51,126]){
   const a=dx*side
   rect(a-3,44,6,y-44,'#392118')
   rect(a-2,44,1.9,y-44,'#674029')
   rect(a-4,y-16,8,8,'#45281a')
   rect(a-4,y-16,8,1.7,gold)
  }
  rect(-161,y-9,322,9,ink)
  rect(-161,y-7.3,322,5.8,bar?'#693620':oak)
  rect(-161,y-2.5,322,2.5,gold)
  rect(-161,y-.8,322,.8,cream)
  if(i<4){
   if(i!==2)tray(side*19,y,i)
   else board(-6,y,i)
   for(let k=0;k<3;k++)pastry((60+19*k)*side,y,k)
   if(i%2===1)vase(side*-31,y,i)
   else cup(side*-27,y)
   if(i!==2)board(side*-66,y,i)
   cup(side*-93,y)
  }else if(bar){
   if(i===6||i===7)board(side*7,y,i)
   else vase(side*8,y,i)
   if(i!==7)for(let k=0;k<i%3+2;k++)bottle((35+k*12)*side,y,i+k)
   if(i%2===1)vase(side*-48,y,i)
   else for(let k=0;k<3;k++)bottle((-76+k*12)*side,y,i+k+3)
  }else{
   for(const dx of [-79,-42,42,76])books(dx,y,i+dx+87)
   if(i%2)vase(12,y,i)
   else books(-5,y,i+3)
  }
  g.restore()
 }
 return image
}

function loadRooms(){
 const jobs:Promise<void>[]=[]
 function load(url:string){
  let finish!:()=>void,fail!:(e:unknown)=>void
  jobs.push(new Promise<void>((resolve,reject)=>{finish=resolve;fail=reject}))
  const atlas=new T.TextureLoader().load(url,()=>finish(),undefined,fail)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.flipY=false
  atlas.anisotropy=8
  return atlas
 }
 const display=load('/materials/displays.jpg'),upper=load('/materials/rooms.jpg')
 return {display,upper,ready:Promise.all(jobs)}
}

export function plaques(names:string[]){
 const columns=16,rows=Math.max(1,Math.ceil(names.length/columns))
 const width=192,height=56
 const {image,ctx}=atlas(columns*width,rows*height)
 ctx.textAlign='center'
 ctx.textBaseline='middle'
 for(let i=0;i<names.length;i++){
  const x=i%columns*width,y=Math.floor(i/columns)*height
  ctx.fillStyle='#e5e1d6';ctx.fillRect(x,y,width,height)
  ctx.strokeStyle='#201e1d';ctx.lineWidth=2;ctx.strokeRect(x+3,y+3,width-6,height-6)
  ctx.fillStyle='#151419';ctx.font='bold 24px Arial'
  ctx.fillText(names[i].toUpperCase(),x+width/2,y+height/2+1,width-22)
  for(const d of [7,width-7])ctx.fillRect(x+d-1,y+26,2,3)
 }
 return {image,rows,columns}
}
