"""Assemble the editable close meshes and render their gallery in Blender.
Run with blender -b -t 5 --factory-startup -P tools/studio.py
Set STUDIO_DIR to redirect both files to another directory.
"""
import bpy, struct, gzip, numpy as np, math, os
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent.parent
out=Path(os.getenv('STUDIO_DIR',str(base)))
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene

def material(label,color,polish):
    m=bpy.data.materials.new(label)
    m.use_nodes=True
    m.diffuse_color=(*color,1)
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*color,1)
    node.inputs['Roughness'].default_value=polish
    return m
stone=material('Pentelic ivory',(.79,.714,.597),.62)
plinth=material('Dark porphyry',(.048,.069,.081),.56)
wall=material('Masonry',(.023,.043,.061),.89)
gold=material('Gilded titles',(.97,.753,.431),.42)
def collection(label):
    c=bpy.data.collections.new(label);sc.collection.children.link(c)
    return c
gallery=collection('Architecture')
captions=collection('Inscription')
def move(obj,group):
    for c in obj.users_collection:c.objects.unlink(obj)
    group.objects.link(obj)
def read(file,label,group):
    data=gzip.decompress(file.read_bytes())
    n,m=struct.unpack_from('<II',data)
    p=np.frombuffer(data,'<i2',offset=8,count=n*3).reshape((-1,3))*.0001
    f=np.frombuffer(data,'<u2' if n<65536 else '<u4',offset=8+10*n,count=m).reshape((-1,3))
    g=bpy.data.meshes.new(file.stem)
    g.from_pydata((p[:,[0,2,1]]*[1,-1,1]).tolist(),[],f.tolist())
    g.update()
    obj=bpy.data.objects.new(label,g)
    group.objects.link(obj)
    obj['asset']=file.stem
    obj['houseOrigin']=True
    g.materials.append(stone)
    g.polygons.foreach_set('use_smooth',np.ones(len(g.polygons),dtype=bool))
    ao=np.frombuffer(data,'u1',offset=8+6*n,count=4*n).reshape((-1,4))[:,3]/255
    col=g.color_attributes.new(name='Stone',type='FLOAT_COLOR',domain='POINT')
    col.data.foreach_set('color',np.column_stack([ao,ao,ao,np.ones(n)]).astype('f').ravel())
    g.color_attributes.active_color_index=0
    return obj

def block(c,d,material,bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c)
    obj=bpy.context.object;obj.dimensions=d
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(material)
    if bevel:
        q=obj.modifiers.new('Arris','BEVEL');q.width=bevel;q.segments=3
        obj.modifiers.new('Faces','WEIGHTED_NORMAL')
    move(obj,gallery)

subjects=[
 [('angel','The Angel',-.12),('hive','The Beehive',.18),('dish','The Dish',.23),('trumpet','The Trumpet',.68),('gardener','The Gardener',-.47),('sage','The Reader',.24)],
 [('bull','The Sentinel',.35),('aurochs','The Guardian',-.4),('giant','The Horned Giant',.16),('faun','The Faun',-.31),('king','The King',.42),('ship','The Ship',-.55),('outstretched','The White Arm',-.43)],
 [('elephant','The Castle',-.95),('ape','The Gorilla',.52),('horse','The Winged Horse',1.04),('colt','The Colt',-.86),('fox','The Dog-Fox',-.51),('squirrel','The Pupil',-.91)],
 [('cymbals','The Cymbals',.42),('companions','The Companions',.04),('wonder','The Young Man',-.24),('shoulder','The Onlookers',-.08),('family','The Family',-.64),('player','The First King',.99),('rival','The Second King',-1.12)]
]
font_path=Path('/System/Library/Fonts/Supplemental/Georgia.ttf')
font=bpy.data.fonts.load(str(font_path)) if font_path.exists() else bpy.data.fonts[0]

