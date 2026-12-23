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
