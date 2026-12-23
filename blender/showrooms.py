"""Render original shop interiors through a common 9 m street-facing opening.
Run in factory Blender, optional indices following '--'. All paths are local.
"""
import bpy,bmesh,math,sys
from pathlib import Path
from random import Random
from mathutils import Vector
from functools import lru_cache

root=Path.cwd()
out=root/'checks/out/rooms'
out.mkdir(exist_ok=True)
rng=Random()
pi=math.pi
sin,cos=math.sin,math.cos

# sRGB swatches under warm shop lighting
cream='efdfbb'
ivory='ede7d7'
stone='c4bda7'
brass='b4935b'
grey='6e6a63'
iron='262830'
black='161616'
wood='73442a'
walnut='4c3024'
oak='996140'
leather='47271c'
green='204236'
blue='28354e'
red='802e29'
wine='532327'
pink='bd8880'
cloth=[cream,grey,walnut,blue,iron,ivory,green,'515438',wine,'323644','756852','67544a','885938','758296','604449','ac9279','4a586b']
colors=cloth+[brass,black,'f2c269','a34a27','56959b','315651','75839b','325773','b5863b','275345']
light='ffe2ad'
def rgb(col):
    return tuple((int(col[i:i+2],16)/255)**2.2 for i in (0,2,4))

@lru_cache(None)
def material(col):
    m=bpy.data.materials.new(col)
    m.use_nodes=True
    tree=m.node_tree
    b=tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb(col),1)
    b.inputs['Roughness'].default_value=.29 if col in (brass,iron,green,leather,black) else .59
    if col in (brass,iron):b.inputs['Metallic'].default_value=.72
    if col==light:
        b.inputs['Emission Color'].default_value=(1,.71,.34,1)
        b.inputs['Emission Strength'].default_value=5.
    elif col in (oak,wood,walnut,leather,stone):
        tex=tree.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value=27
        tex.inputs['Detail'].default_value=5
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.15
        bump.inputs['Distance'].default_value=.032
        tree.links.new(tex.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m

@lru_cache(None)
def shape(mode,col):
    bm=bmesh.new()
    if mode=='box':bmesh.ops.create_cube(bm,size=1.)
    elif mode=='ball':bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=12,radius=.5)
    else:
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=24,radius1=.5,radius2=.5 if mode=='rod' else .28,depth=1)
    me=bpy.data.meshes.new(mode)
    bm.to_mesh(me);bm.free()
    if mode!='box':
        for p in me.polygons:p.use_smooth=len(p.vertices)<5
    me.materials.append(material(col))
    return me

def obj(mode,x,y,z,w,d,h,col,r=0):
    a=bpy.data.objects.new(mode,shape(mode,col))
    bpy.context.scene.collection.objects.link(a)
    a.location=x,y,z
    a.rotation_euler.z=r
    a.scale=w,d,h
    return a
def box(*a):return obj('box',*a)
def ball(*a):return obj('ball',*a)
def rod(x,y,z,d,h,c):return obj('rod',x,y,z,d,d,h,c)
def aim(o,a,b):
    o.location=a;o.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler()
def area(a,b,E,size=1.,color=(1.,.684,.42)):
    data=bpy.data.lights.new('Area','AREA')
    obj=bpy.data.objects.new('Light',data)
    bpy.context.scene.collection.objects.link(obj)
    aim(obj,a,b)
    data.energy=E;data.size=size;data.color=color
def picture(x,y,z,w,h):
    box(x,y,z,w,.074,h,brass)
    box(x,y-.048,z,w-.036,.034,h-.036,walnut)
    box(x,y-.075,z,w-.082,.032,h-.082,ivory)
    box(x,y-.097,z,w*.76,.016,h*.79,rng.choice(colors))
    col=rng.choice([ivory,black,grey])
    for j in range(10):
        a=box(x+rng.uniform(-.26,.26)*w,y-.109-j*.002,z+rng.uniform(-.25,.25)*h,
              rng.uniform(.04,.27)*w,.016,rng.uniform(.02,.21)*h,rng.choice([col,stone,walnut,oak]))
        a.rotation_euler.y=rng.uniform(-.65,.65)
def pot(x,y,z,s):
    obj('cone',x,y,z+.14*s,.27*s,.27*s,.28*s,rng.choice([stone,ivory,wood,brass])).rotation_euler.x=pi
    for j in range(24):
        angle=rng.random()*2*pi
        r=rng.uniform(.02,.23)*s
        p=ball(x+r*sin(angle),y+r*cos(angle),z+s*rng.uniform(.35,.54),.11*s,.056*s,rng.uniform(.26,.57)*s,rng.choice(['24562a','44641f','295c34','5a742e']),-angle)
        p.rotation_euler.x=-rng.uniform(.14,1.08)
