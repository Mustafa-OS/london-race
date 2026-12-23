import {decode} from './readTile'
self.onmessage=({data:{data,level,seq}})=>{
 try{
  const packet=decode(data,level)
  self.postMessage({seq,packet},{transfer:level==='hits'?[]:[packet.positions.buffer,packet.uv.buffer]})
 }catch(err){self.postMessage({seq,error:String(err)})}
}
