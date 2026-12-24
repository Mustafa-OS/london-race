import {readFileSync} from 'node:fs'
import {expect,test,vi,afterEach} from 'vitest'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {garage} from '../src/game/garage'
import {fieldCar} from '../src/render/fieldCar'

afterEach(()=>vi.restoreAllMocks())
const parse=(url:string)=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 .parseAsync(Uint8Array.from(readFileSync('public'+url)).buffer,'')

test.each(garage)('$name keeps a coloured body and brake lights across camera and mirror layers',async d=>{
 vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(url=>parse(url))
 const {scene:body}=await parse('/art/gt-'+d.id+'.glb')
 const full=new T.Box3().setFromObject(body,true)
 const find=(name:string)=>body.getObjectByName('Shell')!.children.find(o=>o instanceof T.Mesh&&o.material.name===name) as T.Mesh
 const detail=await fieldCar(d,body,[])
 const low=body.getObjectByName('Field silhouette')!
 const proxy=new T.Box3().setFromObject(low,true)
 expect(proxy.min.distanceTo(full.min)).toBeLessThan(.045)
 expect(proxy.max.distanceTo(full.max)).toBeLessThan(.045)
 let triangles=0
 low.traverse(o=>{if(o instanceof T.Mesh)triangles+=o.geometry.index!.count/3})
 expect(triangles).toBeGreaterThan(9000)
 expect(triangles).toBeLessThan(16000)
 for(const m of ['Paint','Tail','Glass','Beam']){
  const a=find(m),b=low.getObjectByName(m) as T.Mesh
  expect(a.material).toBe(b.material)
  for(const [distance,far] of [[5,false],[24,false],[28,true],[23,true],[20,false]] as const){
   expect(detail(distance)).toBe(far)
   for(const layer of [1,2]){
    const view=new T.Layers()
    view.enable(layer)
    const visible=[a,b].filter(o=>o.visible&&o.layers.test(view))
    expect(visible.length).toBe(1)
    expect(visible[0]===b).toBe(far||layer===2)
   }
  }
 }
})
