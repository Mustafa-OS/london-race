// Fourth byte is available for hand-authored material slots. Legacy geometry
// retains linear RGB. Keep palette matching and sorting out of the shader.
export const legacy=new Map<number,number>([
 [0x946449,0],[0x885543,1],[0xa6977b,3],[0x956f53,2],[0x566374,7],[0x816655,0],[0x364450,22],
 [0x423c39,8],[0x1c1c21,11],[0x524940,13],[0x716454,14],[0x233713,16],[0x807465,15],
 [0x171d29,20],[0xe59c49,21],[0x857262,4],[0x413834,5],[0x514130,4],[0x756051,7]
])

export function palette(colors:Uint8Array,index:Uint32Array,near:boolean){
 const uv=new Uint8Array(colors.length/2)
 let pane=0
 for(let p=0;p<colors.length;p+=4){
  const code=colors[p]*65536+colors[p+1]*256+colors[p+2]
  const id=colors[p+3]===255?legacy.get(code)??24:colors[p+3]===254?0:colors[p+3]
  colors[p+3]=id
  if(id===20||id===21||id===26||id===27||id>=80){
   if(pane===1||pane===2)uv[p/2+1]=255
   if(pane===2||pane===3)uv[p/2]=255
   pane=(pane+1)%4
  }else pane=0
 }
 if(!near)return {uv,dry:index.length}
 // Keep a contiguous range of reflective triangles, sharing vertex buffers.
 let dry=index.length
 for(let i=0;i<dry;){
  const id=colors[4*index[i]+3]
  if(id!==11&&id!==12&&id!==13&&id!==14&&id!==28&&id!==29&&id!==30&&id!==31){i+=3;continue}
  dry-=3
  for(let k=0;k<3;k++){
   const v=index[i+k];index[i+k]=index[dry+k];index[dry+k]=v
  }
 }
 return {uv,dry}
}
