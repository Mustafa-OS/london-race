import specs from './chassis.json'
import {CAR_TUNING} from '../move/car'

export const garage=specs
export type Design=typeof specs[number]
export function commission(d:Design,wet=0){
 const {accel,turn,brake,slide,response}=d
 const ev=d.exhaust==='none'
 const grip=1-wet*(ev?.053:.101)
 return {...CAR_TUNING,accel:accel*(ev?1:grip),turn:turn*grip,brake:brake*grip,slide:slide*(1+.22*wet),
  response,coast:ev?3.14:d.category==='Grand tourer'?1.35:1.67,bounce:.211}
}
export const finishOptions=['f7f5ef','191b25','df182d','ff7600','ffcd22','00735c','1d57bb','54c4ce','92276a']
export function buildSpec(d:Design){
 const {w,l,axle,r}=d
 const reg='LR'+(16+garage.indexOf(d))+' '+d.id.slice(0,3).toUpperCase()
 return {w,l,axle,r,rear:.338,front:.257,light:d.belt-.11,reg}
}
