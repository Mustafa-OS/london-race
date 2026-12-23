import * as T from 'three/webgpu'
import { lines } from '../game/transit'
import type { Rect } from './tubeMesh'

export type Line='Jubilee'|'Piccadilly'
const navy='#151f38',cream='#fff9e9',paper='#fafaf6',yellow='#ffc245',black='#0e1014'
const red='#c72d42',blue='#2646a7',grey='#858e9a'
const tau=Math.PI*2
type Paint=string|CanvasGradient
type Ink=CanvasRenderingContext2D
function surface(w:number,h:number) {
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')!
}
function map(g:Ink|undefined){
  if(!g)return new T.Texture()
  const t=new T.CanvasTexture(g.canvas)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return t
}
function box(g:Ink,c:Paint,x:number,y:number,w:number,h:number) {
  g.fillStyle=c;g.fillRect(x,y,w,h)
}
function text(g:Ink,t:string,x:number,y:number,size:number,max:number,c=cream,
  align:CanvasTextAlign='left',face='bold',font='Arial') {
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c
  g.font=face+' '+size+'px '+font;g.fillText(t,x,y,max)
}
function disk(g:Ink,c:Paint,x:number,y:number,r:number) {
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
}
function path(g:Ink,c:Paint,w:number,...p:number[]) {
  g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  else{g.fillStyle=c;g.closePath();g.fill()}
}
function logo(g:Ink,x:number,y:number,s:number,c:string){
  for(let i=0;i<3;i++)path(g,c,s*.21,x+s*(.3*i-.47),y+s*.485,x+s*(.3*i-.145),y-s*.485)
}
function arrow(g:Ink,x:number,y:number,s:number,angle:number,c:string) {
  g.save();g.translate(x,y);g.rotate(angle)
  path(g,c,s*.17,0,s*.46,0,-s*.43)
  path(g,c,s*.17,-s*.43,0,0,-s*.43,s*.43,0)
  g.restore()
}
function gradient(g:Ink,h:number,...colors:string[]) {
  const f=g.createLinearGradient(0,0,0,h)
  colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
  return f
}
function rng(seed:number) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}

