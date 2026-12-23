"""Bake a fixed dusk light field from the licensed Poly Haven sky in Blender."""
import bpy,json,math
import numpy as np
from pathlib import Path
root=Path.cwd()
out=root/'public/art'
out.mkdir(parents=True,exist_ok=True)
sky=bpy.data.images.load(str(next(root.glob('assets/*puresky/*.hdr'))))
w,h=2048,1024
sky.scale(w,h)
rgba=np.empty(w*h*4,np.float32)
sky.pixels.foreach_get(rgba)
rgb=rgba.reshape(h,w,4)[:,:,:3]
lum=np.log(np.clip(rgb.mean(axis=2),.001,50))
# Remove the original altitude gradient to keep just the cloud shapes.
cloud=np.clip((lum-np.median(lum,axis=1)[:,None])*1.7,-1,1)
u,v=np.meshgrid(np.linspace(-math.pi,math.pi,w),np.linspace(-math.pi/2,math.pi/2,h))
sunAz=math.radians(166)
elev=math.radians(4.3)
angle=np.arccos(np.clip(np.cos(u-sunAz)*np.cos(v)*math.cos(elev)+np.sin(v)*math.sin(elev),-1,1))
band=np.maximum(.0,v)
def field(x):return x[:,:,None]
def mix(x,y,f):return np.array(x)*(1-field(f))+np.array(y)*field(f)
# Wind-sheared clouds break up the upper edge of the sunset.
rng=np.random.default_rng(47)
for n in (6,12,24,48,96,192,384):
    noise=rng.standard_normal((n+1,2*n))
    noise[:,-1]=noise[:,0]
    xx=(u/(2*math.pi)+.5)*(2*n-1)
    yy=(1-np.exp(-band*3.5))*n
    i=np.minimum(xx.astype(int),2*n-2)
    j=np.minimum(yy.astype(int),n-1)
    a,b=xx-i,yy-j
    a,b=a*a*(3-2*a),b*b*(3-2*b)
    cloud+=((1-a)*((1-b)*noise[j,i]+b*noise[j+1,i])+a*((1-b)*noise[j,i+1]+b*noise[j+1,i+1]))*.4*(n/6)**-.47
base=mix([.045,.10,.26],[.53,.132,.19],np.exp(-band*7.6))
base=mix(base,[1.36,.36,.095],np.exp(-band*18))
base*=field(np.exp(np.clip(cloud,-1.6,.9)*1.04))
base+=field(np.exp(-angle*3.3)*np.exp(.55*cloud))*[1.88,.49,.095]
base+=field(np.exp(-angle*17))*[6.,2.2,.38]
base+=field(np.exp(-(angle/.008)**4))*[45,32,11]
base=mix(base,[.09,.07,.09],np.clip(-v*5,0,1))
img=bpy.data.images.new('Dusk',width=w,height=h,float_buffer=True)
img.pixels.foreach_set(np.dstack((base,np.ones_like(u))).astype('float32').ravel())
img.filepath_raw=str(out/'dusk.hdr')
img.file_format='HDR'
img.save()
# Nine linear RGB irradiance samples for each bridge cross-section.
points=[]
for x in range(-160,91,10):
    for z in range(-12,13,3):
        light=np.maximum(0,np.sin(v)*.5+.5)
        sky_rgb=np.average(base[::24,::24],axis=(0,1),weights=light[::24,::24])
        coverage=1-.55*max(0,(-110-x)/50)
        points.append([x,z,*np.round(sky_rgb*coverage,4)])
(out/'lighting.json').write_text(json.dumps(points))
print('Baked',len(points),'samples')
