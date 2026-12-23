// Local wall coordinates in metres. The normal points out towards the street.
// Reuse the existing instance batches for all of the joinery and ironwork.
type Box=(fine:boolean,s:number,y:number,w:number,h:number,d:number,f:number,col:number,slot?:number,turn?:number)=>void
type Pane=(s:number,y:number,w:number,h:number,f:number,col:number,slot:number)=>void
const STONE=5,IRON=9,BRASS=10,PAINT=24,LIGHT=25
const rail=0x0a0e10
const doors=[0x0b2322,0x111a26,0x2f080a,0x050608,0x081b0e,0x33281a,0x0e1929,0x0a0806]
const tiles=[0xa8a192,0x8b7b6d,0x716a63,0x60534b]

// A terrace with several addresses is sometimes a single contiguous outline.
export function houseDoors(n:number,style:number,seed:number,pitch:number,h:number){
 const terraced=style<2&&n>=6&&h<28&&pitch<3.35
 // Multiple stair cores on mansion blocks, periodic lobbies in offices.
 // Reserve a full bay either side of each doorway for the window reveals.
 if(!terraced&&style<=4&&n>=10&&n*pitch>=32){
  const spacing=style===2?17:style===4?13:23
  const count=Math.min(Math.floor(n/4),Math.max(2,Math.round(n*pitch/spacing)))
  const entries=new Set<number>()
  for(let i=0;i<count;i++)entries.add(Math.floor((i+.5)*n/count))
  return entries
 }
 const regular=terraced?Math.max(1,Math.round(n/(style===1?3:3.36))):1
 const door=seed%3===1?0:seed%3===0?n-1:Math.floor(n/2)
 const entries=new Set<number>()
 if(regular===1)entries.add(door)
 else for(let k=0;k<regular;k++){
  const left=Math.round(k*n/regular)
  const right=Math.round((k+1)*n/regular)-1
  entries.add((seed+k)%2===1&&right-left>=3?right-1:left)
 }
 return entries
}

// Shared with the worker's collision strips. Column centres must move with
// the width of the doorway, particularly at the narrow end of a terrace.
export function columnOffset(space:number,pitch:number,height:number,style:number,seed:number){
 if(space<=2.04||pitch<=2.1||height<2.91)return 0
 if(style!==0&&style!==3&&!(style===2&&seed%3===1))return 0
 return Math.min(style===0?1.22:1.51,pitch*.592)*.5+.222
}

// Join neighbouring bays into a reception area and consulting rooms.
// In wall coordinates the texture's horizontal axis runs from right to left.
// Leave the door on its own opening, centred on the same reception desk.
export function officeFloor(n:number,pitch:number,entries:Set<number>|undefined,style:number,seed:number){
 const rooms:{slot:number,offset:number,light:number}[]=[]
 const count=Math.min(4,Math.max(1,Math.floor(6.6/pitch)))
 let index=0
 for(let j=0;j<n;j++){
  if(entries?.has(j))continue
  const side=entries?.has(j-1)?-1:entries?.has(j+1)?1:0
  if(style===5&&side&&pitch<2.39){
   rooms[j]={slot:56+style,offset:pitch*side,light:207}
   continue
  }
  let end=j+1
  while(end<n&&end-j<count&&!entries?.has(end)&&!(style===5&&entries?.has(end+1)))end++
  // Vary a reading room, art-lined lounge and ordinary workstations along
  // the street. Keep each run continuous in scale, light and perspective.
  const suite=(seed+index)%5
  const slot=suite===1?64+style:suite===4?72+style:0
  const light=105+((seed+index*59)%114)
  const roomToShift=Math.max(0,(6.73-(end-j)*pitch)*.5)
  const shift=Math.min(roomToShift,1.19)*(((seed+index*19)%17)/8-1)
  const centre=(end+j-1)*.5+shift/pitch
  for(let k=j;k<end;k++)rooms[k]={slot,offset:(centre-k)*pitch,light}
  j=end-1
  index++
 }
 return rooms
}

