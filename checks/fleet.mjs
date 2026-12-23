import {visit} from './visit.mjs'
import assert from 'node:assert/strict'
const [label='fleet',models='hatch,sport,electric,taxi',cameras='front,rear']=process.argv.slice(2)
const poses={
 busfront:[-6.853,2.197,-9.403,0,2.071,-1.63,45],
 busback:[6.394,2.53,9.671,0,2.111,1.737,46],
 buscab:[2.339,1.921,-8.369,.394,1.592,-4.39,42],
 busentry:[-3.79,1.81,-6.22,-.47,1.75,-4.061,50],
 front:[3.61,1.29,-4.345,0,.726,-.19,36],
 rear:[-2.753,1.342,4.88,0,.774,.22,33],
 tail:[-.18,1.09,5.57,0,.802,0,31],
 detail:[2.24,.834,3.248,.372,.68,1.38,34],
 driver:[2.393,1.204,-.967,.238,1.097,.022,35],
 side:[5.1,1.172,.15,0,.837,0,35],
 cycle:[2.675,1.35,-2.584,0,.97,0,38],
 pedal:[2.943,.817,.277,0,.686,0,30],
 deck:[-3.32,2.61,4.86,0,.823,.03,47],
 hull:[4.429,1.53,-5.4,0,.875,0,40],
 cruise:[2.15,1.84,2.55,0,1.17,-.65,42]
}
await visit(label,async({page,snap})=>{
 for(const mode of models.split(',')){
  console.log(mode,await page.evaluate(async mode=>{
   const g=window.__game,p=g.player,c=p.car
   if(mode==='bus'){
    g.bus.reset();g.bus.update(c.position,0)
    p.model.visible=false
    c.position.set(-44,10.59-.000114*16,-15.5-.019*9)
    c.angle=-Math.PI*.5-.019
    return {}
   }
   const water=mode==='boat'
   c.position.set(42,water?g.world.index.water:g.world.heightAt(42,-7),water?-104:-7)
   c.angle=Math.PI*.5-.019
   p.use(mode)
   if(p.rigs[mode].ready)await p.rigs[mode].ready()
   p.update(0)
   let draws=0,triangles=0
   p.model.traverseVisible(o=>{if(o.isMesh){
    draws++
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
   }})
   return {draws,triangles}
  },mode))
  for(const id of cameras.split(',')){
   if(id==='chase'){
    await page.evaluate(()=>window.__game.show('drive'))
   }else{
    assert.ok(poses[id])
    await page.evaluate(async row=>{
     const g=window.__game,c=g.player.car,a=c.angle
     const toWorld=(x,y,z)=>[c.position.x+x*Math.cos(a)+z*Math.sin(a),c.position.y+y,c.position.z+z*Math.cos(a)-x*Math.sin(a)]
     await g.pose([...toWorld(...row),...toWorld(...row.slice(3)),row[6]])
     await g.reviewReady()
    },poses[id])
   }
   await snap(mode+'-'+id,350)
  }
 }
},{query:'shots=1'})
