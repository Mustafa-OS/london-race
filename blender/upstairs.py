"""Bake a 90 degree view into 3.6 m wide, 4.8 m deep furnished rooms.
World units agree with the room intersection in src/render/elevations.ts.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path.cwd()/'blender'))
from showrooms import *

def desk(x,y,timber):
    box(x,y,.744,1.49,.665,.044,timber)
    for a in [-.68,.68]:
        box(x+a,y,.368,.048,.559,.735,iron)
    # Vary workstations and paper stacks.
    for a in [-.26,.29] if rng.random()>.51 else [0]:
        rod(x+a,y+.11,.94,.052,.354,iron)
        box(x+a,y+.08,.785,.225,.173,.028,iron)
        box(x+a,y+.095,1.128,.541,.041,.338,black)
        box(x+a,y+.069,1.135,.509,.014,.294,rng.choice([blue,'556777','90a3bf',iron]))
    box(x,y-.148,.777,.406,.142,.022,grey)
    for i in range(6):box(x+.512,y-.071,.78+i*.017,.213,.264,.017,rng.choice([ivory,cream,stone]),rng.uniform(-.152,.14))
    rod(x-.59,y,.858,.103,.183,grey)
    for i in range(10):rod(x-.59+rng.uniform(-.027,.027),y+rng.uniform(-.019,.02),.946,.007,rng.uniform(.118,.223),rng.choice(colors))
    z=y-.568
    ball(x,z,.483,.516,.512,.126,iron)
    back=ball(x,z-.261,.842,.512,.11,.713,iron)
    back.rotation_euler.x=.148
    rod(x,z,.24,.063,.438,brass)
    for a in range(5):
        angle=pi*2*a/5
        box(x+sin(angle)*.13,z+cos(angle)*.13,.085,.035,.294,.035,black,-angle)
        ball(x+sin(angle)*.24,z+cos(angle)*.24,.044,.071,.071,.082,black)

def room(seed):
    rng.seed(160*seed+2811)
    office=seed>=8
    colour=rng.choice([ivory,cream,stone,'c1c1bd','c3c9c8']) if office else rng.choice([green,blue,'635353','b2a190','674e42',stone,'716850'])
    trim=rng.choice([walnut,grey,ivory,oak])
    box(0,2.4,3.656,3.77,4.93,.112,'e3dbd0')
    box(0,4.856,1.8,3.77,.112,3.704,colour)
    for r in [-1,1]:
        box(r*1.856,2.409,1.8,.112,4.931,3.704,'cbc9c1' if office else colour)
        for h,d in [(.11,.21),(3.521,.155),(3.422,.048)]:
            box(r*1.781,2.4,h,.055,4.8,d,trim if h<1 else ivory)
    for h,d in [(.11,.21),(3.521,.155),(3.422,.048)]:
        box(0,4.78,h,3.57,.055,d,trim if h<1 else ivory)
    if office:
        box(0,2.4,-.05,3.72,5,.1,'545964')
        for s in range(9):
            box(0,s*.6,3.581,3.6,.021,.03,grey)
        for s in range(6):
            box(-1.8+s*.6,2.4,3.581,.02,4.8,.027,grey)
        for y in [.96,3.45]:
            for x in ([-.9,.9] if seed%2==0 else [.3]):
                box(x,y,3.549,.59,1.19,.056,ivory)
                box(x,y,3.52,.55,1.153,.023,light)
                area((x,y,3.482),(x,y,0),71,1.06,(.769,.873,1.))
        if seed in (9,12,13):
            for k in range(5):
                x=(k-2)*.68
                box(x,4.533,1.106,.669,.456,2.254,grey)
                for i in range(6):
                    box(x,4.29,i*.36+.218,.619,.048,.336,'94969b')
                    box(x,4.246,i*.36+.251,.213,.045,.047,iron)
        else:
            for x in [-1.23,0,1.23]:
                box(x,4.756,1.59,1.202,.062,3.15,blue if seed%2 else 'a8c9d1')
                for h in [.67,2.484]:box(x,4.704,h,1.202,.056,.064,iron)
        desk(rng.uniform(-.73,.73),rng.uniform(.977,1.633),trim)
        desk(rng.uniform(-.87,.87),3.152,trim)
        pot(1.47,1.115,0,2.628)
    else:
        for i in range(20):
            box((i-9.5)*.18,2.4,-.049,.179,4.9,.1,rng.choice([oak,wood,'855437','a0694a','945e38']))
        box(0,1.876,.011,2.569,2.983,.021,rng.choice([wine,green,blue]))
        for r in (-1,1):
            box(r*1.212,1.876,.021,.022,2.91,.015,cream)
            box(0,1.876+r*1.416,.021,2.415,.022,.016,cream)
        lamp(rng.uniform(-.312,.312),2.38,2.54+rng.uniform(-.32,.44),.58)
        area((.1,2.36,2.39),(0,2.91,3.546),57,.71)
        if seed%3==0:
            casework(.79,4.452,1.7,'book')
            picture(-.913,4.682,1.991,1.164,1.414)
            desk(-.512,2.156,wood)
        else:
            picture(.069,4.73,1.991,1.671,1.214)
            c=rng.choice(cloth)
            box(.032,3.951,.432,2.181,.731,.465,c)
            box(.032,4.191,.85,2.181,.286,.721,c)
            for k in [-.696,0,.696]:ball(k,3.9,.697,.76,.724,.149,c)
            for r in [-1,1]:
                ball(r*1.086,3.932,.67,.276,.919,.527,c)
                ball(r*.786,3.971,.984,.472,.211,.494,rng.choice(cloth),r*.37)
            chairs(.082,1.428,0)
        pot(-1.38,.582,.015,rng.uniform(1.368,2.74))
        rod(1.451,3.47,.813,.047,1.651,brass)
        obj('cone',1.451,3.47,1.749,.57,.57,.374,light)
        area((1.451,3.47,1.5),(.753,3.411,0),49,.44)
        area((1.451,3.47,1.982),(1.384,3.438,3.52),41,.32)
        area((-.54,1.26,3.25),(.173,4.72,1.7),89,1.24)
    area((0,-1.361,1.83),(0,1.75,1.126),115,2.73,(.692,.73,1.))

def bake(seed):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material.cache_clear()
    shape.cache_clear()
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.cycles.samples=18
    s.cycles.max_bounces=5
    s.cycles.use_denoising=True
    s.render.resolution_percentage=100
    s.render.resolution_x=s.render.resolution_y=640
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.world=bpy.data.worlds.new('Evening')
    s.world.color=(.03,.03,.05)
    cam=bpy.data.cameras.new('Room')
    s.camera=bpy.data.objects.new('Room',cam)
    s.collection.objects.link(s.camera)
    cam.lens=18
    aim(s.camera,(0,-1.8,1.8),(0,2,1.8))
    room(seed)
    s.render.filepath=str(out/f'room{seed:02}.png')
    bpy.ops.render.render(write_still=True)

for i in (map(int,sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else range(16)):bake(i)
