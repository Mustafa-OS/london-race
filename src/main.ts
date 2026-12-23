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
 scene.fog=new T.FogExp2(0xffb6a3,.004)
 const sun=new T.DirectionalLight(0xffca83,3)
 sun.position.set(-4,2,-4)
 scene.add(sun,new T.HemisphereLight(0xfff0ff,0x556681,1.8))
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
  m.position.set(x,y,z);scene.add(m)
 }
 box(0,-1,0,26,2,260,0x353846)
 for(const s of [-1,1]){
  box(11*s,.68,0,.28,1.36,260,0x4f887c)
  for(let z=-120;z<=120;z+=18){
   box(10*s,3,z,.18,6,.18,0x306757)
   box(10*s,6,z,.6,.9,.6,0xffeca6)
  }
 }
 box(-18,48,-150,13,96,13,0xc29051)
 for(let z=-120;z<110;z+=6)box(0,.01,z,.13,.02,2,0xeeeecc)
 camera.position.set(-3,3,85)
 camera.lookAt(0,9,-130)
 run(r,()=>r.render(scene,camera))
 game.ready=true
 document.querySelector('#load')!.remove()
 }catch(e){loadError(e,start)}
}
start()
