import {elevations,frontRailings} from './facades'
import {paving} from './pavement'
import {palette} from './palette'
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
 const {uv,dry}=palette(colors,index,level==='near')
 const fronts=level==='near'&&doc.extras?.facades?elevations(doc.extras.facades):[]
 const floor=level==='near'?paving(positions,index,colors):undefined
 if(floor&&doc.extras){
  const rows:number[]=doc.extras.guards??[]
  frontRailings(doc.extras.facades??[],(x,z,u,v,a,b,r)=>{rows.push(x,z,u,v,a,b,r)})
  if(rows.length)floor.railings=new Float32Array(rows)
 }
 return {positions,colors,index,uv,dry,bounds,fronts,floor}
}

export type Packet=ReturnType<typeof unpack>
declare const __PACKED_TILES__:boolean
export const packed=typeof __PACKED_TILES__!=='undefined'&&__PACKED_TILES__
export async function tileBytes(path:string){
 const res=await fetch(packed?path+'.pack':path)
 if(!res.ok)throw Error(path+' '+res.status)
 if(!packed)return res.arrayBuffer()
 if(!res.body)throw Error('Empty tile '+path)
 return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
export function decode(data:ArrayBuffer,level:string){
 return level==='hits'?JSON.parse(new TextDecoder().decode(data)):unpack(data,level)
}
export async function readTile(path:string,level:string){
 return decode(await tileBytes(path),level)
}

