import type {Graph} from '../game/places'

// Directed lane splines sampled in a worker. All references are offsets in
// one transferable buffer, including the two spatial and route linked lists.
export const lane={
 x:0,z:1,dx:2,dz:3,length:4,next:5,previous:6,width:7,one:8,count:9,cap:10,
 rank:11,offset:12,stop:13,region:14,bridge:15,street:16,lines:17,stride:23
} as const
export type Network={points:Float32Array,heads:Map<number,number>,west:number}
type Road={
 a:number,b:number,ax:number,az:number,dx:number,dz:number,d:number,
 one:boolean,lanes:number,rank:number,width:number,limit:number,street:number,
 start:number,n:number,bridge:number,to?:Road,from?:Road
}
const {cos,sin,abs,floor,hypot,max,min}=Math
const key=(i:number,j:number)=>i*65536+j
const cell=(x:number)=>floor(x/64)
const L=lane,N=L.stride
const rank:Record<string,number>={primary:4,trunk:4,primary_link:3,trunk_link:3,secondary:3,tertiary:2,tertiary_link:2,
 unclassified:1,residential:1,living_street:1}
function alignment(a:Road,b:Road){return a.dx*b.dx+a.dz*b.dz}
function continuation(edges:Road[],road:Road){
 let best=-Infinity,to:Road|undefined
 for(const q of edges){
  const dot=alignment(road,q)
  if(q.b===road.a||dot<-.58)continue
  const preference=(q.street===road.street?.7:0)-abs(q.rank-road.rank)*.16
  const cost=dot+preference
  if(cost>best){best=cost;to=q}
 }
 return to
}
export function bakeLanes(graph:Graph,signals:number[][]):Network{
 const classes=graph.classes??[]
 const links:Road[]=[],ways=graph.nodes.map(()=>[] as Road[])
 let size=N,west=0
 for(const [a,b,width,k,one,name,kind,lanes,mph] of graph.edges){
  const priority=rank[classes[kind]]
  if(!priority||width<3.22||k<0)continue
  const [x,z]=graph.nodes[a],[u,v]=graph.nodes[b]
  const d=hypot(u-x,v-z)
  if(d<.05)continue
  const count=lanes||max(one?1:2,Math.round(width/3.43))
  const n=Math.ceil(d/2.38)
  const bridge=graph.names?.[name]==='Westminster Bridge'?2:k
  const limit=(mph>0&&mph<=70?mph:20)*.44704
  function append(a:number,b:number,ax:number,az:number,s:number){
   const r:Road={a,b,ax,az,dx:s*(u-x)/d,dz:s*(v-z)/d,d,one:!!one,lanes:count,
    width,rank:priority,street:name,limit,n,start:size,bridge}
   ways[a].push(r);links.push(r);size+=n*N
  }
  append(a,b,x,z,1)
  if(!one)append(b,a,u,v,-1)
 }
 for(const r of links){
  const q=r.to=continuation(ways[r.b],r)
  if(q&&(!q.from||alignment(r,q)>alignment(q.from,q)))q.from=r
 }
 const points=new Float32Array(size),heads=new Map<number,number>()
 const p=points
 for(const r of links){
  for(let j=0;j<r.n;j++){
   const i=r.start+j*N,d=j*r.d/r.n
   const x=p[i]=r.ax+r.dx*d,z=p[i+1]=r.az+r.dz*d
   p[i+L.dx]=r.dx;p[i+L.dz]=r.dz
   p[i+L.length]=r.d/r.n
   p[i+L.next]=j+1<r.n?i+N:r.to?.start??0
   p[i+L.previous]=j?i-N:r.from?r.from.start+(r.from.n-1)*N:0
   p[i+L.width]=r.width;p[i+L.one]=+r.one;p[i+L.count]=r.lanes
   p[i+L.rank]=r.rank;p[i+L.cap]=r.limit;p[i+L.street]=r.street;p[i+L.bridge]=r.bridge
   p[i+L.offset]=-1
   const id=key(cell(x),cell(z))
   p[i+L.region]=heads.get(id)??0;heads.set(id,i)
   if(r.bridge===2&&r.dx>.9&&abs(x+44)<1.25)west=i
  }
 }
 // Derive the three wheel paths in metres. Average the road-normal offsets
 // across width transitions so a lane change is spread over several metres.
 // Filter positions in world space to trace a continuous arc through a turn.
 for(let i=N as number;i<p.length;i+=N){
  for(let path=0;path<3;path++){
   const bike=path===2,inner=path===1
   const line=i+L.lines+path*2
   let u=0,v=0
   for(let j=-4;j<=4;j++){
    let a=i,d=j*1.29
    for(let q=0;d<0&&q<24;q++){
     const prev=p[a+L.previous]
     if(!prev)break
     a=prev;d+=p[a+L.length]
    }
    for(let q=0;d>p[a+L.length]&&q<24;q++){
     const next=p[a+L.next]
     if(!next)break
     d-=p[a+L.length];a=next
    }
    const dx=p[a+L.dx],dz=p[a+L.dz]
    const x=p[a]+dx*d,z=p[a+1]+dz*d
    const weight=(5-abs(j))/25
    const across=laneOffset(p,a,bike,inner)
    if(p[a+L.bridge]===2&&x>=-184&&x<91){
     const f=min(1,(x+184)*.04)
     const lane=(across+((bike?8.01:inner?1.596:4.673)-across)*f)*Math.sign(dx)
     u+=weight*(x+.019*lane)
     v+=weight*(z+(-11.8+.019*(x+35)-z)*f-lane)
    }else{
     u+=weight*(x+dz*across)
     v+=weight*(z-dx*across)
    }
   }
   p[line]=u;p[line+1]=v
  }
 }
 const net={points,heads,west}
 // Project a head to the approach it faces, never to the reverse lane.
 // Cover the final sample of each feeder as well as the main continuation.
 for(const [x,z,angle,offset] of signals){
  const u=-sin(angle),v=-cos(angle)
  around(net,x,z,4,i=>{
   if(p[i+L.dx]*u+p[i+L.dz]*v<.834)return
   const a=x-p[i],b=z-p[i+1]
   const along=a*p[i+L.dx]+b*p[i+L.dz]
   if(along<-.05||along>p[i+L.length]+.05||abs(a*p[i+L.dz]-b*p[i+L.dx])>1.24)return
   p[i+L.offset]=offset;p[i+L.stop]=max(0,along)
  })
 }
 return net
}

