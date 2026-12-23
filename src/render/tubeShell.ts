import {both,benches,card,chrome,alloy,graphite,lightwell,navy,profile,red,rubber,thresholds,type Kit} from './tubeKit'
import {cove,header} from './tubeCabin'
import type {Aperture,Surface} from './tubeMesh'

const shell=0xe5e5de
const spring=1.56
const tuck=(y:number)=>1.24*Math.max(0,y-spring)**2
const bend=[spring,1.609,1.658,1.707,1.756,1.805,1.854,1.903,1.948]
const roof:[number,number][]=[[1.06,1.948],[1.009,2.011],[.939,2.075],[.855,2.137],[.763,2.19],
 [.649,2.242],[.516,2.289],[.379,2.326],[.21,2.355],[0,2.368]]
const bodyEnd=9.327
const arch=(x:number):[number,number][]=>bend.map(y=>[x-tuck(y),y])

function saloon(k:Kit,s:number,slot:number,light:boolean){
 const {body,steel,old,ink,art,lining,grip}=k
 const z=benches[slot],end=Math.abs(z)>6,span=end?2.46:2.56
 const bay=span/2,top=1.514
 const map:Surface=(u,y,x)=>[s*x,y,u]
 for(const d of both){
  const mid=z+d*bay*.5
  const opening:Aperture=[mid,1.15,bay-(old?.209:.187),old?.557:.542,old?.088:.064]
  lightwell(k,[mid,top/2,bay,top,0],opening,map,1.158,1.245,[lining,shell],light)
  if(!light){
   steel.box(chrome,s*1.143,.848,mid,.037,.017,bay-.134,.71,.92)
   body.box(0x898880,s*1.155,1.149,z+d*(bay-.033),.009,.641,.003)
  }
 }
 cove(k,s,z,span,slot,light)
 body.box(shell,s*1.202,1.537,z,.086,.046,span)
 profile(body,shell,s,z,span,arch(1.245))
 profile(body,navy,s,z,span,[[1.25,-.03,.52],[1.25,old?.452:.425],[1.245,old?.46:.433]])
 if(!light){
  body.box(graphite,s*1.159,1.143,z,.008,.651,.006)
  steel.box(chrome,s*1.143,1.141,z,.028,.635,.026,.74,1)
  body.box(alloy,s*1.248,.963,z,.009,1.032,.004)
  // Flush sliding pockets run along the outer shell. The gap behind
  // each grommet remains open to daylight.
  for(const d of both){
   const edge=z+d*bay
   if(Math.abs(edge)>8.8)continue
   body.box(lining,s*1.136,.764,edge-d*.038,.053,1.528,.075,.58,.97)
   body.box(graphite,s*1.134,.207,edge-d*.039,.059,.409,.076,.38,.87)
   steel.box(chrome,s*1.131,.429,edge-d*.037,.064,.014,.073)
   grip.pipe(old?0xe1ad19:k.rail,.017,[[s*1.113,.479,edge-d*.038],[s*1.07,.537,edge-d*.038],
    [s*1.063,.572,edge-d*.038],[s*1.063,1.409,edge-d*.038],[s*1.072,1.46,edge-d*.038],[s*1.117,1.504,edge-d*.038]],[0,0,1],12)
   body.rod(lining,.023,[s*1.111,.468,edge-d*.038],[s*1.071,.524,edge-d*.038],12,true)
   body.rod(lining,.023,[s*1.076,1.463,edge-d*.038],[s*1.117,1.511,edge-d*.038],12,true)
   const run:[number,number][]=[[1.105,1.512],[1.082,1.609],[1.036,1.713],[.973,1.815],[.88,1.94]]
   profile(body,lining,s,edge-d*.036,.071,run)
   for(let j=1;j<run.length;j++){
    const [u,y]=run[j-1],[v,h]=run[j]
    body.sheet(lining,[s*u,y,edge],[s*(1.245-tuck(y)),y,edge],
     [s*(1.245-tuck(h)),h,edge],[s*v,h,edge],undefined,.96,.81)
   }
   body.box(lining,s*1.199,.784,edge-d*.008,.094,1.568,.016)
   profile(body,rubber,s,edge-d*.011,.022,[[1.247,.006],...arch(1.247)])
   // Flexible draught seal overlaps the inner skin by a few millimetres
   // when the leaf closes. Bright signal lamps must not leak around it.
   const seal=[[1.246,.005],...arch(1.246)]
   body.grid(1,seal.length-1,rubber,(u,v,i,j)=>{
    const [x,y]=seal[j]
    return [s*(x+.017*u),y,edge+d*(.015*u-.011)]
   })
   steel.box(alloy,s*1.246,.884,edge-d*.066,.005,.155,.078)
   grip.rod(0xe8cb61,.025,[s*1.249,.899,edge-d*.066],[s*1.254,.899,edge-d*.066],14,true)
  }
 }
 if(!end){
  card(ink,art.lineboard,[s*1.249,.608,z+s*.345],[0,0,-s*.363],[0,.081,0],.92)
  card(ink,art.number,[s*1.249,.558,z-s*.238],[0,0,-s*.136],[0,.043,0],.72)
 }
 if(old){
  body.box(navy,s*1.249,.478,z,.012,.031,span)
  steel.box(alloy,s*1.248,1.517,z,.008,.033,span)
  for(const d of both){
   const mid=z+d*bay*.5
   body.box(0x373941,s*1.195,1.262,mid,.031,.017,bay-.215)
   for(const dz of [-.393,.393])steel.box(alloy,s*1.188,1.263,mid+dz,.035,.026,.045)
  }
 }else{
  steel.box(alloy,s*1.247,.429,z,.008,.011,span)
  if(!light)for(const d of both)for(const y of [.695,1.425]){
   steel.rod(alloy,.005,[s*1.245,y,z+d*.49],[s*1.249,y,z+d*.49],8,true)
  }
 }
}

