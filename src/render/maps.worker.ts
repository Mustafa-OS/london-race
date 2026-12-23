// Decode and combine OpenGL tangent normals and roughness into one RGB sample.
self.onmessage=async({data:{name,size}})=>{
 try{
  const canvas=new OffscreenCanvas(size,size)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  async function read(channel:string){
   const res=await fetch('/materials/'+name+'/'+channel+'.jpg')
   if(!res.ok)throw Error('Missing material '+name+' '+channel)
   const bitmap=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none',imageOrientation:'flipY'})
   ctx.drawImage(bitmap,0,0)
   bitmap.close()
   return new Uint8Array(ctx.getImageData(0,0,size,size).data.buffer)
  }
  const [pixels,normals,rough]=await Promise.all(['color','normal','rough'].map(read))
  for(let i=0;i<normals.length;i+=4)normals[i+2]=rough[i]
  self.postMessage({pixels,normals},{transfer:[pixels.buffer,normals.buffer]})
 }catch(e){self.postMessage({error:String(e)})}
}
export {}
