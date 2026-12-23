"""Small mesh batches for the double-decker. All modelling dimensions in game metres."""
from math import pi, cos, sin, tau
from mathutils import Vector
from pathlib import Path
from functools import cache
import bpy


@cache
def rgb(col):
    return tuple((((col >> i) & 255) / 255.) ** 2.2 for i in (16, 8, 0))


def corners(w, d, radius, steps=4):
    """Positive rotation around the plan, starting at the right rear."""
    for j, (i, k) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
        for n in range(steps + 1):
            a = pi * .5 * (j + n / steps)
            yield i * (w/2 - radius) + radius*cos(a), k * (d/2 - radius) + radius*sin(a)


class Batch:
    def __init__(self, name, plain_uv=None):
        self.name = name
        self.plain_uv = plain_uv
        self.points, self.faces, self.smooth, self.colors, self.uv = [], [], [], [], []

    def mesh(self, points, faces, col, smooth=False, uv=None):
        start = len(self.points)
        self.points.extend((x, -z, y) for x, y, z in points)
        for i, f in enumerate(faces):
            self.faces.append(tuple(start+j for j in f))
            self.smooth.append(smooth if isinstance(smooth, bool) else smooth[i])
        if isinstance(col, int):
            self.colors.extend([(*rgb(col), 1.)] * len(points))
        else:
            self.colors.extend((*rgb(c), 1.) for c in col)
        if uv is not None:
            self.uv.extend(uv)
        elif self.plain_uv:
            self.uv.extend([self.plain_uv]*len(points))

    def quad(self, a, b, c, d, col):
        self.mesh([a,b,c,d], [(0,1,2,3)], col)

    def skin(self, rows, col, closed=True, caps=False, smooth=True, reverse=False, uv=None):
        """Join successive rings. Smooth around the section, leave end caps flat."""
        n = len(rows[0])
        pts = [p for row in rows for p in row]
        faces = []
        for i in range(len(rows)-1):
            for j in range(n if closed else n-1):
                a, b = i*n+j, i*n+(j+1)%n
                faces.append((a,a+n,b+n,b))
        shading = [smooth] * len(faces)
        if caps:
            faces.extend([tuple(range(n)), tuple(reversed(range(len(pts)-n,len(pts))))])
            shading.extend([False, False])
        if reverse:
            faces = [tuple(reversed(f)) for f in faces]
        if not isinstance(col, int):
            col = [c for c in col for _ in range(n)]
        self.mesh(pts, faces, col, shading, uv)

    def box(self, x, y, z, w, h, d, col, caps=True):
        """Centre and full extents."""
        rows = [[(x+i*w/2,y+j*h/2,z+k*d/2) for i,k in ((-1,-1),(1,-1),(1,1),(-1,1))]
                for j in (-1,1)]
        self.skin(rows, col, caps=caps, smooth=False)

    def pad(self, x, y, z, w, h, d, r, col, steps=3):
        """A solid with rounded plan corners."""
        shape = list(corners(w,d,r,steps))
        rows = [[(x+a, y+j*h/2, z+b) for a,b in shape] for j in (-1,1)]
        self.skin(rows, col, caps=True)

    def plate(self, x, y, z, w, h, d, r, col, steps=3):
        """A solid with rounded elevation corners."""
        shape = list(corners(w,h,r,steps))
        rows = [[(x+a, y-b, z+j*d/2) for a,b in shape] for j in (-1,1)]
        self.skin(rows, col, caps=True)

    def tube(self, start, end, r, col, n=8, tip=None, caps=True):
        a,b = Vector(start),Vector(end)
        axis = (b-a).normalized()
        u = axis.orthogonal().normalized()
        v = u.cross(axis)
        ring = [u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
        self.skin([[a+p*r for p in ring],[b+p*(tip if tip is not None else r) for p in ring]],
                  col, caps=caps)

    def ellipsoid(self, x, y, z, rx, ry, rz, col, n=8, levels=5):
        points = [(x,y-ry,z)]
        faces = []
        for k in range(1,levels):
            a = (k/levels-.5)*pi
            start = len(points)
            for i in range(n):
                points.append((x+rx*cos(a)*cos(tau*i/n), y+ry*sin(a), z+rz*cos(a)*sin(tau*i/n)))
                u,v=start+i,start+(i+1)%n
                faces.append((0,u,v) if k==1 else (u-n,u,v,v-n))
        for i in range(n):
            faces.append((start+(i+1)%n,start+i,len(points)))
        points.append((x,y+ry,z))
        self.mesh(points,faces,col,True)

    def object(self, material, parent=None):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        if self.uv:
            assert len(self.uv)==len(self.points)
            coords = mesh.uv_layers.new(name='Panel')
            coords.data.foreach_set('uv', [q for loop in mesh.loops for q in self.uv[loop.vertex_index]])
        if material.node_tree.nodes.get('Tint'):
            attr = mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
            attr.data.foreach_set('color', [q for rgba in self.colors for q in rgba])
        mesh.materials.append(material)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        if parent is not None:
            obj.parent = parent
        print(self.name, sum(len(f)-2 for f in self.faces), 'triangles')


def finish(name, roughness, metal=0., color=None, glow=None, strength=1., alpha=1., both=False, image=None, diffuse=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = not both
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    p = nodes.get('Principled BSDF').inputs
    p['Roughness'].default_value = roughness
    p['Metallic'].default_value = metal
    if image is not None:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = image
        links.new(tex.outputs['Color'], p['Emission Color'])
        links.new(tex.outputs['Color'], p['Base Color'])
        p['Emission Strength'].default_value = strength
    elif color is not None:
        p['Base Color'].default_value = (*rgb(color),1.)
    else:
        vcol = nodes.new('ShaderNodeVertexColor')
        vcol.name = vcol.layer_name = 'Tint'
        if diffuse is None:
            links.new(vcol.outputs['Color'], p['Base Color'])
        else:
            diffuse_node=nodes.new('ShaderNodeTexImage')
            diffuse_node.image=diffuse
            multiply=nodes.new('ShaderNodeMixRGB')
            multiply.blend_type='MULTIPLY'
            multiply.inputs[0].default_value=1.
            links.new(diffuse_node.outputs['Color'],multiply.inputs[1])
            links.new(vcol.outputs['Color'],multiply.inputs[2])
            links.new(multiply.outputs[0],p['Base Color'])
    if glow is not None:
        p['Emission Color'].default_value = (*rgb(glow),1.)
        p['Emission Strength'].default_value = strength
    if alpha < 1:
        p['Alpha'].default_value = alpha
        mat.surface_render_method = 'BLENDED'
    return mat


def axle(name, z):
    pivot = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(pivot)
    pivot.location = (0,-z,.49)
    return pivot


def save():
    out = Path.cwd()/'checks'/'out'
    out.mkdir(exist_ok=True, parents=True)
    bpy.ops.export_scene.gltf(filepath=str(out/'bus.glb'), export_format='GLB', export_yup=True,
                              export_animations=False, export_cameras=False, export_vertex_color='ACTIVE')
