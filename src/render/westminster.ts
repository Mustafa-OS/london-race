import * as T from 'three/webgpu'
import {patina} from './patina'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {packed,tileBytes} from '../world/readTile'
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export const loader={
 async loadAsync(url:string){
  if(packed&&url.startsWith('/art/')&&url.endsWith('.glb'))
   return gltf.parseAsync(await tileBytes(url),'/art/')
  return gltf.loadAsync(url)
 }
}
function clock(){
 const c=document.createElement('canvas');c.width=c.height=768
 const g=c.getContext('2d')!
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 let previous=-1
 const refresh=()=>{
  const d=new Date()
  // Animate in game time starting at dusk.
  const minute=18*60+42+Math.floor(performance.now()/60000)
  if(minute===previous)return
  previous=minute
  g.setTransform(1,0,0,1,384,384)
  g.fillStyle='#fff1c0';g.fillRect(-384,-384,768,768)
  g.strokeStyle='#172235';g.fillStyle='#101621'
  for(const r of [50,152,221,235,319,342,360,374]){
   g.beginPath();g.arc(0,0,r,0,Math.PI*2)
   g.lineWidth=r===221?12:5;g.stroke()
  }
  g.textAlign='center';g.textBaseline='middle'
  for(let i=0;i<60;i++){
   g.fillRect(-3,-359,6,18)
   if(i%5===0){
    g.font='bold 77px Georgia'
    g.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-278,125)
    g.beginPath();g.arc(0,-140,75,0,Math.PI*2);g.lineWidth=3;g.stroke()
    g.fillRect(-2,0,4,220)
   }
   g.rotate(Math.PI/30)
  }
  for(const [angle,length,width] of [[minute/60,339,18],[minute/720,214,29]]){
   g.save();g.rotate(angle*2*Math.PI);g.fillRect(-width/2,-length,width,length+74)
   g.beginPath();g.moveTo(0,-length-18);g.lineTo(width*1.8,-length+56);g.lineTo(0,-length+84);g.lineTo(-width*1.8,-length+56);g.fill();g.restore()
  }
  g.beginPath();g.arc(0,0,29,0,Math.PI*2);g.fill()
  tex.needsUpdate=true
 }
 refresh()
 return {material:new T.MeshBasicMaterial({map:tex,toneMapped:false}),refresh}
}
export async function westminster(scene:T.Scene){
 const {material,refresh}=clock()
 const tower=new T.Group()
 tower.position.set(-228.2,4.67,9.12)
 scene.add(tower)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+.099
  const dial=new T.Mesh(new T.CircleGeometry(3.93,80),material)
  dial.position.set(6.49*Math.cos(a),55.2,6.49*Math.sin(a))
  dial.rotation.y=Math.PI/2-a
  tower.add(dial)
 }
 const levels:T.Group[]=[]
 const loading=new Set<number>()
 async function load(i:number){
  if(loading.has(i))return
  loading.add(i)
  try{
   const m=(await loader.loadAsync('/art/westminster-'+i+'.glb')).scene
   patina(m,'minster')
   m.userData.reflect=true
   m.traverse(item=>{if(item instanceof T.Mesh)item.castShadow=item.receiveShadow=true})
   m.visible=false;scene.add(m);levels[i]=m
  }finally{loading.delete(i)}
 }
 await load(0)
 return (p:T.Vector3)=>{
  refresh()
  const d=tower.position.distanceTo(p)
  const level=d<610?0:d<1350?1:2
  if(!levels[level])void load(level)
  levels.forEach((l,i)=>l.visible=i===(levels[level]?level:0))
 }
}
