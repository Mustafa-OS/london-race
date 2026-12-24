import {packed} from '../world/readTile'
import * as T from 'three/webgpu'

// See pipeline/reflections.py. The field has no repeat across the map edge.
export function neighbours(){
 const width=4096,height=1536
 const field=new T.DataTexture(new Uint8Array(width*height*4),width,height)
 field.needsUpdate=true
 async function start(){
  const response=await fetch(packed?'/tiles/facades.pack':'/tiles/facades.bin.gz')
  if(!response.ok||!response.body)throw Error('Missing elevation field')
  const stream=!packed&&response.headers.get('content-encoding')==='gzip'?response.body:
   response.body.pipeThrough(new DecompressionStream('gzip'))
  const pixels=new Uint8Array(await new Response(stream).arrayBuffer())
  if(pixels.length!==width*height*4)throw Error('Invalid glazing field')
  field.image={data:pixels,width,height}
  field.needsUpdate=true
 }
 return {field,ready:start()}
}