// Each leaf is genuinely cut out, including a full-thickness reveal.
// Its crown follows the roof. Both halves slide in separate batches.
export function leaf(k:Kit,s:number,z:number,d:number,light:boolean){
 const {body,steel,old,ink,art}=k
 const width=.72,mid=z+d*width*.5,outer=1.307,inner=1.261
 const lining=old?0xa8a99f:0xe6e1d6
 const paint=old?0xa31625:red
 const map:Surface=(u,y,x)=>[s*x,y,u]
 const pane:Aperture=[mid,old?1.085:1.107,old?.503:.496,old?.863:.819,old?.056:.079]
 lightwell(k,[mid,.7845,width,1.551,0],pane,map,inner,outer,[lining,paint],light)
 profile(body,paint,s,mid,width,arch(outer))
 profile(body,lining,s,mid,width,arch(inner))
 const a=arch(inner),b=arch(outer)
 a.unshift([inner,.009]);b.unshift([outer,.009])
 for(const kZ of [z,z+d*width]){
  body.grid(1,a.length-1,rubber,(_,v,i,j)=>[s*(i?b:a)[j][0],a[j][1],kZ])
 }
 body.box(rubber,s*1.284,.007,mid,.048,.01,width)
 profile(body,rubber,s,z+d*.013,.026,[[1.312,.015],...arch(1.312)])
 profile(body,rubber,s,z+d*.013,.026,[[1.254,.015],...arch(1.254)])
 if(old){
  steel.box(graphite,s*1.31,.087,mid,.008,.127,.667,.48,.91)
  steel.box(alloy,s*1.31,.216,mid,.007,.012,.645)
 }else{
  steel.box(0x9d2030,s*1.309,.119,mid,.006,.013,.642)
  body.rod(0x68202c,.032,[s*1.308,.728,mid+d*.303],[s*1.315,.728,mid+d*.303],12,true)
  k.grip.rod(0xefe3c8,.024,[s*1.315,.728,mid+d*.303],[s*1.318,.728,mid+d*.303],12,true)
 }
 if(light)return
 profile(steel,old?alloy:chrome,s,z+d*.032,.009,[[1.259,.014],...arch(1.259)])
 body.box(old?graphite:0x83878b,s*1.257,.171,mid,.01,.307,.641,.54,1)
 steel.box(alloy,s*1.252,.326,mid,.01,.019,.648)
 steel.box(chrome,s*1.252,.033,mid,.013,.056,.649,.36,.77)
 for(const dx of [-.275,.275])for(const y of [.064,.274,.576,1.49])
  steel.rod(graphite,.005,[s*1.247,y,mid+dx],[s*1.264,y,mid+dx],7,true)
 card(ink,art.door,[s*1.249,1.608,mid],[0,0,s*.552],[-s*.009,.071,0],.87)
 if(!old)card(ink,art.gap,[s*1.257,.581,mid],[0,0,s*.337],[0,.044,0],.94)
 steel.box(chrome,s*1.313,.025,mid,.006,.029,.674)
 body.box(0x7d1724,s*1.309,.086,mid,.004,.006,.671)
 for(const y of [.096,.513,1.455])steel.rod(0xa14b46,.006,[s*1.307,y,mid+d*.306],[s*1.311,y,mid+d*.306],8,true)
 card(ink,art.door,[s*1.311,.581,mid],[0,0,-s*.387],[0,.05,0],.91)
}
export function walls(k:Kit,light:boolean){
 const {body,steel}=k
 for(const s of both){
  for(let i=0;i<benches.length;i++)saloon(k,s,i,light)
  for(const z of thresholds){
   header(k,s,z,light)
   if(s===-1)for(const d of both)leaf(k,s,z,d,light)
   const edge=z+(k.old?-.671:.679)
   const at:Surface=(u,y,x)=>[s*x,y,u]
   body.ring(graphite,at,[edge,1.997,.135,.069,.021],[edge,1.997,.001,.001,0],1.073,1.086,.69,1)
   k.bulb.box(0xec983c,s*1.089,1.997,edge,.011,.031,.077)
   if(k.old){
    for(const y of [2.039,2.06,2.081])
     body.box(graphite,s*(1.002-1.14*(y-2.04)),y,z,.009,.009,.806)
   }else{
    profile(body,0x696f75,s,z,1.276,[[1.003,2.034],[.978,2.057]])
   }
  }
  // The running gear is recessed behind the drip rail.
  profile(body,navy,s,0,18.654,[[1.209,-.286,.28],[1.263,-.247,.58],[1.282,-.056,1],[1.309,-.044,1],[1.315,-.012],[1.315,-.006]])
  profile(body,k.old?0xa9aaa5:0xc0c1bc,s,0,18.654,roof)
  profile(body,shell,s,0,18.654,[[1.064,1.944],[1.095,1.958],[1.027,2.021],[.953,2.084]])
  steel.rod(alloy,.013,[s*1.092,1.968,-bodyEnd],[s*1.092,1.968,bodyEnd],light?5:10)
  for(const d of both){
   const end=d*9.252
   body.box(shell,s*1.199,.778,end,.092,1.564,.151)
   profile(body,shell,s,end,.151,arch(1.245))
   profile(body,navy,s,end,.151,[[1.25,-.03],[1.25,.427]])
  }
 }
 body.box(rubber,0,-.163,0,2.48,.252,18.65)
}

