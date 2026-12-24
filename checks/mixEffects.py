"""Trim and level local Sound originals. Equal-power splice sustained sounds.
Never synthesises tones. Input originals remain in the private capture folder.
"""
from pathlib import Path
import wave
import numpy as np

cuts = {
    'idle': (.24, 3.09, .23),
    'v8': (.14, 3.85, .22),
    'v12': (2.32, 3.96, .18),
    'motor': (.62, 2.63, .22),
    'spray': (.16, 2.87, .3),
    'skid': (1.20, 2.55, .19),
    'impact': (0, 1.65, 0),
    'boost': (0, 1.09, 0)
}
for name,(a,b,blend) in cuts.items():
    with wave.open('checks/out/lr-sound/'+name+'.wav','rb') as w:
        assert (w.getsampwidth(),w.getframerate(),w.getnchannels()) == (2,48000,2)
        x = np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').reshape(-1,2).mean(axis=1)
    x = x[round(a*48000):round(b*48000)]
    x -= np.mean(x)
    # Anti-alias the recordings for playback at 24 kHz.
    k = np.arange(-48,49)
    coeff = np.sinc(k*.44)*np.hamming(len(k))
    x = np.convolve(x,coeff/sum(coeff),'same')[::2]
    if blend:
        n=round(24000*blend)
        t=np.linspace(0,np.pi/2,n)
        x = np.concatenate((x[n:-n],x[-n:]*np.cos(t)+x[:n]*np.sin(t)))
    else:
        fade = 1800 if name=='boost' else 600
        x[-fade:] *= np.linspace(1,0,fade)
        x[:24] *= np.linspace(0,1,24)
    x *= min(.95*32767/np.max(np.abs(x)),.20*32767/np.std(x))
    print(name,len(x),round(np.std(x)/32767,3))
    with wave.open('public/art/fx-'+name+'.wav','wb') as out:
        out.setparams((1,2,24000,len(x),'NONE','not compressed'))
        out.writeframes(x.astype('<i2').tobytes())
