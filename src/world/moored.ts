import hulls from './moored.json'

// All stations are relative to the centre line from the outline survey.
// They also define the waterline in the Blender build, including the taper
// either side of the paddle boxes and the narrow stem of the cruiser.
export function shipClearance(x:number,z:number){
 let nearest=Infinity
 for(const h of hulls){
  const a=x-h.x,b=z-h.z
  if(Math.abs(a)>h.length*.5+56||Math.abs(b)>h.length*.5+56)continue
  const u=a*h.dx+b*h.dz,v=-a*h.dz+b*h.dx
  if(Math.abs(v)>h.width+48)continue
  let inside=false
  const deck=h.stations
  for(let i=1;i<deck.length;i++){
   const s=deck[i-1],t=deck[i],du=t[0]-s[0]
   const f=(u-s[0])/du
   if(f>=0&&f<=1&&v>=s[1]+f*(t[1]-s[1])&&v<=s[2]+f*(t[2]-s[2]))inside=true
   for(let k=1;k<3;k++){
    const dv=t[k]-s[k],dx=u-s[0],dz=v-s[k]
    const q=Math.max(0,Math.min(1,(du*dx+dv*dz)/(du*du+dv*dv)))
    nearest=Math.min(nearest,(dx-du*q)**2+(dz-dv*q)**2)
   }
  }
  if(inside)return 0
  for(const end of [deck[0],deck[deck.length-1]]){
   nearest=Math.min(nearest,(u-end[0])**2+Math.max(0,end[1]-v,v-end[2])**2)
  }
 }
 return Math.sqrt(nearest)
}
