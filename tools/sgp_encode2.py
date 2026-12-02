import subprocess,os,re,json,numpy as np
from concurrent.futures import ThreadPoolExecutor
S='/tmp/sgp/Samples';O='/tmp/sgo2'
NOTE={'C':0,'D#':3,'F#':6,'A':9}
def kc(name):m=re.match(r'([A-G]#?)(\d)',name);return (int(m[2])+1)*12+NOTE[m[1]]
RMS={}
def job(f):
    base=f[:-5];out=O+'/'+base.replace('#','s')+'.ogg'
    if base.startswith('rel') or base.startswith('pedal'):cap=2.5
    else:k=kc(base);cap=10 if k<=45 else 8 if k<=60 else 6 if k<=72 else 4.5 if k<=84 else 3
    af=f"silenceremove=start_periods=1:start_threshold=-62dB:start_silence=0.001,atrim=0:{cap},afade=t=out:st={cap-0.8}:d=0.8"
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{S}/{f}','-af',af,'-c:a','libopus','-b:a','128k','-vbr','on','-application','audio',out],check=True)
    raw=subprocess.run(['ffmpeg','-v','error','-i',out,'-t','0.4','-f','f32le','-ac','1','-'],capture_output=True).stdout
    a=np.frombuffer(raw,dtype=np.float32);RMS[base.replace('#','s')]=round(float(np.sqrt((a**2).mean())) if len(a) else 0,5)
fs=[f for f in os.listdir(S) if re.match(r'([A-G]#?\d)v\d+\.flac$',f) or f.startswith('rel') or f.startswith('pedal')]
with ThreadPoolExecutor(3) as ex:list(ex.map(job,fs))
json.dump(RMS,open(O+'/rms.json','w'));print('done',len(RMS))
