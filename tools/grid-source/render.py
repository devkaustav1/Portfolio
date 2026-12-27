"""Outside the Grid. Stream frames directly to FFmpeg."""
import sys, os, subprocess, argparse
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'art'))
import opening, five, four, v2, bits
import numpy as np
from PIL import Image
FPS=24
WIDTH, HEIGHT=1920,1080
OFFSET=430
EASE_FRAMES=42
CLIPS={'loop':(72,'Grid-V7-Fall-Loop',None),
       'part1':(312,'Grid-V7-Part-1','mix1.wav'),
       'part2':(240,'Grid-V4-Part-2','mix2.wav')}

def draw(clip,i,alpha=False):
    if clip=='part2':
        if i<45:
            surface=four.frame(i+312,WIDTH)
        else:
            j=i+168
            surface=v2.frame(j,WIDTH)
            if 228<=j<234 or 316<=j<379:
                ctx=v2.ca.Context(surface)
                ctx.scale(1.5,1.5)
                bits.c=v2.c=ctx
                bits.fx(j)
    elif i<72:
        opening.looping=(clip=='loop')
        opening.clear=alpha
        surface=opening.frame(i,WIDTH)
    else:
        five.clear=False
        surface=five.frame(i,WIDTH)
    surface.flush()
    data=np.frombuffer(surface.get_data(),np.uint8).reshape(HEIGHT,WIDTH,4).copy()
    if clip!='part2' and i<72:
        x=0 if clip=='loop' else min(i/EASE_FRAMES,1)
        shift=round(OFFSET*(1-x*x*(3-2*x)))
        if shift:
            fill=data[0,0].copy()
            data[:,:-shift]=data[:,shift:].copy()
            data[:,-shift:]=fill
    return data

def build(clip,output,width,alpha=False):
    count,name,audio=CLIPS[clip]
    if alpha:
        dst=output/clip
        dst.mkdir(exist_ok=True,parents=True)
        for i in range(72):
            data=draw(clip,i,True)
            img=Image.frombytes('RGBA',(WIDTH,HEIGHT),data.tobytes(),'raw','BGRa')
            img.save(dst/f'{i:03}.webp',quality=94,method=2)
        return
    target=output/(name+'.mp4')
    cmd=['ffmpeg','-y','-v','error','-filter_threads','2','-f','rawvideo',
         '-pix_fmt','bgra','-s','1920x1080','-framerate','24','-i','-']
    if audio:
        cmd+=['-i',str(ROOT/'audio'/audio),'-c:a','aac','-b:a','224k']
    cmd+=['-vf',f'scale={width}:-2:out_color_matrix=bt709,format=yuv420p',
          '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
          '-c:v','libx264','-threads','5','-preset','veryfast','-crf','16',
          '-g','12','-bf','0','-movflags','+faststart',str(target)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
        for i in range(count):
            encoder.stdin.write(draw(clip,i).tobytes())
            if i%24==0: print(name,i,'/',count,flush=True)
        encoder.stdin.close()
        if encoder.wait(): raise RuntimeError('FFmpeg failed')
    print(target)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('clip',choices=['all','alpha',*CLIPS],nargs='?',default='all')
    parser.add_argument('--preview',action='store_true',help='960x540 MP4')
    args=parser.parse_args()
    dst=ROOT/('preview' if args.preview else 'output')
    dst.mkdir(exist_ok=True)
    if args.clip=='alpha':
        for clip in ['loop','part1']: build(clip,dst,WIDTH,True)
    else:
        for clip in (CLIPS if args.clip=='all' else [args.clip]):
            build(clip,dst,960 if args.preview else WIDTH)
