export const lines=[
 {name:'Jubilee',color:'#bdc4cc',stops:['Green Park','Westminster','Waterloo','Southwark','London Bridge']},
 {name:'Piccadilly',color:'#627ffc',stops:['Hyde Park Corner','Green Park','Piccadilly Circus']}
]
export function itineraries(stop:string){
 return lines.flatMap(line=>{
  const i=line.stops.indexOf(stop)
  if(i<0)return []
  return [line.stops.slice(0,i).reverse(),line.stops.slice(i+1)].filter(a=>a.length).map(stops=>({...line,stops}))
 })
}
export function departIn(seconds:number){return (30-seconds%30)%30}
export function minutesToSeconds(metres:number){return Math.max(8,Math.min(25,metres/60))}
