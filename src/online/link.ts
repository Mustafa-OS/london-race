import {endpoint,type Meeting,type Pose,type Snapshot} from './types'
type Request=Record<string,unknown>
class RoomError extends Error{}
async function call(body:Request){
 const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(body),signal:AbortSignal.timeout(5000),cache:'no-store'})
 if(!res.headers.get('content-type')?.includes('application/json'))throw new RoomError('Friend races need the London Race game server.')
 const result=await res.json()
 if(!res.ok)throw new RoomError(result.error||'Room unavailable')
 return result as Snapshot
}
export async function enterRoom(settings:Request){
 const snap=await call(settings)
 return new RaceLink(snap)
}
export class RaceLink{
 readonly id:number
 private readonly credentials:{code:string,token:string}
 room:Meeting
 private offset=0
 private best=Infinity
 private previous=0
 private serial=0
 private timer=0
 private failures=0
 private loaded=0
 pose?:Pose
 paused=false
 closed=false
 restore:()=>void=()=>{}
 changed:()=>void=()=>{}
 lost:(reason:string)=>void=()=>{}
 constructor(snap:Snapshot){
  this.id=snap.id
  this.room=snap.room
  this.credentials={code:this.room.code,token:snap.token!}
  this.offset=snap.now-performance.now()
 }
 get mine(){return this.room.drivers.find(a=>a.id===this.id)!}
 get hosting(){return this.id===this.room.host}
 get now(){return performance.now()+this.offset}
 get elapsed(){return this.room.phase==='loading'?-4:(this.now-this.room.start)*.001}
 gridReady(){this.loaded=this.room.heat}
 async send(action:string,args:Request={}){
  if(this.closed)return
  const t=performance.now(),n=++this.serial
  const snap=await call({...this.credentials,action,heat:this.room.heat,...args})
  if(this.closed||n<=this.previous)return
  this.previous=n
  const dt=performance.now()-t
  if(dt<this.best){
   this.offset=snap.now-t-dt*.5;this.best=dt
  }
  if(snap.room.heat!==this.room.heat)this.pose=undefined
  this.room=snap.room
  this.changed()
 }
 async poll(){
  if(this.closed)return
  const start=performance.now()
  const {phase,heat}=this.room
  try{
   if(phase==='loading'&&this.loaded===heat)await this.send('loaded')
   else if(phase==='race'&&this.pose)await this.send('frame',{pose:this.paused&&!this.pose.finished?{...this.pose,paused:true,speed:0,brake:true,boost:false}:this.pose})
   else await this.send('poll')
   this.failures=0
  }catch(e){
   if(this.closed)return
   if(e instanceof RoomError||++this.failures>=4){
    this.close()
    this.lost(e instanceof RoomError?e.message:'Lost connection to the room')
    return
   }
  }
  const cadence=this.room.phase==='race'?50:this.room.phase==='loading'?160:450
  if(!this.closed)this.timer=window.setTimeout(()=>void this.poll(),Math.max(4,cadence-(performance.now()-start)))
 }
 close(){
  if(this.closed)return
  this.closed=true;clearTimeout(this.timer);this.restore()
  void fetch(endpoint,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
   body:JSON.stringify({...this.credentials,action:'leave'})}).catch(()=>{})
 }
}
