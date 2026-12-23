import type {Point} from '../world/tiles'
import type {Car} from '../move/car'
// Aim for a public approach with a sightline, away from the footprint itself.
const approaches:Record<string,[number,number,number]>={
 'Big Ben':[-315,-27,1],Parliament:[-169,-8,.55],'Westminster Bridge':[-185,-17,.2],
 'Westminster Abbey':[-535,70,.7],'London Eye':[-138,-260,.8],'Buckingham Palace':[-1328,-23,.35],
 'Trafalgar Square':[-486,-690,.75],'Piccadilly Circus':[-915,-990,.45],"St Paul's":[1574,-1398,1],
 'Tate Modern':[1375,-823,.7],'Millennium Bridge':[1556,-1256,.3],'The Shard':[2371,-596,1],
 'Tower of London':[3100,-1055,.6],'Tower Bridge':[3104,-454,.55],
 'Hyde Park':[-2370,-160,.2],"St James's Park":[-776,-43,.2],'Hyde Park Corner':[-2150,-197,.3]
}
export async function arrive(car:Car,[x,z]:Point){
 const world=car.world
 world.update({x,z},{x:0,z:0})
 await world.settled()
 const landmark=Object.entries(world.places.landmarks).find(([,p])=>p[0]===x&&p[1]===z)?.[0]
 const [a,b,tilt]=approaches[landmark??'']??[x,z,0]
 const plaza=landmark==='Millennium Bridge'&&!world.solid(a,b,2.3)&&!world.wet(a,b)
 const spot=plaza?car.position.clone().set(a,world.heightAt(a,b),b):world.safeSpotNear(a,b)
 car.vista=tilt
 car.position.copy(spot)
 car.angle=Math.atan2(spot.x-x,spot.z-z)
 car.speed=car.steer=0
 car.velocity.setScalar(0)
}
