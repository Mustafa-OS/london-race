"""Hyde Park, from Knightsbridge to the Serpentine and its south bank.

From the repository root, after generating the local terrain tiles:
blender --background --factory-startup --python-exit-code 1 --python blender/landmarks/hyde.py
node blender/pack.mjs hyde
"""
from pathlib import Path
import sys
if __name__=='__main__':sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from landmarks.garden import *
ashlar='cfc6b6'

def serpentine():
    """Five barrel vaults, tapering towards the shores. Kerbs run up to the
    tile road deck. Its surveyed camber is about 0.3 m over the 106 m span."""
    at(-3578.36,0,-518.3,-1.13)
    def deck(x):return 20.359-.0000841*(x+3.8)**2
    for x,r,h in ((0,10.751,4.265),(-22.093,9.221,3.936),(22.093,9.221,3.936),(-41.057,7.383,3.568),(41.057,7.383,3.568)):
        tunnel(x,14.897,0,r,h,19.82,18.61,.519,27,'716451')
        for s in (-1,1):
            for j in range(-10,11):
                a,b=(j+10)*pi/21,(j+11)*pi/21
                rod((x+r*cos(a),14.91+h*sin(a),s*8.641),(x+r*cos(b),14.91+h*sin(b),s*8.641),.121,recess,6)
    for x,w in ((11.81,2.176),(32.49,2.413),(50.97,5.073)):
        for s in (-1,1):
            u=x*s
            box(u,13.41,0,w,6.474,18.61,rock)
            for t in (-1,1):
                z=t*9.297
                for y,h,r,c in ((13.751,2.41,1.336,joint),(16.161,.281,1.408,rock),(16.442,2.821,1.167,rock),
                                (19.263,.311,1.274,light),(19.574,.326,1.386,ashlar)):
                    pin(u,y,z,r,h,c,12)
                box(u,19.887,z,2.586,deck(u)-18.935,1.929,ashlar)
                box(u,deck(u)+.936,z,2.673,.176,2.067,light)
                box(u,deck(u)+1.103,z,2.737,.103,2.138,recess)
                street_pier(u,deck(u)+1.2,z)
                for k in range(7):
                    v=pi*(k+.5)/7
                    rod((u+1.174*cos(v),16.511,z+t*1.174*sin(v)),(u+1.174*cos(v),19.247,z+t*1.174*sin(v)),.063,ashlar,6)
    # An undertray closes the space between the generated pavement strips.
    box(0,19.794,0,106.336,.124,18.648,recess)
    for s in (-1,1):
        z=s*9.179
        for j in range(-53,53):
            u=j+.5
            y=deck(u)
            box(u,19.835,z,1.002,y-19.804,1.419,rock)
            box(u,y+.031,z,1.003,.133,.817,ashlar)
            box(u,y+.164,z,1.002,.072,.628,recess)
            for k in (-.25,.25):
                mould(u+k,y,z,[(.233,.129),(.329,.143),(.417,.101),(.513,.123),(.78,.074),(.895,.131),(.947,.136)],ashlar,6)
            box(u,y+.933,z,1.003,.123,.542,rock)
            box(u,y+1.056,z,1.003,.094,.618,light)
            box(u,19.596,z,1.009,.177,.767,light)
            for t in (.425,-.425):
                box(u,19.683,z+t*.413,1.007,.126,.119,ashlar)
        # Narrow verge connecting the stone parapet to the last foot path.
        for j in range(-53,53):
            y=deck(j+.5)
            box(j+.5,19.787,7.226*s,1.007,y-19.826,3.098,'67635f')
            if s>0:
                # Infill between two mapped walkways, without covering the
                # street finish beneath the road wheels.
                for k in (-1,1):
                    z=6.152-.00356*j+k*.243
                    box(j+.497,y-.138,z,.984,.158,.473,'74685e' if j%5 else '796d65')

def street_pier(x,y,z):
    mould(x,y,z,[(0,.204),(.131,.203),(.21,.142),(.911,.111),(1.091,.131),
                 (1.191,.087),(2.368,.052),(2.441,.112),(2.559,.104)],iron)
    lamp(x,y+2.555,z,.947)

