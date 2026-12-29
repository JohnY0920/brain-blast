# Renders the opening of each piece, both hands, with a sampled grand piano: crop the LilyPond MIDI to a window,
# set the tempo, render with FluidSynth + MuseScore_General (MIT), trim, fade, normalise, encode MP3.
import mido,sys,subprocess,json,os
SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
def crop(src,dst,start,beats,sec):
    mf=mido.MidiFile(src);tpb=mf.ticks_per_beat;s=int(start*tpb);e=int((start+beats)*tpb)
    ev=[]  # (abs tick, order, msg)
    for tr in mf.tracks:
        t=0;on={}
        for m in tr:
            t+=m.time
            if m.type=='note_on' and m.velocity>0:
                if s<=t<e:on.setdefault((m.channel,m.note),[]).append(t);ev.append((t-s,1,m.copy(time=0,velocity=max(m.velocity,50))))
            elif m.type=='note_off' or (m.type=='note_on' and m.velocity==0):
                k=(m.channel,m.note)
                if on.get(k):on[k].pop(0);ev.append((min(t,e)-s,0,mido.Message('note_off',channel=m.channel,note=m.note,velocity=0)))
            elif m.type=='control_change' and m.control==64 and t<e:ev.append((max(t-s,0),0,m.copy(time=0)))
        for k,v in on.items():
            for _ in v:ev.append((e-s,0,mido.Message('note_off',channel=k[0],note=k[1],velocity=0)))
    out=mido.MidiFile(ticks_per_beat=tpb);tr=mido.MidiTrack();out.tracks.append(tr)
    tr.append(mido.MetaMessage('set_tempo',tempo=int(sec*1e6),time=0))
    for ch in range(16):tr.append(mido.Message('program_change',channel=ch,program=0,time=0))
    last=0
    for t,o,m in sorted(ev,key=lambda x:(x[0],x[1])):
        m.time=t-last;last=t;tr.append(m)
    out.save(dst);return beats*sec
def render(id,src,start,beats,sec,outdir):
    mid=f'/tmp/c_{id}.mid';wav=f'/tmp/c_{id}.wav';length=crop(src,mid,start,beats,sec)
    subprocess.run(['fluidsynth','-ni','-q','-g','0.8','-r','44100','-F',wav,SF,mid],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    T=length+1.2
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-t',f'{T:.2f}','-af',f'afade=t=out:st={T-1.2:.2f}:d=1.2,loudnorm=I=-16:TP=-1.5','-ar','44100','-ac','2','-b:a','96k',f'{outdir}/{id}.mp3'],check=True)
    return T
if __name__=='__main__':
    cfg=json.load(open(sys.argv[1]));outdir=sys.argv[2];os.makedirs(outdir,exist_ok=True);tot=0
    for id,(start,beats,sec) in cfg.items():
        T=render(id,f'out_{id}.midi',start,beats,sec,outdir);tot+=T;print(id,f'{T:.1f}s',os.path.getsize(f'{outdir}/{id}.mp3')//1024,'KB')
    print('total',round(tot),'s')
