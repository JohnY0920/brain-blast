# Piano masters

Free subject (`piano` in `SUBJ`), levels 1–5. Rules and content live in `src/piano.js` (loaded after `music.js`); check
with `node tests/check_piano.cjs` (in CI), browser test `tests/e2e_piano.py`.

## Question types

| Level | Mix |
|---|---|
| 1 | 50% listen → name the piece, 25% listen → composer, 25% facts |
| 2 | 35% piece, 25% composer, 10% composer's country, 30% facts |
| 3–5 | 25% piece, 20% composer, 10% composer's period, 7% listen → period, 6% country, 32% facts |

A listening question plays the opening of a piece (`playMel`, same audio path as ear training: rendered to a WAV for
the phone's silent switch, live Web Audio as fallback). Only pieces whose first level (`PP[id][3]`) is at or below the
round's level are used. "Minuet in G" is asked by composer only from level 3 (it is by Christian Petzold, long credited
to Bach); the Musette in D has no known composer and is never asked by composer.

Periods (`PERA`) are asked only for composers with a clear-cut period (`PC[k][2]`); Beethoven, Czerny, Leschetizky,
Debussy, Satie, Joplin and Rachmaninoff have none, because their period is debatable.

## Content

- `PC`: 18 composers with Chinese names, period, country, years.
- `PP`: 35 pieces: title (English and Chinese), composer, first level, a one-line note shown after the answer.
- `PF`: 52 facts by first level, each with three wrong answers and an explanation, in both languages: who taught whom
  (Haydn → Beethoven → Czerny → Liszt and Leschetizky → Paderewski, Schnabel), Liszt's La Campanella and Liebestraum,
  catalogue numbers (K., BWV, Op.), Czerny's études, the piano itself (Cristofori, 88 keys, pedals).

La Campanella and Liebestraum No. 3 come from piano-midi.de sequences by Bernd Krüger (CC BY-SA 3.0 DE; see Credits),
not Mutopia. No Czerny piece students would recognise (Op. 599, 849, 299) is in either source yet, so Czerny has facts only.

## Audio

Each listening question plays `/piano/<id>.mp3`: the opening of the real score with both hands, rendered with a
sampled grand piano (`tools/piano_render.py`: crop the LilyPond MIDI to the window in `tools/piano_render_cfg.json`
(start beat, beats, seconds per beat), FluidSynth with the MuseScore_General SoundFont (MIT licence), 1.2 s fade-out,
loudness -16 LUFS, 96 kbps MP3). Lengths in `PIANO_CLIP`. If a clip cannot load (offline), the melody-only line
below is played on the ear-training synth instead.

## Melodies (fallback)

`PIANO_MEL[id] = [seconds per beat, [[midi, beats], ...]]`, the opening few bars of the top line. They were extracted,
not typed from memory:

1. LilyPond sources from the Mutopia Project (public domain or Creative Commons scores of public-domain music;
   paths in `tools/piano_melodies_src.txt`), upgraded with `convert-ly` and compiled to MIDI with LilyPond 2.24.
2. `tools/piano_melodies.py` takes the right-hand track (or all tracks for the Bach C major prelude and the
   Rachmaninoff prelude), keeps the highest note at each onset, drops notes under a held higher note (inner voices) and
   grace notes shorter than 0.06 beats. Window per piece (track, start beat, beats) in `tools/piano_melodies_cfg.txt`.
3. Tempo (seconds per beat) is set by hand per piece so each clip is about 2–10 seconds.

Every piece was published before 1929 (the latest, Rachmaninoff's prelude, in 1893), so the music is in the public domain.

## Credits

- Mutopia Project scores (public domain or Creative Commons), compiled with LilyPond.
- La Campanella and Liebestraum No. 3: MIDI sequences © Bernd Krüger, www.piano-midi.de, CC BY-SA 3.0 DE. Their clips
  (`public/piano/campanella.mp3`, `liebestraum.mp3`) are derived works under the same licence; the credit is shown in the
  answer explanation and in `public/piano/CREDITS.txt`. Rendered with `tools/piano_render_pm.py` (start 9 s / 1.3 s).
- Piano sound: MuseScore_General SoundFont (MIT).
