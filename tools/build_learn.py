#!/usr/bin/env python3
"""Builds the subject landing pages in public/learn/ (docs/landing.md "Subject pages") and public/sitemap.xml.
Run: python3 tools/build_learn.py   (then node build.mjs copies public/ into dist/).
Keep every claim true to the question banks: levels and topics come from SUBJ / TYPES in the app and docs/music-rcm.md."""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'learn'
SITE = 'https://brainblast.online'
E = html.escape

CARRY = "<script>/* carry an incoming link tag (?src=) and invite code (?ref=) on to the app links */\n(()=>{const sp=new URLSearchParams(location.search),src=(sp.get('src')||'').toLowerCase(),ref=(sp.get('ref')||'').toUpperCase();if(!/^[a-z0-9_-]{1,24}$/.test(src)&&!/^[A-Z2-9]{6,10}$/.test(ref))return;\nfor(const a of document.querySelectorAll('a.btn')){const u=new URL(a.getAttribute('href'),location.href);if(/^[a-z0-9_-]{1,24}$/.test(src))u.searchParams.set('src',src);if(/^[A-Z2-9]{6,10}$/.test(ref))u.searchParams.set('ref',ref);a.setAttribute('href',u.pathname+u.search)}})();</script>"

CSS = """@font-face{font-family:Figtree;font-weight:500;font-display:swap;src:url(/fonts/figtree-latin-500-normal.woff2) format('woff2')}
@font-face{font-family:Figtree;font-weight:800;font-display:swap;src:url(/fonts/figtree-latin-800-normal.woff2) format('woff2')}
:root{--ink:#14213d;--soft:#4a5672;--line:#e3e8f1;--tint:#f2f6fc;--acc:#1f7ae0;--acc2:#1767c2;--sun:#ffcf3a;color-scheme:light}
*{box-sizing:border-box}body{margin:0;color:var(--ink);font:500 17px/1.65 Figtree,'PingFang SC','Microsoft YaHei',system-ui,sans-serif}
a{color:var(--acc)}:focus-visible{outline:3px solid var(--acc);outline-offset:3px}
.wrap{max-width:860px;margin:0 auto;padding:0 22px}
header{border-bottom:1px solid var(--line)}header .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}
.brand{font-weight:800;color:var(--ink);text-decoration:none;font-size:19px}
h1{font-size:clamp(30px,5vw,44px);line-height:1.12;letter-spacing:-.02em;margin:40px 0 12px}
h2{font-size:24px;letter-spacing:-.01em;margin:36px 0 10px}h3{font-size:18px;margin:22px 0 6px}
.lead{font-size:19px;color:var(--soft);margin:0 0 22px}
.btn{display:inline-block;background:var(--acc);color:#fff;font-weight:800;padding:14px 24px;border-radius:12px;text-decoration:none}.btn:hover{background:var(--acc2)}
.btn.q{background:none;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin:8px 0 10px}
table{border-collapse:collapse;width:100%;font-size:15px;margin:8px 0}th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{background:var(--tint)}
.q{background:var(--tint);border-radius:16px;padding:16px 18px;margin:10px 0}.q b{display:block;font-size:19px}.q span{color:var(--soft);font-size:15px}
.zh{border-top:1px solid var(--line);margin-top:36px;padding-top:6px}
.note{font-size:14px;color:var(--soft)}
footer{border-top:1px solid var(--line);margin-top:48px;padding:22px 0;font-size:14px;color:var(--soft)}
ul.links{padding-left:20px}ul.links li{margin:8px 0}"""