export function entrance(solid:Box,pane:Pane,x:number,ground:number,head:number,pitch:number,space:number,seed:number,
 style:number,trim:number,brass:number){
 const glazed=style===5||style===6
 const paint=glazed?0x0b171e:doors[seed%doors.length]
 const portico=columnOffset(space,pitch,head-ground,style,seed)
 const w=Math.min(glazed?2.78:style===0?1.22:1.51,pitch*(glazed?.91:.592))
 const step=space>1.71&&!glazed?.174:0
 const floor=ground+step
 const b=Math.min(head-.293,ground+(style===3?3.121:2.78))
 const h=b-floor
 if(h<1.492)return
 const sill=tiles[seed%4]
 const reach=portico?1.181:Math.min(.479,space-.366)
 const center=floor+h*.5
 const transom=b-Math.min(.458,.196*h,Math.max(.156,h-2.01))
 const panelH=transom-floor
 const jamb=style===1?.101:glazed?.076:.164
 const side=w/2+jamb/2
 // Threshold, stone slabs and risers. The lower riser enters sloping paving.
 solid(false,x,floor-.21,w+2*jamb,.439,reach,reach*.5,sill,STONE)
 if(step){
  solid(false,x,floor-.235,w+2*jamb+.16,.32,reach+.269,reach*.5+.135,sill,STONE)
  solid(true,x,floor-.093,w+2*jamb+.214,.048,.121,reach+.242,trim,STONE)
 }
 solid(false,x,center,w,h,.058,.023,paint)
 if(glazed){
  // A single view through the paired leaves keeps the reception desk
  // continuous. Glass doors should never inherit a closed office blind.
  pane(x,floor+panelH*.52,w*.927,panelH*.914,.068,displayTint(0,panelH*.52,207),34)
  solid(false,x,floor+.096,w,.156,.073,.052,0x504b44,IRON)
  for(const r of [-1,1]){
   solid(false,x+r*.033,center,.049,h,.086,.096,paint,IRON)
   solid(true,x+r*.117,floor+1.079,.032,.582,.035,.219,brass,BRASS)
   for(const y of [.807,1.35])solid(true,x+r*.117,floor+y,.03,.035,.141,.154,brass,BRASS)
   if(panelH>1.72)for(let k=0;k<5;k++){
    solid(true,x+r*w*(.147+k*.064),floor+1.441,.038,.038,.009,.075,0x9d9d92)
   }
  }
 }else{
  for(const r of [-1,1]){
   for(const [f,portion] of [[.246,.314],[.556,.147],[.799,.261]]){
    const height=panelH*portion
    const width=w*.34,side=x+r*w*.215,y=floor+panelH*f
    solid(true,side,y,width,height,.036,.057,0x070503,PAINT)
    solid(true,side,y,width-.041,height-.04,.029,.081,paint)
    solid(true,side,y,width-.091,height-.099,.038,.101,paint)
   }
  }
  solid(true,x,floor+panelH*.43,.327,.071,.054,.097,brass,BRASS)
  solid(true,x,floor+panelH*.43,.281,.027,.039,.131,rail,IRON)
  solid(true,x+w*.415,floor+panelH*.517,.065,.217,.028,.084,brass,BRASS)
  solid(true,x+w*.415,floor+panelH*.532,.062,.067,.095,.151,brass,BRASS)
  solid(true,x,floor+panelH*.756,.097,.147,.033,.086,brass,BRASS)
  for(let i=0;i<8;i++){
   const t=i*Math.PI/4
   solid(true,x+.062*Math.cos(t),floor+panelH*.73+.062*Math.sin(t),.023,.054,.025,.123,brass,BRASS,t)
  }
 }
 pane(x,(b+transom)*.5,w-.071,b-transom-.037,.057,glazed?displayTint(0,2.55,193):paint,glazed?33:seed%3===0?12:4)
 solid(false,x,transom,w,.077,.141,.071,paint)
 for(const side of [-1,1])solid(true,x+side*w*.26,(b+transom)/2,.021,b-transom,.042,.092,paint)
 if(!glazed&&w>.76&&b-transom>.185){
  solid(false,x,(b+transom)*.5,.353,.175,.047,.084,paint)
  pane(x,(b+transom)*.5,.306,.153,.114,brass,219+seed%32)
 }
 for(const r of [-1,1]){
  const a=x+side*r
  solid(false,a,center,jamb,h+.104,glazed?.116:.32,glazed?.06:.139,glazed?paint:trim,glazed?IRON:STONE)
  if(glazed)continue
  for(const y of [floor+.039,b-.079])solid(false,a,y,jamb+.074,.182,.422,.191,trim,STONE)
  if(portico){
   // Paired Tuscan columns with projecting bases, capitals and neck mouldings.
   const u=x+r*portico
   solid(false,u,center,.247,h,.241,.899,trim,STONE)
   for(const a of [-.113,-.071,.071,.113])solid(true,u+a,center,.05,h-.568,.033,1.028,trim,STONE)
   for(const [rise,span,ht] of [[.033,.402,.176],[.171,.324,.098],[.24,.304,.038]]){
    for(const sign of [1,-1])solid(false,u,sign===1?floor+rise:b-rise,span,ht,span,.899,trim,STONE)
   }
  }
 }
 const depth=portico?1.258:glazed?.87:.481
 const topWidth=Math.min(w+(portico?1.052:.632),pitch-.042)
 solid(false,x,b+.069,topWidth,.155,depth,depth/2-.01,glazed?paint:trim,glazed?IRON:STONE)
 solid(true,x,b+.174,topWidth+.062,.069,depth+.078,depth/2+.029,glazed?paint:trim,glazed?IRON:STONE)
 if(portico||glazed){
  solid(true,x,b-.021,glazed?topWidth*.82:.326,.038,.215,.639,0xffddb2,LIGHT)
  if(glazed&&topWidth>.93){
   // Deep bronze fascia, recessed address and a pair of lit door jambs.
   const face=depth+.02
   solid(false,x,b+.069,topWidth,.209,.079,face,paint,IRON)
   solid(true,x,b+.168,topWidth,.019,.032,face+.041,brass,BRASS)
   pane(x,b+.068,.357,.173,face+.045,0xffe5bc,219+seed%32)
   for(const r of [-1,1]){
    const s=x+r*side
    solid(false,s,center,jamb+.039,h,.205,.098,paint,IRON)
    solid(true,s,center,.018,h-.21,.016,.206,brass,BRASS)
    solid(true,s,floor+1.54,.041,.232,.036,.223,0xe7c998,LIGHT)
   }
  }
  if(portico&&head-b>.357){
   const angle=.232
   for(const r of [-1,1]){
    solid(true,x+r*topWidth*.245,b+.242+topWidth*.058,topWidth*.518,.076,.209,depth-.062,trim,STONE,r*angle)
   }
  }
 }else if(style===1&&space>1.46&&h>2.06){
  const p=x+side+.198
  solid(false,p,floor+1.879,.081,.172,.319,.14,rail,IRON)
  solid(true,p,floor+1.773,.186,.218,.169,.318,0xffd395,LIGHT)
  for(const y of [1.662,1.908])solid(true,p,floor+y,.221,.049,.214,.318,rail,IRON)
 }
}

