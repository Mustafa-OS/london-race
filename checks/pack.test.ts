import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads} from '../src/game/places'
import {coursePath,racePath,rounds,survey} from '../src/game/rounds'
import {advance,modes,grid} from '../src/game/pack'
const map=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
test('ordered competition, clean starts and time trial on every event',()=>{
 const player={metres:0,x:0,z:0,speed:0}
 for(const r of rounds){
  const s=survey(racePath(coursePath(map,r),r.laps))
  expect(grid(s,'Time trial')).toHaveLength(0)
  const times=[]
  for(const mode of modes.slice(0,3)){
   const pack=grid(s,mode)
   let top=0
   expect(pack).toHaveLength(7)
   expect(new Set(pack.map(a=>a.name)).size).toBe(7)
   for(const a of pack)for(const b of pack)if(a.k<b.k)expect(Math.abs(a.slot-b.slot)>5||Math.abs(a.shift-b.shift)>2.1).toBe(true)
   for(let t=1;t<r.par*120;t++){
    advance(s,pack,1/60,t/60,player)
    let done=true
    for(const a of pack){
     if(a.time===Infinity)done=false
     top=Math.max(top,a.speed)
    }
    if(done)break
   }
   expect(top).toBeLessThanOrEqual(30)
   expect(pack.every(a=>Number.isFinite(a.time))).toBe(true)
   times.push(Math.min(...pack.map(a=>a.time)))
  }
  expect(times[0]).toBeGreaterThan(times[1])
  expect(times[1]).toBeGreaterThan(times[2])
 }
},20000)
