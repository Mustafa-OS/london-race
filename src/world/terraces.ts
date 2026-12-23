import type {Point} from './tiles'
import toes from './memorial.json'
import type {Sample} from './pavement'

export function inside(x:number,z:number,p:Point[]){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[u,v]=p[j]
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)hit=!hit
 }
 return hit
}

// Top faces of the bespoke Blender meshes. The OSM ground below these
// courtyards is still needed on the outside of the walls and steps.
const inner:Point[]=[[3012,-866],[3028,-921],[3047,-974],[3088,-977],[3128,-982],[3159,-976],[3188,-965],
 [3188,-924],[3189,-883],[3190,-828],[3137,-820],[3075,-842],[3065,-850]]
const beds=[[-48,-8,37,57],[42,11,21,96],[1,-37,66,11],[1,40,60,12]]
const flat=(y:number,finish=13):Sample=>({y,finish,slopeX:0,slopeZ:0})
export function terrace(x:number,z:number):Sample|undefined{
 if(x>=3012&&x<=3190&&z>=-982&&z<=-820&&inside(x,z,inner)){
  for(const [a,b,w,d] of beds){
   const edge=Math.min(w*.5-Math.abs(x-3113-a),d*.5-Math.abs(z+895-b))
   if(edge>=0)return edge>=.35?flat(9.26,16):flat(9.14)
  }
  return flat(8.92)
 }
 if(x<-1316&&x>-1370&&z<-63&&z>-116){
  const u=x+1342.92,v=z+89.15,r=Math.hypot(u,v)
  if(r<=9.57)return flat(8.354+.105*Math.min(3,Math.floor((9.57-r)/.379)))
  if(r<=15.813)return flat(8.243)
  if(r<=16.123)return flat(8.153)
  const along=Math.sin(.962)*u-Math.cos(.962)*v
  const lateral=Math.cos(.962)*u+Math.sin(.962)*v
  const across=Math.abs(lateral)
  if(r<=17.68&&across<r*Math.sin(.412))return flat(8.082)
  if(r<=26.11&&across<r*Math.sin(.409)){
   // Match the 22 bays on each curved tread, including the crossfall at the foot.
   const row=toes[along>0?0:1]
   const index=(Math.atan(lateral/along)/.409+1)*11
   const bay=Math.abs(index-Math.round(index))<1e-10?Math.round(index):index
   const k=Math.min(21,Math.floor(bay)),h=row[k]+(row[k+1]-row[k])*(bay-k)
   const i=Math.min(15,Math.floor((26.11-r)/.534))
   return flat(h+(8.082-h)*i/16)
  }
 }
}
