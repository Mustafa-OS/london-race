// Keep invented names distinct within pedestrian sightlines. Matching window
// displays follow each trade, even if the same name occurs in another district.
const retail=[2,0,1,0,3,4,3,6,2,1,6,8,4,0,1,4,3,6,8,0,5,8,2,7,5,7,6,1,8,4,5,3]
const food=[9,10,11,9,10,11,10,10,11,9,10,9,9,11,10,11]
const bar=[12,13,14,12,13,14,12,13]
const letter=(scene:number)=>scene<4||scene===6?0:scene===4?1:scene===5||scene===7?2:scene<9?3:scene===10?4:scene<12?5:6
// The bakes include different colourways of the same stock layout.
// Count those as neighbours too, particularly on both sides of a street.
const fixture=[0,1,1,0,4,5,0,5,8,9,10,11,12,13,14]

export function highStreet(){
 const windows:{x:number,z:number}[][]=Array.from({length:16},()=>[])
 const branches:{x:number,z:number}[][]=Array.from({length:56},()=>[])
 return (x:number,z:number,trade:number,seed:number)=>{
  const [start,list]=trade===2?[48,bar] as const:trade===3?[32,food] as const:[0,retail] as const
  let best=-1,name=start as number
  for(let i=0;i<list.length;i++){
   const at=start+(seed+i*11)%list.length
   let nearest=83*83
   for(const p of branches[at])nearest=Math.min(nearest,(p.x-x)**2+(p.z-z)**2)
   const radius=trade===1?26:21
   let repeat=radius*radius
   for(const p of windows[fixture[list[at-start]]])repeat=Math.min(repeat,(p.x-x)**2+(p.z-z)**2)
   const score=nearest+8*repeat
   if(score>best){best=score;name=at}
   if(nearest===83*83&&repeat===radius*radius)break
  }
  branches[name].push({x,z})
  const scene=list[name-start]
  windows[fixture[scene]].push({x,z})
  return {name,scene,etching:211+letter(scene)}
 }
}