def lamp(x,y,z,diam=.38):
    rod(x,y,(3.45+z)/2,.018,3.45-z,black)
    rod(x,y,z+.07,.093,.21,brass)
    if rng.random()<.5:
        obj('cone',x,y,z,diam,diam,.23,iron)
        rod(x,y,z-.117,diam*.94,.017,light)
    else:ball(x,y,z-.141,diam*.73,diam*.73,diam*.87,light)
    area((x,y,z-.22),(x,y,.72),39,diam)
def shoe(x,y,z,s):
    c=rng.choice([leather,black,oak,'903f29','301b12',walnut])
    r=rng.uniform(-.4,.4)
    ball(x,y,z+.025*s,.313*s,.123*s,.053*s,black,r)
    ball(x,y,z+.066*s,.308*s,.117*s,.099*s,c,r)
    ball(x-.063*s,y,z+.092*s,.179*s,.114*s,.113*s,c,r)
    ball(x-.08*s,y,z+.144*s,.081*s,.061*s,.026*s,black)
    for i in range(4):
        box(x-.023*s+i*.012*s,y,z+(.143-i*.005)*s,.005*s,.068*s,.009*s,stone,r)
def bottle(x,y,z):
    h=rng.uniform(.212,.337)
    c=rng.choice(['231409','493115','20210d',green,walnut,'291401','61381a'])
    rod(x,y,z+h*.33,.078,h*.66,c)
    ball(x,y,z+h*.664,.078,.078,.07,c)
    rod(x,y,z+h*.824,.031,h*.345,c)
    rod(x,y,z+h*.979,.034,.047,rng.choice([red,brass,iron,green]))
    rod(x,y,z+h*.335,.079,rng.uniform(.06,.122),rng.choice([cream,stone,walnut,black,ivory]))
    box(x,y-.04,z+h*.366,.045,.004,.007,black)
def books(x,y,z,width):
    n=int(width/.062)
    for j in range(n):
        cx=x+(j-(n-1)/2)*.062
        h=rng.uniform(.176,.304)
        c=rng.choice(colors)
        box(cx,y,z+h*.5,.058,.191,h,c)
        ink=rng.choice([cream,brass,iron])
        for i in range(2):
            box(cx,y-.097,z+h-.037-i*.017,.039,.002,.006,ink)
        box(cx,y-.097,z+.019,.048,.003,.008,ink)
def shirt(x,y,z,c):
    # Tailored waist, sleeve seams, two overlapping lapels, buttons and collar.
    rod(x,y,z+.61,.028,1.21,brass)
    rod(x,y,z+.026,.348,.045,brass)
    rod(x,y,z+1.324,.124,.297,cream)
    ball(x,y,z+1.359,.226,.225,.189,ivory)
    ball(x,y,z+.964,.452,.297,.752,c)
    obj('cone',x,y,z+.795,.437,.313,.33,c)
    ball(x,y-.105,z+1.169,.248,.11,.325,ivory)
    for r in (-1,1):
        ball(x+r*.13,y,z+1.237,.267,.262,.17,c).rotation_euler.y=r*.28
        ball(x+r*.236,y,z+.963,.133,.201,.694,c).rotation_euler.y=-r*.116
        a=box(x+r*.087,y-.16,z+1.161,.098,.017,.337,c)
        a.rotation_euler.y=r*.412
        box(x+r*.132,y-.137,z+.828,.106,.022,.018,iron)
        box(x+r*.064,y-.141,z+1.304,.097,.034,.098,ivory).rotation_euler.y=-r*.36
    box(x,y-.165,z+1.169,.046,.018,.258,rng.choice([wine,green,walnut]))
    for dz in (.761,.854,.944):
        ball(x-.025,y-.163,z+dz,.021,.016,.021,brass)
    ball(x,y,z+1.479,.063,.063,.058,brass)
