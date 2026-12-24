import {mirrors} from './materials'
export type Quality='low'|'normal'|'high'|'ultra'
export const qualities:Quality[]=['low','normal','high','ultra']
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
export const prefs={quality:'ultra' as Quality,qualityChosen:false,camera:!reduce,spray:true,sound:true}
try{
 const saved=JSON.parse(localStorage.getItem('lr.settings')||'{}')
 Object.assign(prefs,saved)
 // Earlier builds saved Normal automatically, even without a settings change.
 if(!qualities.includes(prefs.quality)||prefs.quality==='normal'&&!saved.qualityChosen)prefs.quality='ultra'
}catch{}
export function applyQuality(q:Quality){
 prefs.quality=q
 for(const m of mirrors)m.reflector.resolutionScale=({low:.27,normal:.54,high:.72,ultra:1})[q]
 localStorage.setItem('lr.settings',JSON.stringify(prefs))
}
