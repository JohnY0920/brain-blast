# Extracts the opening melody of each piece for src/piano.js (PIANO_MEL) from Mutopia Project scores. See docs/piano.md.
# Usage: python3 tools/piano_melodies.py out_<id>.midi <beats> [track|all|-] [start beat]
import mido,sys,glob,json
NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
def nm(m):return NN[m%12]+str(m//12-1)
def load(path):
    mf=mido.MidiFile(path);tpb=mf.ticks_per_beat;tracks=[]
    for tr in mf.tracks:
        t=0;on={};notes=[]
        for msg in tr:
            t+=msg.time
            if msg.type=='note_on' and msg.velocity>0:on.setdefault(msg.note,[]).append(t)
            elif msg.type in('note_off',) or (msg.type=='note_on' and msg.velocity==0):
                if on.get(msg.note):s=on[msg.note].pop(0);notes.append((s/tpb,(t-s)/tpb,msg.note))
        if notes:tracks.append(sorted(notes))
    return tracks
def melody(path,beats,track=None,start=0,hold=True):
    tr=load(path)
    if track=='all':pool=sorted(n for t in tr for n in t)
    else:
        if track is None:track=max(range(len(tr)),key=lambda i:sum(n[2] for n in tr[i])/len(tr[i]))
        pool=tr[track]
    ns=[n for n in pool if start<=n[0]<start+beats and n[1]>=0.06]
    t0=ns[0][0];onsets={}
    for s,d,m in ns:
        if s not in onsets or m>onsets[s][1]:onsets[s]=(d,m)
    # skip onsets under a higher note that is still sounding (inner accompaniment under a held melody note)
    if hold:
        for s in list(onsets):
            m=onsets[s][1]
            if any(a<s<a+d-1e-6 and mm>m for a,d,mm in ns):del onsets[s]
    ks=sorted(onsets);out=[]
    for i,s in enumerate(ks):
        nxt=ks[i+1] if i+1<len(ks) else s+onsets[s][0]
        out.append([onsets[s][1],round(nxt-s,3)])
    return out,len(tr),track
if __name__=='__main__':
    p,b=sys.argv[1],float(sys.argv[2]);tk=(sys.argv[3] if sys.argv[3]=='all' else int(sys.argv[3])) if len(sys.argv)>3 and sys.argv[3]!='-' else None;st=float(sys.argv[4]) if len(sys.argv)>4 else 0
    out,n,t=melody(p,b,tk,st);print(f'tracks={n} using={t} notes={len(out)}')
    print(' '.join(f'{nm(m)}:{d:g}' for m,d in out))