export function around(net:Network,x:number,z:number,r:number,visit:(i:number)=>void){
 const p=net.points
 for(let i=cell(x-r);i<=cell(x+r);i++){
  for(let j=cell(z-r);j<=cell(z+r);j++){
   for(let k=net.heads.get(key(i,j))??0;k;k=p[k+L.region]){
    if((p[k]-x)**2+(p[k+1]-z)**2<=r*r)visit(k)
   }
  }
 }
}

// X east, Z south. For an eastbound vehicle its left kerb is to the north.
export function laneOffset(p:Float32Array,i:number,bike:boolean,inner:boolean){
 const w=p[i+L.width],single=p[i+L.one]
 if(p[i+L.bridge]===2&&p[i]>-159&&p[i]<90)return bike?8.01:inner?1.596:4.673
 const n=min(4,max(1,single?p[i+L.count]:floor(p[i+L.count]/2)))
 if(bike)return max(.51,w*.5-.794)
 if(single){
  if(n===1)return 0
  const a=(n-1)*.5-(inner?1:0)
  return a*min(w/n,3.2)
 }
 if(w<4.9)return max(.5,(w-2.16)*.46)
 if(n===1||w<9)return min(1.964,w*.25)
 return inner?min(1.64,w*.25/n):min(4.722,w*.5-1.61)
}

export function readLanes(signals:number[][]){
 const worker=new Worker(new URL('./lanes.worker.ts',import.meta.url),{type:'module'})
 return new Promise<Network>((resolve,reject)=>{
  worker.onmessage=e=>{
   worker.terminate()
   if(e.data.error)reject(Error(e.data.error))
   else resolve(e.data)
  }
  worker.onerror=e=>{worker.terminate();reject(new Error(e.message))}
  worker.postMessage(signals)
 })
}
