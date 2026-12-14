"""Simplify the dense surface for the player. Run inside Blender with -P."""
import bpy,sys,struct
from pathlib import Path
import numpy as np
source,target,dest=sys.argv[sys.argv.index('--')+1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
src=Path(source).read_bytes()
n,nt=struct.unpack_from('<II',src)
p=np.frombuffer(src,'<f4',offset=8,count=3*n).reshape((-1,3))
f=np.frombuffer(src,'<u4',offset=8+12*n,count=3*nt).reshape((-1,3))
g=bpy.data.meshes.new('Carving')
g.from_pydata((p*100).tolist(),[],f.tolist())
g.update()
ob=bpy.data.objects.new('Edition',g)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
ob.select_set(True)
q=ob.modifiers.new('Edge collapse','DECIMATE')
q.ratio=min(1,float(target)/n)
q.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier=q.name)
g=ob.data
g.calc_loop_triangles()
v=np.empty((len(g.vertices),3),dtype='<f4')
faces=np.empty((len(g.loop_triangles),3),dtype='<i4')
g.vertices.foreach_get('co',v.ravel())
g.loop_triangles.foreach_get('vertices',faces.ravel())
Path(dest).write_bytes(struct.pack('<II',len(v),len(faces))+(v*.01).tobytes()+faces.tobytes())
print(Path(dest).stem,n,'to',len(v),len(faces),'faces')
