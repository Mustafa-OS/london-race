import {test,expect} from 'vitest'
import {displayCase,menuCase} from '../src/world/frontage'

type Box=Parameters<typeof displayCase>[0]

test('window fittings stay within the shop piers even in narrow bays',()=>{
 const mid=4.2,sill=.384,head=2.31
 for(const width of [.88,1.02,1.5,2.1,3.6]){
  for(const pub of [true,false]){
   const fittings:Parameters<Box>[]=[]
   const box:Box=(...piece)=>{fittings.push(piece)}
   displayCase(box,mid,sill,head,width,8,0x162c20,0xfcad6e,pub)
   if(width<1.02)expect(fittings).toHaveLength(0)
   else expect(fittings.length).toBeGreaterThan(6)
   menuCase(box,mid,sill,head,width,0xfcad6e,9)
   for(const [fine,x,y,w,h,d,f,,,angle=0] of fittings){
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
    expect(fine).toBe(true)
    expect(Math.min(w,h,d)).toBeGreaterThan(0)
    expect(Math.abs(x-mid)+.5*(w*c+h*s)).toBeLessThan(width*.5)
    expect(y-.5*(h*c+w*s)).toBeGreaterThan(sill)
    expect(y+.5*(h*c+w*s)).toBeLessThanOrEqual(head+1e-6)
    expect(f-d*.5).toBeGreaterThan(.026)
    expect(f+d*.5).toBeLessThan(.236)
   }
  }
 }
})

test('menu hangs from the transom clear of pub glazing bars and skips short openings',()=>{
 const pieces:Parameters<Box>[]=[]
 const box:Box=(...piece)=>{pieces.push(piece)}
 menuCase(box,0,.6,1.97,2,0xfcad6e,4)
 expect(pieces).toHaveLength(0)
 menuCase(box,0,.6,2.57,2,0xfcad6e,4)
 const wires=pieces.filter(([,,y,,h])=>Math.abs(y+h*.5-2.57)<1e-6)
 expect(wires).toHaveLength(2)
 expect(Math.min(...pieces.map(([,,,,,d,f])=>f-d*.5))).toBeGreaterThan(.079)
})
