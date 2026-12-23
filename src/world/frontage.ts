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

export function entrance(solid:Box,pane:Pane,x:number,ground:number,head:number,pitch:number,space:number,seed:number,
 style:number,trim:number,brass:number){
 const glazed=style===5||style===6
 const paint=glazed?0x0b171e:doors[seed%doors.length]
 const portico=space>2.04&&pitch>2.1&&head-ground>=2.91&&(style===0||style===3||style===2&&seed%3===1)
 const w=Math.min(glazed?2.78:style===0?1.22:1.51,pitch*(glazed?.91:.592))
 const step=space>1.71&&!glazed?.174:0
 const floor=ground+step
 const b=Math.min(head-.293,ground+(style===3?3.121:2.78))
 const h=b-floor
 if(h<1.492)return
 const sill=tiles[seed%4]
 const reach=portico?1.181:Math.min(.479,space-.366)
 const center=floor+h*.5
 const transom=b-Math.min(.458,.196*h)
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
  for(const r of [-1,1]){
   pane(x+r*w*.239,floor+panelH*.52,w*.442,panelH*.914,.068,paint,5+(seed%4===1?0:8))
   solid(false,x+r*.033,center,.049,h,.086,.096,paint,IRON)
   solid(true,x+r*.117,floor+1.079,.032,.582,.035,.219,brass,BRASS)
   for(const y of [.807,1.35])solid(true,x+r*.117,floor+y,.03,.035,.141,.154,brass,BRASS)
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
 pane(x,(b+transom)*.5,w-.071,b-transom-.037,.057,paint,seed%3===0?12:4)
 solid(false,x,transom,w,.077,.141,.071,paint)
 for(let i=1;i<4;i++)solid(true,x+(i/4-.5)*w,(b+transom)/2,.021,b-transom,.042,.092,paint)
 for(const r of [-1,1]){
  const a=x+side*r
  solid(false,a,center,jamb,h+.104,glazed?.116:.32,glazed?.06:.139,glazed?paint:trim,glazed?IRON:STONE)
  if(glazed)continue
  for(const y of [floor+.039,b-.079])solid(false,a,y,jamb+.074,.182,.422,.191,trim,STONE)
  if(portico){
   // Paired Tuscan columns with projecting bases, capitals and neck mouldings.
   const u=x+r*(side+.14)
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
export function canopy(solid:Box,x:number,y:number,w:number,seed:number,paint:number){
 const stripe=seed%2===0
 const textile=[0x4a0c10,0x083522,0x18202d,0x664327,0x272326][seed%5]
 const n=stripe?Math.max(4,Math.round(w/.238)):1
 solid(false,x,y-.173,w,.063,.943,.664,textile)
 solid(false,x,y-.09,w,.163,.137,.218,paint,IRON)
 for(let j=0;j<n;j++){
  const s=x+((j+.5)/n-.5)*w
  const col=j%2===1?0xc49465:textile
  solid(true,s,y-.238,w/n,.167,.054,1.131,col)
  solid(true,s,y-.138,w/n,.02,.898,.674,col)
 }
 for(const r of [-1,1]){
  const s=x+r*(w/2-.046)
  solid(true,s,y-.209,.048,.083,.972,.641,paint,IRON)
  solid(true,s,y-.236,.052,.153,.116,1.099,paint,IRON)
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
