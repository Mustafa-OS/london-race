import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'

await inspect(process.argv[2]||'layouts',async(page,shot,server,session)=>{
 const layout=async(w,h,mobile)=>{
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5})
  await session.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile})
  await page.waitForFunction(width=>document.querySelector('#game').width===width,w,{timeout:8000})
  await page.waitForTimeout(350)
  assert.deepEqual(await page.evaluate(()=>[document.querySelector('#game').width,document.querySelector('#game').height]),[w,h])
 }
 async function visible(...ids){
  for(const id of ids){
   const result=await page.locator(id).evaluate(n=>{
    const {left,top,bottom,right,width,height}=n.getBoundingClientRect()
    const hit=document.elementFromPoint(left+width*.5,top+height*.5)
    return {ok:width>0&&height>0&&left>=-1&&right<=innerWidth+1&&top>=-1&&bottom<=innerHeight+1&&n.contains(hit),
     left,top,bottom,right,hit:hit?.id}
   })
   assert(result.ok,id+' '+JSON.stringify(result))
  }
 }
 for(const [w,h,touch] of [[1366,768,false],[1280,720,false],[844,390,true],[390,844,true]]){
  await layout(w,h,touch)
  await shot(w+'-home',200)
  await visible('#quickPlay','#competition','#friends','#collection','#play','#options')
  await page.click('#competition')
  await page.waitForSelector('#launch:enabled')
  await page.locator('#rounds button').last().click()
  await shot(w+'-calendar',200)
  await visible('#launch','#changeCar','#forecast','#leaveGrid','#raceType button:last-child')
  await page.click('#changeCar')
  await shot(w+'-cars',200)
  await visible('#confirm','#next','#previous','#paint button:last-child')
  await page.click('#confirm')
  await page.click('#leaveGrid')
 }
 await layout(844,390,true)
 await page.click('#competition')
 await page.locator('#rounds button').first().click()
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive')
 await shot('touch-grid',1000)
 const button=async key=>{
  const b=await page.locator('[data-pad='+key+']').boundingBox()
  assert(b,key)
  return {x:b.x+b.width/2,y:b.y+b.height/2,id:key==='gas'?0:1}
 }
 const fingers=async(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
 await page.waitForFunction(()=>window.__game.race.elapsed>0)
 const gas=await button('gas')
 await fingers('touchStart',gas)
 await page.waitForFunction(()=>window.__game.player.car.boost.charge>0)
 await fingers('touchStart',gas,await button('boost'))
 await page.waitForFunction(()=>window.__game.player.car.boost.intensity>.1)
 await shot('accelerate',70)
 await fingers('touchEnd')
 await layout(390,844,true)
 await shot('portrait',150)
 await page.click('#commands button:first-child')
 await shot('paused',100)
 await page.waitForFunction(()=>window.__game.state.screen==='pause')
 await page.click('#resume')
 await page.waitForTimeout(400)
 assert.equal(await page.evaluate(()=>window.__game.player.car.throttle),0)
})
