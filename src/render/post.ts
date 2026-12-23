import {avenues} from './avenues'
import * as T from 'three/webgpu'
import {deck,type TileWorld} from '../world/tiles'
import {patina} from './patina'
import {loader} from './westminster'
export function radial(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d')!,a=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [s,v] of [[0,1],[.16,.54],[.37,.18],[.72,.042],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+v+')')
 ctx.fillStyle=a;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
export async function surroundings(scene:T.Scene,w:TileWorld){
 const {scene:banks}=await loader.loadAsync('/art/banks.glb')
 scene.add(patina(banks,'pier'))
 const glow=new T.SpriteMaterial({map:radial(),color:0xffb459,transparent:true,depthWrite:false,opacity:.62,blending:T.AdditiveBlending})
 for(const s of [-1,1])for(let i=0;i<14;i++){
  const x=-35+(i-6.5)*125/7
  const sp=new T.Sprite(glow)
  sp.position.set(x,deck(x)+5.12,-11.8+.019*(x+35)+s*11.88)
  sp.scale.set(5,4,1);scene.add(sp)
 }
 const floor=new T.Mesh(new T.PlaneGeometry(15000,15000),new T.MeshLambertMaterial({color:0x524f46}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-1.1;scene.add(floor)
 return avenues(scene,w)
}
