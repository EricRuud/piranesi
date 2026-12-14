"""Blender Cycles proofs of the actual meshes, independent of the web lighting."""
import bpy,sys,struct,math,numpy as np
from mathutils import Vector
from pathlib import Path
argv=sys.argv[sys.argv.index('--')+1:]
source,output=argv[:2]
elevation,azimuth,scale,cx,cy,cz=map(float,argv[2:8])
width,height,samples=map(int,argv[8:11])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
data=Path(source).read_bytes()
n,m=struct.unpack_from('<II',data)
p=np.frombuffer(data,'<f4',offset=8,count=n*3).reshape((-1,3))
t=np.frombuffer(data,'<u4',offset=8+n*12,count=m*3).reshape((-1,3))
g=bpy.data.meshes.new('Stone')
g.from_pydata((p[:,[0,2,1]]*[1,-1,1]).tolist(),[],t.tolist())
g.update()
g.polygons.foreach_set('use_smooth',np.ones(len(g.polygons),dtype=bool))
subject=bpy.data.objects.new('Figure',g)
sc.collection.objects.link(subject)
stone=bpy.data.materials.new('Parian marble')
stone.diffuse_color=(.85,.793,.699,1)
g.materials.append(stone)
centre=Vector((cx,-cz,cy))
def point(ob):
    ob.rotation_euler=(centre-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=centre+Vector((math.sin(azimuth)*math.cos(elevation),-math.cos(azimuth)*math.cos(elevation),math.sin(elevation)))*4)
cam=bpy.context.object;point(cam)
sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=scale
def light(d,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=centre+Vector(d))
    ob=bpy.context.object;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;ob.data.color=color
    point(ob)
light((-1.8,-1.6,2.43),213,1.28,(1,.94,.84))
light((1.43,.74,1.25),144,1.19,(.97,.96,.88))
light((.98,-1.91,0),35,2,(.7,.78,1))
sc.world=bpy.data.worlds.new('North light');sc.world.color=(.036,.051,.061)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=samples
sc.cycles.max_bounces=3;sc.cycles.use_denoising=True
sc.render.resolution_x=width;sc.render.resolution_y=height;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.filepath=output
bpy.ops.render.render(write_still=True)