function gangway(k:Kit,d:number,light:boolean){
 const {body,steel,grip,old,lining,ink,art}=k
 const frame=old?navy:graphite,depth=9.034
 const map:Surface=(x,y,z)=>[x,y,d*z]
 const pane:Aperture=[0,1.181,.544,.843,.041]
 lightwell(k,[0,.947,.764,1.879,.009],pane,map,depth,depth+.113,[lining,alloy],light,k.shield)
 for(const s of both){
  // Electrical cupboards beside the recessed passenger connection
  // also provide the rear bulkhead of each driving cab.
  body.box(lining,s*.79,.775,d*8.5,.754,1.55,.056,.63,.98)
  body.box(lining,s*.678,1.759,d*8.5,.542,.43,.056)
  body.box(lining,s*.998,1.604,d*8.5,.209,.157,.056)
  body.box(lining,s*.571,2.01,d*8.5,.336,.176,.055)
  body.box(lining,s*.428,.964,d*8.795,.043,1.928,.614,.73,.95)
  body.box(graphite,s*.428,.199,d*8.795,.046,.387,.622,.63,.95)
  body.box(frame,s*.416,.976,d*9.031,.071,1.951,.045)
  body.box(graphite,s*.782,.196,d*8.462,.744,.39,.022,.48,.87)
  body.box(graphite,s*1.194,1.142,d*8.503,.093,.627,.066,.5,.84)
  steel.box(alloy,s*1.234,1.15,d*8.503,.012,.594,.034)
 }
 body.box(lining,0,2.047,d*9.135,1.42,.296,.223)
 body.box(frame,0,1.919,d*9.029,.881,.073,.056)
 if(light)return
 body.box(old?navy:graphite,0,.204,d*9.028,.729,.387,.031,.44,.97)
 steel.box(chrome,0,.392,d*9.006,.731,.015,.012)
 steel.box(chrome,0,.049,d*9.006,.731,.054,.012)
 for(let i=-11;i<=11;i++)body.box(rubber,.029*i,.225,d*9.01,.007,.216,.008)
 for(const s of both){
  body.box(rubber,s*.366,.938,d*9.029,.016,1.876,.017)
  steel.rod(alloy,.012,[s*.359,.044,d*9.011],[s*.359,1.848,d*9.011],10)
  steel.rod(chrome,.018,[s*.343,.624,d*9.009],[s*.343,1.138,d*9.009],12,true)
  grip.pipe(k.rail,.017,[[s*.523,.467,d*8.474],[s*.523,.516,d*8.422],
   [s*.523,.564,d*8.411],[s*.523,1.477,d*8.411],[s*.523,1.53,d*8.422],[s*.523,1.573,d*8.474]],[1,0,0],14)
  for(const y of [.473,1.572])steel.rod(chrome,.033,[s*.523,y,d*8.448],[s*.523,y,d*8.481],12,true)
  steel.rod(alloy,.006,[s*.447,.411,d*8.465],[s*.447,1.965,d*8.465],8,true)
 }
 steel.box(alloy,.302,.719,d*9.006,.077,.143,.031,.74,.91)
 steel.rod(chrome,.016,[.303,.739,d*8.962],[.303,.739,d*9],10,true)
 steel.rod(graphite,.012,[.169,.739,d*8.96],[.309,.739,d*8.96],12,true)
 card(ink,art.end,[0,1.698,d*9.029],[-d*.599,0,0],[0,.078,0])
 card(ink,art.number,[0,1.796,d*9.029],[-d*.148,0,0],[0,.044,0])
 card(ink,art.caution,[-.771,1.244,d*8.469],[-d*.278,0,0],[0,.269,0])
 card(ink,art.alarm,[.726,1.39,d*8.469],[-d*.137,0,0],[0,.205,0])
 steel.box(alloy,.726,1.197,d*8.434,.161,.122,.087)
 grip.box(red,.726,1.203,d*8.37,.109,.052,.047)
}

export function ends(k:Kit,light:boolean){
 for(const d of both)gangway(k,d,light)
}

export function diaphragm(k:Kit){
 const {body}=k
 body.box(rubber,0,2.013,0,1.058,.241,.682)
 body.box(rubber,0,.317,0,1.065,.809,.682)
 for(const s of both){
  body.box(rubber,s*.444,1.313,0,.187,1.187,.682)
  for(let j=-5;j<=5;j++)body.box(graphite,s*.531,1.041,j*.034,.067,2.121,.019)
  for(const d of both){
   const outline=[[1.24,-.241],...arch(1.244),...roof]
   body.grid(outline.length-1,1,alloy,(_,v,i)=>{
    const [x,y]=outline[i]
    return [s*(v?.366:x),v?Math.max(-.24,Math.min(1.841,y)):y,d*(9.5-bodyEnd)]
   })
   body.box(alloy,s*.184,1.968,d*.199,.368,.247,.054)
   body.box(graphite,s*.81,.475,d*.672,.628,.947,.497,.49,.84)
   for(let j=0;j<9;j++)body.box(rubber,s*.811,.968,d*(.357+.058*j),.605,.029,.023)
  }
 }
}
