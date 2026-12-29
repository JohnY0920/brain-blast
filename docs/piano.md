# Piano masters

Free subject (`piano` in `SUBJ`), levels 1–5. Rules and content live in `src/piano.js` (loaded after `music.js`); check
with `node tests/check_piano.cjs` (in CI), browser test `tests/e2e_piano.py`.

## Levels and question types

All levels are open from the start (`open: true` in `SUBJ`, no 10/10 unlock), and the bonus level defaults to RCM
(grade + 2), i.e. app level grade + 3 (`defFor`; parents can change it). Same levels as the music subjects (`rcm: true`): 1 = RCM Prep, 2–9 = RCM Levels 1–8, 10 = RCM 9–10 and beyond (kids up
to 9, adults 9–10). A piece first appears at its level `PP[id][3]`: syllabus pieces at their RCM level + 1 (RCM 9 and 10
both at 10), famous pieces earlier (Für Elise is RCM 7 but known by every beginner, so level 1). Pieces at the round's
level and the two below come up 65% of the time (`pickPiece`). Facts have a difficulty 1–5 mapped to first app levels
1, 3, 5, 7, 9 (`FACT_LV`), and those near the level come up 60% of the time.

| Level | Mix |
|---|---|
| 1–2 | 45% listen → piece, 25% listen → composer, 30% facts |
| 3–5 | 32% piece, 20% composer, 8% period, 7% listen → period, 5% country, 28% facts |
| 6–10 | 35% piece, 20% composer, 6% period, 7% listen → period, 3% country, 29% facts |

From level 4, half the "which piece" questions use other pieces by the same composer as wrong answers.

A listening question plays `/piano/<id>.mp3` and silences the background music until the clip ends (`playQ` sets
`quietUntil`). Only pieces whose first level is at or below the round's level are used. "Minuet in G" is asked by
composer only from level 4 (it is by Christian Petzold, long credited to Bach); pieces marked `anon` are never asked
by composer.

Periods (`PERA`) are asked only for composers with a clear-cut period (`PC[k][2]`); Beethoven, Czerny, Leschetizky,
Debussy, Satie, Joplin and Rachmaninoff have none, because their period is debatable.

### RCM levels

`PP[id][4]` is the level of the piece in the RCM Celebration Series, Sixth Edition (2022), as listed by composer at
https://dacapomusic.ca/rcm-piano-repertoire-all-pieces (checked 29 Dec 2026): e.g. Soldiers' March 2, Petzold Minuet in
G 3, Clementi Op. 36 No. 1 3, The Happy Farmer 4, Bach Little Prelude BWV 939 5, Für Elise 7, Mozart K. 545 8, Chopin
Nocturne Op. 9 No. 2 9, Rachmaninoff Op. 3 No. 2 10. The RCM level is only mentioned in the answer explanation (no question asks for it); update the
numbers when RCM publishes a new edition.

## Content

- `PC`: 20 composers with Chinese names, period, country, years.
- `PP`: 88 pieces: title (English and Chinese), composer, first level, a one-line note shown after the answer.
- `PF`: 85 facts by first level, each with three wrong answers and an explanation, in both languages: who taught whom
  (Haydn → Beethoven → Czerny → Liszt and Leschetizky → Paderewski, Schnabel), Liszt's La Campanella and Liebestraum,
  catalogue numbers (K., BWV, Op.), Czerny's études, the piano itself (Cristofori, 88 keys, pedals).

La Campanella, Liebestraum No. 3 and the pieces in `tools/piano_render_pm_list.txt` come from piano-midi.de sequences by
Bernd Krüger (CC BY-SA 3.0 DE; see Credits), not Mutopia. No Czerny piece students would recognise (Op. 599, 849, 299) is in either source yet, so Czerny has facts only.

## Audio

Each listening question plays `/piano/<id>.mp3`: the opening of the real score with both hands, rendered with a
sampled grand piano (`tools/piano_render.py`: crop the LilyPond MIDI to the window in `tools/piano_render_cfg.json`
(start beat, beats, seconds per beat), FluidSynth with the MuseScore_General SoundFont (MIT licence), 1.2 s fade-out,
loudness -13 LUFS, 96 kbps MP3, about 20 s each). Lengths in `PIANO_CLIP`. If a clip cannot load (offline), the melody-only line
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
- The pieces in `tools/piano_render_pm_list.txt` (La Campanella, Liebestraum, Clementi Op. 36 Nos. 2–3, Debussy, Grieg,
  Tchaikovsky's Seasons, Schubert, Mendelssohn, Beethoven, Chopin, Mozart K. 330, Bach C minor prelude): MIDI sequences
  © Bernd Krüger, www.piano-midi.de, CC BY-SA 3.0 DE. Their clips are derived works under the same licence; the credit is shown in the
  answer explanation and in `public/piano/CREDITS.txt`. Rendered with `tools/piano_render_pm.py` (20 s from the start second in the list).
- Piano sound: MuseScore_General SoundFont (MIT).

Not used: Golliwogg's Cakewalk (its title refers to a racist caricature doll), the Heroic Polonaise (its theme could not be
located reliably in the sequence), the Black Key Étude (the Mutopia score did not compile).
