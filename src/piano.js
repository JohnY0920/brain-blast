/* ---------- Brain Blast: Piano masters (music history for pianists: composers, famous piano pieces, listening) ----------
   Spec: docs/piano.md. Levels 1-5. Needs music.js (pluckOn, wavBlob, WAVC, AU, rq) and core.js (P, R, qz).
   Audio: /piano/<id>.mp3 (both hands, sampled piano, tools/piano_render.py); PIANO_MEL is the melody-only fallback.
   Melodies: the opening of each piece as [midi, beats] pairs, extracted from public-domain Mutopia Project scores
   (LilyPond -> MIDI -> top line; tools/piano_melodies.py, docs/piano.md). PIANO_MEL[id] = [seconds per beat, notes]. */
const PIANO_MEL={"elise":[0.6,[[76,0.25],[75,0.25],[76,0.25],[75,0.25],[76,0.25],[71,0.25],[74,0.25],[72,0.25],[69,0.75],[60,0.25],[64,0.25],[69,0.25],[71,0.75],[64,0.25],[68,0.25],[71,0.25],[72,0.75],[64,0.25],[76,0.25],[75,0.25],[76,0.25],[75,0.25],[76,0.25],[71,0.25],[74,0.25],[72,0.25],[69,0.75],[60,0.25],[64,0.25],[69,0.25],[71,0.5]]],"moon":[0.9,[[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[56,0.333],[61,0.333],[64,0.333],[57,0.333],[61,0.333],[64,0.333],[57,0.333],[61,0.333],[64,0.333]]],"path2":[0.85,[[60,1.0],[58,1.0],[63,1.5],[61,0.5],[60,0.5],[63,0.5],[68,0.5],[70,0.5],[63,1.5],[64,0.5],[65,1.0],[58,0.75],[60,0.125],[61,0.125],[63,1.0],[57,1.0]]],"turca":[0.55,[[71,0.25],[69,0.25],[68,0.25],[69,0.25],[72,1.0],[74,0.25],[72,0.25],[71,0.25],[72,0.25],[76,1.0],[77,0.25],[76,0.25],[75,0.25],[76,0.25],[83,0.25],[81,0.25],[80,0.25],[81,0.25],[83,0.25],[81,0.25],[80,0.25],[81,0.25],[84,1.0]]],"k545":[0.45,[[72,2.0],[76,1.0],[79,1.0],[71,1.5],[72,0.25],[74,0.25],[72,2.0],[81,2.0],[79,1.0],[84,1.0]]],"prelc":[0.6,[[60,0.25],[64,0.25],[67,0.25],[72,0.25],[76,0.25],[67,0.25],[72,0.25],[76,0.25],[60,0.25],[64,0.25],[67,0.25],[72,0.25],[76,0.25],[67,0.25],[72,0.25],[76,0.25],[60,0.25],[62,0.25],[69,0.25],[74,0.25],[77,0.25],[69,0.25],[74,0.25],[77,0.25],[60,0.25],[62,0.25],[69,0.25],[74,0.25],[77,0.25],[69,0.25],[74,0.25],[77,0.25]]],"inv1":[0.55,[[60,0.25],[62,0.25],[64,0.25],[65,0.25],[62,0.25],[64,0.25],[60,0.25],[67,0.5],[72,0.5],[71,0.5],[72,0.5],[74,0.25],[67,0.25],[69,0.25],[71,0.25],[72,0.25],[69,0.25],[71,0.25],[67,0.25],[74,0.5],[79,0.5],[77,0.5],[79,0.5]]],"noct":[0.7,[[70,0.5],[79,2.0],[77,0.5],[79,0.5],[77,1.5],[75,1.0],[70,0.5],[79,1.0],[72,0.5],[84,1.0]]],"minute":[0.3,[[68,1.0],[67,0.5],[68,0.5],[72,0.5],[70,0.5],[67,0.5],[68,0.5],[70,0.5],[68,0.5],[72,0.5],[70,0.5],[67,0.5],[68,0.5],[72,0.5],[70,0.5],[67,0.5],[68,0.5],[72,0.5],[70,0.5]]],"fantimp":[0.36,[[68,0.25],[69,0.25],[68,0.25],[67,0.25],[68,0.25],[73,0.25],[76,0.25],[75,0.25],[73,0.25],[75,0.25],[73,0.25],[72,0.25],[73,0.25],[76,0.25],[80,0.5],[68,0.25],[69,0.25],[68,0.25],[67,0.25],[68,0.25],[73,0.25],[76,0.25]]],"p4":[0.75,[[71,3.0],[72,1.0],[71,3.0],[72,1.0],[71,3.0],[72,1.0]]],"p7":[0.55,[[64,1.0],[73,0.75],[74,0.25],[71,1.0],[71,1.0],[71,2.0],[78,1.0],[75,0.75],[76,0.25],[81,1.0]]],"rain":[0.65,[[77,0.75],[73,0.25],[68,2.0],[70,1.0],[72,3.0],[73,1.0],[75,0.75],[77,0.25],[78,2.0]]],"w692":[0.5,[[78,1.5],[79,0.5],[78,0.5],[73,0.5],[74,0.5],[71,0.5],[70,2.0],[78,1.5],[79,0.5],[78,0.5],[73,0.5],[76,0.5],[74,0.5],[71,2.0]]],"clem":[0.5,[[72,1.0],[76,0.5],[72,0.5],[67,1.0],[67,1.0],[72,1.0],[76,0.5],[72,0.5],[67,1.0],[79,1.0],[77,0.5],[76,0.5],[74,0.5],[72,0.5]]],"traum":[0.85,[[60,1.0],[65,2.5],[64,0.5],[65,0.5],[69,0.5],[72,0.5],[77,0.5],[77,2.0],[76,0.5],[74,0.5],[72,0.5],[77,0.5],[67,0.5],[69,0.5],[70,0.5],[74,0.5]]],"rider":[0.32,[[64,0.5],[69,0.5],[64,0.5],[69,0.5],[72,0.5],[69,0.5],[72,0.5],[76,0.5],[72,0.5],[77,0.5],[76,0.5],[72,0.5],[69,0.5],[71,0.5],[68,0.5],[72,0.5],[71,0.5],[68,0.5],[64,0.5],[69,0.25]]],"melodie":[0.6,[[76,1.0],[74,1.0],[72,1.0],[71,1.0],[69,0.5],[72,0.5],[71,0.5],[74,0.5],[72,1.0],[67,1.0],[79,1.0],[77,1.0],[76,1.0],[72,1.0]]],"soldier":[0.45,[[71,0.75],[72,0.25],[74,1.0],[76,1.0],[74,1.0],[72,1.0],[71,1.0],[69,1.0],[67,1.0],[71,0.75],[72,0.25],[74,1.0],[76,1.0],[74,0.5]]],"clair":[0.6,[[80,2.0],[77,2.0],[75,0.5],[77,0.5],[75,3.5],[73,0.5],[75,0.5],[73,0.75],[77,1.5],[73,1.25],[72,0.5],[73,0.5],[72,3.5]]],"gymno":[0.65,[[78,1.0],[81,1.0],[79,1.0],[78,1.0],[73,1.0],[71,1.0],[73,1.0],[74,1.0],[69,3.0]]],"enter":[0.55,[[86,0.25],[88,0.25],[84,0.25],[81,0.5],[83,0.25],[79,0.5],[74,0.25],[76,0.25],[72,0.25],[69,0.5],[71,0.25],[67,0.5],[62,0.25],[64,0.25],[60,2.5],[79,0.5],[62,0.25],[63,0.25],[64,0.25],[72,0.5],[64,0.25],[72,0.5],[64,0.25],[72,1.5],[84,0.25],[86,0.25],[87,0.25]]],"maple":[0.5,[[68,0.25],[75,0.25],[68,0.25],[72,0.25],[75,0.5],[67,0.25],[75,0.25],[67,0.25],[70,0.25],[75,1.5],[68,0.25],[75,0.25],[68,0.25],[72,0.25],[75,0.5],[67,0.25],[75,0.25],[67,0.25],[70,0.25],[75,1.0],[75,0.5],[68,0.25],[71,0.25],[76,0.5],[75,0.25]]],"hall":[0.45,[[35,0.5],[37,0.5],[38,0.5],[40,0.5],[42,0.5],[38,0.5],[42,1.0],[41,0.5],[37,0.5],[41,0.5]]],"rach":[0.8,[[57,1.0],[56,1.0],[49,4.5],[73,0.5]]],"wooden":[0.45,[[74,1.0],[74,1.0],[71,0.75],[70,0.25],[71,0.75],[73,0.25],[74,1.0],[74,1.0],[71,0.75],[70,0.25],[71,0.75],[73,0.25],[74,1.0],[76,1.0],[78,1.0],[78,0.5]]],"candeur":[0.45,[[79,0.5],[76,0.5],[74,0.5],[72,0.5],[79,0.5],[76,0.5],[74,0.5],[72,0.5],[84,0.5],[81,0.5],[79,0.5],[77,0.5],[84,0.5],[81,0.5],[79,0.5],[77,0.5]]],"arab":[0.5,[[69,0.25],[71,0.25],[72,0.25],[71,0.25],[69,1.0],[69,0.25],[71,0.25],[72,0.25],[74,0.25],[76,0.25]]],"ballade":[0.5,[[48,0.25],[47,0.25],[48,0.25],[43,0.25],[45,0.25],[47,0.25],[48,0.25],[47,0.25],[48,0.25],[43,0.25],[45,0.25],[47,0.25],[48,1.0],[51,0.5],[55,1.0],[48,0.5],[57,2.5]]],"brahms":[0.55,[[72,1.5],[68,0.5],[68,0.5],[72,0.5],[72,1.5],[68,0.5],[68,0.5],[72,0.5],[73,0.5],[75,0.25],[73,0.25],[72,1.0],[70,1.0],[72,1.5],[68,0.5],[68,0.5],[75,0.5]]],"consol":[0.7,[[77,1.0],[77,2.0],[70,0.5],[72,0.5],[73,0.5],[77,0.5],[77,2.5],[75,0.5],[77,0.5],[75,0.5],[73,3.25]]],"minuet":[0.5,[[74,1.0],[67,0.5],[69,0.5],[71,0.5],[72,0.5],[74,1.0],[67,1.0],[67,1.0],[76,1.0],[72,0.5],[74,0.5],[76,0.5],[78,0.5],[79,1.0],[67,1.0],[67,1.0]]],"musette":[0.5,[[81,1.0],[79,0.25],[78,0.25],[76,0.25],[74,0.25],[81,1.0],[79,0.25],[78,0.25],[76,0.25],[74,0.25],[66,0.25],[67,0.25],[69,0.5],[67,0.5],[66,0.5],[64,0.5],[69,0.5],[66,0.5],[62,0.5],[81,1.0]]]};
/* composers: key -> [English, Chinese, era, [country en, zh], years] (era null where the period is not clear-cut) */
const PC={
  bach:['J. S. Bach','巴赫','baroque',['Germany','德国'],'1685–1750'],
  petzold:['Christian Petzold','佩措尔德','baroque',['Germany','德国'],'1677–1733'],
  mozart:['Mozart','莫扎特','classical',['Austria','奥地利'],'1756–1791'],
  clementi:['Clementi','克莱门蒂','classical',['Italy','意大利'],'1752–1832'],
  beethoven:['Beethoven','贝多芬',null,['Germany','德国'],'1770–1827'],
  czerny:['Czerny','车尔尼',null,['Austria','奥地利'],'1791–1857'],
  chopin:['Chopin','肖邦','romantic',['Poland','波兰'],'1810–1849'],
  liszt:['Liszt','李斯特','romantic',['Hungary','匈牙利'],'1811–1886'],
  schumann:['Robert Schumann','舒曼','romantic',['Germany','德国'],'1810–1856'],
  brahms:['Brahms','勃拉姆斯','romantic',['Germany','德国'],'1833–1897'],
  burgmuller:['Burgmüller','布格缪勒','romantic',['Germany','德国'],'1806–1874'],
  tchaikovsky:['Tchaikovsky','柴可夫斯基','romantic',['Russia','俄罗斯'],'1840–1893'],
  grieg:['Grieg','格里格','romantic',['Norway','挪威'],'1843–1907'],
  leschetizky:['Leschetizky','莱谢蒂茨基',null,['Poland','波兰'],'1830–1915'],
  debussy:['Debussy','德彪西',null,['France','法国'],'1862–1918'],
  satie:['Satie','萨蒂',null,['France','法国'],'1866–1925'],
  joplin:['Scott Joplin','斯科特·乔普林',null,['USA','美国'],'about 1868–1917'],
  rachmaninoff:['Rachmaninoff','拉赫玛尼诺夫',null,['Russia','俄罗斯'],'1873–1943']};
const PERA={baroque:['Baroque','巴洛克时期'],classical:['Classical','古典主义时期'],romantic:['Romantic','浪漫主义时期'],modern:['20th century','20 世纪']};
/* pieces with a melody: id -> [title en, title zh, composer (anon: not asked), first level, note en, note zh] */
const PP={
  elise:['Für Elise','《致爱丽丝》','beethoven',1,'It was published 40 years after Beethoven died.','贝多芬去世 40 年后才出版。'],
  turca:['Rondo alla Turca (Turkish March)','《土耳其进行曲》','mozart',1,'The last movement of his Piano Sonata K. 331.','它是 K.331 钢琴奏鸣曲的最后一个乐章。'],
  minuet:['Minuet in G','G 大调小步舞曲','petzold',1,'From the notebook Bach gave his wife Anna Magdalena.','出自巴赫送给妻子安娜·玛格达莱娜的曲集。'],
  clem:['Sonatina in C, Op. 36 No. 1','C 大调小奏鸣曲 Op.36 No.1','clementi',1,'Clementi wrote his sonatinas for students.','克莱门蒂专门为学生写了这些小奏鸣曲。'],
  rider:['The Wild Rider','《狂野的骑士》','schumann',1,'From Album for the Young, written for his children.','出自《少年曲集》，是写给他自己孩子的。'],
  enter:['The Entertainer','《艺人》（The Entertainer）','joplin',1,'A ragtime piece from 1902.','1902 年的一首拉格泰姆。'],
  hall:['In the Hall of the Mountain King','《在山魔王的宫殿里》','grieg',1,'From the music for the play Peer Gynt.','出自戏剧《培尔·金特》的配乐。'],
  candeur:['La Candeur (Frankness)','《纯朴》（La Candeur）','burgmuller',1,'No. 1 of his 25 Easy Studies, Op. 100.','《25 首简易练习曲》Op.100 的第 1 首。'],
  arab:['Arabesque (Op. 100 No. 2)','《阿拉伯风格曲》（Op.100 No.2）','burgmuller',1,'No. 2 of his 25 Easy Studies, Op. 100.','《25 首简易练习曲》Op.100 的第 2 首。'],
  moon:['"Moonlight" Sonata (1st movement)','《月光奏鸣曲》第一乐章','beethoven',2,'Its real name is Piano Sonata No. 14. A critic later said it reminded him of moonlight on a lake.','正式名称是第 14 号钢琴奏鸣曲。“月光”是后来一位乐评人起的。'],
  k545:['Sonata in C, K. 545','C 大调奏鸣曲 K.545','mozart',2,'Mozart called it a little sonata for beginners.','莫扎特说这是一首给初学者的小奏鸣曲。'],
  prelc:['Prelude in C (Well-Tempered Clavier)','C 大调前奏曲（《平均律》）','bach',2,'The first piece of Book 1 of the Well-Tempered Clavier.','《平均律钢琴曲集》第一册的第一首。'],
  inv1:['Invention No. 1 in C','C 大调第 1 首二部创意曲','bach',2,'Bach wrote the inventions to teach playing two lines at once.','巴赫写创意曲是为了练习同时弹两条旋律。'],
  musette:['Musette in D','D 大调风笛舞曲','anon',2,'From the Anna Magdalena Bach notebook; nobody knows for sure who wrote it.','出自安娜·玛格达莱娜·巴赫曲集，作者不详。'],
  noct:['Nocturne in E♭, Op. 9 No. 2','降 E 大调夜曲 Op.9 No.2','chopin',2,'"Nocturne" means a night piece.','“夜曲”就是夜晚的乐曲。'],
  minute:['"Minute" Waltz','《小狗圆舞曲》（“一分钟圆舞曲”）','chopin',2,'"Minute" means small, not 60 seconds. It is also called the Little Dog Waltz.','“minute” 是“小”的意思，不是 60 秒；它也叫《小狗圆舞曲》。'],
  traum:['Träumerei (Dreaming)','《梦幻曲》','schumann',2,'From Scenes from Childhood, Op. 15.','出自《童年情景》Op.15。'],
  melodie:['Melody (Album for the Young)','《旋律》（《少年曲集》）','schumann',2,'The first piece of Album for the Young.','《少年曲集》的第一首。'],
  soldier:['Soldiers\u2019 March','《士兵进行曲》','schumann',2,'From Album for the Young.','出自《少年曲集》。'],
  clair:['Clair de lune','《月光》（德彪西）','debussy',2,'It means moonlight, from his Suite bergamasque.','意思是“月光”，出自《贝加马斯克组曲》。'],
  wooden:['March of the Wooden Soldiers','《木偶兵进行曲》','tchaikovsky',2,'From his Children\u2019s Album, Op. 39.','出自《儿童曲集》Op.39。'],
  ballade:['Ballade (Op. 100 No. 15)','《叙事曲》（Op.100 No.15）','burgmuller',2,'The tune is in the left hand.','旋律在左手。'],
  path2:['"Pathétique" Sonata (2nd movement)','《悲怆奏鸣曲》第二乐章','beethoven',3,'Piano Sonata No. 8, Op. 13.','第 8 号钢琴奏鸣曲 Op.13。'],
  fantimp:['Fantaisie-Impromptu','《幻想即兴曲》','chopin',3,'Chopin never published it; it came out after he died.','肖邦生前没有出版，去世后才发表。'],
  p7:['Prelude in A, Op. 28 No. 7','A 大调前奏曲 Op.28 No.7','chopin',3,'One of his 24 Preludes, one in every key.','他的 24 首前奏曲之一，每个调一首。'],
  rain:['"Raindrop" Prelude','《雨滴》前奏曲','chopin',3,'A repeated note sounds like rain dripping.','一个反复的音像雨滴在落。'],
  gymno:['Gymnopédie No. 1','《吉诺佩蒂第一号》','satie',3,'Slow and calm, written in 1888.','1888 年写的，缓慢又安静。'],
  maple:['Maple Leaf Rag','《枫叶拉格》','joplin',3,'It made Joplin famous as the King of Ragtime.','这首曲子让乔普林成为“拉格泰姆之王”。'],
  brahms:['Waltz in A♭, Op. 39 No. 15','降 A 大调圆舞曲 Op.39 No.15','brahms',3,'Often played on its own as "Brahms\u2019 Waltz".','常常单独演奏，被叫作“勃拉姆斯圆舞曲”。'],
  consol:['Consolation No. 3','《安慰曲》第 3 首','liszt',3,'A quiet piece by Liszt, who was famous for fireworks.','以炫技闻名的李斯特写的一首安静的曲子。'],
  p4:['Prelude in E minor, Op. 28 No. 4','e 小调前奏曲 Op.28 No.4','chopin',4,'It was played at Chopin\u2019s funeral.','它在肖邦的葬礼上演奏过。'],
  w692:['Waltz in B minor, Op. 69 No. 2','b 小调圆舞曲 Op.69 No.2','chopin',4,'Published after his death.','在他去世后出版。'],
  rach:['Prelude in C♯ minor','升 c 小调前奏曲','rachmaninoff',4,'He wrote it at 19, and audiences asked for it at every concert.','他 19 岁写的，听众每场音乐会都要他弹。']};
/* facts: [first level, question en, zh, correct [en, zh], three wrong [en, zh], explanation en, zh] */
const PF=[
  [1,'Which instrument did Chopin write almost all his music for?','肖邦几乎所有的作品都是为哪种乐器写的？',['piano','钢琴'],[['violin','小提琴'],['organ','管风琴'],['guitar','吉他']],'Nearly every Chopin piece includes the piano.','肖邦几乎每首作品都有钢琴。'],
  [1,'Which great composer kept writing music after he became deaf?','哪位大作曲家耳聋以后还继续作曲？',['Beethoven','贝多芬'],[['Mozart','莫扎特'],['Chopin','肖邦'],['Bach','巴赫']],'Beethoven wrote his 9th Symphony when he could no longer hear.','贝多芬写第九交响曲时已经听不见了。'],
  [1,'Which composer wrote little pieces when he was only 5 years old?','哪位作曲家 5 岁就开始写小曲子？',['Mozart','莫扎特'],[['Beethoven','贝多芬'],['Brahms','勃拉姆斯'],['Czerny','车尔尼']],'Mozart was a famous child prodigy.','莫扎特是有名的神童。'],
  [1,'How many keys does a modern piano have?','现代钢琴有多少个键？',['88','88'],[['76','76'],['100','100'],['66','66']],'52 white keys and 36 black keys.','52 个白键，36 个黑键。'],
  [1,'"Piano" is short for "pianoforte". What does it mean?','“piano”是“pianoforte”的简称，它是什么意思？',['soft-loud','弱-强'],[['big box','大盒子'],['many strings','很多弦'],['king of instruments','乐器之王']],'It can play soft (piano) and loud (forte).','它能弹弱（piano）也能弹强（forte）。'],
  [1,'Czerny is famous for writing many...','车尔尼以写了很多什么闻名？',['études (practice pieces)','练习曲'],[['operas','歌剧'],['symphonies','交响曲'],['songs','歌曲']],'Piano students all over the world play his études.','全世界学钢琴的孩子都弹他的练习曲。'],
  [1,'Where was Chopin born?','肖邦出生在哪里？',['Poland','波兰'],[['France','法国'],['Austria','奥地利'],['Russia','俄罗斯']],'He was born near Warsaw and later lived in Paris.','他出生在华沙附近，后来住在巴黎。'],
  [1,'Which composer had 20 children?','哪位作曲家有 20 个孩子？',['J. S. Bach','巴赫'],[['Mozart','莫扎特'],['Beethoven','贝多芬'],['Chopin','肖邦']],'Several of his sons became composers too.','他有几个儿子也成了作曲家。'],
  [1,'Which composer is called the King of Ragtime?','哪位作曲家被称为“拉格泰姆之王”？',['Scott Joplin','斯科特·乔普林'],[['Chopin','肖邦'],['Mozart','莫扎特'],['Grieg','格里格']],'He wrote The Entertainer and Maple Leaf Rag.','他写了《艺人》和《枫叶拉格》。'],
  [2,'Who was Czerny\u2019s famous teacher?','车尔尼有名的老师是谁？',['Beethoven','贝多芬'],[['Mozart','莫扎特'],['Bach','巴赫'],['Chopin','肖邦']],'Czerny started lessons with Beethoven at about age 10.','车尔尼大约 10 岁开始跟贝多芬学琴。'],
  [2,'Which famous pianist was Czerny\u2019s student as a boy?','哪位著名钢琴家小时候是车尔尼的学生？',['Liszt','李斯特'],[['Chopin','肖邦'],['Bach','巴赫'],['Mozart','莫扎特']],'Liszt studied with Czerny in Vienna.','李斯特在维也纳跟车尔尼学琴。'],
  [2,'Who invented the piano, around the year 1700?','大约 1700 年，是谁发明了钢琴？',['Bartolomeo Cristofori','克里斯托福里'],[['Mozart','莫扎特'],['Steinway','斯坦威'],['Bach','巴赫']],'Cristofori was an instrument maker in Florence, Italy.','克里斯托福里是意大利佛罗伦萨的乐器制造师。'],
  [2,'Which country was Liszt from?','李斯特是哪国人？',['Hungary','匈牙利'],[['Poland','波兰'],['Italy','意大利'],['Norway','挪威']],'He wrote 19 Hungarian Rhapsodies.','他写了 19 首匈牙利狂想曲。'],
  [2,'Liszt\u2019s "La Campanella" means...','李斯特的《钟》（La Campanella）是什么意思？',['the little bell','小钟'],[['the big river','大河'],['the little bird','小鸟'],['the dance','舞曲']],'High notes ring like a bell all through the piece.','整首曲子里高音像钟声一样响个不停。'],
  [2,'Liszt\u2019s "La Campanella" is based on a tune by which violinist?','李斯特的《钟》是根据哪位小提琴家的旋律改编的？',['Paganini','帕格尼尼'],[['Vivaldi','维瓦尔第'],['Mozart','莫扎特'],['Czerny','车尔尼']],'It comes from Paganini\u2019s 2nd Violin Concerto.','旋律来自帕格尼尼的第二小提琴协奏曲。'],
  [2,'Liszt\u2019s "Liebestraum" means...','李斯特的《爱之梦》（Liebestraum）是什么意思？',['dream of love','爱之梦'],[['little bell','小钟'],['night song','夜曲'],['spring dance','春之舞']],'Liebestraum No. 3 is the famous one.','最有名的是第 3 首。'],
  [2,'How many Preludes did Chopin write in his Op. 28?','肖邦的 Op.28 一共有多少首前奏曲？',['24','24'],[['12','12'],['10','10'],['32','32']],'One in every major and minor key.','每个大调和小调各一首。'],
  [2,'What does "nocturne" mean?','“夜曲”（nocturne）是什么意思？',['a night piece','夜晚的乐曲'],[['a fast dance','快速的舞曲'],['a church song','教堂歌曲'],['a march','进行曲']],'Chopin wrote 21 nocturnes.','肖邦写了 21 首夜曲。'],
  [2,'Which city did Chopin live in for most of his adult life?','肖邦成年后大部分时间住在哪座城市？',['Paris','巴黎'],[['Vienna','维也纳'],['London','伦敦'],['Rome','罗马']],'He moved to Paris at 21.','他 21 岁搬到巴黎。'],
  [2,'Which city did Beethoven, Czerny and Mozart all live in?','贝多芬、车尔尼和莫扎特都住过哪座城市？',['Vienna','维也纳'],[['Paris','巴黎'],['Berlin','柏林'],['Warsaw','华沙']],'Vienna was the music capital of Europe.','维也纳当时是欧洲的音乐之都。'],
  [2,'Who wrote the famous tune of "Minuet in G" that many students learn as "Bach\u2019s Minuet"?','很多学生以为是“巴赫小步舞曲”的《G 大调小步舞曲》，其实是谁写的？',['Christian Petzold','佩措尔德'],[['J. S. Bach','巴赫'],['Mozart','莫扎特'],['Handel','亨德尔']],'It was in Bach\u2019s family notebook, so people thought Bach wrote it.','它收在巴赫家的曲集里，所以大家以为是巴赫写的。'],
  [2,'Mozart wrote 12 variations on which tune?','莫扎特为哪首曲调写了 12 段变奏？',['"Twinkle, Twinkle" (Ah vous dirai-je, maman)','《小星星》（妈妈请听我说）'],[['Happy Birthday','《生日快乐》'],['Ode to Joy','《欢乐颂》'],['Jingle Bells','《铃儿响叮当》']],'It was a French folk song.','这本来是一首法国民歌。'],
  [2,'How many piano sonatas did Beethoven write?','贝多芬写了多少首钢琴奏鸣曲？',['32','32'],[['9','9'],['24','24'],['48','48']],'Pianists call them the New Testament of piano music.','钢琴家把它们称为钢琴音乐的“新约圣经”。'],
  [3,'Leschetizky studied piano with which teacher?','莱谢蒂茨基跟哪位老师学钢琴？',['Czerny','车尔尼'],[['Chopin','肖邦'],['Bach','巴赫'],['Grieg','格里格']],'So the line goes Beethoven → Czerny → Leschetizky.','所以师承是：贝多芬 → 车尔尼 → 莱谢蒂茨基。'],
  [3,'Leschetizky was most famous as a...','莱谢蒂茨基最出名的身份是……',['piano teacher','钢琴教师'],[['violinist','小提琴家'],['opera singer','歌剧演员'],['piano builder','钢琴制造师']],'He taught many great pianists in Vienna.','他在维也纳培养了许多伟大的钢琴家。'],
  [3,'Which Leschetizky student later became Prime Minister of Poland?','莱谢蒂茨基的哪位学生后来当了波兰总理？',['Paderewski','帕岱莱夫斯基'],[['Chopin','肖邦'],['Liszt','李斯特'],['Rachmaninoff','拉赫玛尼诺夫']],'Ignacy Jan Paderewski became Prime Minister in 1919.','帕岱莱夫斯基在 1919 年成为波兰总理。'],
  [3,'Which composer gave Beethoven lessons in Vienna?','哪位作曲家在维也纳给贝多芬上过课？',['Haydn','海顿'],[['Bach','巴赫'],['Chopin','肖邦'],['Czerny','车尔尼']],'Beethoven took lessons from Haydn in 1792.','贝多芬 1792 年跟海顿学习。'],
  [3,'Which composer is often called the father of the piano(forte), and wrote sonatinas students still play?','哪位作曲家常被称为“钢琴之父”，写的小奏鸣曲至今还有学生在弹？',['Clementi','克莱门蒂'],[['Czerny','车尔尼'],['Haydn','海顿'],['Grieg','格里格']],'He was a pianist, teacher, and also built pianos.','他是钢琴家、老师，还制造钢琴。'],
  [3,'Robert Schumann\u2019s wife Clara was a famous...','舒曼的妻子克拉拉是一位著名的……',['pianist','钢琴家'],[['painter','画家'],['singer','歌唱家'],['poet','诗人']],'Clara Schumann was one of the greatest pianists of her time.','克拉拉·舒曼是她那个时代最伟大的钢琴家之一。'],
  [3,'Who is said to have given the first solo piano recital?','据说谁开了第一场钢琴独奏会？',['Liszt','李斯特'],[['Mozart','莫扎特'],['Bach','巴赫'],['Czerny','车尔尼']],'Before Liszt, concerts usually had several performers.','在李斯特之前，音乐会通常有好几位演奏者。'],
  [3,'Chopin\u2019s heart is kept in a church in which city?','肖邦的心脏保存在哪座城市的教堂里？',['Warsaw','华沙'],[['Paris','巴黎'],['Vienna','维也纳'],['Kraków','克拉科夫']],'He asked for his heart to go back to Poland.','他希望自己的心回到波兰。'],
  [3,'In "K. 545", what does K stand for?','“K.545”里的 K 代表什么？',['Köchel, who listed Mozart\u2019s works','克歇尔，他整理了莫扎特的作品目录'],[['key','调'],['keyboard','键盘'],['king','国王']],'Ludwig von Köchel numbered Mozart\u2019s works in order.','克歇尔把莫扎特的作品按顺序编了号。'],
  [3,'In "BWV 846", what does BWV mean?','“BWV 846”里的 BWV 是什么意思？',['the catalogue of Bach\u2019s works','巴赫作品目录'],[['best works volume','最佳作品卷'],['Beethoven work','贝多芬作品'],['book with variations','变奏曲集']],'BWV = Bach-Werke-Verzeichnis.','BWV 是德文“巴赫作品目录”的缩写。'],
  [3,'What does "Op." (opus) mean?','“Op.”（opus）是什么意思？',['work number','作品编号'],[['open the lid','打开琴盖'],['octave piano','八度钢琴'],['opera','歌剧']],'Opus is Latin for "work".','opus 是拉丁文“作品”的意思。'],
  [3,'The Well-Tempered Clavier has a prelude and fugue in how many keys?','《平均律钢琴曲集》每册有多少个调的前奏曲与赋格？',['24','24'],[['12','12'],['7','7'],['48','48']],'All 12 major and 12 minor keys, in each of two books.','12 个大调和 12 个小调，一共两册。'],
  [3,'Which Czerny book is called "The School of Velocity"?','车尔尼哪本练习曲叫《快速练习曲》？',['Op. 299','Op.299'],[['Op. 599','Op.599'],['Op. 740','Op.740'],['Op. 28','Op.28']],'Op. 599 is for beginners; Op. 740 is "The Art of Finger Dexterity".','Op.599 是初级教程；Op.740 是《手指灵巧练习曲》。'],
  [3,'Which composer wrote a piece for each month of the year, called "The Seasons"?','哪位作曲家为一年的每个月各写了一首钢琴曲，叫《四季》？',['Tchaikovsky','柴可夫斯基'],[['Vivaldi','维瓦尔第'],['Chopin','肖邦'],['Liszt','李斯特']],'12 piano pieces, Op. 37. (Vivaldi\u2019s Four Seasons is for violin and orchestra.)','12 首钢琴曲，Op.37。（维瓦尔第的《四季》是小提琴协奏曲。）'],
  [3,'Which composer was known for very big hands that could reach a 13th?','哪位作曲家以手特别大闻名，能跨十三度？',['Rachmaninoff','拉赫玛尼诺夫'],[['Mozart','莫扎特'],['Chopin','肖邦'],['Czerny','车尔尼']],'A 13th is from C to the A above the next octave.','十三度就是从 C 到再上一个八度的 A。'],
  [4,'What is the right pedal on a piano called?','钢琴最右边的踏板叫什么？',['damper (sustain) pedal','延音踏板'],[['soft pedal (una corda)','弱音踏板'],['sostenuto pedal','选择性延音踏板'],['practice pedal','练习踏板']],'It lifts all the dampers so the strings keep ringing.','它抬起所有制音器，让琴弦继续振动。'],
  [4,'What does the left pedal ("una corda") do?','左边的踏板（una corda）有什么作用？',['makes the sound softer','让声音变弱'],[['makes notes ring on','让声音延长'],['raises the pitch','升高音调'],['locks the keys','锁住琴键']],'"Una corda" means one string: the hammers hit fewer strings.','“una corda”意思是“一根弦”：琴槌敲到的弦变少了。'],
  [4,'Which Chopin pieces are named after a Polish dance in 3/4 time?','肖邦的哪类作品是以一种 3/4 拍的波兰舞蹈命名的？',['mazurkas','玛祖卡'],[['nocturnes','夜曲'],['ballades','叙事曲'],['études','练习曲']],'He wrote about 60 mazurkas, and polonaises too.','他写了大约 60 首玛祖卡，还有波兰舞曲。'],
  [4,'Who gave the "Moonlight" Sonata its nickname?','谁给《月光奏鸣曲》起了这个外号？',['a music critic, after Beethoven died','贝多芬去世后的一位乐评人'],[['Beethoven himself','贝多芬自己'],['Mozart','莫扎特'],['his student Czerny','他的学生车尔尼']],'Ludwig Rellstab said it made him think of moonlight on Lake Lucerne.','路德维希·雷尔斯塔布说它让他想起琉森湖上的月光。'],
  [4,'"Lisztomania" in the 1840s meant...','19 世纪 40 年代的“李斯特狂热”指的是……',['fans going wild at Liszt\u2019s concerts','歌迷在李斯特的音乐会上疯狂'],[['a disease of the hands','一种手部疾病'],['a new kind of piano','一种新钢琴'],['a piano contest','一场钢琴比赛']],'Fans fought over his gloves and broken strings.','歌迷甚至抢他的手套和断掉的琴弦。'],
  [4,'Who is the "Elise" in Für Elise thought to be?','《致爱丽丝》里的“爱丽丝”被认为是谁？',['nobody knows for sure','没有人知道确切答案'],[['Beethoven\u2019s daughter','贝多芬的女儿'],['Beethoven\u2019s mother','贝多芬的母亲'],['a queen','一位王后']],'The handwriting was hard to read; it may have been "Therese".','手稿字迹难认，也许原来写的是“特蕾莎”。'],
  [4,'Which Bach prelude did Gounod later use for his "Ave Maria"?','古诺后来用巴赫的哪首前奏曲写了《圣母颂》？',['Prelude in C, BWV 846','C 大调前奏曲 BWV 846'],[['Invention No. 1','第 1 首创意曲'],['Minuet in G','G 大调小步舞曲'],['Toccata in D minor','d 小调托卡塔']],'Gounod put a melody on top of Bach\u2019s chords.','古诺在巴赫的和弦上面加了一段旋律。'],
  [4,'Which piano piece did Rachmaninoff write when he was 19?','拉赫玛尼诺夫 19 岁时写了哪首钢琴曲？',['Prelude in C♯ minor','升 c 小调前奏曲'],[['Clair de lune','《月光》'],['La Campanella','《钟》'],['Für Elise','《致爱丽丝》']],'It became so popular he got tired of playing it.','它太受欢迎了，他都弹烦了。'],
  [4,'Who wrote the "Transcendental Études"?','《超技练习曲》是谁写的？',['Liszt','李斯特'],[['Czerny','车尔尼'],['Chopin','肖邦'],['Burgmüller','布格缪勒']],'12 very hard studies. Liszt dedicated them to his teacher Czerny.','12 首非常难的练习曲。李斯特把它们题献给了老师车尔尼。'],
  [5,'Chopin\u2019s teacher in Warsaw was...','肖邦在华沙的老师是……',['Józef Elsner','埃尔斯纳'],[['Czerny','车尔尼'],['Liszt','李斯特'],['Leschetizky','莱谢蒂茨基']],'Elsner wrote that Chopin was a "musical genius".','埃尔斯纳评价肖邦是“音乐天才”。'],
  [5,'Which great pianist was NOT a Leschetizky student?','下面哪位伟大的钢琴家不是莱谢蒂茨基的学生？',['Liszt','李斯特'],[['Paderewski','帕岱莱夫斯基'],['Artur Schnabel','施纳贝尔'],['Benno Moiseiwitsch','莫伊谢维奇']],'Liszt was older; he and Leschetizky were both Czerny pupils.','李斯特年纪更大，他和莱谢蒂茨基都是车尔尼的学生。'],
  [5,'Chopin and Liszt were...','肖邦和李斯特是……',['friends in Paris','在巴黎的朋友'],[['teacher and student','师生'],['brothers','兄弟'],['never in the same city','从没在同一座城市']],'Liszt even wrote a book about Chopin.','李斯特还写过一本关于肖邦的书。'],
  [5,'Bach\u2019s Inventions were written as lessons for...','巴赫的创意曲本来是给谁的课程？',['his son Wilhelm Friedemann','他的儿子威廉·弗里德曼'],[['the king','国王'],['Mozart','莫扎特'],['his church choir','他的教堂合唱团']],'They were in a notebook he made for his eldest son.','它们写在他给长子做的曲集里。'],
  [5,'In which order did these composers live? (earliest first)','这些作曲家生活的先后顺序是？（最早的在前）',['Bach, Mozart, Chopin, Debussy','巴赫、莫扎特、肖邦、德彪西'],[['Mozart, Bach, Debussy, Chopin','莫扎特、巴赫、德彪西、肖邦'],['Bach, Chopin, Mozart, Debussy','巴赫、肖邦、莫扎特、德彪西'],['Chopin, Bach, Mozart, Debussy','肖邦、巴赫、莫扎特、德彪西']],'Baroque, Classical, Romantic, then the 20th century.','巴洛克、古典、浪漫，然后是 20 世纪。']];
/* clip length in seconds of /piano/<id>.mp3: both hands, sampled grand piano (tools/piano_render.py) */
const PIANO_CLIP={"elise":8.4,"moon":11.9,"path2":11.4,"turca":7.8,"k545":7.4,"prelc":8.4,"inv1":7.8,"noct":7.5,"minute":6.6,"fantimp":7.0,"p4":10.1,"p7":6.2,"rain":7.7,"w692":7.2,"clem":6.2,"traum":11.4,"rider":6.3,"melodie":8.4,"soldier":6.6,"clair":10.8,"gymno":13.2,"enter":7.8,"maple":8.2,"hall":7.5,"rach":8.4,"wooden":6.6,"candeur":6.6,"arab":7.2,"ballade":6.7,"brahms":7.8,"consol":10.3,"minuet":7.2,"musette":7.2};
/* fallback when a clip cannot load (offline): the melody alone, through the same synth as ear training */
function melSched(c,dest,notes,beat,t0){let t=t0;for(const [m,d] of notes){const dur=d*beat;pluckOn(c,dest,m,t,Math.min(1.5,Math.max(.3,dur*1.4)),.26);t+=dur}return t}
const melLen=(notes,beat)=>notes.reduce((t,n)=>t+n[1]*beat,0);
async function renderMel(notes,beat){const key=JSON.stringify(['mel',notes.length,notes[0],beat,notes[notes.length-1]]);if(WAVC.has(key))return WAVC.get(key);
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,sr=22050,dur=melLen(notes,beat)+1.8;
  const c=new OAC(1,Math.ceil(sr*dur),sr);melSched(c,c.destination,notes,beat,.05);const buf=await c.startRendering();
  const url=URL.createObjectURL(wavBlob(buf));if(WAVC.size>30){const k=WAVC.keys().next().value;URL.revokeObjectURL(WAVC.get(k));WAVC.delete(k)}WAVC.set(key,url);return url}
function playMel(id){const el=AU.el,sec=PIANO_CLIP[id];
  if(el&&sec){let done=false;const fb=()=>{if(done)return;done=true;synthMel(id)};
    try{el.pause();el.addEventListener('error',fb,{once:true});el.addEventListener('playing',()=>{done=true;el.removeEventListener('error',fb)},{once:true});
      el.src='/piano/'+id+'.mp3';el.currentTime=0;const p=el.play();if(p&&p.catch)p.catch(fb)}catch(e){fb()}
    return sec*1000+300}
  return synthMel(id)}
function synthMel(id){const [beat,notes]=PIANO_MEL[id],len=(melLen(notes,beat)+.5)*1000;
  const live=()=>{const c=AU.ctx;if(!c)return;try{if(c.state!=='running')c.resume()}catch(e){}melSched(c,AU.dest||c.destination,notes,beat,c.currentTime+.08)};
  if(AU.el&&(window.OfflineAudioContext||window.webkitOfflineAudioContext)){renderMel(notes,beat).then(url=>{try{AU.el.pause();AU.el.src=url;AU.el.currentTime=0;const p=AU.el.play();if(p&&p.catch)p.catch(live)}catch(e){live()}}).catch(live);return len+300}
  live();return len}
/* question makers */
const pcName=k=>[PC[k][0],PC[k][1]];
const pTitle=id=>[PP[id][0],PP[id][1]];
const piecesUpTo=lv=>Object.keys(PP).filter(id=>PP[id][3]<=lv&&PIANO_MEL[id]);
function pListen(prompt,id,correct,wrong,steps){const o=rq(prompt,correct,wrong,steps);o.audio=()=>playMel(id);o.listen=true;o.pid=id;return o}
function pqPiece(lv){const pool=piecesUpTo(lv),id=P(pool),others=pickN(pool,3,x=>x===id||PP[x][1]===PP[id][1]);
  return pListen(['Listen. Which piece is this?','听一听：这是哪首曲子？'],id,pTitle(id),others.map(pTitle),[[`It is ${PP[id][0]} by ${PC[PP[id][2]]?PC[PP[id][2]][0]:'an unknown composer'}. ${PP[id][4]}`,`这是${PC[PP[id][2]]?PC[PP[id][2]][1]+'的':''}${PP[id][1]}。${PP[id][5]}`]])}
function pqWho(lv){const pool=piecesUpTo(lv).filter(id=>PC[PP[id][2]]&&(PP[id][2]!=='petzold'||lv>=3)),id=P(pool),c=PP[id][2];
  const near=Object.keys(PC).filter(k=>k!==c&&k!=='leschetizky'&&k!=='petzold'),wrong=pickN(near,3);
  return pListen(['Listen. Who wrote this piece?','听一听：这首曲子是谁写的？'],id,pcName(c),wrong.map(pcName),[[`${PP[id][0]}, by ${PC[c][0]}. ${PP[id][4]}`,`${PP[id][1]}，作曲：${PC[c][1]}。${PP[id][5]}`]])}
function pqEra(){const ks=Object.keys(PC).filter(k=>PC[k][2]),k=P(ks),e=PC[k][2];
  return rq([`${PC[k][0]} belongs to which music period?`,`${PC[k][1]}属于哪个音乐时期？`],PERA[e],Object.keys(PERA).filter(x=>x!==e).map(x=>PERA[x]),[[`${PC[k][0]} (${PC[k][4]}): ${PERA[e][0]} period.`,`${PC[k][1]}（${PC[k][4].replace('about ','约 ')}）：${PERA[e][1]}。`]])}
function pqCountry(){const k=P(Object.keys(PC).filter(x=>x!=='petzold')),c=PC[k][3],all=[...new Map(Object.values(PC).map(v=>[v[3][0],v[3]])).values()].filter(x=>x[0]!==c[0]);
  return rq([`Which country was ${PC[k][0]} from?`,`${PC[k][1]}是哪国人？`],c,pickN(all,3),[[`${PC[k][0]} was from ${c[0]}.`,`${PC[k][1]}来自${c[1]}。`]])}
function pqListenEra(lv){const pool=piecesUpTo(lv).filter(id=>PC[PP[id][2]]&&PC[PP[id][2]][2]),id=P(pool),e=PC[PP[id][2]][2];
  return pListen(['Listen. Which period does this music come from?','听一听：这段音乐来自哪个时期？'],id,PERA[e],Object.keys(PERA).filter(x=>x!==e).map(x=>PERA[x]),[[`${PP[id][0]} by ${PC[PP[id][2]][0]}: ${PERA[e][0]} period.`,`${PC[PP[id][2]][1]}的${PP[id][1]}：${PERA[e][1]}。`]])}
function pqFact(lv){const pool=PF.filter(f=>f[0]<=lv),f=P(lv>=3?pool.filter(x=>x[0]>=lv-1).concat(pool):pool);
  return rq([f[1],f[2]],f[3],f[4],[[f[5],f[6]]])}
function genPiano(lv){const r=Math.random();
  if(lv<=1)return r<.5?pqPiece(lv):r<.75?pqWho(lv):pqFact(lv);
  if(lv===2)return r<.35?pqPiece(lv):r<.6?pqWho(lv):r<.7?pqCountry():pqFact(lv);
  return r<.25?pqPiece(lv):r<.45?pqWho(lv):r<.55?pqEra():r<.62?pqListenEra(lv):r<.68?pqCountry():pqFact(lv)}
