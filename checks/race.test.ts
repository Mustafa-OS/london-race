import {expect,test} from 'vitest'
import {courses,medals,finished} from '../src/game/race'
import {replay} from '../src/game/ghost'
import {driveCourse} from './drivers/driver'
test('five open races with measured medals and reproducible finishes',async()=>{
 expect(courses).toHaveLength(5)
 for(const course of courses){
  const samples=[]
  for(const mode of course===courses[4]?['hatch','bike','boat'] as const:['hatch','bike'] as const){
   const run=await driveCourse(course,mode)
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
