import {seatBanks,both,card,chrome,alloy,graphite,profile,rubber,white,type Kit} from './tubeKit'
import {poleStance,type CrowdMember} from './crowd'

// Cross sections run over the waterfall edge, seat and rolled lumbar
// pad. Last two coordinates are ambient light and distance along cloth.
type Seam=[number,number,number,number]
const pad:Seam[]=[
 [.785,.321,.28,0],[.752,.322,.44,.031],[.728,.332,.68,.057],
 [.715,.347,.83,.077],[.71,.37,.91,.102],[.71,.409,.96,.141],
 [.716,.431,1,.165],[.73,.447,1,.185],[.752,.456,1,.207],
 [.777,.459,1,.232],[.886,.453,.99,.341],[.96,.451,.94,.415],
 [1.023,.45,.84,.478],[1.076,.447,.49,.531],[1.134,.432,.29,.590],
 [1.134,.324,.27,.70]
]
const lumbar:Seam[]=[
 [1.122,.437,.33,0],[1.065,.438,.54,.06],[1.042,.461,.69,.092],
 [1.04,.513,.88,.147],[1.045,.562,.96,.196],[1.066,.679,1,.32],
 [1.069,.731,1,.372],[1.069,.767,1,.409],[1.074,.794,1,.437],
 [1.087,.816,1,.463],[1.105,.826,1,.484],[1.136,.828,.84,.515],
 [1.15,.816,.68,.534],[1.155,.795,.39,.558],[1.155,.47,.28,.88]
]
const spans=[-1,-.984,-.956,-.908,-.74,-.48,0,.48,.74,.908,.956,.984,1]
function cushion(k:Kit,s:number,z:number,path:Seam[],back:boolean,priority:boolean){
 const width=k.old?.196:.207
 // A slight cant to the warp keeps the pattern coherent across seams.
 // Alternating bays start at a different place on the bolt.
 const start=(z*1.73)%1
 const tile=k.old?.327:.366
 const fabric=priority&&!k.old?k.priority:k.cloth
 const rounded=(i:number)=>Math.min(i,spans.length-1-i)
 const location=(i:number,j:number):[number,number,number]=>{
  const a=spans[i],b=rounded(i),[x,y]=path[j]
  const tuck=[.024,.011,.004,0][b]??0
  const rim=(a*a)*.018
  const roll=back?-rim+tuck:.026*(.5-(x-.71)/.44)*tuck*44
  const rise=back?(.67-y)*6*tuck:rim*.56-tuck
  return [s*(x+roll),y+rise,z+width*a]
 }
 fabric.grid(spans.length-1,path.length-1,white,(_,v,i,j)=>location(i,j),undefined,
  (_,v,i,j)=>path[j][2]*([.39,.56,.76,.91][rounded(i)]??1)*(back?.78:.85),
  (i,j)=>[start+width*spans[i]/tile,path[j][3]/tile])
 for(const outer of both)fabric.grid(path.length-1,1,white,(_,v,i)=>
  v?[s*(back?1.137:.974),back?.62:.374,z+outer*(width-.002)]:location(outer===1?spans.length-1:0,i),
  undefined,()=>.32)
}
function armrest(k:Kit,s:number,z:number,outer:boolean){
 const {steel,body,grip,arm}=k,shade=outer?graphite:alloy
 const y=k.old?.631:.612
 // Die-cast support plate and the brightly finished moulded cap.
 body.box(rubber,s*1.118,.537,z,.09,.239,.038)
 steel.box(shade,s*.958,y-.031,z,.287,.036,.041,.46,.84)
 steel.pipe(k.old?alloy:graphite,.017,[[s*.792,y-.028,z],[s*.81,y-.04,z],[s*1.044,y-.064,z],[s*1.123,y-.14,z]],
  [0,0,1],8)
 const outline=[
  [.754,-.001,.001],[.756,.002,.014],[.763,.004,.025],[.78,.006,.032],
  [.814,.006,.033],[.892,-.002,.029],[.99,-.014,.027],[1.069,-.009,.026],[1.13,.001,.026]
 ]
 grip.grid(12,outline.length-1,arm,(u,v,i,j)=>{
  const [x,d,r]=outline[j],a=u*Math.PI*2
  return [s*x,y+d+.62*r*Math.sin(a),z+r*Math.cos(a)]
 },undefined,u=>.88+Math.sin(u*2*Math.PI)*.2)
}
function screen(k:Kit,s:number,z:number,d:number,priority:boolean){
 const {body,steel,grip,shield,ink,old,lining,art}=k,x=s*.598
 const rim=old?.622:.613
 // Half-height moulded pedestal, clear wind break and green polished edge.
 body.box(graphite,s*.967,.245,z,.436,.47,.045,.46,1)
 body.box(lining,s*.927,.478,z,.469,.059,.038,.7,.95)
 body.box(lining,s*.746,.412,z,.072,.17,.04)
 steel.rod(chrome,.019,[s*.704,.501,z],[s*1.143,.501,z],10,true)
 const outline:[number,number][]=[[rim,.507],[rim,1.789],[.615,1.838],[.637,1.869],[.71,1.866],[.948,1.741],[1.145,1.526],[1.145,.508],[rim,.507]]
 shield.grid(outline.length-1,1,white,(_,v,i)=>v?[s*.853,1.165,z]:[s*outline[i][0],outline[i][1],z])
 for(let i=1;i<outline.length-1;i++){
  const [x1,y1]=outline[i-1],[x2,y2]=outline[i]
  body.rod(0x486361,.004,[s*x1,y1,z],[s*x2,y2,z],5)
 }
 for(const y of [.637,1.538]){
  body.box(lining,s*.63,y,z,.072,.05,.025)
  steel.rod(chrome,.024,[x,y-.032,z],[x,y+.032,z],10,true)
  steel.rod(graphite,.008,[s*.643,y,z-.015],[s*.643,y,z+.015],8,true)
 }
 // A small inward crank makes space for luggage and keeps hands off
 // the polished edge of the glass.
 grip.pipe(k.rail,.017,[[x,.04,z],[x,.421,z],[x,.49,z],[x,1.66,z],
  [x,1.865,z],[s*.592,1.924,z],[s*.575,1.986,z]],[0,0,1],14)
 steel.rod(chrome,.031,[x,.031,z],[x,.121,z],14,true)
 steel.rod(graphite,.044,[x,0,z],[x,.035,z],14,true)
 steel.rod(alloy,.055,[x,0,z],[x,.013,z],14,true)
 if(priority){
  const y=old?1.423:1.51
  card(ink,art.seat,[s*.962,y,z+d*.003],[d*.109,0,0],[0,.097,0],.83)
  card(ink,art.seat,[s*.962,y,z-d*.003],[-d*.109,0,0],[0,.097,0],.83)
 }
}
export function seats(k:Kit,light:boolean){
 const {old,body,steel,grip,lining,rail}=k
 for(const s of both)for(let i=0;i<seatBanks.length;i++){
  const z=seatBanks[i],end=Math.abs(z)>6,n=end?3:5,half=n*.225
  body.box(graphite,s*1.012,.146,z,.323,.284,2*half,.29,.83)
  body.box(rubber,s*.937,.292,z,.458,.055,2*half,.67,.47)
  if(light){
   body.box(0x2b4e84,s*.941,.384,z,.44,.129,2*half,.61,1)
   body.box(0x376091,s*1.104,.643,z,.108,.402,2*half,.67,1)
   for(const d of both)grip.rod(rail,.017,[s*.6,.01,z+d*half],[s*.564,1.984,z+d*half],6)
   continue
  }
  steel.box(alloy,s*.858,.046,z,.027,.082,half*2,.24,.72)
  steel.box(chrome,s*.853,.087,z,.027,.009,half*2,.85,.72)
  body.box(lining,s*.917,.308,z,.415,.039,half*2,.69,.84)
  body.box(rubber,s*.953,.319,z,.474,.024,half*2,.47,.63)
  for(const d of both){
   const edge=z+d*(half+.032)
   if(Math.abs(edge)>8.4)continue
   screen(k,s,edge,d,d===(i%2?-1:1))
  }
  for(let j=0;j<n;j++){
   const centre=z+(j-(n-1)*.5)*.45
   const priority=j===(i%2?0:n-1)
   cushion(k,s,centre,pad,false,priority)
   cushion(k,s,centre,lumbar,true,priority)
   const edge=centre+.225
   if(j===n-1)continue
   const t=old?alloy:lining
   steel.box(t,s*1.113,.628,edge,.086,.364,.048,.57,.93)
   steel.rod(t,.02,[s*1.08,.801,edge],[s*1.147,.801,edge],10,true)
   profile(steel,chrome,s,edge,.025,[[.72,.329,.67],[.712,.392,.76],[.721,.433],[.748,.447],[.978,.445],[1.085,.429,.47]])
   if(old||j===0||j===n-2||end)armrest(k,s,edge,false)
   else steel.box(alloy,s*.852,.451,edge,.172,.01,.023)
  }
 }
}

