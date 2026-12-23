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
 const trees=w.places.trees.slice()
 // Extend the park belt to the skyline beyond the western edge of the driveable map.
 for(let i=0;i<160;i++){
  const z=-720+430*Math.sin(i*44.6)
  trees.push([-3833+Math.sin(i*193.7)*35,z,16])
 }
 const texture=await new T.TextureLoader().loadAsync('/art/canopy.png')
 texture.colorSpace=T.SRGBColorSpace
 const mat=new T.Matrix4(),color=new T.Color()
 const tree=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:texture,alphaTest:.43,side:T.DoubleSide}),trees.length*2)
 trees.forEach(([x,z,y],i)=>{
  const size=(x< -2350||x< -600&&z> -420?13:9.6)+Math.sin(i*39.2)*4.2
  for(let j=0;j<2;j++){
   mat.makeRotationY(i*2.3+j*Math.PI/2).scale(new T.Vector3(size,size,1)).setPosition(x,y+size*.44,z)
   tree.setMatrixAt(i*2+j,mat)
   tree.setColorAt(i*2+j,color.setHSL(.146+.064*Math.cos(i*8),.23,.78+.12*Math.sin(i)))
  }
 })
 scene.add(tree)
 // Only draw lamp posts where the map records one and the terrain is resident.
 const lights=w.places.lamps
 const posts=new T.InstancedMesh(new T.CylinderGeometry(.062,.128,6,9),new T.MeshStandardMaterial({color:0x293036,metalness:.7,roughness:.4}),lights.length)
 const heads=new T.InstancedMesh(new T.CylinderGeometry(.5,.36,.24,8),new T.MeshBasicMaterial({color:0xffda97,toneMapped:false}),lights.length)
 const caps=new T.InstancedMesh(new T.ConeGeometry(.52,.4,8),posts.material,lights.length)
 const glowMap=radial()
 const halos=new T.InstancedMesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({map:glowMap,transparent:true,color:0xffb05a,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.58}),lights.length*2)
 const fixtures=[posts,heads,caps,halos]
 for(const mesh of fixtures){mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)}
 let next=0
 return ()=>{
  if(performance.now()<next)return
  next=performance.now()+700
  let i=0
  for(const [x,z] of lights){
   if(!w.readyAt({x,z})||w.wet(x,z))continue
   const y=w.heightAt(x,z)
   posts.setMatrixAt(i,mat.makeTranslation(x,y+2.94,z))
   heads.setMatrixAt(i,mat.makeTranslation(x,y+5.99,z))
   caps.setMatrixAt(i,mat.makeTranslation(x,y+6.27,z))
   halos.setMatrixAt(2*i,mat.makeTranslation(x,y+6,z))
   halos.setMatrixAt(2*i+1,mat.makeRotationY(Math.PI/2).setPosition(x,y+6,z))
   i++
  }
  for(const mesh of fixtures){mesh.count=mesh===halos?i*2:i;mesh.instanceMatrix.needsUpdate=true}
 }
}
