// Use checkpoint crossings instead of elapsed distance. The same tarmac
// can be crossed twice on a circuit and recovery can move the car back.
export function sectors(count:number,laps:number,reference?:unknown){
 const perLap=count/laps
 const marks=Array.from({length:laps*3},(_,i)=>
  Math.floor(i/3)*perLap+Math.round((1+i%3)*perLap/3))
 const stamps:number[]=[]
 const previous=Array.isArray(reference)&&reference.length===marks.length&&
   reference.every((t,i)=>Number.isFinite(t)&&t>0&&(!i||t>reference[i-1]))?reference as number[]:undefined
 function cross(gate:number,time:number){
  if(gate!==marks[stamps.length])return
  const index=stamps.length
  const duration=time-(stamps[index-1]??0)
  const prior=previous?previous[index]-(previous[index-1]??0):undefined
  stamps.push(time)
  return {duration,index,delta:prior===undefined?undefined:(Math.round(duration*100)-Math.round(prior*100))/100}
 }
 function rewind(passed:number){
  while(stamps.length&&marks[stamps.length-1]>passed)stamps.pop()
 }
 return {cross,stamps,rewind,parts:()=>stamps.map((t,i)=>t-(stamps[i-1]??0))}
}
export function deltaLabel(delta:number){
 const value=Math.round(Math.abs(delta)*100)/100
 return value===0?'Even':(delta<0?'−':'+')+value.toFixed(2)+' s'
}
