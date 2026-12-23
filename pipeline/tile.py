import math,json
from mesh import Mesh,polys
from geography import ring,point,lines
import shapely as sh
import numpy as np

def tile(folder,x,z,ground,box,river,parks,towers,roads,waters,index):
    folder.mkdir(exist_ok=True,parents=True)
    near,mid,far=meshes=[Mesh(x,z) for _ in range(3)]
    collision=dict(walls=[],roads=[],heights=[])
    # A regular 10 m grid shared with driving. Water cuts out the dry land.
    def sample(a,b):
        if -170<a<105 and abs(b+11.8-.019*(a+35))<15:return min(ground.sample(a,b),7.7)
        return ground.sample(a,b)
    wet=box.intersection(river)
    land=box.difference(wet)
    grass=box.intersection(parks).difference(wet)
    for j in range(26):
        collision['heights'].extend(round(sample(x+i*10,z+j*10),2) for i in range(26))
    def height(a,b):
        u,v=(a-x)/10,(b-z)/10
        i,j=map(lambda y:max(0,min(24,math.floor(y))),(u,v))
        h=collision['heights']
        k=j*26+i
        u,v=u-i,v-j
        return (h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+26]*(1-u)+h[k+27]*u)*v
    def surface(g,col):
        if g.is_empty:return
        for m,step in ((near,10),(mid,25)):
            coords=np.arange(step,250,step)
            xx,zz=np.meshgrid(x+coords,z+coords)
            keep=sh.contains_xy(g,xx,zz)
            points=sh.multipoints(np.column_stack((xx[keep],zz[keep])))
            # Delaunay with sampled interior terrain, clipped along banks/parks.
            shapes=sh.delaunay_triangles(sh.GeometryCollection([g,points]))
            triangles=sh.get_parts(shapes)
            triangles=triangles[sh.contains(g,sh.centroid(triangles))]
            vertices=sh.get_coordinates(triangles).reshape((-1,4,2))
            for tri in vertices:
                a,b,c=tri[:3]
                m.i.extend([m.vert(u,height(u,v),v,col) for u,v in (a,c,b)])
    surface(land.difference(grass).simplify(.35),0x524940)
    surface(grass.simplify(.35),0x233713)
    for lake,t,_ in waters:
        if t.get('water') in ('lake','pond'):
            for m in (near,mid):m.polygon(lake.intersection(box),lambda a,b:height(a,b)+.13,0x133439)
    if not wet.is_empty:
        for p in polys(wet):
            for a,b in zip(p.exterior.coords,list(p.exterior.coords)[1:]):
                if box.boundary.distance(sh.Point(a))<.01 and box.boundary.distance(sh.Point(b))<.01:continue
                for m in (near,mid):
                    m.quad((a[0],0,a[1]),(b[0],0,b[1]),(b[0],height(*b),b[1]),(a[0],height(*a),a[1]),0x413834)
    for g,w,k,name,one in roads:
        if not box.intersects(g.buffer(w/2)):continue
        bridge=k in (1,3)
        path=k in (2,3,-2)
        if name=='Westminster Bridge' and bridge and not path:w=18
        for line in lines(g.intersection(box.buffer(w*.6))):
            coords=list(line.segmentize(7).coords)
            for (a,b),(u,v) in zip(coords,coords[1:]):
                d=math.hypot(a-u,b-v)
                if d<.01:continue
                nx,nz=(b-v)*w/(2*d),(u-a)*w/(2*d)
                def y(s,t):
                    if bridge:return ground.deck(s,t)
                    return height(s,t)+(.075 if path else .12)-(5 if k<0 else 0)
                h,j=y(a,b),y(u,v)
                if bridge:index['bridges'].append(round(h,2))
                collision['roads'].append([*point((a,b,u,v)),round(w/2,2),k,round(h,2),round(j,2)])
                if not box.covers(sh.Point((a+u)/2,(b+v)/2)):continue
                if bridge and -161<a<92 and abs(b+12)<16:continue
                for m in ([near] if path else [near,mid]):
                    m.quad((a+nx,h,b+nz),(u+nx,j,v+nz),(u-nx,j,v-nz),(a-nx,h,b-nz),0x716454 if path else 0x1c1c21)
    for p,i,base,low,h,t in towers:
        if not p.intersects(box):continue
        if low<2.6:collision['walls'].append(ring(p))
        if not box.covers(p.centroid):continue
        # Keep physical walls. Explicitly replace the parliamentary estate and the wheel.
        cx,cz=p.centroid.coords[0]
        if -294<cx<-155 and 17<cz<298 or -239<cx<-218 and -1<cz<18:continue
        if 74<cx<134 and -368<cz<-221:continue
        if -293<cx<-208 and -90<cz<-29:continue
        if i in (3579933,1433652200) or 108<cx<230 and -218<cz<-40:continue
        wall=[0x946449,0x885543,0xa6977b,0x956f53,0x566374,0x816655][i%6]
        if t.get('building:material')=='glass':wall=0x364450
        if h<low:h+=low
        for m,err in zip(meshes,[0,1.2,3]):
            if m==far and (h<12 or p.area<75):continue
            q=p.simplify(err) if err else p
            m.polygon(q,base+h,0x423c39,base+low if low else base-2,wall)
        # Window ribbons are subdivided and shaded by the street material.
        if h-low>5:
            coords=list(p.exterior.coords)
            for (a,b),(u,v) in zip(coords,coords[1:]):
                d=math.hypot(u-a,v-b)
                if d<3:continue
                dx,dz=(u-a)/d,(v-b)/d
                a,b=a+dz*.035,b-dx*.035
                def pos(f,y):return a+dx*f,base+low+y,b+dz*f
                for y in np.arange(1.4,min(h-low-1.6,38),3.35):
                    for front in np.arange(.55,d-1.32,2.63):
                        end=min(front+1.55,d-.4)
                        near.quad(pos(front,y),pos(front,y+1.83),pos(end,y+1.83),pos(end,y),0x111523 if (i+int(y*3+front*5))%11 else 0xe59c49)
    for mesh,name in zip(meshes,['near','mid','far']):mesh.write(folder/(name+'.glb'))
    (folder/'collision.bin').write_bytes(json.dumps(collision,separators=(',',':')).encode())
