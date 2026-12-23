import {mirrors} from './materials'
export type Quality='low'|'normal'|'high'|'ultra'
export const qualities:Quality[]=['low','normal','high','ultra']
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
export const prefs={quality:'normal' as Quality,blur:!reduce,camera:!reduce,spray:true,sound:true}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('lr.settings')||'{}'))}catch{}
export function applyQuality(q:Quality){
 prefs.quality=q
 for(const m of mirrors)m.reflector.resolutionScale=({low:.27,normal:.54,high:.72,ultra:1})[q]
 localStorage.setItem('lr.settings',JSON.stringify(prefs))
}
