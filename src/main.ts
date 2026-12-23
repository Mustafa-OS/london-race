import {TileWorld} from './world/tiles'
import {base} from './world/base'
import * as T from 'three/webgpu'
import {createRenderer,info} from './render/renderer'
import {loadError} from './ui/loadError'
import {game,run} from './debug'
import cameras from '../checks/cameras.json'
import {drive} from './move/drive'
performance.setResourceTimingBufferSize(20000)
async function start(){
 try{
 const config=await (await fetch('/start.json')).json()
 if(!config.place)throw Error('Missing start point')
 const r=await createRenderer(document.querySelector('#game')!,{forceWebGL:new URLSearchParams(location.search).get('webgl')==='1'})
 Object.assign(game,info(r))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.1,6000)
 function resize(){
  r.setSize(innerWidth,innerHeight)
  game.aspect=camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
 }
 resize()
 addEventListener('resize',resize)
 scene.background=new T.Color(0xffc397)
 scene.fog=new T.FogExp2(0xffb6a3,.00088)
 const sun=new T.DirectionalLight(0xffca83,3)
 sun.position.set(-4,2,-4)
 scene.add(sun,new T.HemisphereLight(0xfff0ff,0x556681,1.8))
 const world=await TileWorld.create()
 camera.position.set(62,13.8,-9)
 camera.lookAt(-228,35,5)
 world.update(camera.position,{x:0,z:0})
 await Promise.all([base(scene,world),world.settled()])
 const player=drive(scene,camera,world)
 let view:number[]|undefined
 Object.assign(game,{world,player,setCamera:async(name:keyof typeof cameras)=>{
  view=cameras[name]
  if(view){
   world.update({x:view[0],z:view[2]},{x:0,z:0})
   await world.settled()
  }
 }} )
 run(r,(dt,at)=>{
  if(at!==undefined){
   const x=-35+102*Math.cos(at*.286)
   player.car.position.set(x,world.heightAt(x,-8),-8+(x+35)*.019)
   player.car.angle=(Math.sin(at*.286)>0?1:-1)*Math.PI/2-.019
  }
  if(view){
   camera.position.fromArray(view)
   camera.lookAt(view[3],view[4],view[5])
   camera.fov=view[6];camera.updateProjectionMatrix()
  }else player.update(dt)
  r.render(scene,camera)
 })
 game.ready=true
 document.querySelector('#load')!.remove()
 }catch(e){loadError(e,start)}
}
start()

