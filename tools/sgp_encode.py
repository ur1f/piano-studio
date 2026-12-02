import subprocess,os,re,sys
from concurrent.futures import ThreadPoolExecutor
S='/tmp/sgp/Samples';O='/tmp/sgo'
NOTE={'C':0,'D#':3,'F#':6,'A':9}
def kc(name):
    m=re.match(r'([A-G]#?)(\d)',name);return (int(m[2])+1)*12+NOTE[m[1]]
def job(f):
    out=O+'/'+f.replace('#','s').replace('.flac','.ogg')
    if os.path.exists(out):return
    base=f[:-5]
    if base.startswith('rel') or base.startswith('pedal'):cap=2.5
    else:
        k=kc(base);cap=12 if k<=45 else 9 if k<=60 else 7 if k<=72 else 5 if k<=84 else 3.5
    fo=0.6
    af=f"silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.002,atrim=0:{cap},afade=t=out:st={cap-fo}:d={fo}"
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{S}/{f}','-ac','1','-af',af,'-c:a','libopus','-b:a','96k','-vbr','on','-application','audio',out],check=True)
fs=[f for f in os.listdir(S) if re.match(r'([A-G]#?\d)v\d+\.flac$',f) or f.startswith('rel') or f.startswith('pedal')]
print(len(fs),flush=True)
with ThreadPoolExecutor(3) as ex:list(ex.map(job,fs))
print('done',len(os.listdir(O)),flush=True)