def label(name,c):
    data=bpy.data.curves.new('Letters','FONT')
    data.body=name.upper()
    data.font=font
    data.align_x='CENTER';data.align_y='CENTER'
    data.size=.204;data.space_character=1.15
    data.materials.append(gold)
    ob=bpy.data.objects.new(name+' • caption',data)
    captions.objects.link(ob)
    ob.location=c;ob.rotation_euler=(math.pi*.5,0,0)
    bpy.context.view_layer.update()
    if ob.dimensions.x>2.39:data.size*=2.39/ob.dimensions.x
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob.select_set(False)

for i,row in enumerate(subjects):
    group=collection(['The middle galleries','Figures at the thresholds','Animals in marble','Music and moonlight'][i])
    z=(1.5-i)*2.362
    y=(1.5-i)*3.472
    block((0,y,z-2.201),(24,3.474,3.63),wall,.014)
    for j,(name,title,turn) in enumerate(row):
        x=(j-(len(row)-1)*.5)*3.125
        ob=read(base/'assets'/(name+'.gz'),title,group)
        ob.location=(x,y,z)
        ob.rotation_euler[2]=turn
        if name=='giant':
            block((x,y+.36,z+.865),(1.78,.322,1.742),wall)
            block((x,y+.081,z+.412),(.76,.611,.824),plinth)
            for h in [.089,.783]:block((x,y+.081,z+h),(.816,.682,.11),stone)
        block((x,y,z-.219),(2.84,2.81,.422),plinth,.018)
        block((x,y,z-.025),(2.93,2.89,.071),plinth,.015)
        label(title,(x,y-1.413,z-.232))
block((0,8,1),(26,1,15),wall)
# Retain the small full-scale objects in their own study collection.
studies=collection('Memorial studies • real scale')
for j,name in enumerate(['rest','worn','monkey','relic','loose','folded']):
    obj=read(base/'assets'/(name+'.gz'),name.capitalize(),studies)
    obj.location=(15+.71*j,0,0)
studies.hide_render=True
studies.hide_viewport=True
extra=collection('Journal studies • new carvings')
for j,(key,title) in enumerate([('digging','The old gardener'),('pruning','Tending the rose'),('flowerchild','Child with a flower'),('mice','Grain and mice'),('waves','Ship on small waves')]):
    obj=read(base/'assets'/(key+'.gz'),title,extra)
    obj.location=(15+3.125*j,-4,0)
extra.hide_render=True

bpy.ops.object.camera_add(location=(0,-45,6.85))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,1.048))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=23.2
bpy.ops.object.light_add(type='SUN',location=(1,-4,6))
sun=bpy.context.object;sun.data.energy=2.05;sun.data.angle=.31;sun.rotation_euler=(.881,-.903,-.12)
sun.data.color=(1.,.884,.697)
for pos,target,size,energy,tint in [((-8,-12,12),(0,0,0),10,1920,(1,.927,.84)),((7,-8,10),(0,-3,2),13,1620,(.573,.752,1.)),((3,6,12),(0,0,-2),8,2200,(1,.91,.74))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    ob.data.energy=energy;ob.data.size=size;ob.data.color=tint
sc.world=bpy.data.worlds.new('North light');sc.world.color=(.22,.291,.38)
sc.render.engine='CYCLES';sc.cycles.device='CPU'
sc.cycles.samples=int(os.getenv('STUDIO_SAMPLES','144'))
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x=int(os.getenv('STUDIO_WIDTH','3600'))
sc.render.resolution_y=round(sc.render.resolution_x*.544)
sc.render.resolution_percentage=100
sc.render.filepath='//Sculptures.png'
bpy.context.preferences.filepaths.save_version=0
if not os.getenv('STUDIO_DRAFT'):
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Sculptures.blend'),compress=True)
if not os.getenv('STUDIO_EDITABLE_ONLY'):
    sc.render.filepath=str(out/'Sculptures.png')
    bpy.ops.render.render(write_still=True)
