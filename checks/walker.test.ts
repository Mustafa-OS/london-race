import {readFileSync} from 'node:fs'
import {afterEach, expect, test, vi} from 'vitest'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {walker} from '../src/render/walker'

function setup(){
 const scene=new T.Scene()
 const load=vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(url=>{
  const file=readFileSync('public'+url)
  return new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'')
 })
 const player=walker(scene)
 const feet=new T.Vector3(125,4,-31)
 const advance=(frames:number,speed=0,yaw=0,grounded=true,vertical=0,visible=true)=>{
  for(let i=0;i<frames;i++)player.update(1/60,feet,yaw,speed,grounded,vertical,visible)
  player.root.updateMatrixWorld(true)
 }
 const bone=(name:string)=>player.root.getObjectByName(name)!.getWorldPosition(new T.Vector3()).sub(feet)
 const bounds=()=>new T.Box3().setFromObject(player.root.getObjectByName('Person')!,true).translate(feet.clone().negate())
 return {load,scene,player,feet,advance,bone,bounds}
}

afterEach(()=>{vi.restoreAllMocks()})

test('defers the rig download, shares pending loads and never reveals it on arrival in a vehicle',async()=>{
 const {player,load,advance,scene}=setup()
 advance(10,0,0,true,0,false)
 expect(load).not.toHaveBeenCalled()
 expect(scene.children).toContain(player.root)
 const ready=player.ready()
 advance(1)
 advance(1,0,0,true,0,false)
 await Promise.all([ready,player.ready()])
 expect(load).toHaveBeenCalledTimes(1)
 expect(player.root.visible).toBe(false)
 advance(1)
 expect(player.root.visible).toBe(true)
 expect(player.root.getObjectByName('Person')).toBeInstanceOf(T.SkinnedMesh)
})

test('a failed preload can retry on dismount without requesting the rig every frame',async()=>{
 const {player,load,advance}=setup()
 load.mockRejectedValueOnce(new Error('Preload interrupted'))
 await expect(player.ready()).rejects.toThrow('Preload interrupted')
 advance(15)
 expect(load).toHaveBeenCalledTimes(2)
 await player.ready()
 expect(player.root.getObjectByName('Daypack')?.parent?.name).toBe('Chest')
})

test('pupils, whites, brows and smile stay on the skinned face while sprinting and jumping',async()=>{
 const {player,advance}=setup()
 await player.ready()
 const head=player.root.getObjectByName('Head')!
 const person=player.root.getObjectByName('Person') as T.SkinnedMesh
 const texture=(person.material as T.MeshStandardMaterial).map as T.DataTexture
 const {width,height}=texture.image,pixels=texture.image.data!
 // Sample the frontmost rendered triangles from head-local coordinates.
 // A projecting eye block or a UV seam should hide at least one feature.
 const ray=new T.Raycaster()
 function sample(x:number,y:number){
  ray.set(head.localToWorld(new T.Vector3(x,y,.3)),new T.Vector3(0,0,-1).transformDirection(head.matrixWorld))
  const uv=ray.intersectObject(person,false)[0].uv!
  const i=(Math.floor(uv.y*height)*width+Math.floor(uv.x*width))*4
  return Number(pixels[i])+Number(pixels[i+1])+Number(pixels[i+2])
 }
 for(const grounded of [true,false]){
  advance(24,5.85,1,grounded)
  for(const side of [-1,1]){
   const x=side*.037
   const pupil=sample(x,.102),white=sample(side*.047,.102),brow=sample(x,.121)
   const skin=sample(x,.086)
   expect(white).toBeGreaterThan(skin*1.6)
   expect(pupil).toBeLessThan(skin*.25)
   expect(brow).toBeLessThan(skin*.45)
  }
  expect(sample(0,.032)).toBeLessThan(sample(.037,.032)*.5)
 }
})

test('the idle player stands 1.75 metres tall facing -Z and turns through the short arc',async()=>{
 const {player,advance,bounds,bone,feet}=setup()
 await player.ready()
 advance(1)
 expect(player.root.position).toEqual(feet)
 const box=bounds()
 expect(Math.abs(box.min.y)).toBeLessThan(.01)
 expect(box.max.y).toBeCloseTo(1.75,2)
 expect(box.min.z).toBeLessThan(-.15)
 expect(bone('FootL').x).toBeLessThan(-.08)
 const rest=bone('WristL')
 advance(40)
 expect(bone('WristL').distanceTo(rest)).toBeGreaterThan(.002)
 advance(1,0,Math.PI/2)
 expect(player.root.rotation.y).toBeGreaterThan(0)
 expect(player.root.rotation.y).toBeLessThan(Math.PI/2)
 advance(60,0,Math.PI/2)
 expect(bone('FootL').z).toBeGreaterThan(.08)
 advance(60,0,Math.PI-.05)
 advance(1,0,-Math.PI+.05)
 expect(Math.cos(player.root.rotation.y)).toBeLessThan(-.99)
})

test('walk and sprint have alternating planted feet, with longer strides and faster cadence at speed',async()=>{
 const {player,advance,bone,bounds}=setup()
 await player.ready()
 function sample(speed:number){
  advance(60,speed)
  let last=0,crossings=0,lift=0,gap=0
  for(let i=0;i<180;i++){
   advance(1,speed)
   const l=bone('FootL'),r=bone('FootR')
   if(last*(l.z-r.z)<0)crossings++
   last=l.z-r.z
   lift=Math.max(lift,l.y,r.y)
   gap=Math.max(gap,Math.abs(last))
   if(i%4===0){
    const ground=bounds().min.y
    expect(ground).toBeGreaterThan(-.025)
    expect(ground).toBeLessThan(speed>3?.085:.03)
   }
  }
  return {crossings,lift,gap}
 }
 const walk=sample(1.65),run=sample(7)
 expect(walk.crossings).toBeGreaterThanOrEqual(5)
 expect(run.crossings).toBeGreaterThan(walk.crossings+2)
 expect(run.crossings).toBeLessThanOrEqual(13)
 expect(run.lift).toBeGreaterThan(walk.lift+.2)
 expect(run.gap).toBeGreaterThan(walk.gap)
})

test('jump tucks both feet at the apex, extends them on descent and lands at the new elevation',async()=>{
 const {player,feet,advance,bone,bounds}=setup()
 await player.ready()
 advance(30)
 feet.y+=.6
 advance(10,0,0,false,3)
 feet.y+=.2
 advance(8,0,0,false,0)
 expect(Math.min(bone('FootL').y,bone('FootR').y)).toBeGreaterThan(.16)
 expect(bounds().max.y).toBeLessThan(1.8)
 feet.y-=.6
 advance(12,0,0,false,-4.5)
 expect(bounds().min.y).toBeLessThan(.09)
 advance(30)
 expect(Math.abs(bounds().min.y)).toBeLessThan(.01)
 expect(player.root.position).toEqual(feet)
})

test('on level ground each flat foot drifts less than 1 cm per frame on average',async()=>{
 const {player,advance,bone,feet}=setup()
 await player.ready()
 for(const speed of [1.69,5.85]){
  advance(60,speed)
  for(const side of ['FootL','FootR']){
   let planted=0,distance=0,last=bone(side).add(feet)
   for(let i=0;i<240;i++){
    feet.z-=speed/60
    advance(1,speed)
    const current=bone(side).add(feet)
    if(Math.max(last.y,current.y)-feet.y<.031){
     planted++
     distance+=Math.abs(current.z-last.z)
    }
    last=current
   }
   expect(planted).toBeGreaterThan(12)
   expect(distance/planted).toBeLessThan(.01)
  }
 }
})
