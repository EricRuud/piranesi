"""An original 48 kHz stereo mix for Westward.

python3 tools/survey/westward_sound.py <frames/cuts.json> <destination.wav>
All sources, including surf, cloth, bell and gulls, are synthesized locally.
"""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve
from scipy.io.wavfile import write

flight=json.loads(Path(sys.argv[1]).read_text())
length=flight['westDuration']
at={s['title']:s['at'] for s in flight['cuts']}
sr=48000
n=sr*length
time=np.arange(n)/sr
rng=np.random.default_rng(5361)
tau=np.pi*2
dry=np.zeros((2,n),np.float32)
live=np.zeros_like(dry)

def noise(count,lo,hi):
    band=butter(2,[lo,hi],fs=sr,btype='band',output='sos')
    signal=sosfilt(band,rng.normal(size=count))
    return signal/max(.00001,signal.std())

def curve(*points):
    x,y=zip(*points)
    return np.interp(time,x,y)

def voice(t,wave,pan=0):
    begin=int(t*sr)
    size=min(n-begin,len(wave))
    if size<=0:return
    for ch in range(2):
        live[ch,begin:begin+size]+=wave[:size]*np.sqrt(.5+pan*(ch-.5))

def tone(hz):
    return tau*np.cumsum(hz)/sr

def ring(t,freq,level,pan,seconds,attack=.011):
    # The same slightly inharmonic family as the in-game mechanism.
    x=np.arange(round(sr*seconds))/sr
    note=np.zeros_like(x)
    for j,(ratio,weight) in enumerate([(1,1),(2.004,.39),(2.39,.25),(3.016,.13),(4.17,.067),(5.61,.044)]):
        decay=np.exp(-x*(5+j*1.7)/seconds)
        note+=weight*decay*np.sin(tau*freq*ratio*x)
    voice(t,note*level*(1-np.exp(-x/attack))*np.minimum(1,(seconds-x)*17),pan)

def flutter(start,duration,low,high,level,pan):
    count=round(duration*sr)
    wave=noise(count,low,high)
    env=np.sin(np.pi*np.arange(count)/count)**1.55
    voice(start,wave*env*level,pan)

def gull(t,pan,key):
    for j in range(3):
        d=[.62,.33,.23][j]
        x=np.arange(round(sr*d))/sr
        u=x/d
        hz=key*(1+.38*np.sin(u*3.96+.22)+.013*np.sin(x*69)-.036*j)
        a=tone(hz)
        rasp=noise(len(x),1680,2770)*.048
        call=np.sin(a)+.38*np.sin(2.017*a)+.13*np.sin(3*a)+rasp
        voice(t,call*np.sin(np.pi*u)**1.4*(.026-.005*j),pan-.07*j)
        t+=d+.083

dive=at['Under the crossing']
rise=at['The spring']
door=at['West through the door']
sky=at['The meridian']
silk=at['Sails']
below=curve((0,0),(dive-.14,0),(dive+.19,1),(rise-.17,1),(rise+.31,0))
surf=curve((0,.7),(5,.38),(8,.21),(12,.48),(dive-.18,1.43),(dive+.61,.08),
           (rise-.2,.027),(rise+.4,.62),(rise+4,.41),(rise+7,.017),(length,.03))
air=curve((0,.37),(14.4,.53),(15.4,0),(rise,0),(44,.17),(49,.58),(56,.67),
          (67,.29),(78,.66),(door+2,.084),(sky-3,.16),(sky,.78),(98,.43),
          (107,.36),(silk-.34,.47),(silk+1,.74),(125,.86),(length,.41))
long_cut='The southern sky' in at
if long_cut:
    whale=at['The whale above the orchard']
    iris=at['The blue eye']
    ribs=at['The rib vault']
    rays=at['The southern sky']
    rain=at['The passing shower']
    rose=at['The rose of the afternoon']
    dial=at['The coloured floor']
    turns=at['Six turns']
    hours=at['The ring of hours']
    below+=curve((0,0),(ribs-.52,0),(ribs+.14,1),(rain-.53,1),(rain+.14,0))
    air*=curve((0,1),(iris,.73),(ribs-.59,.49),(ribs+.06,0),(rain-.17,0),(rain+.43,.87),
               (rose,.55),(dial,.21),(turns,.8),(hours,1.52),(length,.37))
