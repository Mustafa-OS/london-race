import * as T from 'three/webgpu'
import {buildSpec,type Design} from '../game/garage'
import {lacquer} from './lacquer'
import {loader} from './westminster'

export const dimensions={
 hatch:{w:.917,l:2.036,axle:1.31,r:.334,rear:.518,front:.339,light:.772,reg:'LR  48  FJ'},
 sport:{w:.978,l:2.218,axle:1.405,r:.343,rear:.441,front:.339,light:.716,reg:'LR  18  GK'},
 electric:{w:.992,l:2.293,axle:1.482,r:.383,rear:.59,front:.41,light:.96,reg:'LR  58  BL'},
 taxi:{w:.957,l:2.354,axle:1.532,r:.374,rear:.59,front:.349,light:.868,reg:'LR  33  SF'}
}
export type Model=keyof typeof dimensions
const cached=new Map<string,Promise<T.Group>>()

let drops:T.DataTexture
// Raised drops in the clear coat, in body space so that they travel with the car.
function drizzle(){
 if(drops)return drops
 const n=512,data=new Uint8Array(n*n*4)
 let seed=108531
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 for(let i=0;i<data.length;i+=4){
  data[i]=127+4*rand();data[i+1]=127+4*rand();data[i+2]=255;data[i+3]=255
 }
 for(let i=0;i<2800;i++){
  const x=rand()*n,y=rand()*n,r=.65+2.45*rand()**4
  for(let a=Math.floor(x-r);a<=x+r;a++)for(let b=Math.floor(y-r);b<=y+r;b++){
   const dx=(a-x)/r,dy=(b-y)/r,z=1-dx*dx-dy*dy
   if(z<0)continue
   const j=((a+n)%n+((b+n)%n)*n)*4
   data[j]=128+100*dx;data[j+1]=128+100*dy;data[j+2]=128+127*Math.sqrt(z)
  }
 }
 drops=new T.DataTexture(data,n,n)
 drops.wrapS=drops.wrapT=T.RepeatWrapping
 drops.minFilter=T.LinearMipMapLinearFilter
 drops.magFilter=T.LinearFilter
 drops.generateMipmaps=drops.needsUpdate=true
 return drops
}
export function coated(source:T.MeshStandardMaterial,g:T.BufferGeometry,glass=false){
 const {position:p,normal:ns}=g.attributes
 if(!g.attributes.uv){
  const uv=new Float32Array(2*p.count)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const side=Math.abs(ns.getX(i))>.71,up=Math.abs(ns.getY(i))>.68
   uv[i*2]=5.4*(side?z:x)
   uv[i*2+1]=5.4*(up?z:y)
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 const m=new T.MeshPhysicalMaterial({
  name:source.name,color:source.color,vertexColors:source.vertexColors,side:source.side,
  metalness:glass?.125:.513,roughness:glass?.069:.207,envMapIntensity:glass?1.126:1.418,
  clearcoat:glass?.535:1,clearcoatRoughness:glass?.082:.059,clearcoatNormalMap:drizzle(),
  clearcoatNormalScale:new T.Vector2(.24,.24),specularIntensity:glass?.65:1,
  transparent:glass,opacity:glass?.648:1,depthWrite:!glass
 })
 if(glass){
  m.forceSinglePass=true
  m.color.setHex(0x223443)
 }
 return m
}

function plate(id:string,front:boolean){
 const c=document.createElement('canvas');c.width=512;c.height=128
 const g=c.getContext('2d')!
 g.fillStyle=front?'#efebdd':'#f6b730';g.fillRect(0,0,512,128)
 g.strokeStyle='#151921';g.lineWidth=6;g.strokeRect(0,0,512,128)
 g.fillStyle='#161922';g.font='900 91px Arial';g.textAlign='center';g.textBaseline='middle'
 g.fillText(id,256,67,459)
 for(const x of [17,495]){
  g.fillStyle='#a7a598';g.beginPath();g.arc(x,61,6,0,2*Math.PI);g.fill()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return new T.MeshStandardMaterial({map:tex,roughness:.416,metalness:.054,
  emissiveMap:tex,emissive:front?0x303033:0x958d80,emissiveIntensity:front?.066:.85})
}
export async function coachwork(name:Model,design?:Design){
 const key=design?'gt-'+design.id:name
 if(!cached.has(key))cached.set(key,loader.loadAsync('/art/'+key+'.glb').then(g=>g.scene).catch(e=>{cached.delete(key);throw e}))
 const raw=(await cached.get(key)!).clone(),low=new T.Group(),body=new T.Group()
 const shell=raw.getObjectByName('Shell')!,lamp:T.MeshStandardMaterial[]=[]
 const wheels:T.Group[]=[],brakes=new Map<string,T.Object3D>()
 for(const o of raw.children)if(o.name.startsWith('Brake'))brakes.set(o.name.slice(-2),o)
 const d=design?buildSpec(design):dimensions[name]
 for(const o of [...raw.children]){
  if(o.name.startsWith('Brake'))continue
  if(o.name.startsWith('Park')){low.add(o);continue}
  if(o.name.startsWith('Tyre')){
   const hub=new T.Group()
   hub.name='Axle'+o.name.slice(4)
   hub.position.copy(o.position)
   o.position.setScalar(0)
   hub.add(o)
   const brake=brakes.get(o.name.slice(-2))
   if(brake){
    const upright=new T.Group()
    // Meshopt folds the centre of a single primitive into its translation.
    // Keep the offset to the axle or the brake disappears inside the hub.
    brake.position.sub(hub.position)
    upright.name='Fixed caliper'
    upright.add(brake)
    hub.add(upright)
   }
   wheels.push(hub)
  }else body.add(o)
 }
 for(const part of [body,...wheels]){
  part.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material as T.MeshStandardMaterial
   o.castShadow=!design;o.receiveShadow=true
   if(m.name==='Paint'||m.name==='Glass'){
    const coat=coated(m,o.geometry,m.name==='Glass')
    o.material=design?lacquer(coat,m.name==='Glass'):coat
    if(m.name==='Glass'){o.castShadow=false;o.renderOrder=2}
   }
   if(m.name==='Tail'){o.material=m.clone();lamp.push(o.material)}
   if(m.name==='Beam'){
    m.emissiveIntensity=1.097
    m.color.setHex(0x9ba6ad)
    m.roughness=.23
   }
   if(m.name==='Amber')m.emissiveIntensity=.687
   if(m.name==='Chrome'||m.name==='Rim'){
    m.envMapIntensity=m.name==='Rim'?1.015:1.147
    if(design&&m.name==='Rim')m.roughness=.298
   }
  })
 }
 for(const sign of [-1,1]){
  const h=sign>0?d.rear:d.front
  const k=name==='taxi'?.051:.111
  const nose={taxi:.866,electric:.886,hatch:.774,sport:.597}[name]
  const belt=sign<0?nose:{taxi:1.069,electric:1.088,hatch:.977,sport:.827}[name]
  const off=d.l-k+k*(.74+.26*Math.sin(Math.PI*h/belt))+(design?.081:.061)
  const mount=new T.Mesh(new T.PlaneGeometry(.502,.119),plate(d.reg,sign<0))
  mount.position.set(0,h,sign*off)
  mount.rotation.y=sign<0?Math.PI:0
  body.add(mount)
 }
 body.name='Sprung body';low.name='Parked'
 return {body,wheels,low,lamp,shell,d}
}