def fountain():
    """The annular memorial's surveyed inner and outer edges, relative to
    -3493.5, -345.4. The granite follows the hillside, a 3 m change in level."""
    at(-3493.5,0,-345.4)
    outer=[(-25.89,-9.69),(-25.32,-2.51),(-23.61,6.79),(-21.18,14.15),(-18.31,20.71),(-12.37,30.09),
           (-9.64,33.66),(-5.21,37.61),(-2.46,39.11),(2,40.13),(7.4,38.86),(11.74,35.31),(15.26,30.73),
           (20.14,20.92),(22.75,13.45),(25.7,0),(25.35,-13.06),(23.05,-20.66),(17.25,-27.53),(12.54,-30.99),
           (5.47,-34.73),(-.79,-37.65),(-9.56,-40.05),(-13.24,-40.27),(-15.79,-39.71),(-19.52,-37.48),
           (-22.94,-32.58),(-25.1,-24.01)]
    inner=[(-23.36,-7.73),(-22.14,-18.68),(-20.54,-23.75),(-17.21,-29.55),(-15.12,-31.44),(-11.98,-32.96),
           (-5.65,-33.95),(1.75,-32.77),(8.36,-29.96),(14,-26.63),(16.96,-23.85),(19.46,-20.47),(22.08,-13.78),
           (23.12,-4.27),(22.58,5.01),(18.51,19.71),(13.98,28.15),(9.64,33.36),(5.31,36.06),(1.2,36.7),
           (-4.21,34.48),(-7.25,32.29),(-9.73,29.5),(-15.13,21.47),(-19.03,14.13),(-21.91,3.99)]
    def rad(a,path):
        u,v=cos(a),sin(a)
        for (x,z),(r,t) in zip(path,path[1:]+path[:1]):
            k=u*(t-z)-v*(r-x)
            if abs(k)<.000001:continue
            distance=(x*t-z*r)/k
            if distance>0 and -.0001<=(v*x-u*z)/k<=1.0001:return distance
        raise ValueError('Missing granite profile')
    def strip(a):
        p,q=rad(a,inner),rad(a,outer)
        def pt(r,h):
            x,z=r*cos(a),r*sin(a)
            return x,grade(x,z)+h,z
        return [pt(r,h) for r,h in [(p-.161,-.338),(p,.349),(p+.478,.324),(p+.561,.234),
                         (q-.561,.234),(q-.478,.317),(q,.348),(q+.169,-.27)]]
    for j in range(192):
        a=strip(tau*j/192)
        b=strip(tau*(j+1)/192)
        for i,c in enumerate([recess,light,rock,'4d8487',rock,light,recess]):
            col='d2c9bb' if c==light and j%3==1 else c
            submit([a[i],a[i+1],b[i+1],b[i]],[(3,2,1,0)],col)
        if j%5==1:
            for p in (2,5):
                tube(a[p],a[3 if p==2 else 4],.021,'76928e',4)
        if j%13==1:
            for k in range(5):
                x,y,z=(Vector(a[3])*(k+1)+Vector(a[4])*(8-k))/9
                egg(x,y+.008,z,.052,.019,.078,'90afac',6,4)
        if j in (19,83,132):
            left,right=a[1],a[6]
            cx,cz=(left[0]+right[0])/2,(left[2]+right[2])/2
            width=hypot(left[0]-right[0],left[2]-right[2])
            with frame(cx,0,cz,atan2(right[2]-left[2],right[0]-left[0])):
                for k in range(8):
                    x=(k-3.5)*width/8
                    box(x,grade(x,0)+.267,0,width/8+.011,.171,1.424,rock if k%3 else ashlar)

