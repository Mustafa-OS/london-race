import {readFileSync} from 'node:fs'
import {expect,it} from 'vitest'
import {inside,shoreline,type Point} from '../src/world/tiles'

it('indexes the Thames without changing an edge, vertex or point-in-water result',()=>{
 const {river}=JSON.parse(readFileSync('public/map/places.json','utf8')) as {river:Point[][]}
 const wet=shoreline(river)
 const check=(x:number,z:number)=>{
  if(wet(x,z)!==river.some(p=>inside(x,z,p)))throw Error('Shoreline mismatch '+[x,z])
 }
 for(const ring of river)for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
  check(x,z);check(x-.00001,z);check(x+.00001,z)
  check((x+u)/2,(z+v)/2)
 }
 for(let x=-3800;x<3440;x+=61)for(let z=-1792;z<400;z+=32)check(x,z)
 const islands=shoreline([[[0,-16],[20,-16],[20,16],[0,16]],[[6,-6],[6,7],[30,7],[30,-6]]])
 expect(islands(12,0)).toBe(true)
 expect(islands(24,0)).toBe(true)
 expect(islands(20,15)).toBe(false)
 expect(islands(10,-16)).toBe(true)
})