// Original typesetting and illustrations. No artwork is read from disk.
// Portrait theatre/flower prints and two wide prints fill the lower half
// of the atlas. All offsets leave a gutter for mip and oblique filtering.
function print(g:Ink,i:number,w:number,h:number) {
  const rand=rng(4635+i)
  if(i===0){
    box(g,gradient(g,h,'#091b34','#336996','#ea4736'),0,0,w,h)
    const y=h*.54
    disk(g,'#ffe6a7',w*.52,y,143)
    for(let j=0;j<21;j++) {
      const k=y+32+14*j
      box(g,j<4?'#266178':'#113454',0,k,w,14)
      for(let m=0;m<11;m++) {
        const x=rand()*w
        box(g,Math.abs(x-w*.53)<125-j*5?'#ffc177':'#257084',x,k+rand()*12,rand()*82+26,1+rand()*5)
      }
    }
    path(g,'#101833',0,-10,475,85,494,112,482,333,555,501,563,501,h,-10,h)
    path(g,'#101833',0,65,497,78,408,98,408,107,506)
    path(g,'#111834',0,70,408,89,384,107,408)
    box(g,'#fff99c',78,412,21,14)
    text(g,'AFTER',w/2,83,89,w-54,cream,'center','bold','Georgia')
    text(g,'THE TIDE',w/2,164,83,w-53,cream,'center','bold','Georgia')
    text(g,'A   F I L M   B Y   N E S S   W E L L S',w/2,238,19,w-44,cream,'center')
    text(g,'ONLY AT THE CARRICK',w/2,h-59,30,w-30,cream,'center')
    text(g,'HOLLAND ROW    /    FROM 18 JULY',w/2,h-26,16,w-60,cream,'center')
  }else if(i===1){
    box(g,'#fcc3bb',0,0,w,h)
    for(let j=0;j<8;j++){
      const x=(j%4)*156+(j&1)*35,y=370+Math.floor(j/4)*174+(j&1)*54
      path(g,'#194f49',15,x,y,x+50,h)
      g.save();g.translate(x,y)
      for(let m=0;m<8;m++){
        g.rotate(tau/8)
        g.fillStyle=['#e44027','#fff7c8','#ef5a94','#ff9728'][j%4]
        g.beginPath();g.ellipse(0,55,26,52,0,0,tau);g.fill()
      }
      disk(g,'#551e35',0,0,18);g.restore()
    }
    text(g,'Late',w/2,79,127,w-58,'#4e1332','center','italic bold','Georgia')
    text(g,'Blooms',w/2,190,120,w-51,'#4e1332','center','italic bold','Georgia')
    box(g,'#194f49',22,h-67,w-44,48)
    text(g,'SUNSET AT THE GLASSHOUSE',w/2,h-40,24,w-78,cream,'center')
  }else if(i===2){
    box(g,'#ff652f',0,0,w,h)
    path(g,'#ffd677',0,0,0,w,0,w,470,0,360)
    for(let j=0;j<7;j++)path(g,'#21182c',16,j*80-118,250,j*80+194,511)
    box(g,'#21182c',0,412,w,h-412)
    disk(g,'#21182c',342,352,128)
    disk(g,'#ff652f',342,352,89)
    disk(g,'#ffd474',342,352,60)
    disk(g,'#21182c',342,352,27)
    text(g,'NIGHT',24,77,127,w-55,'#221829')
    text(g,'MAIL',24,183,122,w-55,'#221829')
    text(g,'“Electrifying”',w/2,540,54,w-65,cream,'center','italic bold','Georgia')
    text(g,'THE CITY PAPER',w/2,586,21,w-80,'#ffbd4a','center')
    text(g,'DANBURY THEATRE',w/2,665,37,w-60,cream,'center')
  }else if(i===3){
    box(g,'#083e3b',0,0,w,h)
    for(let j=0;j<15;j++){
      g.beginPath();g.arc(w/2,270,30+j*12,Math.PI,0)
      g.lineTo(w/2+30+j*12,520);g.strokeStyle='#63aa83';g.lineWidth=4;g.stroke()
    }
    for(let j=-4;j<=4;j++){
      const x=w/2+j*46,y=245+j*j*12
      path(g,'#e1ca78',3,x,y,x,0)
      disk(g,'#ffc842',x,y,22)
      disk(g,'#fff6ce',x-4,y-5,15)
    }
    box(g,'#083e3b',0,505,w,h-505)
    text(g,'LANTERN HALL',w/2,553,56,w-62,'#f7dd84','center','normal','Georgia')
    text(g,'AT   THE   OLD   EXCHANGE',w/2,603,23,w-60,cream,'center')
    text(g,'Evening concerts  /  From £12',w/2,672,28,w-80,cream,'center','italic','Georgia')
  }else if(i===4){
    box(g,gradient(g,h,'#6dc9ce','#f3cb8c'),0,0,w,h)
    disk(g,'#fff6c3',809,80,62)
    for(let j=0;j<3;j++){
      const c=['#288f91','#145374','#133449'][j]
      let x=-10
      while(x<w){
        const k=50+rand()*145,y=174+j*38
        path(g,c,0,x,h,x+k,y-30-rand()*106,x+2*k,h)
        x+=k*.8
      }
    }
    path(g,'#114762',0,0,0,540,0,410,h,0,h)
    text(g,'Into the hills',35,89,75,421,cream,'left','italic bold','Georgia')
    text(g,'WALK  •  EXPLORE  •  ESCAPE',35,161,24,370,'#fcbe4a')
    text(g,'ROAMING  /  WEEKENDS',35,234,23,340,cream)
  }else{
    box(g,'#e74247',0,0,w,h)
    for(let j=0;j<8;j++)disk(g,j%2?'#f7ae33':'#85203c',858,144,254-j*29)
    for(let j=0;j<4;j++){
      disk(g,'#141a27',690+j*99,139+23*Math.sin(j*2),51)
      disk(g,'#fff4c4',680+j*99,129+23*Math.sin(j*2),30)
    }
    text(g,'CITY OF JAZZ',30,111,94,543,'#ffea9e')
    text(g,'SIX STAGES. ONE NIGHT.',34,193,39,510,cream)
    text(g,'FRIDAY 14 JUNE    /    THE ARCHES',37,241,25,530,'#201829')
  }
  for(let j=0;j<5800;j++)box(g,'#0c142517',rand()*w,rand()*h,rand()*3+1,rand()+1)
}

