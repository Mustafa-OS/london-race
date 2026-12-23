import {TileWorld} from './world/tiles'
import {base} from './world/base'
import * as T from 'three/webgpu'
import {createRenderer,info} from './render/renderer'
import {loadError} from './ui/loadError'
import {game,run} from './debug'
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
 Object.assign(game,{world})
 run(r,()=>r.render(scene,camera))
 game.ready=true
 document.querySelector('#load')!.remove()
 }catch(e){loadError(e,start)}
}
start()

