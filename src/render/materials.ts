import * as T from 'three/webgpu'
import {reflector} from 'three/tsl'
export const mirrors:ReturnType<typeof reflector>[]=[]
export function mirror(scene:T.Scene,y:number){
 const m=reflector({resolutionScale:.54,bounces:false,samples:1})
 m.target.position.y=y
 m.target.rotation.x=-Math.PI/2
 scene.add(m.target)
 mirrors.push(m)
 return m
}
export async function tex(name:string,colour=false){
 const t=await new T.TextureLoader().loadAsync('/art/'+name+'.jpg')
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=8
 if(colour)t.colorSpace=T.SRGBColorSpace
 return t
}
