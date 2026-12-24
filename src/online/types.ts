export type Pose={
 x:number,y:number,z:number,angle:number,speed:number,steer:number,brake:boolean,
 boost:boolean,paused?:boolean,metres:number,index:number,passed:number,finished:boolean
}
export type Entrant={
 id:number,name:string,car:number,paint:string,wins:number,ready:boolean,loaded:boolean,out:boolean,
 pose?:Pose,stamp:number,time?:number,score?:number
}
export type Meeting={
 code:string,track:number,weather:string,host:number,drivers:Entrant[],
 phase:'lobby'|'loading'|'race'|'results',start:number,heat:number
}
export type Snapshot={room:Meeting,id:number,now:number,token?:string}
export const endpoint='/api/london-race/room'
export const skies=['sunset','clear','shower','midnight','shifting','sunshower','fog']
