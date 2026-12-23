import {CAR_TUNING,type Car} from './car'
import {shipClearance} from '../world/moored'
import {pierDistance} from '../world/crossings'
import {distance} from '../game/places'
import {inside,type Point} from '../world/tiles'
import type {DriveInput} from './input'
export const tunings={
 hatch:CAR_TUNING,
 sport:{...CAR_TUNING,accel:12.4,turn:2.24,response:.2,brake:16,slide:2},
 electric:{...CAR_TUNING,accel:11.8,turn:1.6,coast:3.6,brake:15,response:.115},
 taxi:{...CAR_TUNING,turn:2.68,accel:7.1,brake:12,coast:2.1,slide:1.1},
 bike:{...CAR_TUNING,turn:2.95,accel:5.6,max:13,reverse:3,brake:7},
 boat:{...CAR_TUNING,turn:1.36,accel:7,max:25,reverse:5}
}
export type Mode=keyof typeof tunings
export const names={hatch:'Hatchback',sport:'Sports car',electric:'Electric SUV',taxi:'London taxi',boat:'Speedboat',bike:'Hire bike'}
export type Hub={p:Point,offers:Mode[],radius:number}
export const optionsAt=(p:Point,hubs:Hub[])=>hubs.filter(h=>distance(h.p,p)<=h.radius)
export const canSwap=(a:Mode,b:Mode,offers:Mode[])=>a!==b&&offers.includes(b)
export function boatStep(c:Car,input:DriveInput){
 const {world:w,position:p}=c,t=tunings.boat
 c.throttle=input.throttle
 c.steer+=(input.steer-c.steer)*t.response
 c.angle-=c.steer*t.turn/60
 c.speed=Math.max(-t.reverse,Math.min(t.max,c.speed+(input.throttle*t.accel-input.brake*t.brake)/60))
 if(input.handbrake)c.speed=Math.sign(c.speed)*Math.max(0,Math.abs(c.speed)-.208)
 else if(!input.throttle&&!input.brake)c.speed*=.996
 c.velocity.set(-Math.sin(c.angle)*c.speed,0,-Math.cos(c.angle)*c.speed)
 const x=p.x+c.velocity.x/60,z=p.z+c.velocity.z/60
 if(w.wet(x,z)&&inside(x,z,w.places.bounds)&&pierDistance(x,z)>1.56&&shipClearance(x,z)>1.82)p.set(x,w.index.water,z)
 else c.speed=Math.max(-t.reverse,-c.speed*.38)
}
