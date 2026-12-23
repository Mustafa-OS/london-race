import {visit} from './visit.mjs'
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'
import {summarise} from './speed.ts'
const [label='pipelines',begin='67',end='102']=process.argv.slice(2)
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
let initial,inputs=[],course
try{
 const {driveCourse}=await server.ssrLoadModule('/checks/drivers/driver.ts')
 const {courses}=await server.ssrLoadModule('/src/game/race.ts')
 const samples=driveCourse(courses[2],'hatch',inputs)
 if(process.argv.includes('--course'))course=courses[2]
 initial=samples[10*Number(begin)]
 initial.push(Math.hypot(...[1,3].map(i=>(initial[i]-samples[10*Number(begin)-1][i])*10)))
 inputs=inputs.slice(+begin*60,+end*60)
}finally{await server.close()}
await visit(label,async({page,dir})=>{
 const result=await page.evaluate(async({initial,inputs,course})=>{
  const g=window.__game,p=g.player,c=p.car,w=g.world,r=g.r
  const [,x,y,z,a,,speed]=initial
  const spikes=[],jobs=[],frames=[],b=r.backend
  let start=performance.now()
  const pipeline=b.createRenderPipeline
  b.createRenderPipeline=function(...args){
   const {object:o,material:m,context}=args[0]
   jobs.push([Math.round(performance.now()-start),Math.round(c.position.x),o.name,o.parent?.name,m.name,m.type,context?.sampleCount,!!args[1]])
   return pipeline.apply(this,args)
  }
  if(course){
   const roads=(await g.map.getRoads()).surface()
   g.life.reset([course.start,...roads.route(course.start,course.end),course.end])
  }
  p.use('hatch')
  c.position.set(x,y,z);c.angle=a;c.speed=speed
  c.velocity.set(-Math.sin(a)*speed,0,-Math.cos(a)*speed)
  p.update(0)
  await w.settled()
  for(let i=0;i<5;i++)g.transport.update()
  await new Promise(res=>setTimeout(res,900))
  g.show('drive')
  g.testInputs.push(...inputs)
  let prev=performance.now()
  while(g.testInputs.length){
   await new Promise(requestAnimationFrame)
   const now=performance.now(),dt=now-prev
   if(dt>23)spikes.push([Math.round(now-start),Math.round(c.position.x),+dt.toFixed(1),g.stats().triangles])
   frames.push(dt);prev=now
  }
  return {jobs,spikes,frames,end:c.position.toArray()}
 },{initial,inputs,course})
 await writeFile(dir+'/trace.json',JSON.stringify(result))
 console.log(summarise(result.frames.slice(50)),result.end,result.spikes.slice(-15))
 console.log(result.jobs.filter(j=>j[1]!==Math.round(initial[1])).slice(-20))
},{query:'driver=1&shots=1'})
