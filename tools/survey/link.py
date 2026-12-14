"""Compile and link the program pairs collected by runtime.mjs."""
from ctypes import *
import os,glob,sys
directory=os.environ.get('ANGLE_DIR') or glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1208/*mac-arm64'))[0]
os.environ['VK_ICD_FILENAMES']=directory+'/vk_swiftshader_icd.json'
egl=CDLL(directory+'/libEGL.dylib')
gl=CDLL(directory+'/libGLESv2.dylib')
I=c_int;P=c_void_p
def arr(*v):return (c_int*len(v))(*v)
def eglfn(name,types,ret=I):
 f=getattr(egl,'egl'+name);f.argtypes=types;f.restype=ret;return f
egl.eglGetProcAddress.restype=P;d=CFUNCTYPE(P,I,P,P)(egl.eglGetProcAddress(b"eglGetPlatformDisplayEXT"))(0x3202,None,arr(0x3203,0x3450,0x3209,0x3487,0x3038))
print(d,eglfn('Initialize',[P,P,P])(d,None,None),hex(egl.eglGetError()))
import json
W,H=1152,648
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
 compiled=I()
 call('GetShaderiv',sh,0x8B81,byref(compiled))
 assert compiled.value,log.value
 return sh

programs=json.load(open(sys.argv[1]))
assert programs
for i,(v,f) in enumerate(programs):
 prog=call('CreateProgram')
 for t,source in enumerate([v,f]):
  call('AttachShader',prog,shader([35633,35632][t],source))
 call('LinkProgram',prog)
 log=create_string_buffer(4096)
 call('GetProgramInfoLog',prog,4096,None,log)
 linked=I()
 call('GetProgramiv',prog,0x8B82,byref(linked))
 assert linked.value,(i,log.value)
print(len(programs),'Three.js programs compiled and linked')
