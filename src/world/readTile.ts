// Only the single-primitive tile format emitted by pipeline/mesh.py is accepted.
export function unpack(data:ArrayBuffer,level:string){
 const view=new DataView(data)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==data.byteLength)throw Error('Invalid tile header')
 const n=view.getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)))
 const offset=(i:number)=>28+n+doc.bufferViews[i].byteOffset
 const bounds=doc.accessors[0] as {min:number[],max:number[],count:number}
 const count=bounds.count
 const positions=new Float32Array(data,offset(0),3*count)
 const colors=new Uint8Array(data,offset(1),4*count)
 const index=new Uint32Array(data,offset(2),doc.accessors[2].count)
 const uv=new Uint8Array(count*2)
 if(level==='near')for(let i=0;i+3<count;i++){
  const p=i*4
  if(colors[p]!==23&&colors[p]!==229)continue
  const code=colors[p]*65536+colors[p+1]*256+colors[p+2]
  if(code!==0x171d29&&code!==0xe59c49)continue
  uv[i*2+3]=uv[i*2+4]=uv[i*2+5]=uv[i*2+6]=255
  i+=3
 }
 return {positions,colors,index,uv,bounds}
}

export type Packet=ReturnType<typeof unpack>
export async function tileBytes(path:string){
 const res=await fetch(path)
 if(!res.ok)throw Error(path+' '+res.status)
 return res.arrayBuffer()
}
export function decode(data:ArrayBuffer,level:string){
 return level==='hits'?JSON.parse(new TextDecoder().decode(data)):unpack(data,level)
}
export async function readTile(path:string,level:string){
 return decode(await tileBytes(path),level)
}

