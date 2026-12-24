// Event photography uses only the game's own London scenery.
import {visit} from './visit.mjs'
import cameras from './cameras.json' with {type:'json'}
const shots=[
 ['bridge-west','sunset'],['trafalgar','clear'],['towerbridge','sunset'],
 ['shard','midnight'],['fortress','clear'],['piccadilly','midnight'],
 ['pauls','clear'],['tate','sunshower'],['gate','clear'],
 ['palace','sunset'],['eye','midnight'],['aerial','sunset']
]
await visit(process.argv[2]??'courses',async({page,cdp,dir})=>{
 await cdp.send('Emulation.setDeviceMetricsOverride',{width:1120,height:630,deviceScaleFactor:1,mobile:false})
 for(const [i,[name,key]] of shots.entries()){
  await page.evaluate(async({key,pose})=>{
   const g=window.__game;g.climate.set(key,true)
   await g.pose(pose)
  },{key,pose:cameras[name]})
  await page.waitForTimeout(700)
  await page.screenshot({path:dir+'/circuit-'+(i+1)+'.jpg',quality:88})
  console.log(i+1,name)
 }
},{query:'shots=1'})
