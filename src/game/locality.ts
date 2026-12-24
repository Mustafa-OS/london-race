import type {Graph} from './places'

// Approximate neighbourhoods, not administrative ward boundaries. Keep the
// two banks separate where the river bends sharply beneath Waterloo Bridge.
const north:[string,number,number][]=[
 ['Bayswater',-3710,-1480],['Marble Arch',-2570,-1380],['Hyde Park',-3200,-749],
 ['Hyde Park',-2470,-675],['Knightsbridge',-3120,-53],['Hyde Park Corner',-2215,-168],
 ['Belgravia',-2030,273],['Mayfair',-1935,-948],['Mayfair',-1570,-1330],
 ['Green Park',-1660,-395],['Buckingham Palace',-1444,56],['St James’s',-1040,-700],
 ['St James’s Park',-882,-282],['Westminster',-538,110],['Westminster',-212,-69],
 ['Whitehall',-423,-437],['Charing Cross',-372,-730],['West End',-833,-956],
 ['Soho',-1000,-1390],['Leicester Square',-528,-1187],['Covent Garden',-211,-1320],
 ['Embankment',-46,-798],['Strand',130,-1044],['Aldwych',205,-1382],
 ['Temple',583,-1263],['Fleet Street',921,-1521],['Blackfriars',1202,-1257],
 ['City of London',1667,-1432],['City of London',1960,-1197],['Bank',2186,-1430],
 ['Monument',2440,-1133],['Fenchurch Street',2700,-1428],['Tower Hill',3026,-1032],
 ['Aldgate',3232,-1524],['St Katharine Docks',3404,-774]
]
const south:[string,number,number][]=[
 ['Lambeth',255,268],['Lambeth North',690,187],['Waterloo',508,-250],
 ['South Bank',163,-252],['South Bank',554,-709],['South Bank',878,-843],
 ['Southwark',1108,-353],['Bankside',1483,-775],['Bankside',1843,-702],
 ['Borough',1950,-131],['London Bridge',2374,-509],['Bermondsey',2931,-167],
 ['Shad Thames',3256,-423]
]
export function neighbourhood(x:number,z:number){
 const bank=z>100?5:z> -524?-25-z*.32:z> -1004?143+(-524-z)*1.055:Infinity
 const southSide=x<650?x>bank:x<1960?z> -1004:z> -1004+(x-1960)*.293
 let score=Infinity,name=''
 for(const [label,u,v] of southSide?south:north){
  const distance=(u-x)**2+(v-z)**2
  if(distance<score){score=distance;name=label}
 }
 return name
}

// Bin the named road graph once. Prefer the current street through a
// junction, then the road aligned with our heading if two overlap.
export function streetFinder({nodes,edges,names=[]}:Graph){
 const bins=new Map<number,number[]>()
 const cell=(v:number)=>Math.floor(v/54)
 for(let i=0;i<edges.length;i++){
  const [a,b,,level,,id]=edges[i]
  if(level<0||!names[id])continue
  const [x,z]=nodes[a],[u,v]=nodes[b]
  for(let j=cell(Math.min(x,u)-16);j<=cell(Math.max(x,u)+16);j++)
   for(let k=cell(Math.min(z,v)-16);k<=cell(Math.max(z,v)+16);k++){
    const key=j*1024+k
    if(!bins.has(key))bins.set(key,[])
    bins.get(key)!.push(i)
   }
 }
 return (x:number,z:number,angle:number,last='')=>{
  const dx=Math.sin(angle),dz=Math.cos(angle)
  let best=16,name=''
  for(const i of bins.get(cell(x)*1024+cell(z))??[]){
   const [a,b,w,,,id]=edges[i]
   const [px,pz]=nodes[a],u=nodes[b][0]-px,v=nodes[b][1]-pz
   const d=u*u+v*v
   if(d<.04)continue
   const t=Math.max(0,Math.min(1,((x-px)*u+(z-pz)*v)/d))
   const dist=Math.hypot(x-px-t*u,z-pz-t*v)
   if(dist>Math.min(16,w/2+8))continue
   const score=dist+3*(1-Math.abs(dx*u+dz*v)/Math.sqrt(d))-(last===names[id]?2:0)
   if(score<best){name=names[id];best=score}
  }
  return name
 }
}
