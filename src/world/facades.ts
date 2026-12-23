// Elevation schedules, in metres. Each run is derived from a measured exterior
// edge. Both glass and architectural trim use a compact instance record.
import {highStreet} from './trade'
import {houseDoors,columnOffset,entrance,mansion,sillPlanter,canopy,hopper,shopDoor,displayTint,officeFloor} from './frontage'
type Bank={matrix:number[],shade:number[],roll:number[],lo:number,hi:number}
function bank():Bank{return {matrix:[],shade:[],roll:[],lo:Infinity,hi:-Infinity}}
function pack({matrix,shade,roll,lo,hi}:Bank,x:number,z:number,range:number){
 return {pose:new Float32Array(matrix),angle:new Float32Array(roll),tint:new Uint8Array(shade),x,z,lo,hi,range}
}
export type Elevations=(ReturnType<typeof pack>&{mesh?:import('three/webgpu').Mesh})[]
export type Front=number[]
const STUCCO=0,GEORGIAN=1,MANSION=2,PORTLAND=3,VICTORIAN=4,GLASS=5,CONCRETE=6,WAREHOUSE=7
const PAINT=24,BRASS=10,LIGHT=25,SLATE=8,STONE=5,IRON=9
const timber=[0x080e12,0x131014,0x15090a,0x04120f,0x0b1215,0x170c09,0x171814,0x2c2923,0x110e0a,0x0a1017]
const sashes=[0x8e8373,0x091417,0xb6aa94,0x302724,0x9c9783,0xafa187,0x122421,0xbbb399]
const mullions=[0x101618,0x201b17,0x0c1217,0x293136,0x1c2523,0x362d22]
const cladding=[0x0e1a22,0x283031,0x3e3934,0x191e21,0x414a4d,0x181b21]
const bright=[0xd3a961,0xcabd98,0xffd692,0xb6bcb6]
const widths=[2.55,2.38,2.98,2.74,2.38,1.62,2.62,2.25]
const sash=[.54,.52,.59,.58,.52,.97,.84,.73]
const grid=50
const railing=.83,plinth=.27

function layout(length:number,base:number,top:number,blocked:number,style:number,floors:number,trade:number,seed:number,front:number,district:number,room:number){
 const h=top-base
 const avenue=style===PORTLAND&&district===2
 const styleWidth=avenue?3.65:style===PORTLAND&&district===1?2.95:widths[style]
 const visibleBase=blocked<base+1.05
 const n=Math.max(1,Math.min(65,Math.round(length/(styleWidth+(seed%7-3)*.115))))
 const pitch=length/n,shop=trade&&visibleBase
 const head=base+Math.max(2.42,Math.min(h-.15,h/Math.max(floors,1)*(avenue?1.385:shop?1.18:1.06)))
 const lobby=front&&room>.86&&!shop&&visibleBase&&length>3
 const entries=lobby?houseDoors(n,style,seed,pitch,h):undefined
 const fenced=lobby&&style<=VICTORIAN&&room>2.04&&!(style===PORTLAND&&district===1&&seed%3)
 return {visibleBase,n,pitch,shop,head,entries,fenced}
}

// One rectangle per unbroken stretch instead of a collider per baluster.
// Include the narrow light well behind the rail to keep foot traffic out.
export function frontRailings(facades:Front[],add:(x:number,z:number,u:number,v:number,y0:number,y1:number,radius:number)=>void){
 for(const [x,z,u,v,ya,yb,top,blocked,style,,,floors,trade,seed,front,,district=0,,room=3,special=0] of facades){
  if(!front||trade||special||room<=2.04||style>VICTORIAN)continue
  const length=Math.hypot(u-x,v-z),base=(ya+yb)*.5
  if(length<=3||top-base<1.9||top-blocked<1.2)continue
  const {pitch,head,entries,fenced}=layout(length,base,top,blocked,style,floors,trade,seed,front,district,room)
  if(!entries)continue
  const dx=(u-x)/length,dz=(v-z)/length
  const ground=(s:number)=>ya+(yb-ya)*s/length
  function strip(a:number,b:number,f:number,r:number){
   add(x+a*dx+f*dz,z+a*dz-f*dx,x+b*dx+f*dz,z+b*dz-f*dx,ground(a),ground(b),r)
  }
  let start=0
  const radius=(railing+plinth/2)/2
  for(const j of entries){
   const s=(j+.5)*pitch
   if(fenced&&j*pitch>start)strip(start,j*pitch,radius,radius)
   const col=columnOffset(room,pitch,head-ground(s),style,seed+j*17)
   if(col)for(const p of [s-col,s+col])strip(p-.201,p+.201,.899,.201)
   start=(j+1)*pitch
  }
  if(fenced&&length-start>.001)strip(start,length,radius,radius)
 }
}