def casework(x,y,w,what,rows=5):
    c=rng.choice([walnut,oak,wood,cream])
    box(x,y+.235,1.5,w,.055,2.945,leather if c!=cream else stone)
    for j in range(rows+1):
        z=.335+j*2.42/rows
        box(x,y,z,w,.482,.045,c)
        box(x,y-.243,z,w,.016,.013,brass)
        if j==rows:break
        bottom=z+.034
        if what=='book':books(x,y-.096,bottom,w-.141)
        elif what=='drink':
            for k in range(math.floor((w-.17)/.137)):bottle(x-w*.5+.124+k*.137,y-.091,bottom)
        elif what=='shoe':
            for k in range(3):shoe(x+(k-1)*w*.284,y-.1,bottom,1.13)
        else:
            for k in range(3):
                dx=x+(k-1)*w*.3
                if what=='fold':
                    for q in range(rng.randint(2,5)):
                        box(dx,y-.044,bottom+.039+.076*q,.35,.34,.073,rng.choice(cloth),rng.uniform(-.071,.071))
                elif what=='bakery':
                    box(dx,y,bottom,.411,.284,.024,stone)
                    for q in range(4):ball(dx+(q-1.5)*.086,y,bottom+.062,.083,.23,.12,rng.choice([oak,'d59648','c88632']))
                else:
                    d=rng.uniform(.14,.26)
                    ball(dx,y,bottom+d*.611,d,d,d*1.3,rng.choice(colors))
                    rod(dx,y,bottom+d*1.28,d*.47,d*.376,rng.choice([cream,brass,black]))
        if j>1 and what in ('shoe','drink','fold'):box(x,y-.185,z-.027,w-.12,.025,.011,light)
    for r in (-1,1):box(x+r*(w-.057)*.5,y,1.49,.057,.514,2.92,c)

def chairs(x,y,z):
    rod(x,y,z+.341,.087,.682,iron)
    rod(x,y,z+.024,.477,.048,iron)
    rod(x,y,z+.72,.84,.081,wood)
    if rng.random()<.68:pot(x,y,z+.76,.43)
    for side in (-1,1):
        dx=x+side*.563
        ball(dx,y,z+.455,.47,.435,.143,leather)
        back=ball(dx+side*.187,y,z+.723,.142,.446,.632,leather)
        back.rotation_euler.y=side*.23
        for a in (-1,1):
            for b in (-1,1):
                rod(dx+a*.132,y+b*.139,z+.202,.036,.403,iron)
def counter(x,y,w):
    box(x,y,.528,w,.93,1.053,walnut)
    box(x,y,1.063,w+.09,1.037,.07,stone)
    for q in range(int(w/.105)):
        box(x-w/2+.061+q*.105,y-.478,.511,.084,.037,.962,wood)
    box(x,y-.514,.94,w,.029,.044,brass)
    box(x,y-.513,.08,w,.029,.037,brass)
