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
 'LION AND QUILL','THE WELLER','THE COPPER HERON','THE BELL & CASK'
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
 const {image,ctx:g}=atlas(3072,1792)
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='white';g.strokeStyle='white'
 for(const [i,label] of names.entries()){
  const font=i%3===1?'Georgia':i%3===2?'Arial':'Times New Roman'
  const width=384,height=64,x=i%8*width,y=Math.floor(i/8)*height
  g.letterSpacing=(i%2?2:3)+'px'
  g.font=(i%3?'':'bold ')+'37px '+font
  g.fillText(label,x+192,y+33,344)
  const u=i%12*256,v=480+Math.floor(i/12)*256
  g.lineWidth=3;g.strokeRect(u+12,v+12,232,232)
  g.lineWidth=1;g.strokeRect(u+19,v+19,218,218)
  g.font='bold 98px '+font;g.letterSpacing='0px'
  const parts=label.replace(/^THE /,'').split(' ')
  g.fillText((parts[0][0]+(parts.length>1?parts.at(-1)![0]:'')).toUpperCase(),u+128,v+100,185)
  g.font='22px '+font;g.fillText(label,u+128,v+182,198)
  g.fillRect(u+79,v+152,98,2)
 }
 return image
}

// The interiors remain visible through wet shop glass even past the geometry
// detail radius. These are wall textures, viewed through a parallax aperture.
export function interiors(){
 const w=512,h=448
 const {image,ctx:g}=atlas(w*5,h*4)
 let seed=32759
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const cloth=['#ba9b72','#c9c6ad','#532e23','#383945','#eee2c6','#586973','#613c3f','#685e4f','#293c3a']
 const pick=()=>cloth[Math.floor(random()*cloth.length)]
 function box(x:number,y:number,w:number,h:number,c:string){
  g.fillStyle=c;g.fillRect(x,y,w,h)
 }
 function glow(x:number,y:number,r:number,from:string){
  const light=g.createRadialGradient(x,y,1,x,y,r)
  light.addColorStop(0,from);light.addColorStop(1,'rgba(255,183,79,0)')
  g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<20;i++){
  const bar=i>=15,cafe=i>=10&&!bar,boutique=i<5
  g.save();g.translate(i%5*w,Math.floor(i/5)*h)
  g.beginPath();g.rect(0,0,w,h);g.clip()
  const wall=bar?'#462610':i%3===0?'#8b7158':i%3===1?'#595145':'#45362d'
  box(0,0,w,h,wall);box(0,0,w,68,'#2b211a')
  box(0,366,w,86,'#3a291a')
  for(let k=0;k<6;k++)box(6+100*k,0,7,374,'#3f3024')
  if(cafe||bar||boutique){
   const size=boutique?123:78
   for(const x of [106,328]){
    box(x-size*.5-5,118,size+10,size*1.4+10,'#271b17')
    box(x-size*.5,123,size,size*1.4,'#b59064')
    box(x-size*.42,131,size*.84,size*1.28,pick())
    for(let j=0;j<6;j++)box(x-size*.37+random()*.52*size,140+random()*size,random()*.26*size,random()*.24*size,pick())
   }
  }
  if(!boutique&&!cafe){
   for(let j=0;j<(bar?2:4);j++){
    const y=316-j*58
    box(0,y-55,w,53,'#2a201a');box(0,y-11,w,11,'#e4bc81');box(0,y,w,6,'#623e24')
    for(let k=0;k<29;k++){
     const x=9+k*17
     const full=bar||i%2===1
     const a=full?15+random()*14:31+random()*15
     const ink=full?(k%3?'#352412':'#2e311c'):pick()
     box(x,y-a,14,a,ink);box(x+1,y-a+4,3,a*.7,'#ffffff23')
     if(full){
      box(x+4,y-a-12,6,13,ink);box(x+4,y-a-13,6,5,pick())
      box(x+2,y-a*.67,10,10,k%4?'#c7ad7e':'#6e2517')
     }else{
      box(x+2,y-a+3,11,2,'#d1aa6d');box(x+4,y-6,6,2,'#d1aa6d')
     }
    }
   }
  }
  if(cafe||bar){
   box(0,303,w,83,'#302216');box(0,303,w,8,'#b78759')
   box(0,324,w,5,'#935623')
   for(let j=0;j<5;j++){
    const x=j*105+21
    box(x,358,7,54,'#22170e');box(x+42,358,7,54,'#22170e')
    box(x-7,345,63,15,'#52341d');box(x-5,349,58,3,'#794728')
   }
   if(cafe){
    box(30,227,109,75,'#86796b');box(40,233,85,39,'#2a231b')
    for(let j=0;j<5;j++){box(144+j*12,278,10,23,'#e0c8a4');box(142+j*12,278,13,4,'#b19873')}
   }
  }
  if(boutique){
   // Jackets on a rail, lapels and stacked boxes.
   box(18,165,250,7,'#b69866')
   for(let k=0;k<12;k++){
    const x=28+k*18
    box(x,162,2,24,'#2f2212')
    box(x-9,184,21,99+random()*27,pick())
    box(x-6,188,4,96,'#ffffff22')
   }
   box(31,341,431,44,'#4d3322');box(29,337,435,6,'#c5a97c')
   for(let k=0;k<5;k++)box(61,336-8*(k+1),66+random()*13,8,pick())
   for(const x of [285,402]){
    const y=187+random()*38
    box(x-4,y-24,8,148,'#ad956c')
    g.fillStyle=pick()
    g.beginPath();g.moveTo(x-14,y);g.lineTo(x-41,y+15);g.lineTo(x-47,y+100);g.lineTo(x+44,y+100);g.lineTo(x+41,y+15);g.lineTo(x+14,y);g.fill()
    g.fillStyle='#e1d9c9';g.beginPath();g.moveTo(x-14,y);g.lineTo(x,y+44);g.lineTo(x+14,y);g.fill()
    box(x-2,y+1,5,29,'#48322a')
    for(let k=0;k<3;k++)box(x+4,y+53+k*14,4,4,'#201711')
   }
  }
  for(let k=0;k<3;k++){
   const x=k*177+83,y=bar||cafe?92+random()*62:67
   box(x-1,0,3,y,'#211910')
   glow(x,y+89,188,'#ffbd6959')
   glow(x,y,45,'#fff0b994')
   box(x-12,y-8,24,12,'#fff8c2')
   box(x-17,y-13,34,8,'#231c13')
  }
  box(0,0,17,h,'#251c15');box(w-17,0,17,h,'#251c15')
  g.restore()
 }
 return image
}
