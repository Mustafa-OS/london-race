// Closed event only. A removable two-lane race deck sits above the
// footbridge's handrails, following its profile between the two piers.
// Stations are east, south and elevation in the game's metre grid.
export const stages:[number,number,number][]=[
 [1577.11,-1286.45,11.64],[1569,-1286.63,11.59],[1564,-1285.8,11.57],
 [1560,-1283,11.61],[1557.8,-1278,11.69],[1557.1,-1271,11.84],
 [1557.12,-1250,12.17],[1556.25,-1189.27,12.95],[1555.75,-1155,14.24],
 [1555.28,-1121.8,15.47],[1555.08,-1108.3,15.86],[1554.79,-1087.77,15.81],
 [1554.29,-1053.55,15.6],[1553.9,-1026.18,15.31],[1553.6,-1005.64,15.04],
 [1553.23,-980,14.74],[1553.05,-967,14.37],[1552.59,-935,12.88],
 [1552.31,-916,11.95],[1552,-900,11.34],[1551,-889,11.05],
 [1548,-881,10.86],[1543,-875,10.65],[1536,-871,10.44],[1527,-869,10.15],
 [1506,-868,9.55],[1470,-867,8.36],[1440,-866,7.38],[1423,-863.5,6.8],
 [1416,-860,6.23],[1408,-853,5.46],[1401.46,-850.49,4.9]]
export const tieIn:[number,number,number][]=[
 [1141.25,-1182.8,9.77],[1138.95,-1187,9.65],[1135.4,-1194,9.49],[1132.92,-1202.12,9.37]]
export const halfDeck=4.12
function build(path:typeof stages){return path.slice(1).map(([x,z,y],i)=>{
 const [a,b,h]=path[i],dx=x-a,dz=z-b
 return {a,b,h,dx,dz,dy:y-h,len:Math.hypot(dx,dz)}
})}
const bridge=build(stages),slab=build(tieIn)
export function trackDeck(x:number,z:number){
 const ramp=x>1127&&x<1148&&z>=-1206&&z<=-1182.7
 const segments=ramp?slab:bridge
 if(!ramp&&(x<1395||x>1584||z< -1293||z> -844||x<1544&&z< -894))return
 let near=49,index=-1,t=0
 for(let i=0;i<segments.length;i++){
  const {a,b,dx,dz,len}=segments[i]
  const along=((x-a)*dx+(z-b)*dz)/(len*len)
  if(i===0&&along<0||i===segments.length-1&&along>1)continue
  const u=Math.max(0,Math.min(1,along))
  const d=(x-a-dx*u)**2+(z-b-dz*u)**2
  if(d<near){index=i;near=d;t=u}
 }
 if(index<0)return
 const s=segments[index]
 return {y:s.h+s.dy*t,d:Math.sqrt(near),index}
}
