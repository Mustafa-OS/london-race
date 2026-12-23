import * as T from 'three/webgpu'

// Opaque distant cabins retain the silhouettes behind the reflections.
// Eight views share one texture. Its darker bars become the rear headrests
// and pillars without drawing transparent or skinned meshes at this range.
export function trafficWindows(){
 const c=document.createElement('canvas')
 c.width=512;c.height=1024
 const g=c.getContext('2d')!
 function box(x:number,y:number,w:number,h:number,fill:string,r=0){
  g.fillStyle=fill
  if(!r)g.fillRect(x,y,w,h)
  else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 }
 function oval(x:number,y:number,w:number,h:number,fill:string){
  g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
 }
 function driver(x:number,s:number){
  g.save();g.translate(x,0);g.scale(s,1)
  box(-16,66,32,40,'#96645b')
  oval(0,122,76,39,'#34394d')
  oval(0,59,36,32,'#a0715b')
  oval(0,40,38,19,'#2c2631')
  box(-38,40,12,26,'#2c2631',6)
  box(26,40,12,26,'#2c2631',6)
  for(const k of [-1,1])oval(k*15,63,5,3,'#3e2d32')
  oval(0,116,70,26,'#141a24')
  oval(0,116,60,20,'#323746')
  g.restore()
 }
 for(let i=0;i<8;i++){
  g.save();g.translate(0,128*i)
  const bus=i>=4
  box(0,0,512,128,'#647182')
  box(0,0,512,16,'#192538')
  box(0,17,512,5,'#384355')
  box(0,93,512,35,'#202537')
  if(i===0||i===1){
   for(const x of [0,165,335,500])box(x,12,12,95,'#313545')
   for(const x of [122,390]){
    box(x-36,72,10,32,'#9c9391')
    box(x+26,72,10,32,'#9c9391')
    box(x-77,87,154,39,'#262a36',23)
    box(x-47,38,94,42,'#242637',13)
   }
   if(i===0){
    driver(126,1)
    box(247,2,15,31,'#212330')
    box(218,26,74,14,'#212330',5)
   }else for(let y=27;y<118;y+=15)box(0,y,512,2,'rgba(21,22,28,.41)')
  }else if(i<=3){
   for(const x of [80,213,360]){
    box(x,76,28,42,'#2d3042',7)
    box(x,42,29,33,'#2d3042',7)
   }
   if(i===2)driver(128,.55)
  }else{
   for(let x=8;x<512;x+=60)box(x,35,50,94,'#334361',9)
   for(let x=64;x<512;x+=129)box(x,0,7,128,'#b4985a')
   box(0,16,512,6,'#b4985a')
   if(i===4)driver(119,.82)
  }
  box(0,114,512,14,'#101925')
  // The cool sky is strongest at the top. A narrow warm diagonal gives
  // the pane a break where it turns away from the sun.
  for(let j=0;j<32;j++)box(0,j*4,512,4,'rgba(98,119,158,'+(.29-.006*j)+')')
  g.transform(1,0,-.68,1,0,0)
  box(314,0,110,128,'rgba(236,185,163,.076)')
  box(298,0,8,128,'rgba(236,185,163,.12)')
  g.restore()
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=2
 return map
}

export function windowUV(g:T.BufferGeometry,bus:boolean,width:number){
 g.computeBoundingBox()
 const {position:p,normal:n}=g.attributes,b=g.boundingBox!
 const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
 const {clamp}=T.MathUtils
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const side=Math.abs(n.getX(i))>.76,upper=bus&&y>2.69
  const lo=bus?(upper?2.95:1.04):b.min.y,hi=bus?(upper?4.04:2.23):b.max.y
  const row=bus?(side?6:z>0?7:upper?5:4):(side?(x>0?2:3):z>0?1:0)
  const u=side?(z-b.min.z)/(b.max.z-b.min.z):.5+Math.sign(z)*x/(2*width)
  const v=clamp((y-lo)/(hi-lo),.026,.974)
  uv.setXY(i,clamp(u,.014,.986),1-(row+1-v)/8)
 }
 return uv
}
