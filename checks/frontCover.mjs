// Capture the real player mesh, road, reflections and sky using the game's photo camera.
import {inspect} from './paddock.mjs'
await inspect(process.argv[2]??'cover',async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.applyQuality('normal')
  g.state.started=true
  g.world.expand()
  await g.reviewReady()
  await g.player.ready()
 })
 for(const [name,x,d,h,side,look,weather] of [
  ['bridge',-13,6.46,1.27,-1.78,-1.22,'sunset'],
  ['amber',3,6.07,1.18,-1.65,-1.2,'sunset'],
  ['evening',-26,6.18,1.11,-1.69,-1.22,'midnight'],
  ['sunset',-31,6.27,1.25,-1.9,-1.3,'sunset']
 ]){
  await page.evaluate(async({x,d,h,side,look,weather})=>{
   const g=window.__game,p=g.player,c=p.car
   g.climate.set(weather,true)
   const z=-11.8+.019*(x+35)+2.05,y=g.world.heightAt(x,z)
   c.position.set(x,y,z);c.angle=Math.PI/2-.019
   p.restart();p.update(0)
   await g.pose([x+d,y+h,z+side,x,y+1.38,z+look,46])
  },{x,d,h,side,look,weather})
  await shot(name,1400)
 }
},false,'?shots=1')
