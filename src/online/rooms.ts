// Private, short-lived rooms. Only an opaque membership token can update
// that driver's inputs, and credentials are never part of public rosters.
import {randomBytes,randomInt} from 'node:crypto'
import {readFileSync} from 'node:fs'
import type {IncomingMessage,ServerResponse} from 'node:http'
import {Roads} from '../game/places'
import {rounds,survey,coursePath,racePath,type Survey} from '../game/rounds'
import {marshal} from '../game/progress'
import {endpoint} from './types'
import {makeRooms} from './roomCore'

const layouts=new Map<number,{line:Survey,gates:number[]}>()
function layout(index:number,roadsPath:string){
 const existing=layouts.get(index)
 if(existing)return existing
 const roads=new Roads(JSON.parse(readFileSync(roadsPath,'utf8'))).surface()
 const r=rounds[index],line=survey(racePath(coursePath(roads,r),r.laps))
 const result={line,gates:marshal(line,r.laps).gates}
 layouts.set(index,result)
 return result
}
export function rooms(clock=Date.now,roadsPath='public/map/roads.json'){
 return makeRooms(clock,index=>layout(index,roadsPath),randomInt,()=>randomBytes(24).toString('hex'))
}

export function racingService(roadsPath='public/map/roads.json'){
 const store=rooms(Date.now,roadsPath)
 return async(req:IncomingMessage,res:ServerResponse,next:()=>void)=>{
  if(req.url!==endpoint)return next()
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  try{
   if(req.method!=='POST'||req.headers['content-type']!=='application/json'||
      (req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))throw Error('Local game requests only')
   const chunks:Buffer[]=[]
   let size=0
   for await(const chunk of req){
    if((size+=chunk.length)>2048)throw Error('Invalid update')
    chunks.push(chunk)
   }
   const q=JSON.parse(Buffer.concat(chunks).toString('utf8'))
   if(!q||typeof q!=='object'||Array.isArray(q))throw Error('Invalid request')
   res.end(JSON.stringify(store.exchange(q)))
  }catch(e){
   res.statusCode=400
   res.end(JSON.stringify({error:e instanceof Error&&e.message.length<90?e.message:'Could not process this update'}))
  }
 }
}
