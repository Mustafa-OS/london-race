import {visit} from './visit.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
await visit(process.argv[2]??'sound',async({page,dir,press,snap})=>{
 const output=await page.evaluate(async()=>{
  const {vehicleSound}=await import('/src/ui/powertrain.ts')
  const modes=['hatch','sport','taxi','electric','boat','bike','train','foot']
  const sampleRate=24000,n=sampleRate*4
  const ctx=new OfflineAudioContext(2,n*modes.length,sampleRate)
  const noise=ctx.createBuffer(1,n,sampleRate),data=noise.getChannelData(0)
  let seed=5271
  for(let i=0;i<data.length;i++)data[i]=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5
  const out=ctx.createGain();out.gain.value=.33;out.connect(ctx.destination)
  const play=vehicleSound(ctx,out,noise)
  for(const [i,mode] of modes.entries()){
   const cap=mode==='boat'?25:mode==='bike'?13:mode==='train'?19:mode==='foot'?4:30
   for(let j=0;j<80;j++){
    const speed=Math.min(1,j/46,(80-j)/21)*cap
    play(i*4+j/20,speed,mode,+(j<46),+(j>59),i<4&&j>45&&j<59?.45:0)
   }
  }
  const result=await ctx.startRendering(),l=result.getChannelData(0),r=result.getChannelData(1)
  const stats=modes.map((mode,i)=>{
   let peak=0,energy=0,stereo=0
   for(let j=i*n;j<(i+1)*n;j++){
    energy+=l[j]**2+r[j]**2;stereo+=Math.abs(l[j]-r[j])
    peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]))
   }
   return {mode,peak,rms:Math.sqrt(energy/(2*n)),stereo:stereo/n}
  })
  return stats
 })
 console.table(output)
 await writeFile(dir+'/levels.json',JSON.stringify(output))
 for(const row of output){
  assert.ok(row.peak<.9&&row.peak>0)
  if(row.mode!=='foot')assert.ok(row.rms>.002&&row.stereo>.00012)
 }
 await press('Escape')
 await snap('controls',380)
 await page.locator('#sound').uncheck()
 await page.locator('#resume').click()
 await page.keyboard.down('w');await page.waitForTimeout(1000);await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>window.__game.prefs.sound),false)
 await press('Escape');await page.locator('#sound').check();await page.locator('#resume').click()
})
