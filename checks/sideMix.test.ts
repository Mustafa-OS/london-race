import {expect,test} from 'vitest'
import {Vector3} from 'three/webgpu'
import {passing} from '../src/ui/raceAudio'

test('relative speed and distance drive the opponent mix on both sides',()=>{
 const player={position:new Vector3(),angle:0,velocity:new Vector3(0,0,-20)}
 const rival={x:2.6,z:0,angle:0,speed:20}
 const beside=passing(player,rival)
 expect(beside.pan).toBeGreaterThan(.85)
 expect(passing(player,{...rival,x:-2.6}).pan).toBeCloseTo(-beside.pan)
 expect(beside.doppler).toBe(1)
 expect(passing(player,{...rival,z:10}).doppler).toBe(1)
 expect(passing(player,{...rival,speed:30,z:10}).doppler).toBeGreaterThan(1)
 expect(passing(player,{...rival,speed:30,z:-10}).doppler).toBeLessThan(1)
 expect(passing(player,{...rival,z:56}).level).toBe(0)
 expect(passing(player,{...rival,z:17}).level).toBeLessThan(beside.level)
})
