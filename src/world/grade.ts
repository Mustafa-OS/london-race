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
   const line=upperLane(s)
   return y+weight*(line-y)
  }
 }
 return y
}


// The two surfaces diverge at Hyde Park Corner. Keep the collision,
// rendered parapet and the upper lane on the same local coordinates.
export const retaining={x:-1979.7,z:-249.9,c:.7914,s:.6113,u:3.49,lo:-4,hi:59}
export const upperLane=(s:number)=>16.34-.0285*s+.014*Math.max(0,s-33)
export function wallBlocks(put:(a:number,b:number,u:number,w:number,low:number,high:number,colour:number)=>void){
 const {u,lo,hi}=retaining
 for(let a=lo;a<hi;a+=3){
  put(a,a+2.996,u,.47,-7,.42,0x756051)
  put(a,a+2.996,u,.51,.42,.513,0xa6977b)
  put(a,a+2.996,u,.49,.02,.151,0x807465)
  for(const h of [.587,1.237,1.366])put(a,a+3,u,.076,h,h+.062,0x133630)
  for(let i=0;i<16;i++){
   const s=a+i*.1875
   put(s,s+(i?.029:.083),u,i?.034:.108,.496,i?1.25:1.48,0x133630)
  }
  put(a-.038,a+.122,u,.155,1.48,1.533,0x847562)
  put(a+.173,a+.43,u-.242,.02,.268,.342,0xdbba65)
 }
}

// At the north abutment the original roadside fence and the new deck
// parapet overlap. Keep the lower quay fencing independent and seat each
// surviving bay by its two ends so neighbouring tops meet on a slope.
type Fixture=[string,number,number,number,number,number,number?]
export function northRail(props:Fixture[]){
 return props.flatMap<Fixture>(p=>{
  const [kind,x,y,z,a,length,rise=0]=p
  if(kind!=='railing'||x<3235||x>3256||z< -878||z> -804||y<8.55)return [p]
  const s=-.36356*(x-3173.07)+.93156*(z+615.04)+232
  const u=.93156*(x-3173.07)+.36356*(z+615.04)+12.72-s*.18435
  if(Math.abs(u)>8.6||s< -34)return [p]
  if(s>0)return []
  function end(sign:number){
   const t=s-(.36356*Math.cos(a)+.93156*Math.sin(a))*length*.5*sign
   const h=y+rise*.5*sign
   return h+feather(-35,-8,t)*(10.31+.01792*t-h)
  }
  const l=end(-1),r=end(1)
  return [[kind,x,(l+r)*.5,z,a,length,r-l]]
 })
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
