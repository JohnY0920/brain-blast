# Clips from piano-midi.de sequences (Bernd Krueger, CC BY-SA 3.0 DE), which carry their own performed timing:
# render the whole MIDI with FluidSynth + MuseScore_General, cut [start, start+length] seconds, fade, normalise, MP3.
# Also prints the melody-only fallback for PIANO_MEL (top note per onset of the right-hand track, beat = 1 second).
# Usage: python3 tools/piano_render_pm.py <midi> <id> <start s> <length s> <out dir>
import mido,subprocess,sys,json
SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
src,id,st,ln,outdir=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
mf=mido.MidiFile(src)
# every channel to grand piano (some sequences set other programs)
for tr in mf.tracks:
    for m in tr:
        if m.type=='program_change':m.program=0
mf.save('/tmp/pm_'+id+'.mid')
wav='/tmp/pm_'+id+'.wav'
subprocess.run(['fluidsynth','-ni','-q','-g','0.8','-r','44100','-F',wav,SF,'/tmp/pm_'+id+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
T=ln+1.2
subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',f'{st:.2f}','-i',wav,'-t',f'{T:.2f}','-af',f'afade=t=in:d=0.05,afade=t=out:st={T-1.2:.2f}:d=1.2,loudnorm=I=-16:TP=-1.5','-ar','44100','-ac','2','-b:a','96k',f'{outdir}/{id}.mp3'],check=True)
# fallback melody: right-hand track by name, else the highest-pitched track
t=0;on={};notes=[]
names=[next((m.name for m in tr if m.type=='track_name'),'') for tr in mf.tracks]
rh=next((i for i,n in enumerate(names) if 'right' in n.lower()),None)
for msg in mido.merge_tracks([mf.tracks[0],mf.tracks[rh]] if rh else mf.tracks):pass
abs_t=0;tempo=500000;tpb=mf.ticks_per_beat;evs=[]
for msg in mido.merge_tracks([mf.tracks[0]]+([mf.tracks[rh]] if rh else mf.tracks[1:])):
    abs_t+=mido.tick2second(msg.time,tpb,tempo)
    if msg.type=='set_tempo':tempo=msg.tempo
    if msg.type=='note_on' and msg.velocity>0 and st<=abs_t<st+ln:evs.append((round(abs_t,3),msg.note))
top={}
for a,n in evs:
    k=round(a,2);top[k]=max(top.get(k,0),n)
ks=sorted(top);mel=[[top[k],round((ks[i+1] if i+1<len(ks) else k+.5)-k,3)] for i,k in enumerate(ks)]
mel=[x for x in mel if x[1]>=0.05] or mel
print(json.dumps({id:[1,mel]},separators=(',',':')))
