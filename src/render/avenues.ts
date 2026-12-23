import * as T from 'three/webgpu'
import {texture,int,mix,vec2,normalWorldGeometry,positionWorld,cameraViewMatrix} from 'three/tsl'
import {cityMaps} from './surfaceAtlas'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {TileWorld} from '../world/tiles'
import {loader} from './westminster'
import {fittings} from '../world/fittings'
import {radial} from './post'

type Plant=[number,number,number,number,number,number]
type List=T.InstancedMesh[]
type Batch=ReturnType<typeof trees>
type Cluster={trees:Plant[],lamps:number[][]}
const variations=[9.87,8.16,15.09]
const mat=new T.Matrix4(),size=new T.Vector3(),c=new T.Color()
function stamp(group:List,matrix:T.Matrix4,tone?:T.Color){
 for(const m of group){
  const i=m.count
  if(i>=m.instanceMatrix.count)return
  m.setMatrixAt(i,matrix)
  if(tone)m.setColorAt(i,tone)
  m.count++
 }
}
function batch(scene:T.Scene,geometry:T.BufferGeometry,material:T.Material,n:number,name:string){
 const inst=new T.InstancedMesh(geometry,material,n)
 inst.name=name;inst.count=0;inst.visible=false;inst.frustumCulled=false
 inst.receiveShadow=true
 inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(inst)
 return inst
}
function upload(m:T.InstancedMesh){
 m.visible=m.count>0
 if(m.visible){
  m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
}

// At skyline scale the crown still occupies a volume. Three asymmetric
// clusters retain their silhouettes from a bridge, park or raised track.
function distantTree(){
 const parts:T.BufferGeometry[]=[]
 for(const [x,y,z,w,h,d] of [[0,5.09,0,3.33,2.72,2.9],[-1,6.75,.67,2.92,2.79,3.2],[1.24,7.69,-.3,2.574,2.439,2.32],[0,2.42,0,.201,2.48,.201]]){
  const trunk=y<3
  const geo=trunk?new T.CylinderGeometry(.48,1,2,5).toNonIndexed():new T.IcosahedronGeometry(1,0)
  geo.scale(w,h,d).translate(x,y,z)
  const p=geo.attributes.position,rgb=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   c.setHex(trunk?0x594735:0x566929).multiplyScalar(.42+p.getY(i)*.091+.079*Math.sin(p.getX(i)*6.38))
   c.toArray(rgb,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(geo)
 }
 return mergeGeometries(parts)
}
function trees(scene:T.Scene,w:TileWorld){
 const clusters=new Map<string,Cluster>()
 function cell(x:number,z:number){
  const id=Math.floor(x/250)+'_'+Math.floor(z/250)
  let g=clusters.get(id)
  if(!g){g={trees:[],lamps:[]};clusters.set(id,g)}
  return g
 }
 function plant(x:number,z:number,y:number){
  const seed=Math.abs(Math.floor(x*931+z*713))
  const common=x< -2200||x< -540&&z> -500
  const species=common&&seed%5<3?2:seed%2
  const scale=(common?.82:.693)+seed%53/(common?118:174)
  cell(x,z).trees.push([x,z,y,species,scale,.191*seed%6.28])
 }
 for(const [x,z,y] of w.places.trees)plant(x,z,y)
 for(let i=0;i<160;i++)plant(-3833+Math.sin(i*193.7)*35,-720+430*Math.sin(i*44.6),16)
 for(const [x,z,,y] of w.places.lamps)cell(x,z).lamps.push([x,z,y??NaN])
 const distant=batch(scene,distantTree(),new T.MeshLambertMaterial({vertexColors:true}),5200,'Park belt')
 distant.layers.set(1)
 const full:List[]=[],middle:List[]=[]
 const lamp:List=[],shrub:List=[]
 const draws=[distant]
 let bark:T.MeshStandardNodeMaterial|undefined
 const origin=new T.Vector3(Infinity,0,Infinity)
 const halo=batch(scene,new T.PlaneGeometry(3.72,3.72),new T.MeshBasicMaterial({map:radial(),transparent:true,color:0xffb670,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.38}),356,'Lamp haloes')
 const light=batch(scene,new T.IcosahedronGeometry(.209,0),new T.MeshBasicMaterial({color:0xffdfa5}),445,'Distant lamps')
 draws.push(halo,light)
 async function load(name:string,n:number,target:List){
  const model=(await loader.loadAsync('/materials/props/'+name+'.glb')).scene
  model.updateMatrixWorld()
  model.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material as T.MeshStandardMaterial
   if(m.name==='Lantern'){
    m.emissiveIntensity=4;m.roughness=.28
   }else if(m.name==='Leaves'||m.name==='Crown'){
    m.color.setRGB(.924,.858,.634)
    m.emissiveMap=m.map;m.emissive.setRGB(.077,.103,.038)
    m.alphaTest=.378;m.side=T.DoubleSide
   }else if(m.name==='Bark'){
    if(!bark){
     const p=positionWorld,maps=cityMaps(),n=normalWorldGeometry
     const side=vec2(p.x,p.y).mul(.781)
     const face=vec2(p.z,p.y).mul(.781)
     const weight=n.x.abs().pow(4).div(n.x.abs().pow(4).add(n.z.abs().pow(4)).add(.01))
     const layer=int(17)
     const shade=(coord:typeof side)=>texture(maps.albedo,coord).depth(layer).rgb
     const detail=(coord:typeof side)=>texture(maps.detail,coord).depth(layer).rg
     const diffuse=mix(shade(side),shade(face),weight)
     const fine=mix(detail(side),detail(face),weight).sub(.5).mul(.7)
     bark=new T.MeshStandardNodeMaterial({roughness:.753})
     bark.colorNode=diffuse.mul(1.142)
     bark.normalNode=n.add(n.yzx.mul(fine.x)).add(n.zxy.mul(fine.y)).transformDirection(cameraViewMatrix)
    }
   }
   const g=o.geometry.applyMatrix4(o.matrixWorld)
   const trees=batch(scene,g,m.name==='Bark'?bark!:m,n,name)
   if(name.endsWith('-low'))trees.layers.set(1)
   else trees.castShadow=true
   draws.push(trees);target.push(trees)
  })
  origin.x=Infinity
 }
 let loading:Promise<unknown>|undefined
 function start(){
  return loading??=Promise.all([
   load('lamp',136,lamp),
   ...[0,1,2].map(i=>load('tree'+(i+1)+'-low',270,middle[i]=[])),
   ...[0,1,2].map(i=>load('tree'+(i+1),47,full[i]=[])),
   load('shrub',120,shrub)
  ])
 }
 const close:{d:number,t:Plant}[]=[]
 function update(p:T.Vector3){
  if(w.expanded&&!loading)void start()
  if((p.x-origin.x)**2+(p.z-origin.z)**2<81)return
  origin.copy(p)
  for(const m of draws)m.count=0
  close.length=0
  for(let i=Math.floor((p.x-1180)/250);i<=Math.floor((p.x+1180)/250);i++){
   for(let j=Math.floor((p.z-1180)/250);j<=Math.floor((p.z+1180)/250);j++){
    const id=i+'_'+j,b=clusters.get(id)
    if(!b)continue
    for(const t of b.trees){
     const d=(p.x-t[0])**2+(p.z-t[1])**2
     if(d>1180**2)continue
     if(d<311**2&&loading)close.push({d,t})
     else far(t)
    }
    if(Math.abs(i*250+125-p.x)>610||Math.abs(j*250+125-p.z)>610)continue
    for(const [x,z,base] of b.lamps){
     const d=(p.x-x)**2+(p.z-z)**2
     if(d>458**2)continue
     const y=Number.isFinite(base)?base:w.heightAt(x,z)
     if(d<173**2&&lamp.length){
      stamp(lamp,mat.makeScale(1.085,1.363,1.085).setPosition(x,y-.012,z))
     }else stamp([light],mat.makeTranslation(x,y+4.52,z))
     if(d<228**2){
      stamp([halo],mat.makeRotationY(Math.atan2(p.x-x,p.z-z)).setPosition(x,y+4.521,z))
     }
    }
    if(shrub.length)for(const [kind,x,y,z,angle] of w.loaded.get(id)?.props??[]){
     if(kind==='shrub'&&(p.x-x)**2+(p.z-z)**2<202**2)stamp(shrub,mat.makeRotationY(angle).setPosition(x,y,z))
    }
   }
  }
  close.sort((a,b)=>a.d-b.d)
  let n=0
  for(const {t,d} of close){
   const [x,z,y,k,s,r]=t
   const batch=d<82**2&&n<45&&full[k].length?full[k]:middle[k]
   if(n>=301||!batch.length||batch[0].count===batch[0].instanceMatrix.count){far(t);continue}
   const tone=c.setHSL(.172+.024*Math.sin(r),.13,.866+.075*Math.cos(x+z))
   stamp(batch,mat.makeRotationY(r).scale(size.set(s,s*(1+.093*Math.cos(x)),s)).setPosition(x,y-.052,z),tone)
   n++
  }
  for(const m of draws)upload(m)
 }
 function far([x,z,y,k,s,r]:Plant){
  const sy=s*variations[k]*.1
  stamp([distant],mat.makeRotationY(r).scale(size.set(sy,sy*(1+.093*Math.cos(x)),sy)).setPosition(x,y-.04,z),c.setHSL(.168+.048*Math.sin(r),.156,.74+.157*Math.cos(x+z)))
 }
 return {start,update}
}

export function avenues(scene:T.Scene,w:TileWorld){
 const grove:Batch=trees(scene,w)
 const fixtures=fittings(scene,w)
 let time=0
 return {
  async ready(){await Promise.all([grove.start(),fixtures.ready()])},
  update(p:T.Vector3,dt:number){
   grove.update(p)
   if(w.expanded)fixtures.update(p,time+=dt)
  }
 }
}