// Drapery, inset balcony rails and the bays of long brick hotel elevations.
export function mansion(solid:Box,x:number,y:number,top:number,pitch:number,n:number,seed:number,trim:number){
 const col=seed%3===1?0x644531:0x554636
 const every=seed%2===0?3:4
 for(let j=0;j<=n;j+=every){
  const end=Math.min(n,j+every)
  const a=x+j*pitch+.109,w=(end-j)*pitch
  if(w<1.4)continue
  solid(false,a,(y+top)*.5,.203,top-y,.15,.063,col,1)
  const s=a-.109+w*.5
  if((j/every)%2===0){
   solid(false,s,top+.148,w-.29,.48,.306,.066,col,1)
   solid(false,s,top+.435,w-.11,.117,.394,.081,trim,STONE)
   for(const r of [-1,1]){
    solid(true,s+r*(w*.5-.287),top+.154,.273,.51,.339,.064,trim,STONE)
   }
  }
  if(j%2===1){
   solid(false,s,y+.094,w-.287,.31,.316,.134,trim,STONE)
   for(const r of [-1,1])solid(true,s+r*w*.256,y+.397,.126,.321,.139,.061,trim,STONE)
  }
 }
}

export function hopper(solid:Box,x:number,base:number,top:number,seed:number){
 const height=top-base
 if(height<2.5)return
 const colour=seed%3===0?0x25201c:rail
 const z=.237
 solid(false,x,base+height*.5,.092,height,.11,z,colour,IRON)
 for(let a=base+.28;a<top-.11;a+=2.134){
  solid(true,x,a,.138,.052,.147,z,colour,IRON)
  solid(true,x,a,.187,.024,z,.5*z,colour,IRON)
 }
 solid(true,x,base+.133,.137,.228,.137,z,colour,IRON)
 solid(false,x,top-.15,.269,.241,.276,z,colour,IRON)
 solid(true,x,top-.024,.316,.056,.347,z,colour,IRON)
}