def page(slug, title, desc, body, zh_title, zh_body, faq=None):
    url = f'{SITE}/learn/{slug}/' if slug else f'{SITE}/learn/'
    src = 'seo-' + (slug or 'learn')
    ld = {'@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'description': desc, 'url': url,
          'isPartOf': {'@type': 'WebSite', 'name': 'Brain Blast', 'url': SITE + '/'}}
    faq_ld = ''
    if faq:
        faq_ld = '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}, ensure_ascii=False) + '</script>'
        body += '<h2>Questions parents ask</h2>' + ''.join(f'<h3>{E(q)}</h3><p>{E(a)}</p>' for q, a in faq)
    cta = (f'<div class="cta"><a class="btn" href="/?start=1&amp;src={src}">Try it free</a>'
           f'<a class="btn q" href="/home/?src={src}">About Brain Blast</a></div>')
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)} | Brain Blast</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{SITE}/landing/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/icon-192.png" sizes="192x192"><meta name="theme-color" content="#14213d">
<style>{CSS}</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>{faq_ld}
</head>
<body>
<header><div class="wrap"><a class="brand" href="/home/">Brain Blast</a><a href="/learn/">Subjects</a></div></header>
<main class="wrap">
{body}
{cta}
<section class="zh" lang="zh-CN"><h2>{E(zh_title)}</h2>{zh_body}
<div class="cta"><a class="btn" href="/?start=1&amp;src={src}">免费试试</a></div></section>
</main>
{CARRY}
<footer><div class="wrap">Brain Blast · bilingual practice for kindergarten to grade 8 · <a href="/home/">Home</a> · <a href="/learn/">All subjects</a> · <a href="/privacy.html">Privacy</a></div></footer>
</body>
</html>
"""
    d = OUT / slug if slug else OUT
    d.mkdir(parents=True, exist_ok=True)
    (d / 'index.html').write_text(doc, encoding='utf-8')
    return url


def qcard(q, note):
    return f'<div class="q"><b>{E(q)}</b><span>{E(note)}</span></div>'


PAGES = []

# --- RCM music: theory, ear training, sight reading (docs/music-rcm.md) ---
theory_rows = [
    ('Prep', 'C major, A minor; one ledger line; whole to eighth notes and rests; tonic triads; basic terms'),
    ('Level 1', 'adds G and F major; two ledger lines, accidentals; dotted half; numeric interval size'),
    ('Level 2', 'A, E, D minor (natural and harmonic); dotted quarter; chord symbols; relative keys'),
    ('Level 3', 'D and B♭ major, G and B minor, melodic minor; sixteenths; perfect, major and minor 3rds; I and V; enharmonics'),
    ('Level 4', 'keys up to three sharps or flats; triplets; 2/2 and 3/8; intervals above the tonic; I, IV, V'),
    ('Level 5', 'up to four sharps or flats; parallel keys; cut time; dominant 7th; degree names; transposition'),
    ('Level 6', 'up to five sharps or flats; compound time; augmented and diminished intervals; ii, iii, vi; cadences'),
    ('Level 7', 'all keys; inversion of intervals; augmented and diminished triads; chromatic, whole-tone, pentatonic, blues, octatonic scales'),
    ('Level 8', 'modes; hybrid meters; compound intervals; triad inversions; plagal cadence; French and German terms'),
]
ear_rows = [('Prep–1', 'higher, lower or the same; major or minor chord'), ('2–3', 'major and minor triads; major and minor 3rd, perfect 5th, octave'),
            ('4–5', 'adds perfect 4th, major 6th, major 2nd, minor 6th; diminished triad'),
            ('6–8', 'all intervals including the tritone; descending intervals; augmented triad; authentic, half and plagal cadences; dominant 7th')]
body = f"""<h1>RCM music theory, ear training and sight reading practice</h1>
<p class="lead">Short daily practice for piano and instrument students from RCM Prep to Level 8: name notes and intervals, find keys and chords,
recognise terms, and train the ear, ten questions at a time, in English or Chinese.</p>
{qcard('Which minor key has this key signature?', 'Level 5 theory · the key signature is drawn on the staff')}
{qcard('Listen. What kind of chord is this?', 'Ear training · the chord is played on a piano sound')}
<h2>Theory topics by level</h2>
<p>Each level builds on the one before and follows the order of the RCM Theory Syllabus (2016 edition).</p>
<table><thead><tr><th>Level</th><th>What is practised</th></tr></thead><tbody>{''.join(f'<tr><td>{a}</td><td>{E(b)}</td></tr>' for a, b in theory_rows)}</tbody></table>
<h2>Ear training</h2>
<table><thead><tr><th>Level</th><th>What is practised</th></tr></thead><tbody>{''.join(f'<tr><td>{a}</td><td>{E(b)}</td></tr>' for a, b in ear_rows)}</tbody></table>
<h2>Sight reading</h2>
<p>A melody is shown on the staff and the child picks the recording that matches it. Melodies start short and stepwise at Prep and gain keys and leaps at higher levels.</p>
<p class="note">Questions are written by Brain Blast as practice in the style of the syllabus. They are not official RCM material, and Brain Blast is not affiliated with The Royal Conservatory.</p>"""
zh = """<p>适合学钢琴和其他乐器的孩子，从 RCM 预备级到 8 级：认音符和音程、找调号与和弦、记音乐术语，还有练耳和视奏。每轮 10 道题，可以用中文或英文。</p>
<p>乐理按 RCM 乐理大纲（2016 版）的顺序逐级递进；练耳从高低音、大小三和弦开始，到 6–8 级包括所有音程和终止式。题目由 Brain Blast 编写，是按大纲风格出的练习题，不是 RCM 官方内容。</p>"""
faq = [('Does it follow the RCM levels?', 'Yes. Levels match RCM Prep and Levels 1 to 8, and each level adds the topics listed for it in the RCM Theory Syllabus (2016 edition).'),
       ('Is it free?', 'Practice in every level is free. The family membership adds a learning progress report, a weekly email and AI practice topics.'),
       ('Can my child practise in Chinese?', 'Yes. Questions, interval and key names switch to Chinese with the app language.')]
PAGES.append(page('rcm-music-theory', 'RCM music theory, ear training and sight reading practice (Prep to Level 8)',
                  'Free daily practice for RCM Prep to Level 8: notes, intervals, keys, chords, terms, ear training and sight reading, in English or Chinese.', body,
                  'RCM 乐理、练耳和视奏练习（预备级到 8 级）', zh, faq))

# --- Math (TYPES in src/core.js; grades 1 to 8 for children) ---
math_rows = [('1', 'adding, subtracting'), ('2', '+ times tables'), ('3', '+ dividing, fractions'), ('4', '+ decimals'), ('5', '+ order of operations'),
             ('6', '+ percent'), ('7', '+ negative numbers'), ('8', '+ squares and roots')]
body = f"""<h1>Math practice for grades 1 to 8</h1>
<p class="lead">Ten-question rounds at your child's grade: mental math and written answers on a number pad, with step-by-step explanations when an answer is wrong
and missed questions brought back for review.</p>
{qcard('153 × 9 = ?', 'Grade 6 · typed on the number pad')}
{qcard('1/3 of 21 = ?', 'Fractions · from grade 3')}
<h2>Topics by grade</h2>
<p>Each grade includes the topics of the grades before it. Parents can pick one topic or a mix.</p>
<table><thead><tr><th>Grade</th><th>Topics</th></tr></thead><tbody>{''.join(f'<tr><td>{a}</td><td>{E(b)}</td></tr>' for a, b in math_rows)}</tbody></table>
<h2>Built for steady practice</h2>
<p>Rounds take about three minutes. Wrong answers come back later as review questions, and parents see accuracy by subject in the parent area.</p>"""
zh = """<p>按孩子的年级出题，每轮 10 道：口算和用数字键盘写答案。答错会给出步骤讲解，错题之后会再出来复习。</p>
<p>1 年级加减法，2 年级加乘法表，3 年级加除法和分数，4 年级小数，5 年级四则运算顺序，6 年级百分数，7 年级负数，8 年级平方和开方。可以单练一个题型，也可以混合练。</p>"""
faq = [('Which grades does it cover?', 'Grades 1 to 8 for children, with each grade adding new topics on top of the earlier ones.'),
       ('What happens when my child gets one wrong?', 'The app shows the steps, and the question comes back later in a review round.'),
       ('Is it free?', 'Yes, math practice is free. The family membership adds progress trends, a weekly email and AI practice topics.')]
PAGES.append(page('math-practice', 'Math practice for grades 1 to 8: times tables, fractions, decimals and more',
                  'Free math practice for grades 1 to 8: adding, times tables, dividing, fractions, decimals, percent, negative numbers, with explanations and review.', body,
                  '1 到 8 年级数学练习', zh, faq))

# --- Chinese characters (banks.js, 部编版 grade lists) ---
body = f"""<h1>Chinese character practice for grades 1 to 6</h1>
<p class="lead">Learn to read the characters of each grade, based on the 部编版 grade lists used in Chinese schools: readings with pinyin and tones,
meanings, radicals as meaning clues, and listening questions read aloud.</p>
{qcard('决 · which part is the radical?', 'Radicals · meaning clues from the grade lists')}
{qcard('听一听，是哪个字？', 'Listening · the character is read aloud')}
<h2>What is practised</h2>
<ul><li>How a character is read, with pinyin and tones</li><li>What it means, in a common word</li><li>Radicals and what they hint at</li><li>Picking the character you hear</li></ul>
<p>Grades 1 to 6 follow the character lists of each grade. The app interface can be English or Chinese, which helps children who are stronger in English.</p>"""
zh = """<p>按部编版每个年级的生字表练习认字：读音（拼音和声调）、字义、部首提示，还有听音选字。</p>
<p>适合在海外学中文的孩子：界面可以用英文或中文，答错会讲解，错字之后会再出来复习，家长能看到正确率。</p>"""
faq = [('Which characters are included?', 'The characters of grades 1 to 6, based on the 部编版 grade lists.'),
       ('Does it help with pinyin?', 'Yes. Readings are asked with pinyin and tones, and listening questions read characters aloud.'),
       ('Is it free?', 'Yes. The family membership adds progress trends, a weekly email and AI practice topics from your own word lists.')]
PAGES.append(page('chinese-characters', 'Chinese character practice for grades 1 to 6 (部编版 grade lists)',
                  'Free Chinese character practice for overseas children, grades 1 to 6, based on 部编版: readings with pinyin, meanings, radicals and listening, with an English or Chinese interface.', body,
                  '海外孩子的中文认字练习（1 到 6 年级，参考部编版）', zh, faq))

# --- French (genFr in banks.js) ---
body = f"""<h1>French vocabulary practice for kids</h1>
<p class="lead">Three levels of everyday French words, asked both ways (French to English and English to French) and read aloud in French,
for children starting French at school.</p>
{qcard('What does « fromage » mean?', 'French to English · the word is read aloud')}
{qcard('How do you say "Thursday" in French?', 'English to French')}
<h2>How it works</h2>
<p>Each round mixes the two directions so children both recognise and recall words. A fourth level adds everyday phrases for older learners and adults.</p>"""
zh = """<p>适合在学校开始学法语的孩子：三个等级的日常法语单词，法译英、英译法两个方向都练，并用法语读出来。第四级是给大孩子和大人的日常短句。</p>"""
faq = [('Is the French read aloud?', 'Yes, French words are spoken with the device\u2019s French voice.'),
       ('Is it free?', 'Yes. The family membership adds progress trends, a weekly email and AI practice topics from your own word lists.')]
PAGES.append(page('french-for-kids', 'French vocabulary practice for kids, read aloud',
                  'Free French vocabulary practice for children: everyday words both ways, French to English and English to French, read aloud, in three levels.', body,
                  '孩子的法语单词练习', zh, faq))

# --- index ---
items = [('rcm-music-theory', 'RCM music theory, ear training and sight reading', 'Prep to Level 8'),
         ('math-practice', 'Math practice', 'Grades 1 to 8'), ('chinese-characters', 'Chinese characters', 'Grades 1 to 6, 部编版'),
         ('french-for-kids', 'French vocabulary', 'Three levels, read aloud')]
body = f"""<h1>Subjects in Brain Blast</h1>
<p class="lead">One bilingual practice app for kindergarten to grade 8. These pages explain what each subject covers, level by level.</p>
<ul class="links">{''.join(f'<li><a href="/learn/{s}/">{E(t)}</a> · <span class="note">{E(n)}</span></li>' for s, t, n in items)}</ul>
<p>Brain Blast also has science (grades 2 to 8), spelling, Japanese and geography with flags.</p>"""
zh = """<p>一个双语练习 App，覆盖幼儿园到 8 年级。这些页面按等级说明每个科目练什么：RCM 乐理（预备级到 8 级）、数学（1 到 8 年级）、中文认字（1 到 6 年级，参考部编版）、法语单词。另外还有科学、英文拼写、日语和地理国旗。</p>"""
PAGES.insert(0, page('', 'Subjects: what each one covers', 'What each Brain Blast subject covers, level by level: RCM music, math, Chinese characters, French and more.', body, '各科目介绍', zh))

# --- sitemap and robots ---
urls = [f'{SITE}/home/', f'{SITE}/rcm/', *PAGES, f'{SITE}/privacy.html']
(ROOT / 'public' / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                             + ''.join(f'  <url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n', encoding='utf-8')
(ROOT / 'public' / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n', encoding='utf-8')
print('\n'.join(urls))
