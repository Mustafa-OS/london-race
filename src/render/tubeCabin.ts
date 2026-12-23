import {benches,both,card,chrome,alloy,graphite,navy,profile,rubber,thresholds,white,type Kit} from './tubeKit'
import {passengers} from './tubeSeats'

export function floor(k:Kit,light:boolean){
 const {lino,body,steel,old}=k
 if(light){
  body.box(old?0x939496:0x535761,0,-.027,0,2.62,.054,18.71)
  return
 }
 const feet=passengers(old).map(p=>({x:p.x+Math.sin(p.yaw)*.46*p.scale,z:p.z}))
 const bays=[-9.08,-6.81,-5.19,-2.81,-1.19,1.19,2.81,5.19,6.81,9.08]
 for(let i=0;i<bays.length-1;i++){
  const lo=bays[i],hi=bays[i+1],vestibule=i%2===1
  // Light from each of the two diffusers reaches the clear aisle.
  // Under the seats it falls off rapidly toward the recessed plinth.
  const tint=vestibule?old?0x555a63:0xb5b2ab:old?0xb3b3b4:0x616169
  const count=vestibule?32:40
  lino.grid(52,count,tint,(u,v)=>[(u-.5)*2.62,0,lo+v*(hi-lo)],
   [0,lo/.42,2.62/.42,hi/.42],(u,v)=>{
    const x=Math.abs(u-.5)*2.62,z=lo+(hi-lo)*v
    const seam=Math.abs(Math.abs(z)%4-2)
    const strip=(.84+.36*Math.exp(-((x-.44)**2)*23))*(.95+.08*Math.cos(z*Math.PI*2))
    const shadow=(seam>.83?.77:1.236)-x
    const wall=.22+.78/(1+Math.exp(-17*shadow))
    const leg=Math.exp(-43*((x-.598)**2+(seam-.843)**2))
    let contact=1
    for(const p of feet){
     if(Math.abs(p.z-z)>.54)continue
     const dx=p.x-(u-.5)*2.62
     contact*=1-.59*Math.exp(-22*(dx*dx+(p.z-z)**2))
    }
    return .78*strip*contact*wall*(1-leg*.78)*(1-.77*Math.exp(-14*(9.08-Math.abs(z))))
   })
 }
 for(const s of both){
  for(const dx of [.457,.505]){
   body.box(rubber,s*dx,.0004,0,.009,.0007,18.04)
   steel.box(chrome,s*dx,.0011,0,.0035,.0009,18.04)
  }
  for(const z of thresholds){
   for(const d of both)steel.box(old?graphite:alloy,0,.0004,z+d*.81,2.34,.0007,.006)
   steel.box(graphite,s*1.211,-.002,z,.218,.007,1.46)
   for(let i=0;i<13;i++)steel.box(i%4===0?chrome:alloy,s*(1.116+i*.016),.002,z,.009,.003,1.453)
   steel.box(chrome,s*1.101,.001,z,.021,.002,1.442)
  }
 }
 for(const z of [-7.97,-4,0,4,7.97]){
  for(const d of both)steel.box(graphite,0,.00046,z+d*.47,.917,.00087,.004)
  for(const d of both)for(const s of both){
   const x=s*.384,a=z+d*.406
   steel.rod(graphite,.022,[x,.001,a],[x,.0015,a],12,true)
   steel.rod(chrome,.017,[x,.0015,a],[x,.0022,a],12,true)
   body.box(rubber,x,.0024,a,.016,.0004,.003)
  }
 }
}