export function elevations(facades:Front[]){
 const cells=new Map<number,{x:number,z:number,detail:Bank,order:Bank}>()
 const glazing=bank()
 const select=highStreet()
 function emit(target:Bank,x:number,y:number,z:number,w:number,dx:number,dz:number,h:number,d:number,col:number,slot:number,turn=0){
  if(d)target.roll.push(turn)
  target.matrix.push(x,y,z,w,dx,dz,h,d)
  target.shade.push(col>>16&255,col>>8&255,col&255,slot)
  target.lo=Math.min(target.lo,y-h*.5)
  target.hi=Math.max(target.hi,y+h*.5)
 }
 for(const face of facades){
  const [x,z,u,v,ya,yb,top,blocked,style,finish,trim,floors,trade,seed,front,roof,district=0,plate=0,room=3,special=0]=face
  const length=Math.hypot(u-x,v-z)
  const dx=(u-x)/length,dz=(v-z)/length
  const wall=finish&0xffffff,layer=finish>>>24===254?0:finish>>>24
  const metal=bright[seed%bright.length]
  const base=(ya+yb)*.5,h=top-base
  if(special?length<.46||h<.51:length<1.9||h<1.9||top-blocked<1.2)continue
  const modern=style===GLASS,slab=style===CONCRETE,palace=style===PORTLAND
  const mill=style===WAREHOUSE,brick=style===GEORGIAN||style===MANSION||style===VICTORIAN
  const classic=!modern&&!mill&&!slab
  const avenue=palace&&district===2
  const imperial=avenue||palace&&district===0&&h>17&&length>14&&seed%3===0
  const ashlar=palace&&district===1
  const shopStone=avenue||ashlar&&seed%3!==0
  const wallHeight=(s:number)=>ya+(yb-ya)*s/length
  const {visibleBase,n,pitch,shop,head,entries,fenced}=layout(length,base,top,blocked,style,floors,trade,seed,front,district,room)
  const step=(top-head)/Math.max(1,floors-1)
  const grandBlock=style===MANSION&&h>17&&length>12
  function pane(s:number,y:number,w:number,height:number,f:number,color:number,slot:number){
   if(height<.035||w<.025)return
   emit(glazing,x+s*dx+f*dz,y,z+s*dz-f*dx,w,dx,dz,height,0,color,slot)
  }
  function solid(fine:boolean,s:number,y:number,w:number,height:number,d:number,f:number,color:number,slot=PAINT,turn=0){
   if(height<.01||w<.01||d<.005)return
   const a=x+s*dx+f*dz,b=z+s*dz-f*dx
   const i=Math.floor(a/grid),j=Math.floor(b/grid),key=i*2048+j
   let c=cells.get(key)
   if(!c){
    c={x:(i+.5)*grid,z:(j+.5)*grid,detail:bank(),order:bank()}
    cells.set(key,c)
   }
   emit(fine?c.detail:c.order,a,y,b,w,dx,dz,height,d,color,slot,turn)
  }
  function voussoirs(s:number,y:number,radius:number,d:number,col:number){
   // Individual radiating voussoirs and a proud keystone.
   const count=19
   for(let q=0;q<count;q++){
    const a=(q+.5)*Math.PI/count
    const h=q===9?.248:.154
    const r=radius+h*.46
    solid(false,s+r*Math.cos(a),y+r*Math.sin(a),2*r*Math.tan(Math.PI/(2*count))*.996,h,q===9?.266:.183,d+.086,col,STONE,Math.PI/2-a)
   }
  }
  function band(y:number,h:number,depth:number,color=trim,slot=STONE,fine=false){
   if(y<blocked-.1)return
   // Divide long belts at joints for stable distance culling.
   const k=Math.ceil(length/18)
   for(let j=0;j<k;j++)solid(fine,(j+.5)*length/k,y,length/k,h,depth,depth*.5-.009,color,slot)
  }
  if(special){
   const w=length,c=w*.5,edge=top-.46
   if(special===3){
    // Portland stone monument base with stepped moulding and bronze plaque.
    for(const [y,height,d] of [[base+.01,.25,.22],[base+.212,.128,.148],[top-.196,.131,.138],[top-.075,.147,.202]]){
     solid(false,c,y,w+d,height,d,d*.5-.02,0x99896b,STONE)
    }
    if(w>.85&&h>1){
     const mid=base+h*.51
     solid(false,c,mid,w*.52,h*.414,.052,.021,0x211b14,BRASS)
     for(let j=0;j<6;j++)solid(true,c,mid+h*(.132-.042*j),w*(j===1?.366:j===5?.18:.29),.011,.009,.052,metal,BRASS)
    }
    continue
   }
   const finish=special===1?(seed%2?0x031416:0x120904):0x1b1d1c
   band(top-.075,.141,.123,finish,IRON)
   solid(false,c,base-.018,w,.412,.116,.051,0x151819,IRON)
   for(const u of [.067,w-.067]){
    solid(false,u,base+h*.5-.114,.122,h+.228,.135,.061,finish,IRON)
    solid(true,u,base+.048,.139,.061,.159,.071,0x53462d,BRASS)
   }
   if(w<.61||h<1.22)continue
   if(special===1){
    const sill=base+.947
    solid(false,c,edge+.126,w,.431,.157,.073,finish,PAINT)
    solid(false,c,edge-.099,w+.108,.052,.232,.114,metal,BRASS)
    solid(false,c,top-.119,w+.156,.04,.218,.104,metal,BRASS)
    if(w>1.2)pane(c,edge+.109,Math.min(w-.32,2.04),.252,.155,0xf2d79a,136+seed%8)
    const count=Math.max(1,Math.round(w/.83)),span=(w-.214)/count
    for(let j=0;j<count;j++){
     const x=.107+(j+.5)*span
     pane(x,(edge-.107+sill)/2,span-.04,edge-.107-sill,.022,
        displayTint(c-x,(edge-.107+sill)/2-base,221),31)
     solid(false,x-span*.5,(edge+sill)/2,.046,edge-sill,.079,.047,finish)
     solid(true,x,base+.552,span-.056,.625,.046,.052,0x051316)
     for(const k of [-1,1])solid(true,x+k*span*.419,base+.552,.019,.542,.019,.075,metal,BRASS)
     if((j+seed)%3===0){
      const centre=Math.min(.314,span*.64)
      solid(false,x,sill+.243,centre,.488,.022,.116,0xa4a39a)
      solid(false,x,sill+.407,centre*.93,.046,.019,.128,0x701e16)
      solid(true,x,sill+.274,centre*.86,.15,.018,.128,0x143141)
      for(let k=0;k<4;k++)solid(true,x,sill+.164-k*.031,centre*.791,.014,.017,.128,0x393633)
     }
    }
    solid(false,c,sill,w+.102,.061,.282,.14,0x302b25,IRON)
    solid(false,c,edge-.143,w+.183,.088,.405,.195,finish,IRON)
   }else{
    // Ventilated utility housing. Slatted doors, seam, lock and top flashing.
    const leaves=Math.max(1,Math.ceil(w/1.15)),span=(w-.2)/leaves
    for(let j=0;j<leaves;j++){
     const x=.1+(j+.5)*span
     solid(false,x,base+h*.5,span-.035,h-.41,.074,.046,0x0a1011,IRON)
     for(let k=0;k<12;k++)solid(true,x,top-.369-.052*k,span-.123,.033,.07,.097,finish,IRON,.03)
     solid(true,x,base+.976,.067,.147,.088,.112,0x6d6960,IRON)
     solid(true,x,base+.748,span-.146,.701,.026,.094,finish,IRON)
    }
   }
   continue
  }
  if(visibleBase){
   // Follow sloping paving and leave openings. A continuous strip used to
   // go straight across the lower panels of street doors.
   if(!shop)for(let j=0;j<n;j++)if(!entries?.has(j)){
    const c=(j+.5)*pitch
    solid(false,c,wallHeight(c)+.124,pitch,.748,.109,.045,brick?0x665750:0x514b46,STONE)
   }
   band(head-.052,.206,.265,modern?0x1c282e:trim,modern?IRON:STONE)
   if(classic){
    band(head+.116,.09,.345)
    band(head-.214,.087,.181,0x908472,STONE,true)
   }
  }
  band(top-.26,.24,.22,classic?trim:0x333636,classic?STONE:IRON)
  band(top-.052,.145,.405,classic?trim:0x363637,classic?STONE:IRON)
  if(!roof){
   band(top+.16,.38,.18,wall,layer)
   band(top+.36,.087,.27,trim,STONE)
  }
  // Tile records can carry the actual upper edge of the masonry above
  // the nominal eave. The profile is piecewise linear, in centimetres.
  const count=face.length-21
  const riseAt=(s:number)=>{
   const t=Math.max(0,Math.min(count,s/length*count)),i=Math.min(count-1,Math.floor(t))
   return (face[20+i]+(face[21+i]-face[20+i])*(t-i))*.01
  }
  if(count>0){
   for(let i=0;i<count;){
    let j=i+1
    const slope=face[21+i]-face[20+i]
    while(j<count&&Math.abs(face[21+j]-face[20+j]-slope)<=1&&(j-i+1)*length/count<16)j++
    const a=face[20+i]*.01,b=face[20+j]*.01
    if(Math.max(a,b)>.32){
     const span=length*(j-i)/count,s=length*(j+i)/(2*count),y=top+(a+b)*.5
     const angle=-Math.atan2(b-a,span),w=Math.hypot(span,b-a)
     solid(false,s,y-.124,w,.182,.185,.083,brick?wall:trim,brick?layer:STONE,angle)
     solid(false,s,y-.027,w,.077,.316,.145,brick?0x393a3b:trim,brick?SLATE:STONE,angle)
    }
    i=j
   }
  }
  if(classic&&floors>=4){
   band(top-step-.035,.18,.315)
   band(top-step-.248,.28,.145,wall,layer)
   band(top-step+.12,.115,.41)
  }
  if((imperial||ashlar)&&front){
   const height=step>1?top-step:top
   band(height-.452,.087,.278)
   if(imperial){
    band(head+.291,.225,.387,wall,layer)
    band(head+.44,.083,.512)
    band(height-.129,.141,.491)
    band(height+.028,.142,.652)
    const dentils=Math.ceil(length/.431)
    for(let j=0;j<dentils;j++)solid(true,(j+.5)*length/dentils,height-.301,.204,.212,.375,.18,trim,STONE)
   }
   const span=imperial?.598:.357
   for(const side of [-1,1]){
    if(length<4)continue
    const s=side<0?span/2:length-span/2
    for(let k=0;k<(top-base)/.449-1;k++){
     const y=base+.247+k*.449
     if(y<blocked)continue
     solid(true,s,y,span*(k%2?.88:1),.427,.222,.107,wall,layer)
    }
   }
  }
  if(grandBlock&&visibleBase&&front)mansion(solid,0,head+.26,top,pitch,n,seed,trim)
  if(visibleBase&&front&&classic&&!imperial&&length>5.7&&h>5&&h<36){
   // Vertical cast iron runs at the edge of the plot. Avoid doors and signs.
   const dx=seed%2?length-.14:.14
   hopper(solid,dx,wallHeight(dx)+(shop?head-base+.235:.021),top-.435,seed)
  }
  if(fenced){
   // A low wrought-iron area fence, with a gap at the steps.
   for(let j=0;j<n;j++)if(!entries?.has(j)){
    const c=(j+.5)*pitch,y=wallHeight(c)
    solid(false,c,y-.108,pitch,.466,plinth,railing,0x504b42,STONE)
    for(const rise of [.25,.97])solid(false,c,y+rise,pitch,.055,.065,railing,0x0b0e10,IRON)
    const count=Math.ceil(pitch/.14)
    for(let k=0;k<count;k++){
     const s=(j+k/count)*pitch
     solid(true,s,y+.61,k===0?.067:.026,1.043,.035,railing,0x0b0e10,IRON)
     if(k%3===0)solid(true,s,y+1.15,.053,.078,.056,railing,0x24221c,IRON)
    }
   }
  }
  if(plate&&visibleBase&&length>4&&head<top-.61){
   const name=Math.abs(plate)-1
   const s=plate>0?.729:length-.729
   const y=head+(imperial?.176:.362)
   const reach=imperial?.457:.38
   solid(false,s,y,1.218,.386,.057,reach-.035,0x292727,IRON)
   pane(s,y,1.198,.361,reach,(name%16)<<16|Math.floor(name/16)<<8,210)
  }
  if(shop){
   const segments=Math.max(1,Math.round(length/(trade===2?15:10.3)))
   const span=length/segments
   for(let i=0;i<segments;i++){
    const code=(seed+i*29+Math.round(x*3+z)+80000)%65521
    const c=(i+.5)*span,ground=wallHeight(c)-.11
    const bot=ground-.34,cap=head-.23,rail=cap-.626
    if(rail-ground<1.7)continue
    const paint=trade===2?[0x171009,0x07160e,0x1e0809,0x0a1017][code%4]:timber[code%timber.length]
    const brass=trade===2?0xd8af64:bright[code%4]
    const {name,scene,etching}=select(x+c*dx,z+c*dz,trade,code)
    const boutique=shopStone||trade===1&&palace&&code%3!==0
    const count=span<3.8?1:Math.max(2,Math.round(span/(avenue?3.74:ashlar?2.92:2.37)))
    const bay=span/count
    const entrance=trade===2?Math.floor(count/2):code%4===1?count-1:code%4===0?0:Math.floor(count/2)
    const brightness=code%7===1?26:code%5===2?104:148+code%101
    const transomHeight=trade===2?2.21:boutique?2.549:2.334
    const ah=rail-bot
    // Lintel, projecting drip and timber fascia. Centred gilt or ivory lettering.
    solid(false,c,cap-.305,span-.02,.663,.229,.112,boutique?wall:paint,boutique?layer:PAINT)
    solid(true,c,cap-.06,span-.01,.055,.06,.24,boutique?trim:brass,boutique?STONE:BRASS)
    solid(false,c,rail,span,.094,.267,.127,paint)
    if(trade===2){
     solid(false,c,rail+.072,span-.024,.059,.285,.131,paint)
     solid(true,c,rail+.108,span-.063,.018,.014,.277,brass,BRASS)
    }
    pane(c,cap-.307,Math.min(4.5,span*.76),.459,.235,boutique?0x12100a:brass,80+name)
    for(let j=0;j<count;j++){
     const s=(i*span)+(j+.5)*bay,doorway=j===entrance,base=wallHeight(s)
     const pier=avenue?.52:ashlar&&boutique?.417:j===0||boutique?.29:.142
     const left=s-bay/2
     solid(false,left+pier*.5,(bot+rail)/2,pier,ah,.255,.124,boutique?wall:paint,boutique?layer:PAINT)
     solid(true,left+pier*.5,rail-.128,pier+.084,.178,.302,.142,boutique?trim:paint,boutique?STONE:PAINT)
     solid(true,left+pier*.5,base+.156,pier+.048,.465,.306,.145,0x302c27,STONE)
     if(boutique&&pier>.3){
      const rise=.444
      for(let k=0;k<Math.floor((rail-ground)/rise);k++){
       solid(true,left+pier*.5,rail-.214-(k+.5)*rise,pier+.049,rise-.016,.284,.148,wall,layer)
      }
     }
     if(j===count-1)solid(false,s+bay/2-.086,(bot+rail)/2,.169,ah,.239,.117,paint)
     const right=j===count-1?.167:0
     const mid=s+(pier-right)/2,w=bay-pier-right
     const sill=doorway?base+.022:base+(trade===2?.592:boutique?.264:.384)
     const transom=Math.min(rail-.073,base+(boutique&&!doorway&&rail-base>3.81?3.092:transomHeight))
     const blade=span>5&&cap-ground>3.17&&code%3===1&&j===0
     const shade=trade===3?code%4!==0:trade===1&&(code%7===0||name%4===2)
     if(!doorway&&!blade&&shade&&room>2.29&&rail-base>2.635&&w>1.42){
      canopy(solid,mid,rail+.015,w+.103,code,paint,rail-base)
     }else if(!doorway&&trade>1&&rail-base>2.463&&pier>.18){
      const s=left+pier*.5
      solid(false,s,rail-.112,.056,.074,.477,.281,paint,IRON)
      solid(false,s,rail-.171,.178,.053,.179,.463,paint,IRON)
      solid(false,s,rail-.291,.127,.187,.131,.463,0xe8b774,LIGHT)
      solid(true,s,rail-.399,.153,.034,.155,.463,paint,IRON)
     }
     // A separate display on either side of the entrance. A very tall
     // ground floor gets a glazed upper light rather than taller stock.
     const split=rail-transom>.18&&(doorway||rail-sill>2.94||trade===2)
     const top=split?transom:rail
     if(split){
      pane(mid,(transom+rail)/2,w,rail-transom,.033,displayTint(0,2.787,brightness),33)
      const lights=Math.max(2,Math.round(w/(boutique?.73:.44)))
      for(let k=1;k<lights;k++)solid(true,mid-w/2+w*k/lights,(transom+rail)*.5,.036,rail-transom,.056,.069,paint)
      if(rail-transom>1.04){
       const y=(rail+transom)*.5
       solid(false,mid,y,w,.073,.13,.076,paint)
       solid(true,mid,y-.027,w,.018,.023,.144,brass,BRASS)
       if(doorway&&w>1.19){
        const side=Math.min(.879,(rail-transom)*.65)
        solid(false,mid,y,side+.063,side+.063,.11,.181,paint)
        pane(mid,y,side,side,.243,brass,144+name)
       }
      }
     }
     if(!doorway){
      const start=j<entrance?0:entrance+1
      const end=j<entrance?entrance:count
      const chunk=Math.max(1,Math.floor(8.12/bay))
      const left=start+Math.floor((j-start)/chunk)*chunk
      const span=Math.min(chunk,end-left)*bay
      const twoSided=entrance>0&&entrance<count-1
      const roomToShift=Math.max(0,(8.12-span)*.5)
      const shift=twoSided?(j<entrance?1:-1)*Math.min(roomToShift,1.29+(code%8)*.158):
       (code%9-4)*Math.min(.484,roomToShift/4)
      const centre=(left-j-.5)*bay+span*.5-(pier-right)*.5+shift
      const tint=displayTint(centre,(top+sill)*.5-base,brightness)
      pane(mid,(top+sill)/2,w,top-sill,.026,tint,16+scene)
     }
     solid(false,mid,(bot+sill)/2,w,sill-bot,.143,.063,doorway?0x47423d:paint,doorway?STONE:PAINT)
     solid(true,mid,sill,w,.071,.176,.099,doorway?0x877156:paint)
     // Transom rails, casements and brass handles.
     solid(false,mid,transom,w,.081,.083,.08,paint)
     if(!doorway||split)for(const r of [-1,1]){
      const bottom=doorway?transom:sill
      solid(false,mid+r*(w*.5-.038),(rail+bottom)/2,.083,rail-bottom,.09,.08,paint)
      solid(true,mid+r*(w*.5-.088),(rail+bottom)/2,.018,rail-bottom,.018,.126,brass,BRASS)
     }
     if(doorway){
      shopDoor(solid,pane,mid,w,sill,top,paint,brass,etching,code,brightness,trade===2)
      continue
     }else if(!split&&rail-transom>.14){
      for(let k=1;k<5;k++)solid(true,mid-w/2+w*k/5,(transom+rail)*.5,.033,rail-transom,.04,.063,paint)
     }
     if(trade!==1&&w>.85&&j===(entrance?entrance-1:1)&&rail-sill>1.7){
      // Framed menu at the display, set just in front of the glazing.
      const s=mid-w*.25,y=sill+.913
      solid(true,s,y,.44,.601,.03,.052,brass,BRASS)
      solid(true,s,y,.401,.568,.021,.076,0xd8c9ab)
      solid(true,s,y+.203,.25,.038,.012,.094,0x181a15)
      for(let row=0;row<9;row++){
       const height=y+.121-row*.041
       solid(true,s-.054,height,.161+.034*Math.sin(row*5),.012,.012,.094,0x2d251c)
       solid(true,s+.135,height,.044,.012,.012,.094,0x2d251c)
      }
     }
     if(trade===2){
      for(let k=1;k<=3;k++)solid(true,mid-w/2+w*k*.25,(sill+top)/2,.032,top-sill,.04,.054,paint)
      solid(true,mid,base+1.187,w,.045,.041,.058,paint)
      // Gilded rails and inset timber panelling below the acid-etched glass.
      solid(true,mid,base+1.148,w,.016,.019,.051,brass,BRASS)
      const panels=Math.max(1,Math.round(w/.79))
      for(let k=0;k<panels;k++){
       const x=mid-w*.5+(k+.5)*w/panels
       solid(true,x,base+.316,w/panels-.092,.398,.031,.145,0x060605)
       solid(true,x,base+.316,w/panels-.148,.336,.044,.166,paint)
      }
      if(w>1.31&&j===(entrance<count-1?entrance+1:0)){
       pane(mid,base+.886,Math.min(w*.782,2.19),.303,.034,0xe3bf74,80+name)
      }
     }
    }
    if(span>5&&cap-ground>3.17&&code%3===1){
     const s=i*span+.37
     solid(false,s,cap+.015,.055,.059,1.18,.639,0x24221f,IRON)
     solid(false,s,cap-.47,.082,.768,.768,.776,paint)
     for(const side of [-1,1]){
      const f=.776,q=s+side*.048
      emit(glazing,x+q*dx+f*dz,cap-.47,z+q*dz-f*dx,.702,-side*dz,side*dx,.716,0,brass,144+name)
      solid(true,s,cap-.057,.028,.263,.034,f+side*.251,0x181717,IRON)
     }
    }
   }
  }
  // Group windows into houses or into a principal bay with flanking bays.
  // Hold the rhythm vertically, including the attic, even across a retail row.
  const terrace=style===GEORGIAN||style===STUCCO||style===VICTORIAN
  const spacing=terrace?(style===GEORGIAN?3:3.36):style===MANSION?3+seed%2:3+seed%3
  const groups=Math.max(1,Math.round(n/spacing))
  const steel=mullions[seed%mullions.length]
  const skin=cladding[(seed>>3)%cladding.length]
  const offices=visibleBase&&!shop&&(modern||palace&&front&&n>3)?officeFloor(n,pitch,entries,style,seed):undefined
  const longOffice=palace&&n>=5&&floors>=4
  const pediment=longOffice&&pitch>2.3&&step>2.73&&seed%4!==0
  if(longOffice&&floors>=6){
   // A string course at the spring of the upper storeys, above the
   // taller two- or three-storey base of the principal elevation.
   const split=head+step*(pediment?2:1)
   band(split-.046,.158,.323)
   band(split+.082,.088,.417)
  }
  for(let j=0;j<n;j++){
   const s=(j+.5)*pitch,y=wallHeight(s)
   const plot=Math.ceil((j+.5)*groups/n)-1
   const start=Math.round(plot*n/groups),end=Math.round((plot+1)*n/groups)
   const middle=j===Math.floor((start+end)/2)
   const edge=j===start||j===end-1
   const code=seed+(terrace?plot*17:0)
   const main=(front||longOffice)&&n>=3&&(middle||entries?.has(j))
   const dark=classic&&!palace?sashes[code%8]:steel
   const plainBrick=style===GEORGIAN||style===MANSION&&seed%3===2
   const oriel=style===MANSION&&middle&&!entries?.has(j)&&pitch>2.25
   // Accentuate the circulation core on long secondary office elevations.
   // The vertical stair light spans the landings, framed by two stone piers.
   const core=longOffice&&!front&&floors>=7&&j===Math.floor(n/2)&&pitch>2.11&&step>2.35
   const clear=Math.min(pitch*.634,2.07)
   const lower=Math.max(head+.18,blocked),upper=top-step-.36
   if(core&&upper>lower){
    solid(false,s,(upper+lower)/2,clear,upper-lower,.054,.019,skin,IRON)
    for(const r of [-1,1]){
     solid(false,s+r*(clear*.5+.108),(upper+lower)*.5,.214,upper-lower,.312,.148,trim,STONE)
    }
   }
   if(front&&classic&&j===start&&j&&terrace&&visibleBase&&h>6&&length>13){
    const low=shop?head+.17:y+.106
    if(top-low>3.7)hopper(solid,j*pitch,low,top-.46,code)
   }
   if(palace&&pitch>2.06&&(front||longOffice)&&(imperial||j===start||front&&seed%4===0)){
    const width=imperial?.484:j===start?.472:.206
    const a=Math.max(head+(imperial?.48:.14),blocked),b=top-(floors>3?step+.35:.38)
    if(b>a+.6){
     const shaft=j?j*pitch:width*.5
     const depth=imperial?.319:j===start?.234:.121
     solid(false,shaft,(a+b)*.5,width,b-a,depth,depth*.5-.008,wall,layer)
     if(imperial){
      for(const rise of [.081,.171,.337]){
       const w=width+.26-rise*.32
       solid(false,shaft,b-rise,w,.096,.436,.199,trim,STONE)
       solid(false,shaft,a+rise,w,.119,.418,.183,trim,STONE)
      }
      for(const r of [-.145,-.071,0,.071,.145])solid(true,shaft+r,(a+b)*.5,.046,b-a-.818,.054,.31,trim,STONE)
     }
     solid(true,shaft,b-.173,width+.132,.218,depth+.085,depth*.5+.025,trim,STONE)
     solid(true,shaft,a+.152,width+.112,.19,depth+.115,depth*.5+.042,trim,STONE)
    }
   }
   let post=false
   for(let k=0;k<floors;k++){
    if(!k&&shop)continue
    const sill=k?head+(k-1)*step:y
    const deck=k?sill+step:head
    if(deck<blocked+.58||deck-sill<1.56)continue
    if(!k&&entries?.has(j)){
     entrance(solid,pane,s,y,head,pitch,room,seed+j*17,style,trim,metal)
     continue
    }
    if(core&&k>0&&k<floors-1){
     const a=Math.max(sill+.247,lower),b=Math.min(deck-.237,upper)
     if(b-a>.48){
      pane(s,(a+b)*.5,clear,b-a,.061,(steel&0xfffffc)|3,style+((k+seed)%4===1?8:0))
      solid(false,s,a-.054,clear+.037,.108,.172,.077,steel,IRON)
      solid(true,s,(a+b)*.5,.056,b-a,.087,.093,steel,IRON)
     }
     continue
    }
    const attic=k===floors-1&&floors>3
    const principal=main&&k<=1
    const foot=modern?(k?.34:.158):slab?.97:principal?.442:k>1?.773:.626
    const lowStorey=classic&&k>1&&deck-sill<3.24
    const a=sill+Math.min(foot,(deck-sill)*(lowStorey?.192:.343))
    const lintel=modern?.148:slab?.47:classic&&attic?.76:principal?.431:.54
    const b=deck-(lowStorey?Math.min(lintel,(deck-sill)*.201):lintel)
    if(b-a<.65)continue
    const c=(a+b)/2,ht=b-a
    const fraction=avenue?.525:ashlar?.475+(seed%5)*.018:palace&&k>1?.488+(seed%4)*.013:sash[style]
    const aspect=classic?(principal?.093:main?.031:edge?-.033:0)+(code%5-2)*.014:0
    const wide=pitch*(fraction+aspect)*(attic&&classic?.833:1)
    const bay=oriel&&k<floors-1?.263+(seed%3)*.058:0
    if(bay){
     const width=pitch*.731+.342
     solid(false,s,(deck+sill)/2,width,deck-sill,bay,bay*.5,wall,layer)
     solid(false,s,deck-.065,width+.116,.127,bay+.173,bay*.5+.085,trim,STONE)
    }
    const pair=modern&&pitch<2.49&&(k>0||offices?.[j^1]?.slot===0)
    const roomBay=pair?j-j%2:j
    const lit=((seed*3+roomBay*19+k*31+(roomBay+2)*(k+3)*11)%29)<(modern?8:palace?5:3)
    const arch=(imperial&&k===1||mill&&k===floors-1||style===STUCCO&&!k&&front||
     palace&&principal&&k===1&&seed%2&&!imperial)&&ht>wide*.86
    const spring=b-wide*.5
    if(arch)voussoirs(s,spring,wide*.5,bay,trim)
    // The two low bits of blue select glazing bars. Match the larger,
    // projecting sash members to the fine divisions drawn on the glass.
    const frame=palace?(main?3:seed%2?2:0):style===GEORGIAN?(main?0:2):
     terrace?(main?2:code%2):style===MANSION?(main?3:code%2):0
    const suite=k===0&&offices?.[j]
    if(suite&&suite.slot&&!arch){
     // Stop the capture at the top light: the camera only covers 3.27 m.
     const stop=Math.min(b,y+3.12),centre=(stop+a)*.5
     pane(s,centre,wide,stop-a,.019,displayTint(suite.offset,centre-y,suite.light),suite.slot)
     if(b-stop>.035){
      pane(s,(b+stop)*.5,wide,b-stop,.019,displayTint(0,3,suite.light),33)
      solid(false,s,stop,wide,.079,.102,.051,dark,IRON)
     }
    }else if(modern){
     // Store the signed room offset in centimetres, plus a shared seed
     // for furnishings and lamp brightness. Blue retains the metal tint.
     const offset=pair&&roomBay+1<n?Math.round(pitch*50)*(j%2?-1:1):0
     const key=(seed+roomBay*43+k*71+roomBay*k*9)&255
     pane(s,c,wide,ht,.019,(128+offset)<<16|key<<8|(dark&252),style+(lit?8:0))
    }else pane(s,c,wide,ht,bay+.019,(dark&0xfffffc)|frame,(lit?8:0)+style+(arch?40:0))
    if(modern||slab){
     const fin=modern&&j===end-1
     const depth=fin?.286:slab?.195:.103
     const spandrel=modern&&k?.482:.148
     // Mullions run uninterrupted to the eaves. At the slab edges only
     // break the apron at the larger fins, keeping spans local for culling.
     if(!post){
      const stop=k||step>=1.56?top:deck
      solid(false,s+pitch*.5-.04,(sill+stop)*.5,fin?.119:.074,stop-sill,depth,depth*.5-.003,fin?skin:dark,IRON)
      post=true
     }
     const grouped=k>0&&(end-start)*pitch<18
     if(!grouped||j===start){
      const centre=grouped?(start+end)*pitch*.5:s,span=grouped?(end-start)*pitch:pitch
      solid(false,centre,a-spandrel*.5,span,spandrel,.092,.042,slab?wall:skin,slab?layer:IRON)
     }
     if(slab||seed%3===0||fin)solid(true,s,b-.373,wide,.052,.132,.061,dark,IRON)
     else solid(true,s,a-.058,pitch,.047,.184,.088,dark,IRON)
    }else{
     const jamb=arch?.148:mill?.068:ashlar?.087:palace?main?.172:.114:plainBrick?.071:.108
     const d=imperial?.267:palace?.182:.118
     for(const r of [-1,1]){
      solid(false,s+r*(wide+jamb)*.5,arch?(a+spring)*.5:c,jamb,arch?spring-a:ht+.037,d,bay+d*.5-.003,brick&&!plainBrick?trim:wall,brick&&!plainBrick?STONE:layer)
      solid(true,s+r*(wide*.5-.026),arch?(a+spring)*.5:c,.061,arch?spring-a:ht,.068,bay+.052,dark)
     }
     if(k===1&&classic&&front&&!imperial&&(seed+j*5)%9<2&&wide>1.23){
      sillPlanter(solid,s,a+.021,wide-.22,bay+.198,seed+j)
     }
     // Outer reveal, upper moulding, drip and sash.
     solid(false,s,a-.072,wide+.38,.141,d+.097,bay+d*.5+.045,trim,STONE)
     if(!arch)solid(false,s,b+.086,wide+.265,.174,d+.01,bay+d*.5,plainBrick?0x463831:brick?trim:wall,plainBrick?layer:brick?STONE:layer)
     if(pediment&&k===1&&middle&&floors>=5){
      // Triangular hoods over the principal bays.
      // Set the rake from the available space below the upper sill.
      const w=Math.min(wide+.514,pitch-.334)
      const start=b+.308,rise=Math.min(.205*w,deck+.251-start)
      const angle=Math.atan2(rise,w*.5),rake=Math.hypot(w*.5,rise)
      solid(false,s,start,w+.054,.103,.416,.196,trim,STONE)
      for(const r of [-1,1]){
       solid(false,s+r*w*.25,start+rise*.5,rake+.022,.092,.371,.177,trim,STONE,r*angle)
       solid(true,s+r*w*.41,start-.128,.118,.173,.335,.153,trim,STONE)
      }
      solid(true,s,start+.108,.185,.123,.142,.119,wall,layer)
     }else if(palace&&!arch&&k<4&&(main||seed%2)){
      solid(true,s,b+.198,wide+.491,.071,d+.122,bay+.137,trim,STONE)
      solid(true,s,b+.24,.233,.173,d+.162,bay+.143,trim,STONE)
     }
     solid(true,s,c,wide,.049,.043,bay+.043,dark)
     if(frame!==1&&frame!==2)solid(true,s,c,.042,ht,.045,bay+.043,dark)
     if(classic&&k===1&&front&&ht>1.35&&(imperial&&!edge||main&&style!==GEORGIAN||style===MANSION&&edge&&code%3===1||terrace&&code%7===1)){
      solid(false,s,a-.103,wide+.512,.155,.584,bay+.283,trim,STONE)
      for(const rise of [.025,.721])solid(false,s,a+rise,wide+.39,.043,.055,bay+.515,0x121113,IRON)
      for(let o=0;o<=13;o++)solid(true,s+(o/13-.5)*(wide+.34),a+.389,.027,.772,.024,bay+.515,0x121113,IRON)
      for(const r of [-1,1]){
       const end=s+r*(wide+.34)*.5
       solid(true,end,a+.721,.04,.04,.527,bay+.262,0x161312,IRON)
       for(let n=1;n<4;n++)solid(true,end,a+.386,.027,.756,.026,bay+.13*n,0x101217,IRON)
      }
     }
    }
   }
   const atticWidth=Math.min(1.53,pitch*(middle?.56:.467))
   const margin=atticWidth*.5+.224
   const ceiling=count>0?Math.min(riseAt(s-margin),riseAt(s+margin)):0
   if(ceiling>1.89&&pitch>1.63){
    const lower=top+Math.min(.667,.488+(ceiling-1.89)*.12)
    const upper=Math.min(lower+1.91,top+ceiling-.461),height=upper-lower
    const centre=(lower+upper)*.5
    pane(s,centre,atticWidth,height,.019,(dark&0xfffffc)|2,style+((seed+j*3)%11<2?8:0))
    for(const r of [-1,1]){
     solid(false,s+r*(atticWidth*.5+.063),centre,.123,height,.171,.08,wall,layer)
     solid(true,s+r*(atticWidth*.5-.026),centre,.052,height,.066,.049,dark)
    }
    solid(false,s,lower-.072,atticWidth+.388,.144,.271,.129,trim,STONE)
    solid(false,s,upper+.078,atticWidth+.28,.155,.194,.091,trim,STONE)
    solid(true,s,centre,atticWidth,.043,.044,.052,dark)
    if(middle)solid(true,s,upper+.179,atticWidth+.433,.064,.31,.146,trim,STONE)
   }else if(roof===1&&classic&&front&&pitch>2.11&&(n<3?j%2===seed%2:middle)){
    // At a hipped corner the surveyed roof can rise vertically from the
    // eave. The front of the dormer must clear this face as well as the slope.
    const w=Math.min(pitch*.481,palace?1.287:1.093)
    const out=count>0?.329:0
    solid(false,s,top+.766,w+.214,1.55,1.87,out-.93,0x36383b,SLATE)
    pane(s,top+.816,w,1.245,out+.027,(dark&0xfffffc)|2,style)
    solid(false,s,top+.165,w+.259,.092,.207,out+.048,trim,STONE)
    for(const r of [-1,1])solid(true,s+r*(w+.06)*.5,top+.814,.072,1.25,.122,out+.041,trim,STONE)
    solid(false,s,top+1.519,w+.349,.128,2.04,out-.884,0x26272b,SLATE)
    solid(true,s,top+1.466,w+.302,.083,.182,out+.064,trim,STONE)
   }else if((j===0||terrace&&j===start&&plot%2===0)&&front&&length>5){
    if(classic&&roof||brick){
     solid(false,s,top+1.23,1.29,2.57,.74,-.91,0x664032,1)
     solid(false,s,top+2.565,1.461,.168,.853,-.91,0x66503a,STONE)
     for(const r of [-1,0,1]){
      solid(false,s+r*.407,top+2.892,.249,.533,.244,-.91,0x793e25,1)
      solid(true,s+r*.407,top+3.18,.281,.094,.285,-.91,0x75361a,1)
     }
    }else if(!roof&&length>12){
     solid(false,s+3,top+.706,4.28,1.412,2.38,-2.8,0x4c5055,IRON)
     for(let k=0;k<6;k++)solid(true,s+3,top+.251+k*.18,4.17,.091,.162,-1.59,0x1f2325,IRON)
    }
   }
  }
 }
 const batches:Elevations=[]
 if(glazing.matrix.length)batches.push(pack(glazing,0,0,0))
 for(const {order,detail,x,z} of cells.values()){
  if(order.matrix.length)batches.push(pack(order,x,z,139))
  if(detail.matrix.length)batches.push(pack(detail,x,z,68))
 }
 return batches
}
