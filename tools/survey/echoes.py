"""Render an original soundscape for the 80-second camera walk. Pass a WAV destination.
Only noise, damped resonators and pitched oscillators are used. No sampled recordings.
"""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
import sys
sr=48000
t=np.arange(80*sr)/sr
rnd=np.random.default_rng(730261)
tau=np.pi*2
def envelope(knots,at=t):
    x,y=np.array(knots).T
    return np.interp(at,x,y)
def noise(n,lo,hi):
    sos=butter(2,[lo,hi],fs=sr,output='sos',btype='band')
    a=sosfilt(sos,rnd.normal(size=n))
    return a/max(np.std(a),.0001)
# Follow the dives, open sky, breaking third tide, then a long quiet under the Moon.
under=envelope([(0,0),(14.6,0),(15.13,1),(19.74,1),(20.3,0),(80,0)])
wash=envelope([(0,.33),(4,.61),(9,.29),(12,.66),(14.9,.89),(15.15,.08),(19.6,.094),(20.2,.43),
    (24,.24),(27,.32),(28,.018),(32,.074),(33,.22),(35,.17),(37,.25),(41,.37),(42,.097),
    (46,.08),(48,.37),(51,.55),(53,.67),(55.6,.95),(58,1.24),(59.5,.83),(62,.38),(65,.11),
    (67,.09),(68.5,.018),(72,.014),(77,.077),(80,.041)])
wind=envelope([(0,.36),(7,.58),(11,.23),(15,.32),(20,.27),(27,.36),(33,.71),(39,.59),
 (43,.12),(47,.23),(50,.76),(57,1.24),(60,.88),(65,1.02),(67.8,.71),(69,.053),(80,.114)])
rng=len(t)
dry=np.zeros((2,rng))
early=np.zeros_like(dry)
def sound(pcm,when,pan):
    at=int(sr*when)
    length=min(len(pcm),rng-at)
    for ch in [0,1]:
        early[ch,at:at+length]+=pcm[:length]*np.sqrt(.5+(.5 if ch else -.5)*pan)
for ch in [0,1]:
    breath=.891+.14*np.sin(1.81*t+ch)+.106*np.sin(.871*t+.42*ch)
    # Noise is decorrelated above the waterline and spectrally narrowed below it.
    dry[ch]+=noise(rng,84,529)*.081*breath*wind*(1-under)
    dry[ch]+=noise(rng,380,1590)*.025*breath*wind*(1-under)
    dry[ch]+=noise(rng,151,692)*.059*under*breath
    dry[ch]+=noise(rng,43,289)*.063*breath*wash
    dry[ch]+=noise(rng,803,5195)*.044*wash*(1-under)*(.48+.23*np.cos(2.826*t+ch*.72)+.21*np.cos(.781*t))
    # Numerous unvoiced little wavelets, differing duration, body and treble.
    for j in range(327):
        start=rnd.uniform(0,78)
        n=int(sr*rnd.uniform(.21,1.829))
        f=np.arange(n)/n
        vol=rnd.uniform(.007,.038)
        k=int(sr*start)
        dry[ch,k:k+n]+=vol*noise(n,231,rnd.uniform(890,6213))*np.sin(f*np.pi)**1.38*wash[k:k+n]*(1-under[k:k+n])
# Air and water inside the huge shared cavity are partly coherent across channels.
shared=noise(rng,41,127)*(.043+.083*wash+.072*under)
dry+=shared*np.minimum(1.,wind+.34)
for j,(start,duration,peak) in enumerate([(13.71,2.17,.085),(50.4,4.26,.067),(52.4,4.23,.171),(55.1,3.61,.192),(57.17,4.61,.16)]):
    n=int(sr*duration)
    x=np.arange(n)/n
    buf=noise(n,36,114)+noise(n,89,482)*.56+noise(n,740,3671)*.168
    sound(peak*buf*np.sin(x*np.pi)**1.34,start,.44*np.cos(j*7))
def tone(frequency):
    return tau*np.cumsum(frequency)/sr
def drop(at,volume,pan,sub=False):
    f=rnd.uniform(314,1738)*(.56 if sub else 1.)
    x=np.arange(int(sr*.174))/sr
    b=tone(f*(1+.422*(1.-np.exp(-x*62))))
    w=(1-np.exp(-x*1380))*np.exp(-x*(24 if sub else 42))
    sound(volume*(np.sin(b)+.197*np.sin(2.06*b)+noise(len(x),1100,2720)*.19)*w,at,pan)
