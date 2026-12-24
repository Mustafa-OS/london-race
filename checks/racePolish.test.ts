import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import {TileWorld} from '../src/world/tiles'
import {verge} from '../src/world/verge'
import {survey} from '../src/game/rounds'
import {signsFor} from '../src/render/bends'
import {steering} from '../src/move/pedals'

test('spectator and parking exclusions include corners, long segments and the finish',()=>{
 const margin=verge([[-34,-102],[-34,28],[15,28],[15,28]])
 expect(margin(-30,0)).toBe(16)
 expect(margin(-37,32)).toBe(25)
 expect(margin(-13,25)).toBe(9)
 expect(margin(18,32)).toBe(25)
 expect(margin(45,-16)).toBe(Infinity)
})
test('Westminster Bridge east exit meets both running lanes without a step',async()=>{
 const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 w.update({x:185,z:-10},{x:0,z:0});await w.settled()
 for(const z of [-14.65,-6]){
  let y=w.heightAt(174,z)
  for(let i=1;i<=75;i++){
   const x=174+i*.25,next=w.heightAt(x,z)
   expect(Math.abs(y-next)).toBeLessThan(.1)
   y=next
  }
 }
})
test('outside markers face approaching traffic and point into each bend',()=>{
 for(const side of [-1,1]){
  const s=survey([[0,0],[0,-58],[side*75,-58]])
  const signs=signsFor(s)
  expect(signs).toHaveLength(1)
  const sign=signs[0]
  expect(sign.side).toBe(side)
  expect(Math.cos(sign.angle)).toBeGreaterThan(.75)
  for(const marker of sign.candidates){
   expect(marker.x*side).toBeLessThan(-3)
   expect(marker.z).toBeLessThan(-58)
  }
 }
 expect(signsFor(survey([[0,0],[100,0],[140,10]]))).toHaveLength(0)
})
test('separate fingers can steer and boost, slide, brake, release and pause without stuck input',()=>{
 const held=steering()
 const base=()=>({throttle:0,steer:0,brake:0,handbrake:false,boost:false})
 held.press(3,'left');held.press(1,'boost')
 expect(held.read(base())).toMatchObject({steer:-1,boost:true,throttle:1})
 held.press(3,'right');held.press(4,'drift')
 expect(held.read(base())).toMatchObject({steer:1,boost:true,handbrake:true})
 held.press(1,'brake');held.release(4)
 expect(held.read(base())).toEqual({...base(),steer:1,brake:1})
 held.clear()
 expect(held.read(base())).toEqual(base())
})
