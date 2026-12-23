import * as T from 'three/webgpu'
import {deck,type TileWorld} from '../world/tiles'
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
 scene.add(banks)
 const glow=new T.SpriteMaterial({map:radial(),color:0xffb459,transparent:true,depthWrite:false,opacity:.62,blending:T.AdditiveBlending})
 for(const s of [-1,1])for(let i=0;i<14;i++){
  const x=-35+(i-6.5)*125/7
  const sp=new T.Sprite(glow)
  sp.position.set(x,deck(x)+5.12,-11.8+.019*(x+35)+s*11.88)
  sp.scale.set(5,4,1);scene.add(sp)
 }
 const floor=new T.Mesh(new T.PlaneGeometry(15000,15000),new T.MeshLambertMaterial({color:0x524f46}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-1.1;scene.add(floor)
 const trees=w.places.trees
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({flatShading:true,roughness:1}),trees.length*3)
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.12,.27,6,6),new T.MeshLambertMaterial({color:0x392e24}),trees.length)
 const mat=new T.Matrix4(),color=new T.Color()
 const rand=(i:number)=>.5+.5*Math.sin(i*167.77)
 trees.forEach(([x,z],i)=>{
  const y=w.heightAt(x,z)||5
  const size=1.8+rand(i)*2.4
  trunks.setMatrixAt(i,mat.makeTranslation(x,y+2,z))
  for(let j=0;j<3;j++){
   crowns.setMatrixAt(3*i+j,mat.makeScale(size*.84,size,size*.89).setPosition(x+Math.cos(j*2)*size*.45,y+4.6+size*rand(i+j),z+Math.sin(j*2)*size*.52))
   crowns.setColorAt(3*i+j,color.setHSL(.16+rand(i+5)*.085,.29+rand(j)*.36,.12+rand(i+j)*.12))
  }
 })
 scene.add(crowns,trunks)
}
