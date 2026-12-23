import {wrap} from './race'
import type {Mode} from '../move/options'
export type Sample=[number,number,number,number,number,Mode|'foot']
export function replay(track:Sample[],at:number){
 const last=track.at(-1)!
 if(at>=last[0])return {sample:last,done:true}
 let l=0,r=track.length-1
 while(r-l>1){
  const mid=(l+r)>>1
  if(at>=track[mid][0])l=mid
  else r=mid
 }
 const a=track[l],b=track[r]
 const k=a[5]===b[5]?Math.max(0,(at-a[0])/(b[0]-a[0]||1)):0
 const blend=(i:1|2|3)=>a[i]+k*(b[i]-a[i])
 const sample:Sample=[at,blend(1),blend(2),blend(3),a[4]+k*wrap(b[4]-a[4]),a[5]]
 return {sample,done:false}
}
