import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
const [label='grid',tracks='1,2,3,4,5,6,7,8,9,10,11,12']=process.argv.slice(2)
await inspect(label,async(page,shot)=>{
 await page.click('#competition')
 const failures=[]
 for(const index of tracks.split(',').map(Number)){
  await page.locator('#rounds button').nth(index-1).click()
  await page.selectOption('#forecast',['shower','sunset','clear','midnight'][index%4])
  await page.click('#launch')
  await page.waitForFunction(()=>window.__game.race.elapsed<0&&window.__game.state.screen==='drive')
  if(index===1||index===3||index===10){
   await shot(index+'-lift',300)
   await shot(index+'-grid',1050)
  }else await shot(index+'-grid',1560)
  assert.doesNotMatch(await page.locator('#notes').textContent(),/Off track|Rejoin/)
  const state=await page.evaluate(()=>{
   const g=window.__game
   const root=g.world.group.parent.getObjectByName('Challengers')
   const cars=root.children.filter(c=>c.visible)
   const clear=cars.every((a,i)=>cars.slice(0,i).every(b=>{
    const x=a.position.x-b.position.x,z=a.position.z-b.position.z
    return [a.rotation.y,b.rotation.y].some(t=>Math.abs(x*Math.sin(t)+z*Math.cos(t))>4.92||Math.abs(x*Math.cos(t)-z*Math.sin(t))>2.11)
   }))
   const tower=document.querySelector('#placing').getBoundingClientRect()
   const readable=Array.from(document.querySelectorAll('#driverTags>div:not([hidden])')).every(tag=>{
    const r=tag.getBoundingClientRect()
    return r.right<=tower.left||r.top>=tower.bottom||r.left>=tower.right
   })
   const rows=Array.from(document.querySelectorAll('#order li'))
   return {cars:cars.length,clear,readable,lead:Math.max(...g.race.pack.map(a=>a.metres)),rows:rows.length,names:rows.map(r=>r.children[2].textContent),
    player:rows.findIndex(r=>r.classList.contains('local'))+1,
    position:Number(document.querySelector('#position').textContent),
    ordered:rows.every((r,i)=>Number(r.firstChild.textContent)===i+1&&(!i||r.getBoundingClientRect().top>=rows[i-1].getBoundingClientRect().bottom-.5))}
  })
  console.log(index,state.cars,state.ordered,state.position,state.clear,state.lead)
  if(!state.readable||!state.clear||!state.ordered||state.player!==state.position||new Set(state.names).size!==8||state.rows!==8||state.cars!==7)failures.push([index,state])
  await page.keyboard.press('Escape')
  await page.click('#toGrid')
 }
 assert.deepEqual(failures,[])
})