// Continuous cove over the windows. The two families use different
// profiles and reverse the order of the printed route and the adverts.
export function cove(k:Kit,s:number,z:number,length:number,slot:number,light:boolean){
 const {ink,art,steel,body,old,lining,trim}=k
 const high=old?1.667:1.819
 const x=old?1.087:.958
 profile(body,lining,s,z,length,[[1.158,1.5,.86],[1.146,1.549,1],[x,high,.91],[.887,1.948,.8]])
 profile(body,trim,s,z,length,[[1.158,1.465,.49],[1.139,1.469,.76],[1.13,1.48],[1.13,1.513],[1.14,1.524],[1.15,1.525,.49]])
 if(light)return
 const width=Math.min(1.97,length-.41),rem=(length-width)*.5
 if(old){
  card(ink,art.route,[s*1.106,1.604,z],[0,0,s*1.915],[-s*.065,.131,0],.86)
  profile(steel,chrome,s,z,length,[[1.103,1.661],[1.081,1.676],[1.069,1.68]])
  for(const d of both){
   const a=z+d*.515
   const p=(slot*3+(d>0?1:0)+(s>0?2:0))%4
   card(ink,art.ads[p],[s*.975,1.803,a],[0,0,s*1.015],[-s*.18,.247,0],.84)
   const x=s*1.101,at=z+d*1.077
   body.box(lining,x,1.592,at,.047,.086,.127,.76,.91)
   steel.rod(graphite,.018,[s*1.068,1.59,at],[s*1.088,1.59,at],12,true)
   k.grip.rod(0xc42b31,.014,[s*1.065,1.59,at],[s*1.069,1.59,at],12,true)
  }
  for(const dx of [-1.032,0,1.032])steel.rod(alloy,.008,[s*1.067,1.68,z+dx],[s*.88,1.93,z+dx],8)
  profile(steel,alloy,s,z,length,[[.899,1.915,.73],[.881,1.929],[.879,1.945,.9]])
  // Narrow air outlet and inset equipment lids above the curved boards.
  for(let j=0;j<4;j++){
   const x=.839-j*.018,y=1.973+j*.009
   profile(body,graphite,s,z,length-.128,[[x,y],[x-.009,y+.004]])
  }
  for(const d of both)steel.rod(0xb8b0a3,.006,[s*.759,2.006,z+d*1.087],[s*.551,2.12,z+d*1.087],6)
  for(const d of both)steel.rod(graphite,.008,[s*.656,2.051,z+d*.983],[s*.666,2.07,z+d*.983],8,true)
 }else{
  // Small advert frames sit inside an extruded perimeter.
  const w=(width-.025)*.5
  for(const d of both){
   const a=z+d*(w+.015)*.5
   card(ink,art.ads[(slot*2+(d===1?1:0)+(s===1?1:0))%4],[s*1.045,1.674,a],
    [0,0,s*w],[-s*.176,.249,0],.83)
  }
  for(const dx of [-(width+.01)*.5,0,(width+.01)*.5])
   steel.rod(trim,.009,[s*1.139,1.535,z+dx],[s*.945,1.812,z+dx],8)
  for(const d of both)steel.rod(graphite,.007,[s*1.059,1.674,z+d*(width+rem)*.5],
   [s*1.044,1.674,z+d*(width+rem)*.5],8,true)
  profile(body,trim,s,z,length,[[.972,1.794,.67],[.942,1.815],[.936,1.833]])
  // Raised horizontal louvres with deep black recesses between them.
  profile(body,0x26272b,s,z,length-.07,[[.934,1.831],[.881,1.937]])
  for(let i=0;i<6;i++){
   const x=.925-.0091*i,y=1.833+.0186*i
   profile(steel,lining,s,z,length-.082,[[x+.009,y+.009,.57],[x-.009,y],[x-.012,y+.003]])
  }
 }
 if(!old)card(ink,art.route,[s*.724,2.029,z],[0,0,s*width],[-s*.287,.142,0],.78)
}

export function header(k:Kit,s:number,z:number,light:boolean){
 const {body,steel,ink,display,art,lining,old}=k
 // Nothing projects into the 1.94 metre boarding envelope.
 profile(body,lining,s,z,1.438,[[1.117,1.967,.7],[1.062,1.95,.64],[.921,1.946,.76],[.861,1.951,1],[.606,2.084]])
 if(light)return
 profile(steel,graphite,s,z,1.437,[[1.083,1.943],[1.033,1.943],[1.032,1.962]])
 const span=old?1.178:1.103
 profile(body,lining,s,z,span,[[.928,1.948,.53],[.869,1.944,.94],[.837,1.95],[.622,2.055],[.605,2.078,.67],[.688,2.098,.39]])
 card(body,[0,0,1,1],[s*.754,1.982,z],[0,0,s*(span-.07)],[-s*.15,.073,0],.034)
 card(display,[0,0,1,1],[s*.751,1.977,z],[0,0,s*(span-.116)],[-s*.115,.057,0],1.28)
 card(ink,art.gap,[s*1.002,1.944,z],[0,0,s*.572],[-s*.078,.001,0],.88)
}

