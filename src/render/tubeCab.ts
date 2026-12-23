import {alloy,both,card,chrome,graphite,navy,profile,red,rubber,white,type Kit} from './tubeKit'
import type {Aperture,Surface} from './tubeMesh'
import type {CrowdMember} from './crowd'

export const driver:CrowdMember={x:.744,y:.158,z:-38-8.818,yaw:Math.PI,style:99,
 phase:.7,pace:0,scale:.96,pose:'seated'}

// Paired running axles, brake discs and suspension cradles are visible
// through the gap on the other side of the island platform.
export function bogies(k:Kit){
 const {body,steel}=k
 const axle=-.614
 for(const s of both){
  const z=s*6.529
  body.box(0x252733,0,-.344,z,1.77,.312,3.026,.32,.77)
  for(const d of both){
   const at=z+d*.894
   steel.rod(0x38383a,.087,[-.91,axle,at],[.91,axle,at],8)
   for(const t of both){
    steel.rod(0x545159,.296,[t*.643,axle,at],[t*.788,axle,at],16,true)
    steel.rod(0x383a3e,.212,[t*.788,axle,at],[t*.811,axle,at],12,true)
    steel.rod(alloy,.093,[t*.811,axle,at],[t*.896,axle,at],10,true)
    body.box(0x3e3e44,t*.907,axle+.053,at,.131,.212,.29,.54,.87)
    steel.rod(0x3f3b36,.106,[t*.907,axle,at],[t*1.005,axle,at],10,true)
    for(const dy of [-.388,-.452,-.516]){
     steel.rod(graphite,.128,[t*.94,dy,at+d*.33],[t*.94,dy+.041,at+d*.33],8,true)
    }
   }
  }
  for(const t of both)body.box(rubber,t*.957,-.398,z,.14,.235,1.461,.4,.87)
 }
 for(let i=-2;i<=2;i++){
  const z=i*1.77
  body.box(0x434249,0,-.435,z,1.999,.368,1.68,.39,.66)
  for(const s of both){
   body.box(0x252932,s*1.005,-.426,z,.021,.294,1.585)
   for(let j=0;j<5;j++)steel.box(graphite,s*1.024,-.525+j*.052,z,.027,.026,1.441)
  }
 }
}
function windscreen(k:Kit,d:number,x:number,y:number,w:number,h:number){
 const {body,steel,windshield,old}=k,r=old?.075:.048
 const map:Surface=(x,y,z)=>[x,y,d*z]
 const frame:Aperture=[x,y,w,h,r]
 const inner:Aperture=[x,y,w-.027,h-.028,r-.014]
 const seal:Aperture=[x,y,w-.061,h-.063,r-.031]
 body.ring(old?red:rubber,map,[x,1.148,x?.704:.786,1.31,0],frame,9.417,9.426,1,.86)
 body.ring(rubber,map,frame,inner,9.426,9.447,.54,.91)
 steel.ring(old?alloy:graphite,map,inner,seal,9.447,9.438,1,.38)
 body.ring(rubber,map,seal,seal,9.438,9.403,.67,.44)
 windshield.grid(6,5,white,(u,v)=>map(x+(w-.055)*(u-.5),y+(h-.05)*(v-.5),
  9.424-.024*(u-.5)**2-.031*(v-.5)**2),undefined,(u,v)=>.53+.41*v+.086*Math.sin(7*u))
 // A diagonal pantograph arm and rubber blade sit clear of the seal.
 if(x){
  const s=Math.sign(x)
  const anchor=x+s*w*.248,a=x-s*w*.186
  steel.rod(graphite,.024,[anchor,y-h*.489,d*9.439],[anchor,y-h*.489,d*9.467],10,true)
  for(const dx of [-.014,.014]){
   body.rod(rubber,.006,[anchor+dx,y-h*.49,d*9.465],[a+dx,y-.046,d*9.458],6,true)
  }
  body.rod(rubber,.009,[a-s*.082,y-h*.37,d*9.455],[a+s*.082,y+h*.29,d*9.455],6,true)
 }
}

