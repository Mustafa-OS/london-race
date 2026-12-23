import {decode,type Packet} from './readTile'
self.onmessage=({data:{data,level,seq}})=>{
 try{
  const packet=decode(data,level)
  self.postMessage({seq,packet},{transfer:level==='hits'?[]:[packet.positions.buffer,packet.uv.buffer,...(packet.floor?[packet.floor.addresses.buffer]:[]),...(packet.floor?.railings?[packet.floor.railings.buffer]:[]),...(packet as Packet).fronts.flatMap(b=>[b.pose.buffer,b.tint.buffer,b.angle.buffer])]})
 }catch(err){self.postMessage({seq,error:String(err)})}
}
