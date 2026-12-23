import {traffic} from './world/traffic'
import {surroundings} from './render/post'
import {surfaces} from './render/wetRoad'
import {bridgeArt} from './render/bridge'
import {westminster} from './render/westminster'
import {sunset} from './render/sky'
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
 const light=await sunset(scene,r)
 const world=await TileWorld.create()
 camera.position.set(62,13.8,-9)
 camera.lookAt(-228,35,5)
 world.update(camera.position,{x:0,z:0})
 const [city]=await Promise.all([westminster(scene),base(scene,world),bridgeArt(scene),world.settled()])
 const [wet,bus]=await Promise.all([surfaces(scene),traffic(scene),surroundings(scene,world)])
 const player=drive(scene,camera,world)
 let view:number[]|undefined
 Object.assign(game,{world,player,bus,setCamera:async(name:keyof typeof cameras)=>{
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
  bus.update(player.car.position,view?0:dt)
  wet(camera.position)
  city(camera.position)
  light(player.car.position)
  r.render(scene,camera)
 })
 game.ready=true
 document.querySelector('#load')!.remove()
 }catch(e){loadError(e,start)}
}
start()