function controls(k:Kit,d:number){
 const {body,steel,grip,bulb}=k
 for(const s of both){
  const x=s*.744
  body.box(rubber,x,1.039,d*8.542,.625,1.924,.025,.47,.77)
  steel.box(alloy,x,1.714,d*8.566,.519,.079,.044)
  body.box(0x12243b,x,.416,d*8.81,.39,.278,.354)
  body.box(0x19263b,x,.569,d*8.81,.399,.078,.417)
  body.box(0x20324e,x,1.001,d*8.607,.402,.876,.066,.42,.71)
  body.box(rubber,x,1.396,d*8.627,.244,.163,.108,.75,.92)
  body.box(graphite,x,.096,d*8.993,.649,.127,.829,.33,.61)
  // The desk sits above the driver's shins, with a thick collision
  // beam below, a folded sheet-metal lip and two banks of instruments.
  body.box(rubber,x,.945,d*9.275,.62,.111,.283)
  body.box(graphite,x,.883,d*9.396,.638,.148,.034,.41,.73)
  body.box(0x3f4a50,x,1.028,d*9.301,.462,.116,.128)
  steel.box(0x757b7c,x,1.094,d*9.305,.493,.017,.139)
  for(let i=0;i<4;i++){
   const a=x-.14+i*.093
   steel.rod(alloy,.032,[a,1.032,d*9.219],[a,1.032,d*9.238],10,true)
   bulb.rod(i===1?0x93c8bf:0x515c66,.024,[a,1.032,d*9.218],[a,1.032,d*9.219],10,true)
  }
  steel.rod(alloy,.012,[x+s*.185,.964,d*9.165],[x+s*.175,1.091,d*9.113],8)
  grip.rod(rubber,.024,[x+s*.188,1.086,d*9.111],[x+s*.125,1.086,d*9.111],12,true)
  body.box(graphite,s*.398,1.068,d*9.236,.027,1.781,.342)
  body.box(graphite,x,1.816,d*8.949,.601,.05,.771)
 }
}
function lamps(k:Kit,d:number,s:number){
 const {body,steel,bulb,old,shield}=k
 const glass=d<0?0xfff0d0:0x511523
 const x=s*.829,y=.268
 const map:Surface=(x,y,z)=>[x,y,d*z]
 const n=old?1:2,span=old?.319:.498
 body.ring(0x24252c,map,[x,y,span,.255,.091],[x,y,.004,.004,0],9.421,9.431,1,.42,6)
 for(let i=0;i<n;i++){
  const a=x+s*(i-(n-1)*.5)*.202
  const r=old?.108:i?.084:.068
  steel.rod(chrome,r,[a,y,d*9.422],[a,y,d*9.463],24,true)
  body.rod(graphite,r*.91,[a,y,d*9.462],[a,y,d*9.467],24,true)
  const col=!old&&!i?d===1?0xff3034:0x893e38:glass
  bulb.rod(col,r*.76,[a,y,d*9.467],[a,y,d*9.476],20,true)
  shield.rod(white,r*.85,[a,y,d*9.473],[a,y,d*9.481],22,true)
 }
 if(old){
  steel.rod(alloy,.049,[x-s*.171,.414,d*9.418],[x-s*.171,.414,d*9.442],16,true)
  bulb.rod(d>0?0xff3034:0x531a21,.037,[x-s*.171,.414,d*9.442],[x-s*.171,.414,d*9.454],16,true)
 }
}
export function cab(k:Kit,d:number){
 const {body,steel,old,front,ink,art}=k
 // The face rolls away at the corners of the pointed arch.
 const contour:[number,number][]=[[1.26,-.224],[1.26,0],[1.26,.195],[1.26,.493],[1.26,.721],
  [1.26,1.29],[1.26,1.56],[1.241,1.682],[1.186,1.803],[1.122,1.948],[1.079,2.007],
  [.978,2.087],[.874,2.143],[.772,2.202],[.662,2.252],[.53,2.297],[.381,2.334],[.207,2.36],[0,2.369]]
 controls(k,d)
 for(const s of both){
  const steps=[[0,9.417],[.383,9.408],[.707,9.389],[.924,9.36],[1,9.327]]
  for(const [a,b,cut] of [[0,3,0],[3,8,1.097],[8,contour.length-1,0]]){
   // Leave a continuous reveal across the three windscreen openings.
   body.grid(steps.length,b-a,red,(_,v,i,j)=>{
    const [x,y]=contour[j+a],radius=Math.min(x,.087)
    return i?[s*(x+(steps[i-1][0]-1)*radius),y,d*steps[i-1][1]]:[s*cut,y,d*9.417]
   })
  }
  // An inset driver's side light separates the red cab from the
  // aluminium saloon. Align the aperture with the underlying glass.
  const side:Surface=(z,y,x)=>[s*x,y,d*z]
  const aperture:Aperture=[8.565,1.15,old?1.011:1.032,old?.549:.536,.067]
  body.ring(red,side,[8.6495,.764,1.355,1.592,0],aperture,1.26,1.26,.8,1)
  profile(body,red,s,d*8.6495,1.355,contour.slice(6))
  profile(body,rubber,s,d*7.972,.012,[[1.262,0],...contour.slice(6).map(([x,y]):[number,number]=>[x+.002,y])])
  body.box(0x671727,s*1.262,.763,d*8.502,.007,1.571,.041)
  card(ink,art.number,[s*1.261,.612,d*8.733],[0,0,-s*.245],[0,.074,0])
  steel.rod(chrome,.012,[s*.415,.113,d*9.443],[s*.415,1.376,d*9.443],10,true)
  for(const y of [.134,.69,1.343])steel.rod(alloy,.022,[s*.415,y,d*9.417],[s*.415,y,d*9.45],10,true)
  body.box(rubber,s*.386,.841,d*9.424,.012,1.868,.014)
 }
 body.box(red,0,.229,d*9.431,.746,.667,.003)
 windscreen(k,d,0,1.134,.617,1.033)
 for(const s of both){
  windscreen(k,d,s*.745,1.14,old?.605:.647,old?1.045:1.143)
  lamps(k,d,s)
  steel.rod(alloy,.019,[s*.326,.263,d*9.452],[s*.326,.831,d*9.452],10,true)
  for(const y of [.263,.831])steel.rod(alloy,.014,[s*.326,y,d*9.427],[s*.326,y,d*9.452],8,true)
 }
 const w=old?.938:1.288
 body.box(rubber,0,1.873,d*9.428,w,.203,.023)
 card(front,[0,0,1,1],[0,1.872,d*9.442],[d*(w-.052),0,0],[0,.154,0],1.18)
 card(ink,art.number,[0,.476,d*9.434],[d*.199,0,0],[0,.06,0],.79)
 for(let j=0;j<7;j++)body.box(j%2?navy:rubber,0,.121+j*.026,d*9.435,.492,.019,.005)
 body.box(rubber,0,-.176,d*9.413,2.18,.138,.065,.5,.86)
 body.box(graphite,0,-.33,d*9.273,.543,.249,.242)
 steel.box(alloy,0,-.353,d*9.42,.318,.225,.149)
 body.box(rubber,0,-.357,d*9.496,.265,.174,.005)
}