export function platformArt(name:string,line:Line,destination:string){
  const g=surface(2048,2048),route=lines.find(l=>l.name===line)!.stops.slice()
  if(route.indexOf(destination)<route.indexOf(name))route.reverse()
  const tint=line==='Jubilee'?grey:blue
  const uv:Record<string,Rect>={}
  function patch(id:string,x:number,y:number,w:number,h:number,c:string,
    draw:(g:Ink,w:number,h:number)=>void) {
    uv[id]=[(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048]
    if(!g)return
    g.save();g.translate(x,y)
    if(c)box(g,c,-4,-4,w+8,h+8)
    g.beginPath();g.rect(0,0,w,h);g.clip()
    draw(g,w,h)
    g.restore()
  }
  patch('name',8,8,1008,174,navy,(g,w,h)=>{
    box(g,tint,0,h-16,w,16)
    logo(g,94,77,84,cream)
    text(g,name,178,84,98,788)
  })
  patch('frieze',8,198,1008,116,cream,(g,w,h)=>{
    box(g,tint,0,0,w,9)
    box(g,tint,0,h-9,w,9)
    text(g,name.toUpperCase(),w/2,61,63,w-58,navy,'center')
  })
  patch('destination',8,330,1008,184,navy,(g,w,h)=>{
    box(g,tint,0,0,152,h)
    text(g,line==='Piccadilly'?'2':'1',76,97,116,117,cream,'center')
    text(g,line+' line',185,56,58,795)
    text(g,'Towards '+destination,185,130,51,790,cream,'left','normal')
  })
  for(let i=-1;i<=1;i++)patch('exit'+i,8+340*(i+1),530,328,108,black,g=>{
    const c=yellow
    if(i<=0)arrow(g,52,54,54,Math.PI*i/2,c)
    else arrow(g,278,54,54,Math.PI/2,c)
    text(g,'Way out',i<=0?101:20,57,52,208,c)
  })
  patch('gap',8,654,1008,120,'',(g,w,h)=>{
    text(g,'M I N D   T H E   G A P',w/2,h/2+3,117,w-18,paper,'center')
  })
  patch('help',8,790,238,224,navy,(g,w)=>{
    box(g,'#31689b',0,0,w,116)
    text(g,'i',w/2,68,97,90,cream,'center','italic bold','Georgia')
    text(g,'Help point',w/2,148,38,208,cream,'center')
    text(g,'Press for assistance',w/2,192,20,204,cream,'center','normal')
  })
  patch('staff',262,790,301,224,paper,(g,w)=>{
    box(g,red,0,0,w,77)
    text(g,'Danger',w/2,43,54,245,cream,'center')
    text(g,'LIVE RAILS',w/2,128,42,260,black,'center')
    text(g,'Authorised staff only',w/2,179,25,268,black,'center')
  })
  patch('keep',579,790,437,104,navy,(g,w)=>{
    arrow(g,52,52,52,-Math.PI/2,cream)
    arrow(g,w-52,52,52,Math.PI/2,cream)
    text(g,'Stand clear',w/2,55,44,w-194,cream,'center')
  })
  patch('priority',579,910,437,104,tint,(g,w)=>{
    text(g,'Priority seating',w/2,56,51,w-53,cream,'center')
  })
  patch('map',1032,8,1008,496,paper,(g,w,h)=>{
    box(g,navy,0,0,w,100)
    logo(g,60,50,53,cream)
    text(g,line+' line',122,55,52,440)
    text(g,'Direction of travel',w-108,53,29,333,cream,'right','normal')
    arrow(g,w-58,49,46,Math.PI/2,cream)
    const current=route.indexOf(name),step=(w-232)/(route.length-1)
    box(g,'#c1c6cb',52,263,current*step+64,22)
    box(g,tint,116+current*step,263,w-172-current*step,22)
    arrow(g,w-70,274,86,Math.PI/2,tint)
    for(const [i,stop] of route.entries()){
      const x=116+step*i,y=i%2===0?196:351
      path(g,navy,3,x,274,x,y+(y>274?-29:29))
      disk(g,navy,x,274,22)
      disk(g,stop===name?yellow:paper,x,274,15)
      text(g,stop,x,y,32,220,navy,'center',stop===name?'bold':'normal')
      if(stop===name)text(g,'You are here',x,y+(y>274?40:-40),22,180,red,'center')
      else if(stop==='Green Park')text(g,line==='Jubilee'?'Piccadilly':'Jubilee',x,y+(y>274?40:-40),22,180,line==='Jubilee'?blue:grey,'center')
    }
    box(g,navy,0,h-58,w,58)
    text(g,'Please let passengers off the train first',30,h-27,26,737,cream,'left','normal')
  })
  patch('clear',1032,520,1008,108,'#f7cb3c',(g,w,h)=>{
    for(let x=0;x<w+50;x+=74)path(g,'#221f20',35,x-25,h,x,0)
    box(g,'#f7cb3c',152,0,w-304,h)
    text(g,'Mind the gap',w/2,60,67,w-374,black,'center')
  })
  patch('notice',1032,644,374,370,paper,(g,w)=>{
    box(g,navy,0,0,w,91)
    text(g,'For your safety',w/2,48,42,329,cream,'center')
    path(g,yellow,0,109,246,w/2,112,w-109,246)
    path(g,black,9,109,246,w/2,112,w-109,246,109,246)
    text(g,'!',w/2,197,75,105,black,'center')
    text(g,'Please stand behind',w/2,287,30,w-48,black,'center')
    text(g,'the yellow line',w/2,329,30,w-48,black,'center')
  })
  patch('fire',1422,644,260,370,red,(g,w)=>{
    box(g,paper,84,108,93,121);disk(g,paper,131,108,46)
    box(g,paper,117,40,28,47);box(g,paper,97,34,88,17)
    path(g,paper,12,133,43,80,43,46,80,46,153)
    text(g,'Fire',w/2,275,48,w-38,paper,'center')
    text(g,'equipment',w/2,328,36,w-38,paper,'center')
  })
  patch('time',1698,644,342,370,cream,(g,w)=>{
    logo(g,w/2,75,72,navy)
    text(g,'Service',w/2,168,53,w-46,navy,'center')
    text(g,'information',w/2,219,46,w-46,navy,'center')
    box(g,tint,22,268,w-44,7)
    text(g,'First & last trains',w/2,320,32,w-46,navy,'center')
  })
  for(let i=0;i<4;i++)patch('print'+i,8+i*510,1030,502,720,navy,(g,w,h)=>print(g,i,w,h))
  for(let i=4;i<6;i++)patch('print'+i,8+(i-4)*1024,1766,1008,274,navy,(g,w,h)=>print(g,i,w,h))
  return {uv,atlas:map(g)}
}

export function departures(destination:string){
  const g=surface(896,176),atlas=map(g)
  let last=''
  function update(open:number,eta:number) {
    const status=eta>0?Math.ceil(eta)+' sec':eta<0?'Departing':open>.75?'Board now':'Arrived'
    if(!g||last===status)return
    last=status
    box(g,'#0c0d0e',0,0,896,176)
    const amber='#ffb439'
    for(const i of [0,1]){
      const y=49+i*80
      text(g,(i+1).toString(),20,y,56,46,amber)
      text(g,destination,96,y,56,480,amber)
      text(g,i===0?status:Math.ceil(Math.max(eta,0)+30)+' sec',870,y,56,266,amber,'right')
    }
    for(let x=0;x<896;x+=5)box(g,'#17151180',x,0,1,176)
    for(let y=0;y<176;y+=5)box(g,'#17151188',0,y,896,1)
    atlas.needsUpdate=true
  }
  update(0,1)
  return {atlas,update}
}

// A low-resolution elevation of the platform-facing wall. The graphics
// are copied from the actual placed panels, so their reflections stay
// attached to the right bay for the full length of the moving train.
export function backWall(modern:boolean,art:ReturnType<typeof platformArt>){
  const w=4096,h=192
  const g=modern?surface(w,h):undefined
  if(g){
    g.scale(w/100,h/4.5)
    g.translate(50,0)
    box(g,gradient(g,4.5,'#454a4d','#869198','#a7abac','#686d73'),-50,0,100,4.5)
    box(g,'#20283b',-50,4.25,100,.25)
    box(g,'#d8d9dd',-50,1.96,100,.39)
    box(g,'#212932',-50,.6,100,.6)
    box(g,'#fff7e1',-50,1.81,100,.08)
    for(let z=-45.5;z<50;z+=5)box(g,'#53555b',z,0,.124,4.5)
    for(const z of [-38,-23,-8,12,27,42]){
      box(g,'#343640',z-1.045,3.58,2.09,.506)
      box(g,'#aaa8a0',z-1,3.589,2,.37)
    }
    box(g,'#272b34',-.9,1.315,5.8,3.21)
    for(let i=0;i<14;i++)box(g,'#777878',-.72,2+i*.16,5.44,.036)
    for(const z of [-.558,1.214,2.786,4.558])box(g,'#bbc1c5',z,1.89,.097,2.61)
  }
  const reflection=map(g)
  reflection.anisotropy=1
  return {
    reflection,
    label(id:string,y:number,z:number,width:number,height:number){
      if(!g||id==='fire'||id==='help')return
      const [u,v,a,b]=art.uv[id]
      g.drawImage(art.atlas.image as HTMLCanvasElement,2048*u,2048*(1-b),2048*(a-u),2048*(b-v),
        z-width*.5,4.5-y-height*.5,width,height)
    }
  }
}