def boats():
    for i in range(12):
        at(-2930+i*8,15.19,-401+sin(i*3)*36,i*7.352)
        paint=['903933','ccc2a9','3a5377'][i%3]
        # Sections at the gunwale. Run all the way round both ends so that
        # the transom has the same rake and pinstripe as the adjacent planks.
        side=[(.073,-1.933,.436),(.419,-1.426,.352),(.662,-.716,.29),(.72,0,.271),
              (.713,.711,.284),(.602,1.268,.311),(.411,1.674,.368)]
        ring=side+[(-w,z,h) for w,z,h in reversed(side)]
        n=len(ring)
        def course(beam,inset,rise,drop=0):
            return [(w*beam-inset*(1 if w>0 else -1),h*rise+drop,
                     z*(1-.045*(1-beam)-inset*.52)) for w,z,h in ring]
        def strake(first,last,col,inside=False):
            # Match both skins' diagonals on the compound curves at the
            # bow. Opposite triangulations can cut through one another.
            triangles=[]
            for k in range(n):
                j=(k+1)%n
                triangles.extend([(k,k+n,j+n),(k,j+n,j)])
            submit(first+last,[t[::-1] for t in triangles] if inside else triangles,col)
        rim=course(1,0,1)
        lower=course(.912,0,1,-.095)
        upper=course(.934,0,1,-.074)
        foot=course(.758,0,0,.054)
        strake(course(.574,0,0,-.167),foot,paint)
        strake(foot,lower,paint)
        strake(lower,upper,'c8a265')
        strake(upper,rim,paint)
        inside=course(1,.037,1)
        lining=course(.912,.037,1,-.095)
        sole=course(.758,.037,0,.054)
        strake(rim,inside,light)
        strake(sole,lining,'a8865f',True)
        strake(lining,inside,'a8865f',True)
        for j in range(len(side)-1):
            submit([sole[j],sole[-1-j],sole[-2-j],sole[j+1]],[(0,1,2,3)],'66574a')
        # Continuous bead without intersecting segment caps.
        centres=[(Vector(a)+Vector(b))/2 for a,b in zip(rim,inside)]
        pts=[]
        for k,p in enumerate(centres):
            tangent=((centres[(k+1)%n]-p).normalized()+(p-centres[k-1]).normalized()).normalized()
            cross=tangent.cross(Vector((0,1,0))).normalized()
            up=cross.cross(tangent)
            pts.extend(p+.028*(cos(j*tau/6)*cross+sin(j*tau/6)*up) for j in range(6))
        submit(pts,[(k*6+j,k*6+(j+1)%6,(k*6+(j+1)%6+6)%len(pts),(k*6+j+6)%len(pts))
                    for k in range(n) for j in range(6)],light)
        for j in range(-2,3):
            box(.143*j,.055,-.012,.129,.016,2.472 if abs(j)<2 else 2.241,'896747')
        def seat_end(z,y):
            # Land each corner of the thwart halfway through the side
            # plank. The two ends taper differently at bow and stern.
            for (a,b,c),(d,e,f) in zip(side,side[1:]):
                if b<=z<=e:
                    t=(z-b)/(e-b)
                    w,h=a+(d-a)*t,c+(f-c)*t
                    return (1-.91*(h-y))*w-.018
            raise ValueError('Seat beyond hull')
        for s in (-1,1):
            board=[]
            for y in (.222,.273):
                for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    z=.644*s+.147*v
                    board.append((seat_end(z,y)*u,y,z))
            submit(board,[(0,1,2,3),(0,4,5,1),(2,6,7,3)],nut)
            submit(board[4:],[(3,2,1,0)],'a47952')
            rod((.326*s,.302,-1.233),(.426*s,.302,.907),.029,'c19a69',7)
            rod((.368*s,.302,-.333),(.378*s,.302,-.12),.035,iron,7)
            box(.431*s,.277,1.086,.141,.048,.429,nut)

def park_section(name):
    """Batch by finish *within* each site. The sign and bridge are over
    1.2 km apart, too far to share a 16-bit position grid during packing."""
    parent=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(parent)
    for colour,(vs,fs) in groups.items():
        mesh=bpy.data.meshes.new(colour)
        mesh.from_pydata(vs,[],fs)
        mesh.update()
        # Let folded leaves and turned shafts share vertices. Keep the
        # sharp arrises of lettering, masonry and rectangular bars.
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=1.27)
        obj=bpy.data.objects.new(colour,mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent=parent
        mat=bpy.data.materials.get(colour)
        if not mat:
            mat=bpy.data.materials.new(colour)
            shader=mat.node_tree.nodes.get('Principled BSDF').inputs
            rgb=tuple((c/255)**2.2 for c in bytes.fromhex(colour.lstrip('!')))
            shader['Base Color'].default_value=(*rgb,1)
            shader['Roughness'].default_value=.30 if colour==gold else .71
            shader['Metallic'].default_value=.65 if colour==gold else .08
            if colour==lit:
                shader['Emission Color'].default_value=(*rgb,1)
                shader['Emission Strength'].default_value=2.2
        mesh.materials.append(mat)
    groups.clear()

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    serpentine()
    fountain()
    park_section('Serpentine Bridge and Memorial')
    boats()
    park_section('Skiffs')
    fence((-2425,-140.2),(-2405.61,-149.641),ornate=True)
    white_horse()
    fence((-2401.344,-151.643),(-2366.52,-166.43),'HYDE PARK',14,ornate=True,
          trunk=(-2373.61,-165.13,.46))
    fence((-2366.52,-166.43),(-2331.5,-176.15),ornate=True,joined=True)
    at(-2366.52,0,-166.43,-.271)
    for j in range(10):border(.873+j*.918,-1.277,.831,100+j,j%3==0)
    bench(6.2,-3.246,pi)
    bench(12.21,-3.246,pi)
    park_section('Knightsbridge')
    bpy.ops.export_scene.gltf(filepath=str(OUT/'hyde.glb'),export_format='GLB',
                              export_yup=True,export_animations=False,export_cameras=False)

if __name__=='__main__':build()

