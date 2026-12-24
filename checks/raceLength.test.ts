import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads} from '../src/game/places'
import {rounds,coursePath,racePath,survey} from '../src/game/rounds'
import {marshal} from '../src/game/progress'
import {grid,stageGrid} from '../src/game/pack'
import {CAR_TUNING} from '../src/move/car'

const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
test.each(rounds)('$name allows at least a minute at maximum speed',r=>{
 const s=survey(racePath(coursePath(roads,r),r.laps))
 // Project each gate-to-gate segment onto its chord. An offset at an
 // intermediate gate affects both adjacent chords with opposite signs.
 // Give the front driver the full single-file fallback offset and
 // allow the entire finish radius, even in a flat-out run from rest.
 const pack=grid(s,'Club')
 stageGrid(s,pack,()=>false)
 let distance=-Math.max(...pack.map(a=>a.slot))-8.5,prev=s.at(0),last:number[]|undefined
 for(const i of marshal(s,r.laps).gates){
  const p=s.at(i),x=p[0]-prev[0],z=p[1]-prev[1],d=Math.hypot(x,z)
  distance+=d
  if(last)distance-=8.5*Math.hypot(x/d-last[0],z/d-last[1])
  last=[x/d,z/d];prev=p
 }
 expect(distance/CAR_TUNING.max).toBeGreaterThanOrEqual(60)
 expect(r.par).toBeGreaterThan(60)
})
