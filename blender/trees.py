import bpy
from pathlib import Path
from mathutils import Vector
from math import radians
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.transparent_max_bounces=24
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=768
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Overcast')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.62,.72,.95,1)
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='OPTIX'
prefs.refresh_devices()
for d in prefs.devices:d.use=d.type=='OPTIX'
scene.cycles.device='GPU'
bpy.ops.import_scene.gltf(filepath=str(Path('data/raw/tree_small_02/tree_small_02_1k.gltf').resolve()))
verts=[o.matrix_world@Vector(v) for o in scene.objects if o.type=='MESH' for v in o.bound_box]
low,high=min(v.z for v in verts),max(v.z for v in verts)
width=max(v.x for v in verts)-min(v.x for v in verts)
print(width,low,high)
bpy.ops.object.camera_add(location=(0,-30,(low+high)/2),rotation=(radians(90),0,0))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=max(high-low,width)*1.08
bpy.ops.object.light_add(type='SUN',rotation=(radians(56),radians(-42),radians(34)))
sun=bpy.context.object
sun.data.energy=4.8
sun.data.color=(1,.64,.38)
scene.render.filepath=str(Path('public/art/canopy.png').resolve())
bpy.ops.render.render(write_still=True)
