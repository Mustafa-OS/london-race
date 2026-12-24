import {distance} from '../../src/game/places'
import {direction,wrap} from '../../src/game/race'
import type {Car} from '../../src/move/car'
import type {Point} from '../../src/world/tiles'
import type {Survey} from '../../src/game/rounds'
import type {DriveInput} from '../../src/move/input'
export function pilot(track:Survey,car:Car,bend=32,look=.39,anticipation=1.35,pace=1){
 const {points,at,bends,last}=track
 const limits=bends.map(turn=>Math.min(car.tune.max,Math.sqrt(bend/Math.max(.01,Math.abs(turn))))*pace)
 for(let i=last-1;i>=0;i--)limits[i]=Math.min(limits[i],Math.sqrt(limits[i+1]**2+anticipation*car.tune.brake*distance(at(i),at(i+1))))
 let i=0
 return {get index(){return i},control():DriveInput{
  const p:Point=[car.position.x,car.position.z]
  for(let j=i+1;j<=Math.min(i+12,last);j++)if(distance(p,points[j])<distance(p,points[i]))i=j
  const delta=wrap(car.angle-direction(p,at(i+Math.round(3+Math.abs(car.speed)*look))))
  const v=limits[i]*Math.max(.3,Math.cos(delta))
  return {throttle:+(car.speed<v),brake:+(car.speed>v+.35),steer:Math.min(1,Math.max(-1,delta*4.5)),handbrake:false}
 }}
}