dry+=noise(n,34,122)*(.014+.033*surf+.012*below)
for ch in range(2):
    wind=.74+.17*np.sin(1.77*time+ch*.48)+.19*np.cos(.662*time+ch)
    dry[ch]+=wind*(.039*noise(n,119,549)+.022*noise(n,380,1082))*air
    dry[ch]+=wind*(.015*noise(n,93,304)+.0037*noise(n,344,732))*below
    dry[ch]+=noise(n,103,482)*.043*surf
    dry[ch]+=noise(n,829,5330)*.026*surf*(.53+.28*np.sin(2.2*time+.31*ch))
    dry[ch]+=noise(n,2413,5648)*.0032*air*(1-below)

# The wake sweeps from one channel into the other at the first cut.
for j in range(52):
    t=rng.uniform(.1,dive-.3)
    flutter(t,rng.uniform(.27,1.68),155,rng.uniform(920,5450),.029*surf[int(t*sr)],rng.uniform(-.94,.94))
flutter(dive-1.49,2.46,48,321,.068,.08)
flutter(dive-.7,.78,410,3900,.033,-.47)
for j in range(183):
    t=rng.uniform(.05,47)
    sub=dive<t<rise
    x=np.arange(round(sr*.24))/sr
    f=rng.uniform(300,1650)*(.41 if sub else 1)
    a=tone(f*(1+.51*(1-np.exp(-x*61))))
    env=(1-np.exp(-x*515))*np.exp(-x*(25 if sub else 38))
    voice(t,(np.sin(a)+.14*np.sin(2*a))*env*rng.uniform(.009,.042),rng.uniform(-.85,.85))

# Slow differences between the partials live in the cavity for several seconds.
for t,f,volume,pan in [(15,55,.077,.14),(18,82.5,.041,-.29),(22.48,73.416,.13,-.14),
                        (26,110,.04,.49),(30.4,73.1,.105,.38),(31.71,73.48,.059,-.43)]:
    ring(t,f,volume,pan,10,.46)
for j in range(14):
    ring(23.17+1.027*j,[587.33,880,1108,1175,146.832][j%5],.0073,rng.uniform(-.67,.67),3.7,.093)

# A chain vibrates when the eye reaches its edge. The slower clock
# carries through the dark doorway into the engine's twelve ticks.
for j in range(9):
    t=at['Chains']+.37+j*.574
    ring(t,439*(1+.003*np.sin(j)),.016,(-1)**j*.49,1.04)
    flutter(t,.076,930,3170,.014,.33)
for t,f,p in [(43,220,-.28),(50.4,146.83,.18),(52.2,220,-.3),(54.89,293.66,.54),
               (65,110,-.52),(67.39,164.81,.44),(70.8,220,-.25),(72.9,330,.34),
               (75,440,-.17),(77.11,293.66,.32),(80,146.83,-.49),(86.5,73.416,.1)]:
    ring(t,f,.041,p,7.4,.023)
for j in range(7):
    ring(sky+.19+j*tau/(12*.18),293.664*[1,1.5,2,.75][j%4],.038,.57*np.sin(j*.96),5)
for t,p,f in [(2.4,.27,628),(9.6,-.28,535),(45.2,-.47,513),(56,.71,617),
              (76.56,-.61,531),(92,-.33,528),(108.1,.53,560),(111,-.7,491),(124,.38,519)]:
    gull(t,p,f)
for j in range(47):
    t=rng.uniform(silk-.13,at.get('The whale above the orchard',length)-.3)
    p=.79*np.sin(t*1.3)
    flutter(t,rng.uniform(.16,1.3),231,rng.uniform(1690,3610),rng.uniform(.006,.022),p)
    if j%4==0:flutter(t,.21,81,287,.022,p)
ring(122.91,146.832,.039,-.31,9,.74)
ring(125.37,220,.031,.31,7,.84)

