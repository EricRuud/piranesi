"""Off-screen GLES survey via locally installed ANGLE + SwiftShader. No browser UI.
Pass ANGLE_DIR if using an installation other than Playwright's Chromium 1208.
"""
from pathlib import Path
from ctypes import *
import os,glob
root=Path(os.environ['SURVEY_TMP'])
directory=os.environ.get('ANGLE_DIR') or glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1208/*mac-arm64'))[0]
os.environ['VK_ICD_FILENAMES']=directory+'/vk_swiftshader_icd.json'
egl=CDLL(directory+'/libEGL.dylib')
gl=CDLL(directory+'/libGLESv2.dylib')
I=c_int;P=c_void_p
def arr(*v):return (c_int*len(v))(*v)
def eglfn(name,types,ret=I):
 f=getattr(egl,'egl'+name);f.argtypes=types;f.restype=ret;return f
egl.eglGetProcAddress.restype=P;d=CFUNCTYPE(P,I,P,P)(egl.eglGetProcAddress(b"eglGetPlatformDisplayEXT"))(0x3202,None,arr(0x3203,0x3450,0x3209,0x3487,0x3038))
assert eglfn('Initialize',[P,P,P])(d,None,None)
import numpy as np,json
from PIL import Image
W=int(os.environ.get('SURVEY_WIDTH','1152'))
H=int(os.environ.get('SURVEY_HEIGHT',round(W*9/16)))
config=P();num=I()
assert eglfn('ChooseConfig',[P,P,P,I,P])(d,arr(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3038),byref(config),1,byref(num))
surf=eglfn('CreatePbufferSurface',[P,P,P],P)(d,config,arr(0x3057,W,0x3056,H,0x3038))
ctx=eglfn('CreateContext',[P,P,P,P],P)(d,config,None,arr(0x3098,3,0x3038))
assert eglfn('MakeCurrent',[P,P,P,P])(d,surf,surf,ctx)
def F(name):
 return CFUNCTYPE(None,*[])(egl.eglGetProcAddress(('gl'+name).encode()))
def call(n,*args,ret=I):
 a=[c_float(v) if isinstance(v,float) else v for v in args]
 f=getattr(gl,'gl'+n,None)
 if f is None:f=CFUNCTYPE(ret,*[type(x) if isinstance(x,(P,c_float)) else I for x in a])(egl.eglGetProcAddress(('gl'+n).encode()))
 f.restype=ret
 return f(*a)
def gen(n):
 v=I()
 call('Gen'+n+'s',1,byref(v))
 return v.value
def shader(k,s):
 sh=call('CreateShader',k)
 call('ShaderSource',sh,1,byref(c_char_p(s.encode())),None)
 call('CompileShader',sh)
 log=create_string_buffer(4096)
 call('GetShaderInfoLog',sh,4096,None,log)
 if log.value:print(log.value);print(s[:600]);raise Exception()
 return sh
def program(v,f):
 prog=call('CreateProgram')
 for t,source in enumerate([v,f]):
  pre='#version 300 es\nprecision highp float;\nprecision highp int;\n#define texture2D texture\n'
  if os.getenv('SURVEY_REFERENCE')=='1':
   pre+='#define PLATE_SCALE '+str(W/int(os.getenv('SURVEY_OUTPUT_WIDTH',W)))+'\n'
  pre+=('#define varying in\nout vec4 frag;\n#define gl_FragColor frag\n' if t else '#define varying out\nuniform mat4 viewMatrix,modelMatrix,modelViewMatrix,projectionMatrix;\nlayout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv;layout(location=3) in vec3 color; layout(location=4) in mat4 instanceMatrix;layout(location=8) in vec3 instanceColor;\n')
  call('AttachShader',prog,shader([35633,35632][t],pre+'uniform vec3 cameraPosition;\n'+source))
 call('LinkProgram',prog)
 log=create_string_buffer(4096)
 call('GetProgramInfoLog',prog,4096,None,log)
 if log.value:print(log.value);raise Exception()
 return prog
def u(name,x):
 loc=call('GetUniformLocation',prog,name.encode())
 if loc==-1:return
 if isinstance(x,int):call('Uniform1i',loc,x)
 elif isinstance(x,float):call('Uniform1f',loc,x)
 elif len(x)==4:call('Uniform4f',loc,*map(float,x))
 elif len(x)==3:call('Uniform3f',loc,*map(float,x))
 elif len(x)==2:call('Uniform2f',loc,*map(float,x))
 else:call('UniformMatrix4fv',loc,1,0,(c_float*16)(*x))
def tex(i,w,h,data=None,depth=False):
 k=gen('Texture')
 call('ActiveTexture',33984+i)
 call('BindTexture',3553,k)
 call('TexImage2D',3553,0,0x81A6 if depth else 0x8058,w,h,0,0x1902 if depth else 0x1908,5125 if depth else 5121,data)
 for j in [10240,10241]:call('TexParameteri',3553,j,9728 if depth else 9729)
 if data is None:
  for j in [10242,10243]:call('TexParameteri',3553,j,33071)
 else:call('GenerateMipmap',3553);call('TexParameteri',3553,10241,9987)
 return k
for i,name in enumerate(['marble','niches','sky']):
 im=Image.open('assets/'+name+'.jpg').transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGBA')
 tex(i,*im.size,im.tobytes())
im=Image.open('assets/luna.jpg').transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGBA')
tex(12,*im.size,im.tobytes())
import gzip
tex(15,1024,1024,gzip.decompress(Path('assets/wear.gz').read_bytes()))
def volume(i,path,w,h,d,channels=4):
 a=gzip.decompress(Path(path).read_bytes())
 assert len(a)==w*h*d*channels
 k=gen('Texture')
 call('ActiveTexture',33984+i)
 call('BindTexture',32879,k)
 call('TexImage3D',32879,0,0x822B if channels==2 else 0x8058,w,h,d,0,0x8227 if channels==2 else 6408,5121,a)
 for j in [10240,10241]:call('TexParameteri',32879,j,9729)
 for j in [10242,10243,32882]:call('TexParameteri',32879,j,33071)
volume(9,'assets/irradiance.gz',128,256,192)
volume(10,'assets/swell.gz',128,128,96)
for j in [10242,10243,32882]:call('TexParameteri',32879,j,10497)
volume(11,'assets/cloud.gz',128,128,64)
for j in [10242,10243]:call('TexParameteri',32879,j,10497)
volume(13,'assets/shimmer.gz',128,128,96,2)
for j in [10242,10243,32882]:call('TexParameteri',32879,j,10497)
volume(14,'assets/drift.gz',128,128,96)
for j in [10242,10243,32882]:call('TexParameteri',32879,j,10497)
shared=json.load(open(root/'shot.json'))
buf=open(root/'mesh.dat','rb').read()
call('BindBuffer',34962,gen('Buffer'));call('BufferData',34962,len(buf),buf,35044)
call('BindBuffer',34963,gen('Buffer'));call('BufferData',34963,len(buf),buf,35044)
del buf
progs={}
for k,(v,f,defs,inst,side) in shared['mats'].items():
 prefix=''.join('#define '+d+'\n' for d in defs+(['USE_INSTANCING','USE_INSTANCING_COLOR'] if inst else []))
 progs[k]=program(prefix+v,prefix+f)
def ptr(i,n,stride,o,div=0):
 call('EnableVertexAttribArray',i)
 call('VertexAttribPointer',i,n,5126,0,stride,P(o))
 call('VertexAttribDivisor',i,div)
def common():
 mode=float(os.getenv('SURVEY_ENGRAVED','2' if os.getenv('SURVEY_FOLIO') else '3'))
 u('engraved',1. if mode==3 else mode)
 u('byHeight',float(mode==3))
 u('lamp',float(os.getenv('SURVEY_LAMP','0')))
 u('farBasin',7);u('archLink',data.get('arch',[0,0,0,0]))
 u('basinMap',8);u('basinBounds',data.get('bounds',[0,0,0,0]))
 u('poolDepth',float(data.get('poolDepth',0.)))
 for i,cell in enumerate(data.get('pools',[[0.,0.,-1.,0.]]*4)):u(f'highPools[{i}]',cell)
 u('canopy',data.get('canopy',[0,0,0,0]))
 u('walker',data.get('walker',[0,0,0,-1]))
 for i,q in enumerate(data.get('coat',[])):u(f'coat[{i}]',q)
 for i,q in enumerate(data.get('thighs',[])):u(f'thighs[{i}]',q)
 for i,q in enumerate(data.get('sleeves',[])):u(f'sleeves[{i}]',q)
 u('squint',float(data.get('squint',0)))
 u('reading',float(data.get('reading',0)))
 u('expression',data.get('expression',[0,0]))
 u('plunge',data.get('plunge',[0,0,0,0]))
 for i,ring in enumerate(data.get('ripples',[])):u(f'ripples[{i}]',ring)
 for i,k in enumerate(['marble','relief','sky','shade','reflected','viewTex','depthTex']):u(k,i)
 u('irradiance',9);u('swell',10);u('cloud',11);u('luna',12)
 u('shimmer',13);u('drift',14);u('wear',15)
 for k in ['field','night','lake','overcast','low','cold','bank','lantern','rain','damp']:u(k,float(data.get(k,0)))
 for a in ('time','phase','surge','mist'):u(a,float(data[a]))
 u('level',float(data['height']))
 u('lightMatrix',data['light']);u('sun',data['sun'])
depthPrograms={}
for inst in [False,True]:
 matrix='modelMatrix*instanceMatrix' if inst else 'modelMatrix'
 depthPrograms[inst]=program('void main(){gl_Position=projectionMatrix*'+matrix+'*vec4(position,1.);}','void main(){gl_FragColor=vec4(1.);}')
screen='varying vec2 uv0;void main(){uv0=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv0*2.-1.,0.,1.);}'
water_program=program(screen,shared['sea'])
temporal=os.getenv('SURVEY_AA')=='1'
if temporal:
 aa=shared['temporal']
 resolve=program(screen,aa['resolveGLSL'])
 display=program(screen,aa['displayGLSL'])
 # Only the resolve and display passes sample these texture units.
 def target():
  fb=gen('Framebuffer')
  call('BindFramebuffer',36160,fb)
  colour=tex(16,W,H)
  call('FramebufferTexture2D',36160,36064,3553,colour,0)
  assert call('CheckFramebufferStatus',36160)==36053
  return fb,colour
 current,prior,write=target(),target(),target()
 last=np.eye(4)
import time
from datetime import datetime
deadline=datetime.fromisoformat(os.environ['SURVEY_DEADLINE'].replace('Z','+00:00')).timestamp() if os.getenv('SURVEY_DEADLINE') else float('inf')
targets=[]
for k in [0,1,2]:
 w,h=(2048,2048) if k==0 else (round(W*.56),round(H*.56)) if k==1 else (W,H)
 fb=gen('Framebuffer')
 call('BindFramebuffer',36160,fb)
 c=tex([7,4,5][k],w,h);dep=tex([3,8,6][k],w,h,depth=True)
 call('FramebufferTexture2D',36160,36064,3553,c,0)
 call('FramebufferTexture2D',36160,36096,3553,dep,0)
 targets.append((fb,w,h))
flowMap=gen('Texture')
neighbor=gen('Texture')
flowFile=open(root/'mesh.dat','rb')
for frame,data in enumerate(shared['frames']):
 if time.time()>=deadline:raise RuntimeError('End of render window')
 if temporal:
  matrix=np.array(data['projection']).reshape(4,4)
  inverse=np.linalg.inv(matrix)
  clip=np.array(data['view']).reshape(4,4)@matrix
  jitter=aa['samples'][frame%len(aa['samples'])]
  matrix[2,:2]+=2*np.array(jitter)/[W,H]
  data['projection']=matrix.ravel()
 for unit,tex,key in [(7,neighbor,'farFlow'),(8,flowMap,'flow')]:
  call('ActiveTexture',33984+unit)
  call('BindTexture',3553,tex)
  sw=shared.get('basinSize',1)
  pixels=None
  if key in data:
   offset,length=data[key]
   flowFile.seek(offset)
   pixels=flowFile.read(length)
  call('TexImage2D',3553,0,0x881A,sw,sw,0,0x1908,5126,pixels)
  for a in [10240,10241]:call('TexParameteri',3553,a,9729)
  for a in [10242,10243]:call('TexParameteri',3553,a,33071)
 call('Enable',2929)
 for k,(fb,w,h) in enumerate(targets):
  if k==0 and frame and not data.get('refreshShadow'):continue
  if k==1 and not data['reflect']:continue
  call('BindFramebuffer',36160,fb)
  call('Viewport',0,0,w,h);call('Clear',16640)
  for key,prog in progs.items():
   if k==0:prog=depthPrograms[shared['mats'][key][3]]
   call('UseProgram',prog);common()
   u('mirror',float(k==1));u('cameraPosition',data['mirrorEye' if k==1 else 'eye'])
   u('projectionMatrix',data['light'] if k==0 else data['projection'])
   u('viewMatrix',np.eye(4).ravel() if k==0 else data['mirror' if k==1 else 'view'])
   side=shared['mats'][key][-1]
   call("DepthFunc",515 if side==1 else 513)
   if k==0 and side==1:continue
   if side==2 or k==0:call('Disable',2884)
   else:call('Enable',2884);call('CullFace',1028 if side else 1029)
   for g,mat,m,a,b,mask in data['meshes']:
    if not (mask & (1<<k)):continue
    if mat!=key:continue
    u('modelMatrix',m)
    if k:
     view=np.array(data['mirror' if k==1 else 'view']).reshape(4,4)
     u('modelViewMatrix',(np.array(m).reshape(4,4)@view).ravel())
    (o,_),(p,n)=shared['geoms'][str(g)]
    for j,(size,delta) in enumerate([(3,0),(3,12),(2,24),(3,32)]):ptr(j,size,44,o+delta)
    if a:
     for j in range(4):ptr(4+j,4,64,a[0]+j*16,1)
     if b:ptr(8,3,12,b[0],1)
     else:
      call('DisableVertexAttribArray',8)
      call('VertexAttrib3f',8,1.,1.,1.)
    else:
     for j in range(4,9):call('DisableVertexAttribArray',j)
    call('DrawElementsInstanced',4,n//4,5125,P(p),a[1]//64 if a else 1)
  assert call('GetError')==0
 call('BindFramebuffer',36160,current[0] if temporal else 0);call('Disable',2929);call('Disable',2884)
 call('ActiveTexture',33984+5)
 call('GenerateMipmap',3553)
 call('TexParameteri',3553,10241,9987)
 prog=water_program
 call('UseProgram',prog);common()
 u('eye',data['eye'])
 camera=np.array(data['view']).reshape(4,4)
 camera[3,:3]=0.
 u('inverseView',np.linalg.inv(camera@np.array(data['projection']).reshape(4,4)).ravel())
 call('DrawArrays',4,0,3)
 if temporal:
  call('BindFramebuffer',36160,write[0])
  prog=resolve
  call('UseProgram',prog)
  for i,(name,target) in enumerate([('present',current),('history',prior)],16):
   call('ActiveTexture',33984+i)
   call('BindTexture',3553,target[1])
   u(name,i)
  u('depthTex',6)
  u('previousClip',(np.linalg.inv(clip)@last).ravel())
  u('reciprocal',inverse[2:4,3])
  u('memory',min(.81,frame/(frame+1)))
  call('DrawArrays',4,0,3)
  call('BindFramebuffer',36160,0)
  prog=display
  call('UseProgram',prog)
  call('ActiveTexture',33984+16)
  call('BindTexture',3553,write[1])
  u('resolved',16)
  call('DrawArrays',4,0,3)
  prior,write=write,prior
  last=clip
 out=create_string_buffer(w*h*4)
 call('ReadPixels',0,0,w,h,0x1908,5121,out)
 assert call('GetError')==0
 dest=Path(data['file'])
 if os.getenv('SURVEY_CONTROL')=='1':dest=dest.with_suffix('.control.jpg')
 if os.getenv('SURVEY_REFERENCE')=='1':dest=dest.with_suffix('.reference.jpg')
 temp=dest.with_suffix('.unfinished.jpg')
 image=Image.frombytes('RGBA',(w,h),out.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert("RGB")
 width=int(os.getenv('SURVEY_OUTPUT_WIDTH',w))
 if width<w:image=image.resize((width,round(width*h/w)),Image.Resampling.LANCZOS)
 image.save(temp,quality=int(os.getenv('SURVEY_QUALITY','96')),subsampling=0)
 temp.replace(dest)
 if len(shared['frames'])>1 and frame%12==0: print(time.strftime('%H:%M:%S',time.gmtime()),dest.name,flush=True)
