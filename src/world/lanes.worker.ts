import {bakeLanes} from './laneGraph'

self.onmessage=async({data})=>{
 try{
  const reply=await fetch('/map/roads.json')
  if(!reply.ok)throw Error('Road graph '+reply.status)
  const graph=bakeLanes(await reply.json(),data)
  self.postMessage(graph,{transfer:[graph.points.buffer]})
 }catch(error){self.postMessage({error:String(error)})}
}
