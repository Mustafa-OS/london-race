import {inspect} from './paddock.mjs'
await inspect(process.argv[2]??'contact',async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.applyQuality('ultra')
  const {garage}=await import('/src/game/garage.ts')
  g.preview=async(id,weather,x,z,a)=>{
   g.climate.set(weather,true)
   await g.player.select(garage.find(d=>d.id===id))
   const c=g.player.car
   c.position.set(x,g.world.heightAt(x,z),z);c.angle=a
   g.player.restart();g.player.update(0)
   g.show('title')
   await g.reviewReady()
  }
 })
 await page.addStyleTag({content:'main{display:none!important}'})
 for(const [id,weather,x,lane,angle,h,fov] of [
   ['raptor','sunset',46,-3.2,.2,1.03,44],
   ['sirocco','sunset',45,-3.2,.133,.85,41],
   ['kestrel','sunset',32,-3.2,.233,1.12,41],
   ['talon','midnight',44,-3.2,.219,.84,40],
   ['arden','clear',22,-3.2,.367,.857,40]]){
  await page.evaluate(async({id,weather,x,lane,angle})=>{
   await window.__game.preview(id,weather,x,-11.8+lane+.019*(x+35),1.552+angle)
  },{id,weather,x,lane,angle})
  await page.waitForTimeout(400)
  await page.evaluate(async({h,fov})=>{
   const g=window.__game
   const {x,y,z}=g.player.car.position
   await g.pose([x+6.75,y+h,z+2.16,x,y+1.22,z+1.284,fov])
  },{h,fov})
  await shot(id,600)
  if(id==='raptor')await page.screenshot({path:'checks/out/'+process.argv[2]+'/streetlight.jpg',quality:88})
 }
 await page.evaluate(async()=>{
  const g=window.__game
  g.climate.set('clear',true)
  await g.pose([-203,19,-10,-180,8,-12,56])
 })
 await shot('apron')
 await page.evaluate(()=>window.__game.pose([-184.3,11,-1.75,-184,7,-27,57]))
 await shot('apron-2')
},false,'?shots=1')
