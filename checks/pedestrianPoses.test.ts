import {expect,test} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import * as T from 'three/webgpu'
import {bake,type Baked} from '../src/render/crowd.worker'
import {poleStance} from '../src/render/crowd'

const models=readdirSync('public/materials/people').filter(name=>name.endsWith('.glb'))

// In the original bind pose hands are extended sideways. Cast down from
// each posed finger to the corresponding point on the lap. With folded
// hands only the lower one rests directly on the garment.
function lapGap(b:Baked,frame:number){
 const vec=(i:number)=>{
  const k=4*(2*frame*b.stride+i)
  return new T.Vector3(...[0,1,2].map(o=>T.DataUtils.fromHalfFloat(b.poses[k+o])))
 }
 const tris:T.Vector3[][]=[]
 for(let i=0;i<b.near.length;i+=3){
  if(Math.abs(b.position[3*b.near[i]])>.31||b.position[3*b.near[i]+1]>1.05)continue
  const p=vec(b.near[i])
  if(p.z<-.06||p.y<.41)continue
  tris.push([p,vec(b.near[i+1]),vec(b.near[i+2])])
 }
 const out=new T.Vector3(),r=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0))
 const gap=[Infinity,Infinity]
 for(let i=0;i<b.position.length/3;i++){
  if(Math.abs(b.position[3*i])<.605)continue
  const v=vec(i)
  if(v.z<0)continue
  r.origin.set(v.x,1.2,v.z)
  const hand=b.position[3*i]>0?0:1
  for(const [a,b,c] of tris)if(r.intersectTriangle(a,b,c,false,out))gap[hand]=Math.min(gap[hand],v.y-out.y)
 }
 return gap
}

test('seated commuters touch a 45 cm cushion and the floor, pole grip remains centred',async()=>{
 expect(models).toHaveLength(10)
 for(const name of models){
  const b=await bake(Uint8Array.from(readFileSync('public/materials/people/'+name)).buffer,name.slice(0,-4))
  expect(b.frames).toBe(36)
  for(let j=32;j<b.frames;j++){
   const body=new T.Box3()
   let bottom=Infinity,sole=Infinity,hand=0,close=0,left=0,right=0,depth=0,nearest=Infinity
   const point=new T.Vector3()
   for(let i=0;i<b.position.length/3;i++){
    if(b.colour[4*i+3]<0)continue
    const a=4*(2*j*b.stride+i)
    const x=T.DataUtils.fromHalfFloat(b.poses[a]),y=T.DataUtils.fromHalfFloat(b.poses[a+1]),z=T.DataUtils.fromHalfFloat(b.poses[a+2])
    body.expandByPoint(point.set(x,y,z))
    if(Math.abs(z)<.21&&Math.abs(x)<.2)bottom=Math.min(bottom,y)
    sole=Math.min(sole,y)
    if(y<.42&&z<.21)depth++
    if(y>1.28&&y<1.43){
     const dx=x+.165,dz=z-.59,r=Math.hypot(dx,dz)
     nearest=Math.min(nearest,r)
     if(r<.046)hand++
     if(r<.023)close++
     if(r<.043&&dx<-.012)left++
     if(r<.043&&dx>.012)right++
    }
   }
   if(j===32||j===33){
    const palms=lapGap(b,j)
    expect(Math.min(...palms)).toBeGreaterThan(-.001)
    expect(Math.min(...palms)).toBeLessThan(.009)
    expect(Math.max(...palms)).toBeLessThan(.055)
    expect(bottom).toBeCloseTo(.45,3)
    expect(depth).toBe(0)
    expect(body.min.z).toBeGreaterThan(-.22)
    expect(body.max.z).toBeLessThan(.61)
    expect(Math.max(-body.min.x,body.max.x)*.98).toBeLessThan(.24)
    expect(body.max.y).toBeGreaterThan(1.32)
    expect(body.max.y).toBeLessThan(1.6)
   }else{
    expect(body.max.y).toBeGreaterThan(1.7)
    expect(nearest).toBeGreaterThan(.016)
    expect(nearest).toBeLessThan(.018)
    expect(hand).toBeGreaterThan(400)
    expect(close).toBeGreaterThan(100)
    expect(Math.min(left,right)).toBeGreaterThan(90)
   }
   expect(sole).toBeCloseTo(0,2)
  }
 }
})
test('a rotated stance keeps the grasp around the same train pole at different scales',()=>{
 for(const a of [-Math.PI,.56,1.23,2.42]){
  for(const scale of [.88,.95,1.03]){
   const member=poleStance(6,-13,a,scale)
   const hand=new T.Vector3(-.165,1.35,.59).multiplyScalar(scale).applyAxisAngle(new T.Vector3(0,1,0),member.yaw)
   expect(member.x+hand.x).toBeCloseTo(6,6)
   expect(member.z+hand.z).toBeCloseTo(-13,6)
  }
 }
})
