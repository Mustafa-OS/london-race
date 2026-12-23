import assert from 'node:assert/strict'
import {visit} from './visit.mjs'
import {writeFile} from 'node:fs/promises'
await visit(process.argv[2]??'soundscape',async({page,dir})=>{
 const stats=await page.evaluate(async()=>{
  const {ambience}=await import('/src/ui/ambient.ts')
  const hz=24000,ctx=new OfflineAudioContext(2,hz*14,hz)
  const noise=ctx.createBuffer(1,hz*4,hz),data=noise.getChannelData(0)
  let seed=8171
  for(let i=0;i<data.length;i++)data[i]=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5
  const master=ctx.createGain()
  master.gain.value=.33;master.connect(ctx.destination)
  const street=ambience(ctx,master,noise),listener={x:0,z:0,angle:0,velocity:{x:0,z:0}}
  for(let j=0;j<14*20;j++){
   const t=j/20
   const cars=Array.from({length:9},(_,i)=>({id:i,mode:i===0?'bus':'hatch',speed:9,x:-4-3*i,z:9*(t-1.5)-7*i,angle:Math.PI}))
   if(t<4)street(t,listener,cars)
   else if(t<8)street(t,listener,[],1)
   else if(t<12)street(t,listener,[],0,true)
   else street(t)
  }
  const result=await ctx.startRendering(),l=result.getChannelData(0),r=result.getChannelData(1)
  return [[1,2],[5,8],[9,12],[13.7,14]].map(([start,end])=>{
   let peak=0,left=0,right=0
   for(let i=Math.floor(hz*start);i<hz*end;i++){
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
    left+=l[i]**2;right+=r[i]**2
   }
   return {peak,left:Math.sqrt(left/(hz*(end-start))),right:Math.sqrt(right/(hz*(end-start)))}
  })
 })
 console.table(stats)
 await writeFile(dir+'/levels.json',JSON.stringify(stats))
 const [van,bank,park,off]=stats
 assert.ok(stats.every(x=>x.peak<.8))
 assert.ok(van.left>van.right*1.54&&van.left>.004)
 assert.ok(bank.right>park.right&&park.left>.0003)
 assert.ok(off.peak<.00003)
})
