import {expect,test} from 'vitest'
import {Vector3} from 'three/webgpu'
import {impactCue,passing,voice} from '../src/ui/raceAudio'

test('door rubs decay quickly and a real crash cuts through repeated contact',()=>{
 const tap=impactCue(.14,1,.1)!,crash=impactCue(1,.14,.14)!
 expect(tap.fade).toBeLessThan(.1)
 expect(tap.volume).toBeLessThan(crash.volume/5)
 expect(crash.fade).toBeGreaterThan(.6)
 expect(crash.rate).toBeLessThan(tap.rate)
 expect(impactCue(.14,.25,.14)).toBeUndefined()
 expect(impactCue(.29,.41,1)).toBeUndefined()
 expect(impactCue(1,.025,.12)).toBeUndefined()
 expect(impactCue(.14,.6,1)).toEqual(tap)
})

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

test('orbit changes the stereo image without altering relative engine speed',()=>{
 const player={position:new Vector3(),angle:0,velocity:new Vector3(0,0,-16)}
 const rival={x:2,z:3,angle:0,speed:19}
 const front=passing(player,rival),back=passing(player,rival,Math.PI)
 expect(front.pan).toBeCloseTo(-back.pan)
 expect(front.doppler).toEqual(back.doppler)
 expect(front.level).toEqual(back.level)
})
test('all seven engine families have distinct tuning and the electric stays clear of combustion tracks',()=>{
 const rows=['V6','V8','V10','V12','Straight six','Flat six','Dual motor'].map(voice)
 expect(new Set(rows.map(a=>a.join(','))).size).toBe(7)
 expect(voice('Dual motor').slice(0,2)).toEqual([0,0])
})
