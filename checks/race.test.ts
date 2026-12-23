import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads} from '../src/game/places'
import {courses,medals,finished,launchHeading} from '../src/game/race'
import {replay} from '../src/game/ghost'
import {driveCourse} from './drivers/driver'
test('a short first segment cannot aim the grid past the first bend',()=>{
 const c=courses[4]
 const path=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface().route(c.start,c.end)
 expect(launchHeading(c,path)).toBeCloseTo(1.3830997996325034,12)
 expect(launchHeading(c,[])).toBeCloseTo(Math.atan2(c.start[0]-c.end[0],c.start[1]-c.end[1]),12)
})
test('five open races with measured medals and reproducible finishes',async()=>{
 expect(courses).toHaveLength(5)
 const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
 for(const course of courses){
  const samples=[]
  for(const mode of course===courses[4]?['hatch','bike','boat'] as const:['hatch','bike'] as const){
   const run=await driveCourse(course,mode)
   if(mode!=='boat')expect(launchHeading(course,roads.route(course.start,course.end))).toBeCloseTo(run[0][4],12)
   const end=run.at(-1)!
   console.log(course.to,mode,end[0])
   expect(finished(course,[end[1],end[3]])).toBe(true)
   expect(replay(run,end[0]-.11).done).toBe(false)
   expect(replay(run,end[0]).done).toBe(true)
   expect(replay(run,end[0]).sample).toEqual(end)
   samples.push(end[0])
  }
  const best=Math.min(...samples)
  expect(course.par).toBeCloseTo(best,2)
  expect(medals(course)).toEqual([1.05,1.2,1.5].map(n=>n*course.par))
 }
},120000)