function clasp(k:Kit,s:number,z:number,stem:boolean){
 const {body,steel,lining,old}=k
 const c=old?alloy:lining
 const x=s*.575
 // Cast sockets capture the tube from above with a separate ferrule
 // below on each upright. Open triangular centres remain visible.
 body.rod(c,.031,[x,1.988,z-.027],[x,1.988,z+.027],14,true)
 steel.rod(chrome,.022,[x,1.988,z-.032],[x,1.988,z+.032],14)
 body.pipe(c,.011,[[s*.567,1.99,z],[s*.534,2.012,z],
  [s*.527,2.055,z],[s*.531,2.134,z]],[0,0,1])
 body.pipe(c,.011,[[s*.586,1.99,z],[s*.62,2.02,z],[s*.63,2.056,z],[s*.627,2.092,z]],[0,0,1])
 if(stem)body.rod(c,.024,[x,1.946,z],[x,1.976,z],12,true)
}
export function ceiling(k:Kit,light:boolean){
 const {old,body,steel,grip,bulb,ink,art,lining,rail}=k
 const length=18.16
 body.box(lining,0,2.237,0,.599,.068,length,.94,.78)
 for(const s of both){
  profile(body,lining,s,0,length,[[.275,2.203,.72],[.29,2.191],[.527,2.142],[.56,2.129],[.876,1.964,.87],[.914,1.944,.66]])
  // Moulded diffuser with a hotter core and darker chrome clips.
  profile(bulb,old?0xf2f9ff:0xfff8e6,s,0,length,[[.302,2.186,.6],[.307,2.174,1],[.325,2.162,1.31],
   [.399,2.143,1.46],[.478,2.131,1.33],[.503,2.13,.94],[.515,2.139,.66]])
  if(light)continue
  profile(steel,alloy,s,0,length,[[.286,2.193,.45],[.287,2.174],[.298,2.169],[.309,2.18,.63]])
  profile(steel,alloy,s,0,length,[[.497,2.135,.8],[.51,2.12,1],[.536,2.125,.83],[.537,2.141,.58]])
  steel.box(graphite,s*.239,2.201,0,.007,.006,length)
  steel.box(chrome,s*.25,2.198,0,.012,.011,length)
  grip.rod(rail,.018,[s*.575,1.988,-9.033],[s*.575,1.988,9.033],14)
  for(const z of benches){
   const end=Math.abs(z)>6
   for(const d of both){
    const a=z+d*(end?.932:1.157)
    if(Math.abs(a)<8.8)clasp(k,s,a,true)
   }
   clasp(k,s,z,false)
  }
 }
 if(light)return
 const step=old?1.125:1
 for(let i=-Math.floor(9/step);i<=Math.floor(9/step);i++){
  const z=i*step
  for(const s of both){
   profile(steel,old?graphite:alloy,s,z,old?.039:.021,
    [[.288,2.168,.7],[.3,2.153,1],[.408,2.129,1],[.5,2.117],[.522,2.117,.66]])
   profile(body,graphite,s,z,.003,[[.266,2.2],[.289,2.185],[.51,2.135],[.555,2.124]])
  }
  if(i%2===0)body.box(graphite,0,2.201,z,.49,.003,.004)
  if(Math.abs(z)>8.79)continue
  if(old){
   const a=z+.366
   body.box(navy,0,2.196,a,.341,.014,.284)
   card(ink,art.vent,[0,2.188,a],[.328,0,0],[0,0,.266],.74)
   for(const s of both)steel.box(chrome,s*.086,2.186,a,.007,.009,.244)
  }else{
   steel.rod(alloy,.091,[0,2.194,z+.312],[0,2.206,z+.312],24,true)
   const [u,v,u2,v2]=art.speaker
   ink.grid(24,1,white,(a,b)=>[.085*b*Math.cos(a*2*Math.PI),2.193,z+.312+.085*b*Math.sin(a*2*Math.PI)],undefined,()=>.71,
    (i,j)=>[(u+u2)*.5+(u2-u)*.496*j*Math.cos(i*Math.PI/12),(v+v2)*.5+(v2-v)*.496*j*Math.sin(i*Math.PI/12)])
   if(i%2===0){
    steel.rod(alloy,.018,[0,2.025,z],[0,2.195,z],12,true)
    steel.rod(chrome,.033,[0,2.175,z],[0,2.204,z],14,true)
    steel.rod(chrome,.023,[0,2.034,z-.034],[0,2.034,z+.034],12,true)
   }
  }
 }
 if(!old)steel.rod(chrome,.016,[0,2.034,-9.033],[0,2.034,9.033],14)
}
