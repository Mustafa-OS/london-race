export function fixed(step:()=>void){
 let left=0
 return (dt:number)=>{
  left=Math.min(5,left+dt*60)
  while(left>=1){step();left--}
 }
}
