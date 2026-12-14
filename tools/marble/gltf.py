"""Blender round-trip for the close-up angel, including the baked AO attribute."""
from pathlib import Path
import bpy,sys,gzip,struct,numpy as np
source,target=sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
data=gzip.decompress(Path(source).read_bytes())
n,m=struct.unpack_from('<II',data)
p=np.frombuffer(data,'<i2',offset=8,count=n*3).reshape((-1,3))*.0001
f=np.frombuffer(data,'<u2' if n<65536 else '<u4',offset=8+10*n,count=m).reshape((-1,3))
ao=np.frombuffer(data,'u1',offset=8+6*n,count=4*n).reshape((-1,4))[:,3]/255
g=bpy.data.meshes.new('Pinions')
g.from_pydata((p[:,[0,2,1]]*[1,-1,1]).tolist(),[],f.tolist())
g.update()
g.polygons.foreach_set('use_smooth',np.ones(len(g.polygons),dtype=bool))
col=g.color_attributes.new(name='Stone',type='FLOAT_COLOR',domain='POINT')
col.data.foreach_set('color',np.column_stack([ao,ao,ao,np.ones(n)]).astype('f').ravel())
g.color_attributes.active_color_index=0
ob=bpy.data.objects.new('Angel',g)
ob['houseOrigin']=True
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(Path(target).resolve()),export_format='GLB',
    use_selection=True,export_materials='NONE',export_vertex_color='ACTIVE',
    export_attributes=False,export_extras=True,export_normals=True)