export function passengers(old:boolean){
 const riders:CrowdMember[]=[]
 // Each tuple stores side, bay, position in half-pitches and style. The
 // central left place and the right places at +/-4m stay free to sit.
 const seating=old?
  [[1,0,-2,31],[1,0,2,12],[-1,0,-4,89],[-1,-4,0,1],[-1,-4,-4,26],[1,-4,4,15],
   [1,4,4,14],[-1,4,-2,76],[-1,4,4,27],[1,-7.725,0,51],[-1,-7.725,2,35],[1,7.725,0,44]]:
  [[-1,0,4,2],[-1,0,-4,43],[1,0,-2,73],[-1,-4,-2,28],[-1,-4,4,54],[1,-4,-4,39],
   [1,4,2,97],[-1,4,2,35],[-1,4,-4,12],[1,-7.725,2,29],[1,7.725,2,14],[-1,7.725,0,8]]
 for(const [s,z,seat,style] of seating){
  // The longest shoe reaches 0.589 m forward from this rig's seated
  // origin. Keep the entire 0.8 m aisle clear even during a head turn.
  riders.push({x:s*.962,y:0,z:z+seat*.225,yaw:-s*Math.PI/2,style,phase:style*.267,pace:0,
   scale:.89+.01*(style%7),pose:'seated'})
 }
 for(const [z,yaw,style] of [[-5.157,.69,old?50:90],[5.157,2.98,old?7:65]]){
  riders.push({...poleStance(-.598,z,yaw),y:0,style,phase:style*.36,pace:0})
 }
 return riders
}