if long_cut:
    # A low, bowed harmonic begins under the gulls. The note slides
    # away as the pupil fills the frame, then returns under the ribs.
    gull(whale+.47,-.12,506)
    gull(whale+2.87,.58,582)
    for t,hz,end,seconds,side in [(whale+.4,146.83,110,12,.34),(iris-2,220,164.81,9,-.41),
                            (iris+1,110,55,15,.12),(ribs,55,73.42,13,-.44),(rays-2,110,146.83,10,.48)]:
        x=np.arange(round(sr*seconds))/sr
        shape=.5-.5*np.cos(np.pi*x/seconds)
        freq=hz+(end-hz)*shape+.36*np.sin(1.8*x)+.13*np.sin(18*x)
        ph=tone(freq)
        tone_body=np.sin(ph)+.41*np.sin(2.005*ph)+.24*np.sin(2.998*ph)
        voice(t,.052*tone_body*np.sin(np.pi*x/seconds)**1.82,side)
    for j in range(15):
        ring(ribs+.6+.56*j,[110,146.832,220][j%3],.018,.52*np.sin(j*3.01),2.2,.056)
    for j in range(7):
        t=rays+.27+1.18*j
        ring(t,[587.33,440,293.66,220,329.63,440,880][j],.023,.75*np.cos(j*1.4),3.83,.35)
        flutter(t,1.92,71,331,.021,.59*np.sin(j))
    # Independent showers on the left and right slabs. Trade the
    # drops for a bright chord when the rose appears over the walk.
    for p in [-.73,.71]:
        flutter(rain-.18,8.43,883,7521,.023,p)
        flutter(rain-1.32,9.12,122,1574,.029,p)
    for j in range(331):
        t=rng.uniform(rain-.12,rose+.48)
        flutter(t,rng.uniform(.023,.078),482,rng.uniform(851,6288),
                rng.uniform(.007,.023),rng.uniform(-.83,.83))
    for j,note in enumerate([73.416,146.832,220,293.66,330.,440.,587.33,880.]):
        ring(rose-.6+j*.79,note,.053-j*.004,.52*np.cos(j*1.63),10,.17)
        ring(dial+.21+j*.64,note*1.5,.021,.59*np.sin(j*1.32),7,.21)
    # The first shot of the brass weight starts at nine seconds on
    # its own clock. Centre the strike on the next zero crossing.
    low=turns+np.pi/np.sqrt(9.81/250)-9
    flutter(low-3.0,5.89,97,732,.052,.34)
    flutter(low-1.9,5.88,109,810,.058,-.45)
    ring(low,146.832,.146,-.05,10.3)
    ring(low+.058,73.416,.082,-.37,10.3)
    ring(hours+.018,110,.064,.11,8,.29)
    gull(hours+1.7,-.53,578)
    if 'Through the crown' in at:
        crown=at['Through the crown']
        wing=at['The shadow of a wing']
        home=at['The last door']
        # Climb the overtones of the weight into the open roof. Small
        # differences in tuning let them beat gently against each other.
        for j,partial in enumerate([1,2,3,4,6,8]):
            pan=.63*np.cos(j*2.25)
            ring(crown-.74+1.32*j,73.416*partial,.062-.006*j,pan,11,.48)
            ring(crown+.1+1.32*j,73.51*partial,.025-.003*j,-pan,9,.52)
        gull(wing-.19,.64,584)
        gull(wing+2.74,-.56,523)
        for j in range(8):
            flutter(wing+.34+j*.238,.48,184,2560,.021,.75-.19*j)
        # A last turn of the clock, then back to the note first heard
        # underwater. Leave enough air after it for the sunset to fade.
        ring(wing+4.95,440,.026,-.31,5)
        ring(wing+5.14,293.66,.031,.48,5.9)
        for j,hz in enumerate([73.416,110,220,293.66,440,587.33]):
            ring(home+.21+.78*j,hz,.086-.011*j,.53*np.sin(j*2.13),11,.27)
        flutter(home+2.4,7.89,92,498,.023,-.47)
        flutter(home+3.7,6.81,168,1181,.012,.5)

for ch in range(2):
    # Specular reflections off three successive walls followed by a
    # decorrelated tail. Upper partials die away faster in the vault.
    x=np.arange(6*sr)/sr
    impulse=(noise(len(x),70,1051)*np.exp(-x*.91)+noise(len(x),440,4210)*np.exp(-x*1.69))
    impulse*=1-np.exp(-x*9)
    impulse/=np.linalg.norm(impulse)
    for offset,level in [(.056,.25),(.134,.18),(.288,.12),(.433,.082),(.691,.037)]:
        impulse[int((offset+rng.uniform(0,.022))*sr)]+=level
    send=live[ch]+.38*live[1-ch]+.11*dry[ch]
    dry[ch]+=.54*oaconvolve(send,impulse)[:n]+live[ch]
fade=curve((0,0),(1.48,1),(length-3.36,1),(length,0))
pcm=.9*np.tanh(dry.T*1.85)*fade[:,None]
assert np.isfinite(pcm).all()
write(sys.argv[2],sr,(pcm*32767).round().astype('<i2'))
print(length,'seconds, stereo peak',abs(pcm).max(),'RMS',pcm.std(axis=0))
