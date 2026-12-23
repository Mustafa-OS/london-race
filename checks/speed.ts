export function summarise(ms:number[]){
 const rate=(a:number[])=>1000*a.length/a.reduce((x,y)=>x+y,0)
 return {fps:rate(ms),low1:rate([...ms].sort((a,b)=>b-a).slice(0,Math.ceil(ms.length/100)))}
}
