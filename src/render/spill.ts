import * as T from 'three/webgpu'
import {positionWorld,texture,uniform} from 'three/tsl'
import type {TileWorld} from '../world/tiles'

// Contact and irradiance use the same world-space anchor. Post only newly
// entered collision cells. Replace both maps and their origin atomically.
export function streetLight(w:TileWorld){
 const n=768,size=384
 const atlas=new T.DataTexture(new Uint8Array(n*n*2),n,n,T.RGFormat)
 const field=new T.DataTexture(new Uint8Array(size*size*4),size,size)
 for(const tex of [atlas,field])tex.minFilter=tex.magFilter=T.LinearFilter
 const origin=new T.Vector2(),previous=new T.Vector2(Infinity,Infinity)
 const coord=positionWorld.xz.sub(uniform(origin))
 const sample=texture(atlas,coord.mul(6/n).add(.5))
 const light=texture(field,coord.div(size).add(.5))
 const worker=new Worker(new URL('./contact.worker.ts',import.meta.url),{type:'module'})
 const {lamps,trees,shops}=w.places
 worker.postMessage({places:{lamps,trees,shops}})
 let revision=0,refresh=true,busy=false,known=new Set<string>()
 let ready=Promise.resolve()
 function update(p:T.Vector3){
  if(revision!==w.damage.revision)refresh=true
  if(busy||!refresh&&Math.abs(previous.x-p.x)<10&&Math.abs(previous.y-p.z)<10)return
  const x=Math.round(p.x),z=Math.round(p.z)
  previous.set(x,z)
  refresh=false
  const tiles:{key:string,data?:Pick<NonNullable<ReturnType<typeof w.loaded.get>>,'walls'|'props'>}[]=[]
  for(let i=Math.floor((x-72)/250);i<=Math.floor((x+72)/250);i++){
   for(let j=Math.floor((z-72)/250);j<=Math.floor((z+72)/250);j++){
    const key=i+'_'+j,d=w.loaded.get(key)
    if(!d){
     if(w.index.tiles.includes(key))refresh=true
     continue
    }
    tiles.push({key,data:known.has(key)?undefined:{walls:d.walls,props:d.props}})
   }
  }
  known=new Set(tiles.map(t=>t.key))
  busy=true
  ready=new Promise<void>((resolve,reject)=>{
   worker.onerror=e=>{busy=false;reject(new Error(e.message))}
   worker.onmessage=({data})=>{
    atlas.image.data=data.pixels
    field.image.data=data.bytes
    atlas.needsUpdate=field.needsUpdate=true
    origin.set(data.x,data.z)
    busy=false;resolve()
   }
   const fallen=revision===w.damage.revision?undefined:w.damage.keys()
   revision=w.damage.revision
   worker.postMessage({x,z,tiles,fallen})
  })
 }
 return {shade:sample.r,bed:sample.g,update,light,ready:()=>ready}
}
