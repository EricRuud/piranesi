"""A synthetic lunar albedo and shallow crater field for the eastern window."""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
N=768
rng=np.random.default_rng(192)
x,y=np.meshgrid(np.linspace(-1,1,N),np.linspace(1,-1,N))
def noise(k):
    a=gaussian_filter(rng.normal(size=x.shape),k)
    return a/a.std()
r=np.hypot(x,y)
z=np.sqrt(np.maximum(0,1.-r*r))
t=noise(8)*.13+noise(3)*.094+noise(41)*.32+noise(1)*.052
mare=np.zeros_like(x)
for u,v,a,b in [(-.58,.24,.29,.54),(-.25,.36,.39,.32),(.24,.35,.218,.202),(.41,.057,.241,.214),(.688,.21,.123,.088),(.58,-.24,.145,.162),(.26,-.26,.149,.104),(-.27,-.265,.29,.146)]:
    mare+=np.exp(-((x-u)/a)**2-((y-v)/b)**2)
m=np.clip((mare+t*.43-.27)*3,0,1)
height=(.07*noise(.65)+.08*noise(1.8)+.21*noise(5.1)+.32*t)*(1.-.81*m)
ejecta=np.zeros_like(x)
for j in range(9617):
    u,v=rng.uniform(0,N,2)
    if np.hypot(u-N*.5,v-N*.5)>N*.5:continue
    a=min(28,1.19/rng.uniform(.02,1)**.86)
    if j==0:u,v,a=N*.429,N*.816,N*.035
    margin=int(a*1.56)+1
    box=np.s_[max(0,int(v)-margin):min(int(v)+margin,N),max(0,int(u)-margin):min(int(u)+margin,N)]
    xx,yy=np.ogrid[box]
    d=np.hypot(xx-v,yy-u)/a
    bump=np.exp(-((d-.83)*6.3)**2)*.57-np.exp(-(d*1.76)**4)*.69+.49*np.exp(-(d*9.)**2)
    height[box]+=bump*np.sqrt(a)*.264
    ejecta[box]+=.12*np.exp(-((d-.86)*3.)**2)
for u,v in [(-.142,-.632),(-.29,.198),(.22,.03)]:
    a=np.arctan2(y-v,x-u);d=np.hypot(x-u,y-v)
    streaks=np.zeros_like(x)
    for j in range(17):
        streaks+=np.exp(-((np.cos(a+rng.random()*np.pi)+t*.009)*91.)**2)
    ejecta+=.24*streaks*np.exp(-4*d)
dy,dx=np.gradient(height)
albedo=(.833-.292*m+.063*t+ejecta)*(.66+.34*z**.55)
albedo*=1.+.21*dy-.72*dx
Image.fromarray(np.uint8(np.clip(albedo,0,1)*255+.5)).save(sys.argv[1],quality=96)
