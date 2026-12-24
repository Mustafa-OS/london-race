import {inspect} from './paddock.mjs'
const [label,...flags]=process.argv.slice(2)
await inspect(label,async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.applyQuality('normal')
  await g.reviewReady()
 })
 for(const [id,climate,p] of [
  ['green','clear',[-1325.2,17,-39.94,-1343,17,-18,43]],
  ['verge','clear',[-1988.4,18.62,-243.2,-1946,16.1,-276.1,52]],
  ['approach','clear',[-1948.8,17.72,-273.7,-1901.2,15.42,-310.8,51]],
  ['opening','sunset',[3248.11,11.94,-843.6,3234,11.58,-783.13,48]],
  ['wet','shower',[476.8,11,-560.28,510,8,-504,55]],
  ['moon','midnight',[-139,11.52,-17,138,61,30,49]],
  ['west','clear',[-115,11.51,-17,160,20,-13,38]],
  ['boulevard','sunset',[-1987.55,18,-242.23,-1940,17.5,-278,52]]
 ]){
  await page.evaluate(async({climate,p})=>{
   const g=window.__game
   g.climate.set(climate,true)
   await g.pose(p)
  },{climate,p})
  await shot(id,1250)
 }
},false,'?shots=1'+(flags.includes('--webgl')?'&webgl=1':''))
