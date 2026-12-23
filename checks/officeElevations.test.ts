import {expect,test} from 'vitest'
import {elevations} from '../src/world/facades'
import {canopy} from '../src/world/frontage'

const wall=(style:number,seed:number,length:number,height:number,storeys:number)=>
 [0,0,length,0,0,0,height,0,style,0x03bcae9b,0xdbc9ac,storeys,0,seed,1,0,0,0,4,0]

function windows(face:number[]){
 const [{pose,tint}]=elevations([face])
 return Array.from({length:tint.length/4},(_,i)=>({
  x:pose[i*8],y:pose[i*8+1],w:pose[i*8+3],h:pose[i*8+6],
  red:tint[i*4],green:tint[i*4+1],blue:tint[i*4+2],slot:tint[i*4+3]
 }))
}

test('a cropped hip uses the height of the wall above the eave across its full span',()=>{
 const face=wall(3,131,36,7.2,3)
 face[15]=1
 const roof=[0,60,120,180,240,300,330,330,330,330,330,300,240,180,120,60,0]
 const row=windows([...face,...roof])
 const attic=row.filter(p=>p.y>7.2&&p.x>11&&p.x<25)
 expect(attic.length).toBeGreaterThanOrEqual(4)
 for(const p of attic){
  expect(p.h).toBeGreaterThan(1.54)
  expect(p.y+p.h/2).toBeLessThan(10.3)
 }
 const upper=row.filter(p=>p.y>5.2&&p.y<7.2)
 expect(upper.length).toBeGreaterThanOrEqual(11)
 for(const p of upper)expect(p.h).toBeGreaterThan(1.26)
 // An ordinary sloping roof still receives dormers at principal bays.
 expect(windows(face).filter(p=>p.y>7.2).length).toBeLessThan(attic.length)
})

test('continuous curtain wall posts and aprons span every storey without gaps',()=>{
 const face=wall(5,157,40,33,10)
 const bands=new Map<number,number>()
 const posts:number[]=[]
 for(const {range,pose} of elevations([face])){
  if(range!==139)continue
  for(let i=0;i<pose.length;i+=8){
   const x=pose[i],y=pose[i+1],width=pose[i+3],height=pose[i+6]
   if(Math.abs(height-.482)<.001)bands.set(y,(bands.get(y)??0)+width)
   if(height>27&&width<.12){
    expect(y+height*.5).toBeCloseTo(33)
    posts.push(x)
   }
  }
 }
 expect(bands.size).toBe(9)
 for(const span of bands.values())expect(span).toBeCloseTo(40)
 const bays=Math.round(40/(1.62+(157%7-3)*.115))
 expect(posts).toHaveLength(bays)
 for(let j=1;j<=bays;j++)expect(posts.some(x=>Math.abs(x-j*40/bays+.04)<.001)).toBe(true)
})

test('fabric awnings slope into the valance and preserve pedestrian headroom',()=>{
 for(const head of [2.64,3.52,4.81]){
  let fall=0,tip=0
  canopy((fine,x,y,w,h,d,f,col,slot,turn=0)=>{
   if(!fine&&slot===26){
    expect(y+turn*d/2).toBeCloseTo(head)
    fall=d*turn
    tip=y-fall/2
   }
   if(fine&&h===.177)expect(y+.074).toBeCloseTo(tip)
   expect(y-h/2-turn*d/2).toBeGreaterThan(2.3)
  },0,head,2.75,202,0x101010,head)
  expect(fall).toBeGreaterThan(.1)
 }
})

test('office reception spans the two side lights and the existing paired doors',()=>{
 const row=windows(wall(5,26,45,24,7))
 const door=row.find(p=>p.slot===34)!
 const wings=row.filter(p=>p.slot===61)
 expect(wings).toHaveLength(2)
 for(const pane of wings){
  expect((pane.red/255-.5)*8.72+pane.x).toBeCloseTo(door.x,1)
  expect(pane.y+pane.h*.5).toBeLessThan(3.28)
 }
 expect(row.some(p=>p.slot===69)).toBe(true)
 expect(row.some(p=>p.slot===77)).toBe(true)
 expect(row.some(p=>p.slot>=219)).toBe(true)
})

test('offices behind adjacent curtain wall panes share a room and its light',()=>{
 const row=windows(wall(5,321,32,22,7)).filter(p=>p.y>3.5&&p.y<6.3)
 expect(row.length).toBeGreaterThan(12)
 for(let j=1;j<row.length;j+=2){
  const a=row[j-1],b=row[j]
  expect(a.slot).toBe(b.slot)
  expect(a.green).toBe(b.green)
  expect((a.red-b.red)/100).toBeCloseTo(b.x-a.x,1)
 }
 expect(new Set(row.map(p=>p.green)).size).toBeGreaterThan(4)
})

test('the stair light on a rear office elevation clears the neighbouring roof',()=>{
 const face=wall(3,154,25,34,10)
 face[7]=11.75
 face[14]=0
 const [glass]=elevations([face])
 const lights=[]
 for(let i=0;i<glass.pose.length;i+=8){
  if(Math.abs(glass.pose[i+2]+.061)>.001)continue
  lights.push(glass.pose[i])
  expect(glass.pose[i+1]-glass.pose[i+6]/2).toBeGreaterThanOrEqual(11.75)
  expect(glass.pose[i+6]).toBeGreaterThan(1.1)
 }
 expect(lights.length).toBeGreaterThanOrEqual(5)
 expect(new Set(lights).size).toBe(1)
})

test('pubs use the fascia lettering on the etched glass and keep it clear of the door',()=>{
 const face=wall(4,107,14,15,4)
 face[12]=2
 const row=windows(face)
 const letters=row.filter(p=>p.slot>=128&&p.slot<=135)
 expect(letters).toHaveLength(2)
 expect(letters[0].slot).toBe(letters[1].slot)
 const pane=letters.find(p=>p.y<1.1)!
 const door=row.find(p=>p.slot===32)!
 expect(Math.abs(pane.x-door.x)).toBeGreaterThan((door.w+pane.w)*.5)
})