def lounge(seed):
    rng.seed(seed*181+21)
    back=rng.choice([stone,green,'9e886f',cream,walnut,'385059','80705c','412d2a'])
    panel=rng.choice([ivory,oak,walnut,blue,green,wood])
    for i in range(32):
        box((i-15.5)*.32,2.5,-.051,.318,6,.11,rng.choice([oak,wood,'855437','a0694a','945e38']))
    box(0,2.5,3.51,10,6,.161,'a39784')
    box(0,4.92,1.716,10,.126,3.45,back)
    for r in (-1,1):
        box(r*4.58,2.51,1.716,.175,5.34,3.45,panel)
    for x in (-3.12,-1.53,0,1.53,3.12):
        if seed==15:
            box(x,4.747,1.69,1.5,.141,3.377,back)
            for j in range(21):box(x+.065*(j-10),4.64,1.68,.047,.074,3.359,walnut)
        elif seed in (9,10,11,12,13,14):
            if seed==11 or seed>=12 and abs(x)<2:casework(x,4.37,1.486,'drink')
            elif seed==10 and abs(x)>2:casework(x,4.4,1.535,'bakery',6)
            else:picture(x,4.805,2,1.362,1.752)
        elif seed==8:
            picture(x,4.805,1.86,1.38,1.941)
        elif seed==7 or x!=0 and seed%3:
            casework(x,4.38,1.52,['fold','fold','fold','fold','shoe','book','vase','book'][seed],6 if seed>3 else 5)
        elif x==0:
            box(x,4.821,1.369,1.261,.15,2.739,wood)
            box(x,4.741,1.36,1.038,.08,2.524,leather)
            rod(x+.34,4.627,1.149,.037,.579,brass)
        else:
            box(x,4.78,1.446,1.486,.14,2.91,wood)
            rod(x,4.43,2.87,.05,.63,brass).rotation_euler.x=pi/2
            box(x,4.354,2.632,1.32,.061,.061,brass)
            for k in range(11):
                u=x+(k-5)*.115
                rod(u,4.354,2.521,.013,.191,brass)
                c=rng.choice(cloth)
                obj('cone',u,4.354,1.95,.152,.581,.991,c)
                ball(u,4.354,2.4,.114,.489,.156,c)
        box(x-.765,4.458,1.71,.074,.74,3.4,panel)
    for i,x in enumerate([-3.71,-1.82,.15,2.15,3.71]):
        lamp(x,2.4 if seed>=9 else 3.02,2.52+rng.random()*.51,.42 if seed<9 else .594)
    for x in [-3.2,0,3.2]:
        area((x,.84,3.339),(x,1.47,.41),rng.uniform(49,98),.71,(1,.851,.719))
        area((x,3.45,3.33),(x,4.69,1.32),67,.47)
    if seed<5:
        for j,x in enumerate([-3.1,0,3.1]):
            w=rng.uniform(1.68,2.43)
            h=rng.uniform(.384,.714)
            box(x,1.03,h*.5,w,.803,h,panel)
            box(x,1.03,h,w+.04,.875,.046,brass)
            if seed==4 or seed==2 and j<2:
                for k in range(3):
                    dx=x+(k-1)*.525
                    a=h+.14*(3-abs(k-1))+.1
                    box(dx,1.012,(a+h)*.5,.448,.388,a-h,walnut)
                    shoe(dx,.941,a,1.18)
                lamp(x,1,2.396)
            else:
                shirt(x+(.217 if j%2 else -.187),.978,h+.032,rng.choice([grey,blue,wine,'b6aca4',iron]))
                for k in range(3):box(x+(-.556 if j%2 else .556),1.061,h+.077+k*.1,.394,.447,.099,rng.choice(cloth),rng.uniform(-.084,.084))
                if j==1:shirt(x-.478,1.024,h+.368,rng.choice(cloth))
    elif seed<9:
        for x in [-3.21,-.79,2.75]:
            box(x,1.1,.424,1.483,.83,.848,panel)
            if seed==8:picture(x,1.239,1.433,1.02,1.155)
            elif seed==6:pot(x,1.131,.861,1.37)
            else:
                books(x,1.08,.861,1.419)
                for j in range(3):box(x+(j-1)*.404,.837,1.108,.271,.074,.426,rng.choice(colors))
            lamp(x,1.048,2.422,.39)
    elif seed==15:
        counter(0,2.49,3.52)
        box(0,2.359,1.286,.768,.08,.486,iron)
        for x in [-3.49,3.32]:
            pot(x,.835,.221,2.616)
            picture(x,4.572,1.812,1.173,1.487)
        for j in range(5):rod((j-2)*.41,2.52,2.904,.074,.53+.17*abs(j-2),light)
    else:
        counter(-.429,3.3,6.039)
        for x in [-2.58,-.924,1.39]:
            if seed>=11:
                for j in range(5):bottle(x+j*.177,3.35,1.102)
            else:
                box(x,3.42,1.34,.73,.451,.424,iron)
                box(x,3.182,1.478,.742,.213,.188,brass)
                for j in range(4):
                    rod(x+(j-1.5)*.121,3.11,1.16,.083,.119,ivory)
                    rod(x+(j-1.5)*.121,3.39,1.593,.083,.111,ivory)
        for x in [-3,0,3.09]:
            if seed==10:
                box(x,1.094,.481,2.4,.873,.962,wood)
                for j in [1.019,1.346,1.672]:
                    box(x,1,j,2.399,.791,.052,stone)
                    for k in range(13):
                        ball(x+.171*(k-6),.811,j+.094,.145,.243,.139,rng.choice(['dbb568','ba804a','d68e37','90522d']))
            else:chairs(x,1.146,0)
            lamp(x,1.097,rng.uniform(1.982,2.373))
    for r in (-1,1):pot(r*4.057,1.61,.036,rng.uniform(1.063,2.45))
    area((0,-4,2.333),(0,.81,1.142),139,6.13,(.62,.76,1))
    area((3,-.64,2.82),(0,.793,1.517),84,1.719,(1,.91,.838))

def render(seed):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material.cache_clear()
    shape.cache_clear()
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.cycles.samples=12
    s.cycles.max_bounces=4
    s.cycles.use_denoising=True
    s.render.resolution_percentage=100
    s.render.resolution_x=1536
    s.render.resolution_y=576
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.world=bpy.data.worlds.new('Late afternoon')
    s.world.color=(.03,.03,.041)
    cam=bpy.data.cameras.new('Display')
    s.camera=bpy.data.objects.new('Display',cam)
    s.collection.objects.link(s.camera)
    cam.lens=54
    aim(s.camera,(0,-13.08,1.639),(0,2,1.639))
    lounge(seed)
    s.render.filepath=str(out/f'{seed:02}.png')
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    for i in (map(int,sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else range(16)):render(i)
