"""Editable fitted garments, armatures and expression shapes for the two casts."""
import json, os, sys
import bpy
from mathutils import Vector
import numpy as np
from pathlib import Path

args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
context=bpy.context
scene=context.scene
def xyz(p):
    return (p[0],-p[2],p[1])
def coords(p):
    return np.column_stack((p[:,0],-p[:,2],p[:,1])).astype('f4')
def material(name,roughness,tint=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=roughness
    if tint:
        shader.inputs['Base Color'].default_value=(*tint,1)
    else:
        pigment=tree.nodes.new('ShaderNodeVertexColor')
        pigment.layer_name='Pigment'
        pigment.location=(-530,190)
        tree.links.new(pigment.outputs[0],shader.inputs['Base Color'])
        # Physical grain is in object space, so the stitches keep their
        # scale on the smaller parts of the figure and across both arms.
        uv=tree.nodes.new('ShaderNodeTexCoord')
        uv.location=(-890,-180)
        noise=tree.nodes.new('ShaderNodeTexNoise')
        noise.location=(-630,-180)
        noise.inputs['Scale'].default_value={'Burnished skin':540,'Cloth':730,'Hair and shell':880}[name]
        noise.inputs['Detail'].default_value=3
        bump=tree.nodes.new('ShaderNodeBump')
        bump.location=(-340,-180)
        bump.inputs['Strength'].default_value=.35
        bump.inputs['Distance'].default_value=.00028 if name=='Cloth' else .00011
        tree.links.new(uv.outputs['Object'],noise.inputs['Vector'])
        tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
        if name=='Burnished skin':
            shader.inputs['Subsurface Weight'].default_value=.074
            shader.inputs['Subsurface Scale'].default_value=.0021
        if name=='Cloth':shader.inputs['Sheen Weight'].default_value=.19
    return m
skin=material('Burnished skin',.68)
cloth=material('Cloth',.83)
hair=material('Hair and shell',.65)
eyes=material('Burnished skin',.17)
eyes.name='Cornea'
def ease(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def expressions(obj,part):
    p=np.array(part['local']).reshape(-1,3)
    x,y,z=p.T
    transform=np.array(part['matrix']).reshape(4,4).T
    obj.shape_key_add(name='Basis')
    def key(name,dy,dz):
        v=p.copy()
        v[:,1]+=dy
        v[:,2]+=dz
        q=obj.shape_key_add(name=name,from_mix=False)
        q.value=0
        q.data.foreach_set('co',coords(v@transform[:3,:3].T+transform[:3,3]).ravel())
    socket=(1-ease(.011,.019,abs(abs(x)-.0302)))*ease(.044,.061,z)
    down=np.clip(y-.0999,0,.0105)*(1-ease(.110,.119,y))*socket
    key('Blink',-down,.0018*socket*(1-ease(.003,.011,abs(y-.104))))
    jaw=4*np.mod(part['regions'],1)
    lips=(1-ease(.008,.03,abs(x)))*(1-ease(.003,.011,abs(y-.036)))*ease(.078,.091,z)
    key('Speak',-.0084*jaw+.0013*lips*(1-jaw),-.0017*jaw)
    key('Question',(.0011+.003*ease(-.023,.023,x))*(1-ease(.004,.013,abs(y-.122)))*ease(.064,.081,z),0)
    key('Smile',.004*np.exp(-((abs(x)-.021)/.012)**2-((y-.04)/.011)**2)*ease(.06,.086,z),0)
for sitter in json.loads(Path(args[0]).read_text()):
    name=sitter['name']
    group=bpy.data.collections.new(name)
    scene.collection.children.link(group)
    bones=bpy.data.armatures.new(name)
    rig=bpy.data.objects.new(name,bones)
    group.objects.link(rig)
    context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for item in sitter['joints']:
        b=bones.edit_bones.new(item['name'])
        b.head=xyz(item['at'])
        b.tail=xyz(item['end'])
        if 'parent' in item:b.parent=bones.edit_bones[item['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    bones.display_type='STICK'
    rig.show_in_front=False
    for part in sitter['parts']:
        label=part['label']
        g=bpy.data.meshes.new(label)
        verts=coords(np.array(part['vertices']))
        g.from_pydata(verts.tolist(),[],np.array(part['indices']).reshape(-1,3).tolist())
        g.update()
        g.polygons.foreach_set('use_smooth',np.ones(len(g.polygons),dtype=bool))
        o=bpy.data.objects.new(label,g)
        group.objects.link(o)
        o.parent=rig
        if part['face']:expressions(o,part)
        if part['weights']:
            for key,weights in part['weights'].items():
                v=o.vertex_groups.new(name=key)
                for index,w in weights:v.add([index],w,'REPLACE')
        else:o.vertex_groups.new(name=part['name']).add(list(range(len(verts))),1,'REPLACE')
        m=o.modifiers.new('Pose','ARMATURE')
        m.object=rig
        m.use_deform_preserve_volume=True
        rgb=np.power(np.array(part['colors']),2.12)
        paint=g.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        paint.data.foreach_set('color',np.column_stack((rgb,np.ones(len(rgb)))).astype('f4').ravel())
        g.materials.append(skin if label in ['Hand','Portrait'] else hair if 'Curl' in label else cloth)
        if part['face']:
            g.materials.append(eyes)
            g.materials.append(hair)
            g.materials.append(cloth)
            idx=np.array(part['indices']).reshape(-1,3)[:,0]
            g.polygons.foreach_set('material_index',np.asarray(part['regions'],dtype='i4')[idx])
def point(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,at,power,size,tint):
    bpy.ops.object.light_add(type='AREA',location=at)
    a=context.object
    a.name=name
    a.data.energy=power
    a.data.shape='DISK'
    a.data.size=size
    a.data.color=tint
    point(a,(0,0,1.42))
area('Window',(-2.6,-3.1,4.1),310,2.5,(1,.89,.78))
area('Water light',(2.5,-2.2,2.3),143,2.3,(.68,.79,1))
area('Clerestory',(.1,1.6,3.55),415,1.45,(1,.95,.82))
marble=material('Empty plinth',.79,(.36,.338,.297))
for w,h,z in [(1.08,1.29,.645),(1.17,.064,1.322),(1.21,.046,1.377)]:
    bpy.ops.mesh.primitive_cube_add(size=1,location=(.628,.99,z))
    ob=context.object
    ob.dimensions=(w,1.29,h)
    ob.rotation_euler.z=-.19
    ob.data.materials.append(marble)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.modifiers.new('Worn lip','BEVEL').width=.008
# A curved studio sweep gives an unbroken background behind the hair.
bpy.ops.mesh.primitive_plane_add(size=50,location=(0,3,2),rotation=(1.5707963,0,0))
context.object.data.materials.append(material('Ground',.96,(.148,.179,.192)))
bpy.ops.mesh.primitive_plane_add(size=50)
context.object.data.materials.append(marble)
bpy.ops.object.camera_add(location=(0,-3.2,1.78))
cam=scene.camera=context.object
cam.data.lens=58
point(cam,(0,0,1.485))
scene.world=bpy.data.worlds.new('Overcast')
scene.world.color=(.19,.21,.225)
scene.render.engine='CYCLES'
scene.cycles.samples=26
scene.cycles.use_denoising=True
scene.render.resolution_x=1800
scene.render.resolution_y=1112
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=95
for area in context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(Path(os.environ.get('HOUSE_STUDIO','Travellers.blend')).resolve()),compress=True)
if len(args)>1:
    scene.render.filepath=args[1]
    bpy.ops.render.render(write_still=True)