// Retractable fabric awnings and matching valances project over the counter.
export function canopy(solid:Box,x:number,y:number,w:number,seed:number,paint:number,height=3.4){
 const stripe=seed%2===0
 const textile=[0x4a0c10,0x083522,0x18202d,0x664327,0x272326][seed%5]
 const n=stripe?Math.max(4,Math.round(w/.238)):1
 const reach=Math.min(1.473,.941+(height-2.63)*.338)
 const drop=Math.min(reach*(.497+seed%4*.069),height-2.502)
 const pitch=drop/reach,centre=.21+reach*.5,rise=y-drop*.5
 // Slot 26 shears a panel in the wall-normal direction. The valance
 // stays plumb at the outer edge, with clearance on low shop fronts.
 solid(false,x,rise,w,.048,reach,centre,textile,26,pitch)
 solid(false,x,y-.09,w,.163,.137,.218,paint,IRON)
 for(let j=0;j<n;j++){
  const s=x+((j+.5)/n-.5)*w
  const col=j%2===1?0xc49465:textile
  solid(true,s,y-drop-.074,w/n,.177,.054,.21+reach,col)
  if(j%2===1)solid(true,s,rise,w/n,.057,reach,centre,col,26,pitch)
 }
 for(const r of [-1,1]){
  const s=x+r*(w/2-.046)
  solid(true,s,rise-.051,.048,.063,reach,centre,paint,26,pitch)
  solid(true,s,y-drop-.071,.052,.139,.092,.171+reach,paint,IRON)
 }
}

// Coordinates refer to the 8.72 × 3.27 m capture plane of the display
// camera. Break very wide shop windows at a pier, never within a pane.
export function displayTint(centre:number,height:number,brightness:number){
 const u=Math.max(.02,Math.min(.98,.5+centre/8.72))
 const v=Math.max(.02,Math.min(.98,.5+(1.639-height)/3.27))
 return Math.round(255*u)<<16|Math.round(255*v)<<8|brightness
}

// Traditional timber shop windows are deep enough for a projecting sill,
// glazing beads and a small cast gallery. Keep all metalwork within the
// projecting pier, even on alleys where there is no space for an awning.
export function displayCase(solid:Box,x:number,sill:number,head:number,w:number,code:number,
 paint:number,brass:number,pub:boolean){
 if(w<1.02||head-sill<1.24)return
 const width=w-.208,edge=width/2
 const oak=code%2?0x3e2417:0x24120d
 solid(true,x,sill+.057,w-.18,.043,.176,.122,oak)
 solid(true,x,sill+.077,w-.191,.014,.025,.207,brass,BRASS)
 solid(true,x,head-.065,width,.049,.075,.0705,paint)
 solid(true,x,head-.093,width,.016,.029,.108,brass,BRASS)
 if(pub){
  // Projecting corbels flanking the stained transom.
  for(const side of [-1,1]){
   const s=x+side*(edge-.063)
   solid(true,s,head-.173,.119,.149,.107,.093,paint)
   solid(true,s,head-.134,.148,.035,.137,.111,oak)
   solid(true,s,head-.199,.067,.067,.026,.154,brass,BRASS,.785)
  }
 }else{
  const railY=sill+(code%2?.286:.209)
  solid(true,x,railY,width,.021,.024,.172,brass,BRASS)
  const n=Math.max(1,Math.round(width/.97))
  for(let i=0;i<=n;i++){
   const s=x+(i/n-.5)*(width-.053)
   const rise=railY-sill-.054
   solid(true,s,railY-rise/2,.019,rise,.02,.172,brass,BRASS)
   solid(true,s,railY+.009,.033,.03,.033,.172,brass,BRASS)
  }
 }
}

