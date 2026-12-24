import {FallingInstances} from './fallen'
import {artificial,night,rain,day} from './climate'
import * as T from 'three/webgpu'
import {meadow} from './meadow'
import {texture,int,mix,time,smoothstep,positionGeometry,positionLocal,uv,vec2,vec3,normalViewGeometry,normalWorldGeometry,positionWorld,cameraViewMatrix} from 'three/tsl'
import {cityMaps} from './surfaceAtlas'
import {outerCrown,outerLeaves} from './grove'
import type {TileWorld} from '../world/tiles'
import {loader} from './westminster'
import {quay} from '../world/quay'
import {fittings} from '../world/fittings'
import {radial} from './post'

type Plant=[number,number,number,number,number,number]
type List=T.InstancedMesh[]
type Batch=ReturnType<typeof trees>
type Cluster={trees:Plant[],lamps:number[][]}
const variations=[9.87,8.16,15.09]
const mat=new T.Matrix4(),size=new T.Vector3(),c=new T.Color()
function leafTone(x:number,z:number,r:number){
 return c.setHSL(.186+.109*Math.sin(r),.362,.746+.131*Math.cos(x+z))
}
// Sway the tips under the same wind as the rain. Leaves are cut from
// four atlas cells. Feather their margins to suppress fine lines caused
// by the bark and neighbouring sprays bleeding through smaller mipmaps.
function breeze(m:T.MeshStandardNodeMaterial,low:boolean){
 const p=positionLocal
 const weight=smoothstep(2.2,8.7,positionGeometry.y)
 const phase=p.x.mul(.29).add(p.z.mul(.247)).sub(time.mul(1.49))
 const sway=phase.sin().mul(.052).add(phase.mul(2.62).add(p.y.mul(.86)).sin().mul(.023))
 const wind=sway.mul(weight).mul(rain.mul(1.36).add(1))
 m.positionNode=p.add(vec3(wind,wind.mul(.18),wind.mul(-.55)))
 const coords=uv().mul(vec2(low?4:2,2)).fract().sub(.5).abs()
 const edge=coords.x.max(coords.y)
 const opacity=smoothstep(.411,.49,edge).oneMinus()
 m.opacityNode=low?uv().x.lessThan(.5).select(1,opacity):opacity
 m.alphaToCoverage=true
 if(m.map)m.map.anisotropy=4
}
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
 for(const [x,z,,y] of w.places.lamps)cell(x,z).lamps.push([x,z,y??NaN])
 const distant=batch(scene,outerCrown(),outerLeaves(),5200,'Park belt')
 distant.layers.set(1)
 const full:List[]=[],middle:List[]=[]
 const lamp:List=[],shrub:List=[]
 const falling=new FallingInstances()
 const draws=[distant]
 let bark:T.MeshStandardNodeMaterial|undefined
 const origin=new T.Vector3(Infinity,0,Infinity)
 const halo=batch(scene,new T.PlaneGeometry(3.72,3.72),new T.MeshBasicMaterial({map:radial(),transparent:true,color:0xffb670,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.31}),356,'Lamp haloes')
 const light=batch(scene,new T.IcosahedronGeometry(.209,0),new T.MeshBasicMaterial({color:0xffdfa5}),445,'Distant lamps')
 draws.push(halo,light)
 async function load(name:string,n:number,target:List){
  const model=(await loader.loadAsync('/materials/props/'+name+'.glb')).scene
  model.updateMatrixWorld()
  model.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material as T.MeshStandardMaterial
   let material:T.Material=m
   if(m.name==='Lantern'){
    const lamp=new T.MeshStandardNodeMaterial()
    lamp.copy(m)
    lamp.emissiveNode=vec3(m.emissive.r,m.emissive.g,m.emissive.b).mul(artificial).mul(1.93)
    lamp.roughness=.32;material=lamp
   }else if(m.name==='Leaves'){
    // Sprays in one cluster share an outward light direction. Turning
    // one over should not throw a dark line across the neighbouring leaves.
    const leaf=new T.MeshStandardNodeMaterial({map:m.map,vertexColors:true,
     roughness:.89,side:T.DoubleSide,alphaTest:.318,emissiveMap:m.map})
    leaf.normalNode=normalViewGeometry
    leaf.color.setRGB(1.024,.902,.823)
    leaf.emissiveNode=texture(m.map!).rgb.mul(vec3(.061,.083,.044)).mul(night.mul(-.91).add(1))
    breeze(leaf,false)
    material=leaf
   }else if(m.name==='Crown'){
    const canopy=new T.MeshStandardNodeMaterial({map:m.map,vertexColors:true,roughness:.88,side:T.DoubleSide,alphaTest:.321})
    canopy.normalNode=normalViewGeometry
    canopy.color.setRGB(.826,.843,.782)
    canopy.emissiveNode=texture(m.map!).rgb.mul(vec3(.067,.079,.048)).mul(night.mul(-.91).add(1)).mul(day.mul(.37).add(.91))
    breeze(canopy,true)
    material=canopy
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
     bark.colorNode=diffuse.mul(vec3(.92,1.02,1.16))
     bark.normalNode=n.add(n.yzx.mul(fine.x)).add(n.zxy.mul(fine.y)).transformDirection(cameraViewMatrix)
    }
    material=bark
   }
   const g=o.geometry.applyMatrix4(o.matrixWorld)
   // The survey point seats the centre. Extend each low perimeter vertex
   // into the bank as well, so a steep crossfall cannot expose a hollow base.
   if(m.name==='Bark'||m.name==='Crown'||m.name==='street_lamp_01'){
    const p=g.attributes.position,lamp=name==='lamp'
    for(let i=0;i<p.count;i++){
     const y=p.getY(i)
     if(y>(lamp?.039:.32))continue
     const radius=Math.hypot(p.getX(i),p.getZ(i))
     p.setY(i,y-Math.min(lamp?.245:1.24,.061+radius*(lamp?1.1:1.39))*(lamp?1:(1-y/.32)))
    }
    g.computeBoundingSphere()
   }
   const trees=batch(scene,g,material,n,name)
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
  ;(halo.material as T.MeshBasicMaterial).opacity=.31*artificial.value
  ;(light.material as T.MeshBasicMaterial).color.setHex(0xffdfa5).multiplyScalar(artificial.value)
  if(w.expanded&&!loading)void start()
  if((p.x-origin.x)**2+(p.z-origin.z)**2<81&&!falling.changed(w.damage))return falling.animate(w.damage)
  falling.rebuild(w.damage)
  origin.copy(p)
  for(const m of draws)m.count=0
  close.length=0
  for(let i=Math.floor((p.x-1180)/250);i<=Math.floor((p.x+1180)/250);i++){
   for(let j=Math.floor((p.z-1180)/250);j<=Math.floor((p.z+1180)/250);j++){
    const id=i+'_'+j,b=clusters.get(id)
    if(!b)continue
    for(const t of b.trees){
     const d=(p.x-t[0])**2+(p.z-t[1])**2
     if(d>1180**2||w.raceBridge&&w.raceDeck(t[0],t[1]))continue
     if(d<311**2&&loading)close.push({d,t})
     else far(t)
    }
    if(Math.abs(i*250+125-p.x)>610||Math.abs(j*250+125-p.z)>610)continue
    for(const [x,z,base] of b.lamps){
     const d=(p.x-x)**2+(p.z-z)**2
     if(d>458**2)continue
     const y=Number.isFinite(base)?base:w.heightAt(x,z)
     const hit=w.damage.get('lamp',x,z)
     if(hit){
      if(d<173**2&&w.damage.time-hit.start<5.1){
       mat.makeScale(1.085,1.363,1.085).setPosition(x,y-.012,z)
       for(const m of lamp){
        if(m.count>=m.instanceMatrix.count||(m.material as T.Material).name==='Lantern')continue
        falling.attach(m,m.count,hit,mat)
        stamp([m],mat)
       }
      }
      continue
     }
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
   stamp(batch,mat.makeRotationY(r).scale(size.set(s,s*(1+.093*Math.cos(x)),s)).setPosition(x,y-.052,z),leafTone(x,z,r))
   n++
  }
  for(const m of draws)upload(m)
  falling.animate(w.damage)
 }
 function far([x,z,y,k,s,r]:Plant){
  const sy=s*variations[k]*.1
  stamp([distant],mat.makeRotationY(r).scale(size.set(sy,sy*(1+.093*Math.cos(x)),sy)).setPosition(x,y-.04,z),leafTone(x,z,r))
 }
 function rootShade(x:number,z:number){
  // The nearby trees are sorted. Include the nine metres the camera
  // can travel between tree updates when looking up a patch of grass.
  let d2=16
  for(const {t,d} of close){
   if(d>37**2)break
   d2=Math.min(d2,(x-t[0])**2+(z-t[1])**2)
  }
  return Math.min(1,(1-d2/16)**2/(.52+d2*.56))
 }
 return {start,update,rootShade}
}

export function avenues(scene:T.Scene,w:TileWorld){
 const grove:Batch=trees(scene,w)
 const turf=meadow(scene,w,grove.rootShade)
 const fixtures=fittings(scene,w)
 const embankment=quay(scene,w,fixtures.paint)
 let time=0
 return {
  glassSample:fixtures.glassSample,
  reset(){time=0;w.damage.reset()},
  async ready(){await Promise.all([grove.start(),fixtures.ready()])},
  update(p:T.Vector3,dt:number){
   w.damage.time+=dt
   embankment(p)
   grove.update(p)
   if(w.expanded){fixtures.update(p,time+=dt);turf(p,dt)}
   return time
  }
 }
}
