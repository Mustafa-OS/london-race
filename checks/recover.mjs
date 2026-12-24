// Drive into a Westminster Bridge railing with real controls. No teleport or
// forced contact. Test both the keyboard and a standard gamepad reset.
import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
await inspect(process.argv[2]??'recover',async(page,shot)=>{
 await page.click('#competition')
 await page.locator('#rounds button').first().click() // Westminster Bridge
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>0)
 const notes=page.locator('#notes')
 for(const pad of [false,true]){
  if(pad)await page.evaluate(()=>{
   const buttons=Array.from({length:16},()=>({pressed:false,value:0}))
   Object.defineProperty(navigator,'getGamepads',{value:()=>[{axes:[0,0,0,0],buttons}]})
  })
  await page.keyboard.down('w')
  const start=await page.evaluate(()=>window.__game.race.progress.metres)
  await page.waitForFunction(m=>window.__game.race.progress.metres>m+28,start)
  await page.keyboard.down('d')
  await page.waitForTimeout(445)
  await page.keyboard.up('d')
  await page.waitForFunction(()=>document.querySelector('#notes').textContent.startsWith('Blocked'),null,{timeout:6500})
  assert.equal(await notes.textContent(),pad?'Blocked  ·  Y to reset':'Blocked  ·  X to reset')
  await shot(pad?'pad':'keys',80)
  await page.keyboard.up('w')
  const before=await page.evaluate(()=>window.__game.race.progress.metres)
  if(pad)await page.evaluate(()=>{navigator.getGamepads()[0].buttons[3].pressed=true})
  else await page.keyboard.press('x')
  await page.waitForFunction(m=>window.__game.race.progress.metres<m-2,before,{timeout:2200})
  await page.keyboard.down('w')
  await page.waitForFunction(m=>window.__game.race.progress.metres>m+20,before,{timeout:5000})
  await page.keyboard.up('w')
  assert(!/reset/.test(await notes.textContent()))
  await shot(pad?'pad-back':'keys-back',80)
  console.log({pad,before,after:await page.evaluate(()=>window.__game.race.progress.metres)})
 }
})