// Hang the menu on two clips and wires from the transom. Keep it clear
// of the iron bars so they don't cut through the type.
export function menuCase(solid:Box,x:number,sill:number,head:number,w:number,brass:number,code:number){
 if(w<=.85||head-sill<1.41)return
 const y=sill+.913,s=x-Math.min(w*.25,w*.5-.324)
 const dark=code%3===2
 const paper=dark?0x0c1915:0xc8b796,ink=dark?0xe6dcc3:0x171614
 const drop=head-y-.206
 for(const sign of [-1,1]){
  const u=s+.163*sign
  solid(true,u,head-drop*.5,.012,drop,.012,.112,brass,BRASS)
  solid(true,u,y+.294,.041,.065,.043,.116,brass,BRASS)
 }
 solid(true,s,y,.44,.601,.03,.113,brass,BRASS)
 solid(true,s,y,.401,.568,.021,.131,paper)
 solid(true,s,y+.203,.25,.038,.012,.148,ink)
 for(let row=0;row<9;row++){
  const height=y+.121-row*.041
  solid(true,s-.054,height,.161+.034*Math.sin(row*5+code),.012,.012,.148,ink)
  solid(true,s+.135,height,.044,.012,.012,.148,ink)
 }
}

export function shopDoor(solid:Box,pane:Pane,x:number,w:number,sill:number,top:number,
 paint:number,brass:number,etching:number,code:number,brightness:number,pub:boolean){
 const h=top-sill,centre=(top+sill)/2
 const pair=w>1.62,span=pair?(w>2.06?1.98:w):(w>1.21?1.13:w),leaf=pair?span/2:span
 const kick=Math.min(h*.38,pub?.753:code%3===1?.535:.302)
 // Dark side lights, solid raised panels below the glass, exposed threshold.
 // The view through the leaves looks into a lobby behind the display.
 const side=(w-span)/2
 for(const r of [-1,1]){
  const end=x+r*span*.5
  if(side>.04){
   const c=end+r*side*.5
   pane(c,centre,side,h,.029,displayTint(-r*(span+side)*.5,h/2,brightness),33)
   solid(false,c,sill+kick/2,side,kick,.15,.072,paint)
  }
  solid(false,end-r*.033,centre,.078,h,.147,.069,paint)
  solid(true,end-r*.086,centre,.018,h,.018,.135,brass,BRASS)
 }
 pane(x,centre,span,h,.024,displayTint((code%7-3)*.46,h/2,brightness),32)
 solid(false,x,sill+kick/2,span,kick,.092,.041,paint)
 solid(false,x,sill+kick,span,.073,.151,.073,paint)
 solid(true,x,sill+.093,span-.151,.087,.022,.097,brass,BRASS)
 if(pair)solid(false,x,centre,.121,h,.125,.065,paint)
 for(let j=0;j<(pair?2:1);j++){
  const c=x+(pair?j-.5:0)*leaf,grip=c+(j?-.5:.5)*(leaf-.26)
  if(kick>.4){
   solid(true,c,sill+kick*.581,leaf-.218,kick-.268,.038,.098,0x070807)
   solid(true,c,sill+kick*.581,leaf-.277,kick-.333,.041,.106,paint)
  }
  const y=sill+Math.min(1.085,h*.564)
  solid(true,grip,y,.062,.434,.03,.051,brass,BRASS)
  solid(true,grip,y,.036,.412,.036,.173,brass,BRASS)
  for(const lift of [-.179,.179])solid(true,grip,y+lift,.03,.035,.121,.118,brass,BRASS)
  if(j===0&&h>1.82){
   const width=Math.min(.438,leaf*.514)
   pane(c,sill+1.528,width,width*.824,.039,0xeee4bd,etching)
  }
 }
}

export function sillPlanter(solid:Box,s:number,y:number,w:number,d:number,seed:number){
 const pot=seed%2?0x402219:0x101716
 solid(true,s,y+.076,w,.146,.18,d,pot)
 solid(true,s,y+.16,w+.03,.035,.208,d,pot)
 const n=Math.round(w/.083)
 for(let j=0;j<n;j++){
  const x=s+((j+.5)/n-.5)*w,t=seed*.65+j*3.57
  const h=.122+.048*Math.sin(t*3.61)
  solid(true,x,y+.185,.114,h,.139,d,Math.sin(t)>.17?0x182807:0x3a4415,PAINT,.54*Math.cos(t))
  if(j%3!==0){
   solid(true,x,y+.176+h*.438,.056,.053,.069,d+.043,seed%3===0?0xdbada4:0x9b132a,PAINT,t*.229)
  }
 }
}
