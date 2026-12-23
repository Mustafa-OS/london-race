// Elevation schedules, in metres. Each run is derived from a measured exterior
// edge. Both glass and architectural trim use a compact instance record.
import {highStreet} from './trade'
import {houseDoors,entrance,mansion,sillPlanter,canopy,hopper} from './frontage'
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
const bright=[0xd3a961,0xcabd98,0xffd692,0xb6bcb6]
const widths=[2.55,2.38,2.98,2.74,2.38,1.62,2.62,2.25]
const sash=[.54,.52,.59,.58,.52,.97,.84,.73]
const grid=50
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
 for(const [x,z,u,v,ya,yb,top,blocked,style,finish,trim,floors,trade,seed,front,roof,district=0,plate=0,room=3,special=0] of facades){
  const length=Math.hypot(u-x,v-z)
  const dx=(u-x)/length,dz=(v-z)/length
  const wall=finish&0xffffff,layer=finish>>>24===254?0:finish>>>24
  const col=timber[seed%timber.length],metal=bright[seed%bright.length]
  const base=(ya+yb)*.5,h=top-base
  if(special?length<.46||h<.51:length<1.9||h<1.9||top-blocked<1.2)continue
  const modern=style===GLASS,slab=style===CONCRETE,palace=style===PORTLAND
  const mill=style===WAREHOUSE,brick=style===GEORGIAN||style===MANSION||style===VICTORIAN
  const classic=!modern&&!mill&&!slab
  const avenue=palace&&district===2
  const imperial=avenue||palace&&district===0&&h>17&&length>14&&seed%3===0
  const ashlar=palace&&district===1
  const shopStone=avenue||ashlar&&seed%3!==0
  const styleWidth=avenue?3.65:ashlar?2.95:widths[style]
  const dark=palace||mill||modern||slab?0x0f1214:seed%5===0?0x0b1613:0x958a78
  const wallHeight=(s:number)=>ya+(yb-ya)*s/length
  const visibleBase=blocked<base+1.05
  const n=Math.max(1,Math.min(65,Math.round(length/(styleWidth+(seed%7-3)*.115))))
  const pitch=length/n,shop=trade&&visibleBase
  const head=base+Math.max(2.42,Math.min(h-.15,h/Math.max(floors,1)*(avenue?1.385:shop?1.18:1.06)))
  const step=(top-head)/Math.max(1,floors-1)
  const lobby=front&&room>.86&&!shop&&visibleBase&&length>3
  const entries=lobby?houseDoors(n,style,seed,pitch,h):undefined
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
   const count=13
   for(let q=0;q<count;q++){
    const a=(q+.5)*Math.PI/count
    const h=q===6?.318:.211
    const r=radius+h*.46
    solid(false,s+r*Math.cos(a),y+r*Math.sin(a),2*r*Math.tan(Math.PI/(2*count))*.996,h,q===6?.29:.229,d+.112,col,STONE,Math.PI/2-a)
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
        Math.round(255*(count-1-j)/count)<<16|Math.round(255/count)<<8|221,31)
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
   if(!shop)band(Math.min(ya,yb)+.22,.65,.109,brick?0x665750:0x514b46,STONE)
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
  if(visibleBase&&classic&&front&&!shop&&length>3&&room>2.04){
   // A low wrought-iron area fence, with a gap at the steps.
   for(let j=0;j<n;j++)if(!entries?.has(j)){
    const c=(j+.5)*pitch,y=wallHeight(c)
    solid(false,c,y+.02,pitch,.21,.27,.83,0x504b42,STONE)
    for(const rise of [.25,.97])solid(false,c,y+rise,pitch,.055,.065,.83,0x0b0e10,IRON)
    const count=Math.ceil(pitch/.14)
    for(let k=0;k<count;k++){
     const s=(j+k/count)*pitch
     solid(true,s,y+.61,k===0?.067:.026,1.043,.035,.83,0x0b0e10,IRON)
     if(k%3===0)solid(true,s,y+1.15,.053,.078,.056,.83,0x24221c,IRON)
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
    const paint=timber[code%timber.length],brass=bright[code%4]
    const {name,scene,etching}=select(x+c*dx,z+c*dz,trade,code)
    const boutique=shopStone||trade===1&&palace&&code%3!==0
    const count=span<3.8?1:Math.max(2,Math.round(span/(avenue?3.74:ashlar?2.92:2.37)))
    const bay=span/count
    const entrance=code%3===1?count-1:Math.floor(count/2)
    const ah=rail-bot
    // Lintel, projecting drip and timber fascia. Centred gilt or ivory lettering.
    solid(false,c,cap-.305,span-.02,.663,.229,.112,boutique?wall:paint,boutique?layer:PAINT)
    solid(true,c,cap-.06,span-.01,.055,.06,.24,boutique?trim:brass,boutique?STONE:BRASS)
    solid(false,c,rail,span,.094,.267,.127,paint)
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
     const sill=doorway?base+.022:base+.315
     const transom=Math.min(rail-.092,base+2.44)
     if(!doorway&&room>2.29&&rail-base>2.746&&w>1.42&&
       (trade===3&&code%3!==0||trade===1&&code%7===0))canopy(solid,mid,rail-.043,w+.23,code,paint)
     // Window coordinates within one continuous display, left-to-right
     // from the street. Keep a coherent light setting for all its panes.
     const lo=Math.round(255*(count-1-j+right/bay)/count)
     const fraction=Math.round(255*w/span)
     const brightness=code%7===1?16:code%5===2?96:153+code%102
     pane(mid,(sill+rail)/2,w,rail-sill,.026,lo<<16|fraction<<8|brightness,16+scene)
     solid(false,mid,(bot+sill)/2,w,sill-bot,.143,.063,doorway?0x47423d:paint,doorway?STONE:PAINT)
     solid(true,mid,sill,w,.071,.176,.099,doorway?0x877156:paint)
     // Transom rails, casements and brass handles.
     solid(false,mid,transom,w,.081,.083,.08,paint)
     for(const r of [-1,1]){
      solid(false,mid+r*(w*.5-.038),(rail+sill)/2,.083,rail-sill,.09,.08,paint)
      solid(true,mid+r*(w*.5-.088),(rail+sill)/2,.018,rail-sill,.018,.126,brass,BRASS)
     }
     if(doorway){
      if(w>1.33&&transom-sill>1.92){
       const width=Math.min(.44,w*.258),x=mid+w*.252
       pane(x,sill+1.54,width,width*.824,.035,0xeee4bd,etching)
       for(const a of [-1,1]){
        const left=mid+a*w*.389
        for(const y of [.38,1.863])solid(true,left,sill+y,.093,.107,.042,.074,brass,BRASS)
       }
      }
      solid(false,mid,(transom+sill)/2,.088,transom-sill,.109,.078,paint)
      solid(true,mid,sill+.14,w,.233,.075,.111,paint)
      for(const dir of [-1,1]){
       solid(true,mid+dir*.103,sill+1.093,.035,.536,.038,.181,brass,BRASS)
       for(const lift of [.895,1.286])solid(true,mid+dir*.103,sill+lift,.031,.033,.133,.117,brass,BRASS)
      }
     }else if(rail-transom>.14){
      for(let k=1;k<5;k++)solid(true,mid-w/2+w*k/5,(transom+rail)*.5,.033,rail-transom,.04,.063,paint)
     }
     if(!doorway&&trade!==1&&w>.85&&j===Math.max(0,entrance-1)&&rail-sill>1.7){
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
      for(let k=1;k<=3;k++)solid(true,mid-w/2+w*k*.25,(sill+rail)/2,.032,rail-sill,.04,.054,paint)
      solid(true,mid,base+1.187,w,.045,.041,.058,paint)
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
  for(let j=0;j<n;j++){
   const s=(j+.5)*pitch,y=wallHeight(s)
   if(palace&&pitch>2.06&&front){
    const width=imperial?.484:seed%3?.205:.39
    const a=Math.max(head+(imperial?.48:.14),blocked),b=top-(floors>3?step+.35:.38)
    if(b>a+.6){
     const shaft=s-pitch*.5+width*.5
     solid(false,shaft,(a+b)*.5,width,b-a,imperial?.319:.121,imperial?.15:.056,wall,layer)
     if(imperial){
      for(const rise of [.081,.171,.337]){
       const w=width+.26-rise*.32
       solid(false,shaft,b-rise,w,.096,.436,.199,trim,STONE)
       solid(false,shaft,a+rise,w,.119,.418,.183,trim,STONE)
      }
      for(const r of [-.145,-.071,0,.071,.145])solid(true,shaft+r,(a+b)*.5,.046,b-a-.818,.054,.31,trim,STONE)
     }
     solid(true,s-pitch*.5+width*.5,b-.173,width+.132,.218,.177,.076,trim,STONE)
     solid(true,s-pitch*.5+width*.5,a+.152,width+.112,.19,.214,.101,trim,STONE)
    }
   }
   for(let k=0;k<floors;k++){
    if(!k&&shop)continue
    const sill=k?head+(k-1)*step:y
    const deck=k?sill+step:head
    if(deck<blocked+.58||deck-sill<1.56)continue
    const gate=!k&&entries?.has(j)
    let a=gate?y:sill+(modern?.15:slab?.97:k>1?.796:.632)
    const b=deck-(modern?.19:slab?.47:classic&&k===floors-1?.76:.523)
    if(b-a<.65)continue
    const c=(a+b)/2,ht=b-a
    const attic=k===floors-1&&floors>3
    const fraction=avenue?.525:ashlar?.475+(seed%5)*.018:sash[style]
    const wide=gate?Math.min(2,pitch*.728):pitch*fraction*(attic&&classic?.875:1)
    const f=gate?.027:.019
    const outing=grandBlock?(seed%2===0?3:4):3
    const bay=style===MANSION&&j%outing===1&&k<floors-1?.36:0
    if(bay){
     solid(false,s,(deck+sill)/2,wide+.427,deck-sill,bay,bay*.5,wall,layer)
     solid(false,s,deck-.065,wide+.495,.127,bay+.173,bay*.5+.085,trim,STONE)
    }
    const lit=((seed*3+j*19+k*31+(j+2)*(k+3)*11)%29)<(modern?6:3)
    if(gate){
     entrance(solid,pane,s,y,head,pitch,room,seed+j*17,style,trim,metal)
     continue
    }
    const arch=(imperial&&k===1||mill&&k===floors-1||style===STUCCO&&!k&&front)&&ht>wide*.86
    const spring=b-wide*.5
    if(arch)voussoirs(s,spring,wide*.5,bay,trim)
    pane(s,c,wide,ht,bay+f,dark,(lit?8:0)+style+(arch?40:0))
    if(modern||slab){
     solid(false,s+pitch*.5-.04,c,.076,ht+.44,.143,.07,dark,IRON)
     solid(false,s,a-.07,pitch,.148,.196,.09,slab?wall:0x151b21,slab?layer:IRON)
     solid(true,s,b-.273,wide,.057,.072,.061,dark,IRON)
    }else{
     const jamb=arch?.187:mill?.068:ashlar?.087:palace?.162:.108
     const d=imperial?.267:palace?.182:.118
     for(const r of [-1,1]){
      solid(false,s+r*(wide+jamb)*.5,arch?(a+spring)*.5:c,jamb,arch?spring-a:ht+.037,d,bay+d*.5-.003,brick?trim:wall,brick?STONE:layer)
      solid(true,s+r*(wide*.5-.026),arch?(a+spring)*.5:c,.061,arch?spring-a:ht,.068,bay+.052,dark)
     }
     if(k===1&&classic&&front&&!imperial&&(seed+j*5)%9<2&&wide>1.23){
      sillPlanter(solid,s,a+.021,wide-.22,bay+.198,seed+j)
     }
     // Outer reveal, upper moulding, drip and sash.
     solid(false,s,a-.072,wide+.38,.141,d+.097,bay+d*.5+.045,trim,STONE)
     if(!arch)solid(false,s,b+.086,wide+.265,.174,d+.01,bay+d*.5,brick?trim:wall,brick?STONE:layer)
     if(palace&&!arch&&k<4&&seed%2){
      solid(true,s,b+.198,wide+.491,.071,d+.122,bay+.137,trim,STONE)
      solid(true,s,b+.24,.233,.173,d+.162,bay+.143,trim,STONE)
     }
     solid(true,s,c,wide,.049,.043,bay+.043,dark)
     solid(true,s,c,.042,ht,.045,bay+.043,dark)
     if(classic&&k===1&&front&&(imperial||style===STUCCO||style===MANSION||seed%3===1)){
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
   if(roof&&classic&&front&&pitch>2.11&&j%2===seed%2){
    solid(false,s,top+.786,1.33,1.58,1.87,-.979,0x36383b,SLATE)
    pane(s,top+.795,1.097,1.356,-.024,0x665d53,style)
    solid(false,s,top+1.626,1.55,.134,2.04,-.91,0x26272b,SLATE)
   }else if(j===0&&front&&length>5){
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
