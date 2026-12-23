import * as T from 'three/webgpu'
import {uniformArray} from 'three/tsl'

// Order is part of the packed surface format. Repeat length in metres and
// mean linear brightness let the same scanned sample take a district tint.
export const finishes:[string,number,number][]=[
 ['brick',1.2,.16],['redbrick',1.5,.16],['yellowbrick',1.95,.27],['stone',3,.495],
 ['sandstone',2,.378],['limestone',2.4,.516],['stucco',2,.65],['concrete',2.3,.37],
 ['slate',3,.16],['lead',2.4,.145],['metal',1,.298],['asphalt',2.1,.062],
 ['patch',4.04,.104],['paving',3.6,.194],['flags',2.7,.218],['kerb',.915,.335],
 ['grass',2,.132],['bark',1.5,.067],['setts',3.84,.248]
]
const size=1024
function layers(colour:boolean){
 const map=new T.DataArrayTexture(new Uint8Array(size*size*4*finishes.length),size,size,finishes.length)
 if(colour)map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipMapLinearFilter
 map.magFilter=T.LinearFilter
 map.anisotropy=8
 map.addLayerUpdate(0)
 map.needsUpdate=true
 return map
}

let shared:ReturnType<typeof streetMaps>|undefined
export function cityMaps(){return shared??=streetMaps()}

function streetMaps(){
 const albedo=layers(true),detail=layers(false)
 const info=finishes.map(([,metres,mean])=>new T.Vector4(1/metres,1/mean,0,0))
 const lookup=uniformArray<'vec4'>(info,'vec4')
 let loading:Promise<void>|undefined
 async function populate(){
  // Keep image decode, channel packing and pixel reads off the render thread.
  const worker=new Worker(new URL('./maps.worker.ts',import.meta.url),{type:'module'})
  try{
   for(const id of [11,13,0,3,18,1,16,6,2,7,15,12,8,10,14,4,5,9,17]){
    const {pixels,normals}=await new Promise<{pixels:Uint8Array,normals:Uint8Array}>((accept,reject)=>{
     worker.onmessage=({data})=>data.error?reject(Error(data.error)):accept(data)
     worker.onerror=e=>reject(Error(e.message))
     worker.postMessage({name:finishes[id][0],size})
    })
    await new Promise(requestAnimationFrame)
    const offset=id*size*size*4
    albedo.image.data!.set(pixels,offset)
    detail.image.data!.set(normals,offset)
    for(const map of [albedo,detail]){
     map.addLayerUpdate(id)
     map.needsUpdate=true
    }
    info[id].z=1
   }
  }finally{worker.terminate()}
 }
 return {albedo,detail,lookup,start(){return loading??=populate()}}
}
