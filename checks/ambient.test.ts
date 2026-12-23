import {expect,test} from 'vitest'
import {waterSound,passing} from '../src/ui/ambient'
import type {TrafficBody} from '../src/world/lanes'
import type {Point} from '../src/world/tiles'
const a={x:0,z:0,angle:0,velocity:{x:0,z:0}}
const van:TrafficBody={id:123,x:-3,y:6,z:-7,mode:'van',angle:Math.PI,pitch:0,speed:9,braking:false,steer:0}
test('street acoustics use the actual shore and the deck height',()=>{
 const water:Point[][]=[[[100,100],[200,100],[200,200],[100,200]]]
 expect(waterSound({x:150,y:2,z:125},2,water)).toBe(1)
 const bridge=waterSound({x:150,y:12,z:125},2,water)
 expect(bridge).toBeGreaterThan(.5);expect(bridge).toBeLessThan(.75)
 expect(waterSound({x:222,y:2,z:130},2,water)).toBeGreaterThan(.5)
 expect(waterSound({x:300,y:2,z:130},2,water)).toBe(0)
})
test('stereo position follows the listener and the engine note drops as a van passes',()=>{
 const near=passing(a,van),after=passing(a,{...van,z:7})
 expect(near.pan).toBeLessThan(0)
 expect(passing({...a,angle:Math.PI},van).pan).toBeGreaterThan(0)
 expect(passing({...a,angle:Math.PI/2},van).pan).toBeGreaterThan(.75)
 expect(near.rpm).toBeGreaterThan(after.rpm)
 expect(near.motor).toBeGreaterThan(passing(a,{...van,z:-28}).motor)
 expect(passing(a,{...van,mode:'bike'}).motor).toBe(0)
 expect(passing(a,{...van,mode:'electric'}).motor).toBe(0)
 expect(passing(a,{...van,x:-60}).gain).toBe(0)
})
