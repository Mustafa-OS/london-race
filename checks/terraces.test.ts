import {expect,it} from 'vitest'
import {terrace} from '../src/world/terraces'

it('keeps the inner courtyard above the gravel and clears the river outside the wall',()=>{
 expect(terrace(3088,-893)?.y).toBe(8.92)
 expect(terrace(3065,-903)).toMatchObject({y:9.26,finish:16})
 expect(terrace(3083.3,-903)?.y).toBe(9.14)
 expect(terrace(3020,-962)).toBeUndefined()
 expect(terrace(3100,-815)).toBeUndefined()
})
it('climbs the two shallow memorial staircases in discrete steps clear of the basins',()=>{
 for(const sign of [-1,1]){
  const at=(r:number,a=.962)=>terrace(-1342.92+sign*r*Math.sin(a),-89.15-sign*r*Math.cos(a))
  expect(at(26.3)).toBeUndefined()
  expect(at(20,.962+Math.PI/2)).toBeUndefined()
  let last=at(26)?.y
  expect(last).toBe(sign===1?6.105:6.43)
  for(let d=259;d>83;d--){
   const y=at(d/10)?.y
   expect(y).toBeGreaterThanOrEqual(last!)
   expect(y!-last!).toBeLessThan(.17)
   last=y
  }
  expect(last).toBeCloseTo(8.669)
 }
})

import {readFileSync} from 'node:fs'
import {unpack} from '../src/world/readTile'
import {underfoot,type Pavement} from '../src/world/pavement'
it('the lowest riser rises above the actual mesh on both sides, even on the crossfall',()=>{
 const cache=new Map<string,Pavement>()
 for(let j=0;j<2;j++)for(let k=-43;k<=43;k++){
  const a=.962+Math.PI*j+.408*k/43
  const x=-1342.92+26.09*Math.sin(a),z=-89.15-26.09*Math.cos(a)
  const i=Math.floor(x/250),q=Math.floor(z/250),id=i+'_'+q
  if(!cache.has(id)){
   const b=readFileSync('public/tiles/'+id+'/near.glb')
   cache.set(id,unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'near').floor!)
  }
  const paving=underfoot(cache.get(id)!,x-250*i,z-250*q)!
  const height=terrace(x,z)!.y-paving.y
  expect(height,[j,k].join()).toBeGreaterThan(.03)
  expect(height,[j,k].join()).toBeLessThan(.17)
 }
})

