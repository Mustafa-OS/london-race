import {expect,test} from 'vitest'
import {replay,type Sample} from '../src/game/ghost'
test('walking in a recorded race replays on foot without changing old vehicle records',()=>{
 const saved:Sample[]=[
  [0,0,4,7,0,'hatch'],[.2,3,4,7,0,'hatch'],
  [.25,3,4,9,0,'foot'],[.45,3,4,8,0,'foot'],[.5,4,4,8,0,'bike']
 ]
 expect(replay(saved,.1).sample).toEqual([.1,1.5,4,7,0,'hatch'])
 expect(replay(saved,.23).sample).toEqual([.23,3,4,7,0,'hatch'])
 expect(replay(saved,.35).sample).toEqual([.35,3,4,8.5,0,'foot'])
 expect(replay(saved,.49).sample).toEqual([.49,3,4,8,0,'foot'])
 expect(replay(saved,.5)).toEqual({sample:saved[4],done:true})
})
