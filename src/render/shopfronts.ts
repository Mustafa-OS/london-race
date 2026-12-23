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

// Camera-facing interior captures are baked from original Blender sets.
// The worker gives individual panes the coordinates of their entire shop.
export function interiors(){
 let accept!:()=>void,fail!:(e:unknown)=>void
 const ready=new Promise<void>((ok,bad)=>{accept=ok;fail=bad})
 const display=new T.TextureLoader().load('/materials/displays.jpg',()=>accept(),undefined,fail)
 display.colorSpace=T.SRGBColorSpace
 display.flipY=false
 display.anisotropy=8
 return {display,ready}
}
