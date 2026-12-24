import {lightMaps} from './contact'
let bake:ReturnType<typeof lightMaps>
self.onmessage=({data:{places,x,z,tiles,fallen}})=>{
 if(places){bake=lightMaps(places);return}
 const {pixels,bytes}=bake(x,z,tiles,fallen)
 self.postMessage({x,z,pixels,bytes},{transfer:[pixels.buffer,bytes.buffer]})
}
