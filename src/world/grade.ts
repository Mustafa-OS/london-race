// Replace depressions in the terrain model where an underpass, quay or
// embankment cuts beneath a running lane. All dimensions are world metres.
function feather(lo:number,hi:number,v:number){
 const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)))
 return t*t*(3-2*t)
}
export function grade(x:number,z:number,y:number){
 if(x>455&&x<510&&z> -567&&z< -516&&y>7.2&&y<10){
  // South Bank. Match the final 1:40 of Waterloo Bridge on both lanes.
  const s=(x-482.8)*.50756+(z+542.5)*.86161
  const u=(x-482.8)*.86161-(z+542.5)*.50756
  if(s> -6&&s<11&&Math.abs(u)<10.7){
   const weight=feather(-6,-.25,s)*feather(11,3,s)*feather(10.7,6.58,Math.abs(u))
   return y+weight*(8.879-.025*s-y)
  }
 }else if(x>3224&&x<3271&&z> -861&&z< -812&&y>9&&y<10.9){
  // Tower Bridge Road follows the skewed approach to the north tower.
  const s=-.36356*(x-3173.07)+.93156*(z+615.04)+232
  const u=.93156*(x-3173.07)+.36356*(z+615.04)+12.72-s*.18435
  if(s> -16&&s<10&&Math.abs(u)<8.62){
   const weight=feather(-16,-2,s)*feather(10,1,s)*feather(8.62,5.6,Math.abs(u))
   return y+weight*(10.17+.01792*s-y)
  }
 }else if(x> -2000&&x< -1912&&z> -309&&z< -229&&y>8&&y<17.8){
  // Piccadilly passes the mouth of the Hyde Park Corner underpass on a
  // separate surface. Leave the adjacent, lower carriageway alone.
  const s=(x+1979.7)*.7914-(z+249.9)*.6113
  const u=(x+1979.7)*.6113+(z+249.9)*.7914
  if(s> -7&&s<68&&Math.abs(u)<5.65){
   const weight=feather(-7,1,s)*feather(68,50,s)*feather(5.65,3.43,Math.abs(u))
   const line=16.34-.0285*s+.014*Math.max(0,s-33)
   return y+weight*(line-y)
  }
 }
 return y
}

// Contact triangles share these buffers. Their XZ index is unchanged.
export function regrade(i:number,j:number,positions:Float32Array,colors:Uint8Array){
 if(!(i===-8&&(j===-1||j===-2)||(i===1||i===2)&&j===-3||(i===12||i===13)&&j===-4))return
 for(let k=0,h=3;k<positions.length;k+=3,h+=4){
  const finish=colors[h]
  if(!(finish>=11&&finish<=15||finish>=28&&finish<=31))continue
  const x=i*250+positions[k],z=j*250+positions[k+2],y=positions[k+1]
  const lift=finish===13||finish===14||finish===15?.14:0
  positions[k+1]=grade(x,z,y-lift)+lift
 }
}
