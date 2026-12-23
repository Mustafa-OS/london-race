import * as T from 'three/webgpu'
import {vacant} from '../render/parked'
import {replay,type Sample} from './ghost'
import type {Racer} from '../move/racer'

// Existing records remain readable. Hide legs recorded outside a car.
export function recording(scene:T.Scene,player:Racer){
 const models=new Map<Sample[5],T.Object3D>()
 const tint=new T.MeshBasicMaterial({color:0x86e4ff,transparent:true,opacity:.24,depthWrite:false})
 let visible:T.Object3D|undefined
 const clear=()=>{if(visible)visible.visible=false;visible=undefined}
 function show(track:Sample[],elapsed:number){
  if(!track.length)return clear()
  const {done,sample:[,x,y,z,angle,k]}=replay(track,elapsed)
  const p=player.car.position
  if(done||k==='foot'||k==='bike'||k==='boat'||(x-p.x)**2+(z-p.z)**2<4)return clear()
  let model=models.get(k)
  if(!model){
   model=vacant(player.rigs[k].root)
   model.traverse(o=>{
    if(o.userData.effect||o instanceof T.Sprite)o.visible=false
    if(o instanceof T.Mesh){o.material=tint;o.castShadow=o.receiveShadow=false}
   })
   model.name='Ghost '+k;models.set(k,model);scene.add(model)
  }
  if(visible!==model)clear()
  visible=model;model.visible=true;model.position.set(x,y,z);model.rotation.y=angle
 }
 return {clear,show}
}
