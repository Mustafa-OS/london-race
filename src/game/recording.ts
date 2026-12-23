import * as T from 'three/webgpu'
import {vacant} from '../render/parked'
import {walker} from '../render/walker'
import {bike} from '../move/bike'
import {Car} from '../move/car'
import {replay,type Sample} from './ghost'
import type {Player} from '../move/drive'

// Keep the recorded skeleton and its animation clock independent of the player.
// Old six-field saves still interpolate and a change of transport is a cut.
export function recording(scene:T.Scene,player:Player){
 const models=new Map<Sample[5],T.Object3D>()
 const tint=new T.MeshBasicMaterial({color:0x86e4ff,transparent:true,opacity:.24,depthWrite:false})
 let visible:T.Object3D|undefined
 let runner:ReturnType<typeof walker>|undefined,cycle:ReturnType<typeof bike>|undefined
 const pose=new Car(player.car.world)
 const clear=()=>{if(visible)visible.visible=false;visible=undefined}
 function shade(o:T.Object3D){
  o.getObjectByName('Contact')?.removeFromParent()
  o.traverse(item=>{
   if(item.userData.effect||item.name==='Contact'||item instanceof T.Sprite)item.visible=false
   if(item instanceof T.Mesh){
    item.material=tint;item.castShadow=item.receiveShadow=false
   }
  })
 }
 function create(kind:Sample[5]){
  let model:T.Object3D
  if(kind==='foot'){
   runner=walker(scene);model=runner.root
   void runner.ready().then(()=>shade(model)).catch(()=>clear())
  }else if(kind==='bike'){
   cycle=bike();model=cycle.root
   void cycle.ready().then(()=>shade(model)).catch(()=>clear())
  }else model=vacant(player.rigs[kind].root)
  shade(model)
  model.name='Ghost '+kind;model.visible=false
  models.set(kind,model)
  if(!model.parent)scene.add(model)
  return model
 }
 function show(track:Sample[],elapsed:number,dt:number){
  if(!track.length)return clear()
  const {done,sample:[,x,y,z,angle,k]}=replay(track,elapsed)
  const p=player.car.position
  if(done||(x-p.x)**2+(z-p.z)**2<4)return clear()
  const model=models.get(k)??create(k)
  if(visible!==model)clear()
  visible=model
  pose.position.set(x,y,z);pose.angle=angle
  if(k==='foot'||k==='bike'){
   const [,a,b,c,,old]=replay(track,Math.max(0,elapsed-.075)).sample
   pose.speed=k===old?Math.min(13,Math.hypot(x-a,z-c)/.075):0
   if(k==='foot'){
    runner!.update(dt,pose.position,angle,pose.speed,Math.abs(y-b)<.144,(y-b)/.075,true)
    return
   }
   cycle!.update(pose,dt)
  }
  model.visible=true;model.position.copy(pose.position);model.rotation.order='YXZ';model.rotation.y=angle
 }
 return {clear,show}
}