for j in range(191):
    a=rnd.uniform(.12,78)
    drop(a,rnd.uniform(.006,.066)*wash[int(sr*a)],rnd.uniform(-.93,.93))
for a in [1.13,5.88,8.72,10.33,23.727,27.14,32.96,34.821,42.16,44.261,45.819,71.136,75.349,75.82]:
    drop(a,rnd.uniform(.067,.122),rnd.uniform(-.84,.84))
for a in [15.11,15.23,16.64,19.08]:
    for j in range(17):
        drop(a+rnd.uniform(0,.414),rnd.uniform(.013,.048),rnd.uniform(-.54,.54),True)
def gull(at,duration,freq,volume,pan):
    x=np.arange(int(duration*sr))/sr
    u=x/duration
    f=envelope([(0,.647),(.17,.94),(.34,1.07),(.61,.957),(.88,.683),(1,.497)],u)
    f*=1.+.023*np.sin(tau*21*x)+.012*np.sin(tau*3*x)
    a=tone(freq*f)
    voice=(np.sin(a)+.38*np.sin(2*a+.68)+.36*np.sin(3*a)+.16*np.sin(5*a)+noise(len(x),922,2649)*.147)
    sound(volume*voice*np.sin(u*np.pi)**1.28,at,pan)
for a,d,f,v,p in [(2.61,.84,913,.031,-.54),(3.31,.55,863,.021,-.43),(7.73,.67,780,.024,.65),
 (21.14,.38,716,.018,.72),(25.96,.49,938,.014,-.35),(36.93,.443,711,.022,-.72),
 (38.53,1.212,516,.088,.172),(39.88,.39,669,.029,-.39),(61.93,.891,873,.032,.54),(63.6,.48,827,.018,.39)]:
    gull(a,d,f,v,p)
# A small sequence of airy bill clicks under the nest shot.
for a in [37.66,37.733,37.853,38.024,39.698,39.79,39.89]:
    x=np.arange(3440)/sr
    sound(.088*(.24*noise(len(x),914,3453)+np.sin(x*tau*891))*np.exp(-x*171),a,-.22)
# As the camera passes the hive, the perched sparrows answer one another.
for a,p,d,f,v in [(48.36,-.43,.091,2689,.019),(48.72,.16,.122,2416,.013),
                   (50.93,.53,.105,2850,.026),(51.15,-.26,.086,2610,.017)]:
    u=np.arange(int(sr*d))/(sr*d)
    b=tone(f*(.72+.433*np.sin(np.pi*u**.7)+.054*np.sin(36*u)))
    sound(v*(np.sin(b)+.125*np.sin(1.99*b))*np.sin(np.pi*u)**1.48,a,p)
# A sparse early reflection train opens into a 5.6-second diffuse tail.
for ch in [0,1]:
    n=int(5.6*sr)
    x=np.arange(n)/sr
    tail=noise(n,90,3041)*np.exp(-x*1.17)+.47*noise(n,126,697)*np.exp(-x*.914)
    tail*=1-np.exp(-x*8)
    tail/=np.linalg.norm(tail)
    for offset,gain in [(.045,.164),(.136,.143),(.21,.116),(.291,.082),(.387,.066),(.66,.048)]:
        tail[int(sr*(offset+rnd.uniform(0,.034)))]+=gain
    source=early[ch]+.36*early[1-ch]+dry[ch]*.25
    dry[ch]+=.67*fftconvolve(source,tail)[:rng]+early[ch]
fade=envelope([(0,0),(.6,.63),(1.71,1),(77.67,1),(80,0)])
# Rein in the thunder for a domestic listening level. Leave the sound
# of the moonlit gallery just audible while the picture fades.
trim=envelope([(0,.77),(11,.81),(14,.59),(16,.82),(46,.85),(49,.65),(52,.499),(55,.39),(58,.37),(61,.55),(65,.85),(69,1.28),(76,1.34),(80,1.34)])
pcm=dry.T*(fade*trim)[:,None]
pcm=.91*np.tanh(1.077*pcm)
print('seconds',len(pcm)/sr,'peak',np.max(abs(pcm)),'rms',np.std(pcm,axis=0))
write(sys.argv[1],sr,(pcm*32767).round().astype('<i2'))
