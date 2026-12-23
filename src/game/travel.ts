import type {Point} from '../world/tiles'
import type {Car} from '../move/car'
export async function arrive(car:Car,[x,z]:Point){
 const world=car.world
 world.update({x,z},{x:0,z:0})
 await world.settled()
 const spot=world.safeSpotNear(x,z)
 car.position.copy(spot)
 car.angle=Math.atan2(spot.x-x,spot.z-z)
 car.speed=car.steer=0
 car.velocity.setScalar(0)
}
