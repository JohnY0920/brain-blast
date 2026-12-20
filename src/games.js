/* Video game trivia for the hidden Game Realm (docs/events.md). Loaded after anime_more.js.
   Game questions that used to sit in the anime bank are moved here, then new ones are added.
   Rows: [en prompt, en answer, en wrong x3, en note, zh prompt, zh answer, zh wrong x3, zh note]; Chinese twins share ANIME_ZH. */
const GAMES=[];
const GAME_RX=/^(Super Mario|Mario Kart|Minecraft|Sonic|Kirby)/;
for(let i=ANIME.length-1;i>=0;i--)if(GAME_RX.test(ANIME[i][0]))GAMES.unshift(ANIME.splice(i,1)[0]);
function gameAdd(rows){for(const r of rows){GAMES.push(r.slice(0,6));ANIME_ZH[r[0]]=r.slice(6)}}
gameAdd([
/* Zelda */
["The Legend of Zelda: what is the name of the hero in green?","Link","Zelda","Ganon","Navi","Many people think Zelda is the hero, but it's Link.","塞尔达传说：那个穿绿衣服的英雄叫什么？","林克","塞尔达","加农","娜薇","很多人以为塞尔达是英雄，其实是林克。"],
["The Legend of Zelda: what is Princess Zelda's kingdom called?","Hyrule","Mushroom Kingdom","Hogwarts","Kanto","Link protects it again and again.","塞尔达传说：塞尔达公主的王国叫什么？","海拉鲁","蘑菇王国","霍格沃茨","关都","林克一次又一次地保护它。"],
["The Legend of Zelda: what is the name of the sword that seals the darkness?","Master Sword","Zangetsu","Excalibur","Keyblade","Only the hero can pull it from its pedestal.","塞尔达传说：那把能封印黑暗的剑叫什么？","大师之剑","斩月","石中剑","钥匙剑","只有勇者才能把它从台座上拔出来。"],
["The Legend of Zelda: what is the name of the main villain?","Ganon (Ganondorf)","Bowser","Dr. Eggman","King Dedede","He wants the Triforce.","塞尔达传说：大反派叫什么？","加农（加农多夫）","库巴","蛋头博士","帝帝帝大王","他想要得到三角力量。"],
["The Legend of Zelda: the golden triangles of power are called the...","Triforce","Power Stars","Chaos Emeralds","Infinity Stones","Power, Wisdom and Courage.","塞尔达传说：三块金色的力量三角叫什么？","三角力量","能量之星","混沌翡翠","无限宝石","分别代表力量、智慧和勇气。"],
["Zelda: Breath of the Wild: what do the Koroks give you when you find them?","Korok seeds","rupees only","hearts","bombs","There are 900 of them hidden!","塞尔达传说 旷野之息：找到克洛格时会得到什么？","克洛格种子","只有卢比","心","炸弹","一共藏了 900 个！"],
["The Legend of Zelda: what is the money called in Zelda games?","rupees","coins","rings","gil","They look like coloured gems.","塞尔达传说：游戏里的钱叫什么？","卢比","金币","金环","基尔","它们像彩色的宝石。"],
["Zelda: Breath of the Wild: what does Link use to glide through the air?","a paraglider","a broom","a cape","a balloon","The old man on the Great Plateau gives it to him.","塞尔达传说 旷野之息：林克用什么在空中滑翔？","滑翔伞","扫帚","斗篷","气球","是初始台地上的老人给他的。"],
/* Animal Crossing */
["Animal Crossing: who is the raccoon who sells you a house?","Tom Nook","Isabelle","K.K. Slider","Blathers","You pay off your loan in Bells.","动物森友会：卖房子给你的浣熊是谁？","狸克（Tom Nook）","西施惠","K.K.","傅达","你要用铃钱还房贷。"],
["Animal Crossing: what is the money called?","Bells","Rupees","Coins","Gems","You can find them by shaking trees.","动物森友会：游戏里的钱叫什么？","铃钱","卢比","金币","宝石","摇树也能摇出来。"],
["Animal Crossing: which yellow dog helps run the island and town hall?","Isabelle","Digby","K.K. Slider","Tom Nook","She is always cheerful.","动物森友会：帮忙管理小岛和服务处的黄色小狗是谁？","西施惠","西施庆","K.K.","狸克","她总是开开心心的。"],
["Animal Crossing: which owl runs the museum?","Blathers","Celeste","Isabelle","Mabel","He is scared of bugs.","动物森友会：哪只猫头鹰管理博物馆？","傅达","傅珂","西施惠","麻儿","他其实很怕虫子。"],
["Animal Crossing: K.K. Slider is a dog who...","plays guitar and sings","sells turnips","catches fish","runs the shop","He plays on Saturday nights.","动物森友会：K.K. 是一只会……的狗","弹吉他唱歌","卖大头菜","钓鱼","开店","他在星期六晚上演出。"],
["Animal Crossing: Daisy Mae sells which vegetable on Sunday mornings?","turnips","carrots","pumpkins","potatoes","Sell them to Nook's Cranny when the price is high.","动物森友会：曹卖每个星期天早上卖什么菜？","大头菜","胡萝卜","南瓜","土豆","价格高时卖给狸端商店。"],
/* Splatoon */
["Splatoon: players can turn into which sea creature?","a squid","a shark","a crab","a whale","Inklings swim through their own ink.","斯普拉遁：玩家能变成哪种海洋生物？","鱿鱼","鲨鱼","螃蟹","鲸鱼","鱿鱼族能在自己的墨水里游泳。"],
["Splatoon: in Turf War, the winning team...","covers the most ground with ink","scores the most goals","finds the most coins","climbs highest","It lasts three minutes.","斯普拉遁：在占地对战中，哪队赢？","用墨水涂满最多地面的那队","进球最多的那队","找到最多金币的那队","爬得最高的那队","一局三分钟。"],
["Splatoon 2: the octopus kids are called...","Octolings","Inklings","Salmonids","Koopas","They were the enemies at first.","斯普拉遁 2：章鱼族的孩子叫什么？","章鱼族","鱿鱼族","鲑鱼","慢慢龟","他们一开始是敌人。"],
/* Kirby, Donkey Kong, Smash */
["Kirby: who is Kirby's greedy penguin rival?","King Dedede","Meta Knight","Bowser","Waddle Dee","He has a big hammer.","星之卡比：卡比那个贪吃的企鹅对手是谁？","帝帝帝大王","魅塔骑士","库巴","瓦豆鲁迪","他有一把大锤子。"],
["Kirby: which masked swordsman is Kirby's rival and friend?","Meta Knight","King Dedede","Link","Shadow","He has bat-like wings.","星之卡比：哪位戴面具的剑士是卡比的对手也是朋友？","魅塔骑士","帝帝帝大王","林克","夏特","他有像蝙蝠一样的翅膀。"],
["Kirby: where does Kirby live?","Dream Land on Planet Popstar","the Mushroom Kingdom","Hyrule","Green Hill Zone","His house is dome-shaped.","星之卡比：卡比住在哪里？","噗噗星上的梦之国","蘑菇王国","海拉鲁","绿丘地带","他的房子是圆顶的。"],
["Donkey Kong: what is Donkey Kong's favourite food?","bananas","apples","coconuts","mushrooms","King K. Rool keeps stealing his banana hoard.","大金刚：大金刚最爱吃什么？","香蕉","苹果","椰子","蘑菇","库鲁鲁王总是偷他的香蕉。"],
["Donkey Kong: what is the name of Donkey Kong's little buddy with a red cap?","Diddy Kong","Funky Kong","Cranky Kong","Dixie Kong","He has a jetpack.","大金刚：大金刚那个戴红帽子的小伙伴叫什么？","迪迪刚","放克刚","老刚","蒂克茜刚","他有喷气背包。"],
["Super Smash Bros.: what happens to a fighter knocked off the stage?","they lose a life","they win","they turn into a trophy forever","nothing","Higher damage % means you fly farther.","任天堂明星大乱斗：被打出场地的角色会怎样？","失去一条命","获胜","永远变成手办","什么都不会","伤害百分比越高，飞得越远。"],
["Super Smash Bros.: what glowing item lets a fighter use their Final Smash?","the Smash Ball","a Power Star","a Mushroom","a Poké Ball","Break it to get the power.","任天堂明星大乱斗：哪个发光道具能让角色使出终极必杀？","大乱斗球","能量之星","蘑菇","精灵球","打碎它就能获得力量。"],
/* Minecraft */
["Minecraft: what is the name of the default male player character?","Steve","Alex","Herobrine","Notch","Alex is the default female character.","我的世界：默认的男性玩家角色叫什么？","史蒂夫","艾利克斯","Him","Notch","艾利克斯是默认的女性角色。"],
["Minecraft: which ore do you need to make the strongest tools before Netherite?","diamond","gold","iron","coal","Diamonds are found deep underground.","我的世界：下界合金之前，做最强工具需要哪种矿？","钻石","金","铁","煤","钻石在很深的地下。"],
["Minecraft: what do you sleep in to skip the night?","a bed","a tent","a boat","a chest","It also sets your spawn point.","我的世界：睡在什么里可以跳过夜晚？","床","帐篷","船","箱子","它还能设置你的重生点。"],
["Minecraft: which tool do you need to mine stone?","a pickaxe","a shovel","a hoe","a sword","Wooden ones are the weakest.","我的世界：挖石头需要哪种工具？","镐","铲子","锄头","剑","木头做的最弱。"],
["Minecraft: which mob drops gunpowder?","Creeper","Zombie","Cow","Spider","Gunpowder makes TNT.","我的世界：哪种生物会掉落火药？","苦力怕","僵尸","牛","蜘蛛","火药可以做 TNT。"],
["Minecraft: which friendly mob gives you wool?","sheep","pig","chicken","villager","Use shears or break the wool.","我的世界：哪种友好生物能给你羊毛？","羊","猪","鸡","村民","用剪刀剪就能得到羊毛。"],
["Minecraft: villagers trade with players using...","emeralds","diamonds","gold coins","rupees","Each villager has a job.","我的世界：村民用什么和玩家交易？","绿宝石","钻石","金币","卢比","每个村民都有自己的职业。"],
["Minecraft: what block do you use to make a crafting table?","wooden planks","stone","sand","glass","Four planks make one table.","我的世界：做工作台要用什么方块？","木板","石头","沙子","玻璃","四块木板就能做一个工作台。"],
/* Sonic */
["Sonic: who is Sonic's evil scientist enemy?","Dr. Eggman (Robotnik)","Bowser","Ganon","King Dedede","He builds robots from animals.","刺猬索尼克：索尼克的邪恶科学家敌人是谁？","蛋头博士（罗伯特尼克）","库巴","加农","帝帝帝大王","他用动物来造机器人。"],
["Sonic: which red echidna guards the Master Emerald?","Knuckles","Tails","Shadow","Amy","He can glide and climb walls.","刺猬索尼克：哪只红色针鼹守护着大师翡翠？","纳克鲁斯","塔尔斯","夏特","艾咪","他会滑翔，还能爬墙。"],
["Sonic: collecting all seven of which gems turns Sonic into Super Sonic?","Chaos Emeralds","Dragon Balls","Power Stars","Infinity Stones","Super Sonic is golden.","刺猬索尼克：集齐哪七颗宝石能让索尼克变成超级索尼克？","混沌翡翠","龙珠","能量之星","无限宝石","超级索尼克是金色的。"],
["Sonic: what is the name of the first zone in the first Sonic game?","Green Hill Zone","Hyrule Field","World 1-1","Dream Land","It has loops and palm trees.","刺猬索尼克：第一代游戏的第一关叫什么？","绿丘地带","海拉鲁平原","世界 1-1","梦之国","那里有环形跑道和棕榈树。"],
/* Other games */
["Pac-Man: what does Pac-Man eat to chase the ghosts?","power pellets","mushrooms","stars","bananas","The ghosts turn blue and run away.","吃豆人：吃豆人吃了什么就能追赶幽灵？","大力丸","蘑菇","星星","香蕉","幽灵会变蓝逃跑。"],
["Pac-Man: how many ghosts chase Pac-Man?","4","3","5","6","Blinky, Pinky, Inky and Clyde.","吃豆人：有几个幽灵在追吃豆人？","4","3","5","6","Blinky、Pinky、Inky 和 Clyde。"],
["Tetris: the falling pieces made of four squares are called...","tetrominoes","dominoes","blocks of seven","pixels","Clear a line by filling it.","俄罗斯方块：由四个小方块组成的下落方块叫什么？","四格骨牌","多米诺","七格方块","像素","填满一整行就能消掉。"],
["Tetris: which piece is the long straight one, four squares in a row?","the I piece","the T piece","the S piece","the O piece","It can clear four lines at once.","俄罗斯方块：哪块是四个方块排成一条直线的长条？","I 形方块","T 形方块","S 形方块","O 形方块","它能一次消掉四行。"],
["Among Us: the player secretly sabotaging the crew is the...","Impostor","Crewmate","Captain","Ghost","Crewmates vote to find them.","太空狼人杀（Among Us）：偷偷搞破坏的玩家叫什么？","内鬼","船员","船长","幽灵","船员们投票找出他。"],
["Roblox: what is the money in Roblox called?","Robux","Bells","V-Bucks","Rupees","You can spend it in many games.","Roblox：Roblox 里的钱叫什么？","Robux","铃钱","V 币","卢比","可以在很多游戏里用。"],
["Fortnite: what is the money in Fortnite called?","V-Bucks","Robux","Bells","Coins","Used to buy skins and emotes.","堡垒之夜：游戏里的钱叫什么？","V 币","Robux","铃钱","金币","用来买皮肤和动作。"],
["Pokémon games: what do you use to save Pokémon you can't carry?","the PC boxes","a backpack","a Poké Ball tree","the Pokédex","You can carry six at a time.","宝可梦游戏：带不下的宝可梦存在哪里？","电脑箱子","背包","精灵球树","图鉴","一次只能带 6 只。"],
["Pokémon GO: you catch Pokémon in the real world using your...","phone","TV","bicycle","school bag","Walking hatches eggs too.","宝可梦 GO：你用什么在现实世界里抓宝可梦？","手机","电视","自行车","书包","走路还能孵蛋。"],
["Nintendo Switch: the two small controllers that slide off the sides are called...","Joy-Cons","GamePads","Wiimotes","DualShocks","One is red and one blue on many Switches.","任天堂 Switch：两侧可以拆下来的小手柄叫什么？","Joy-Con","GamePad","Wii 遥控器","DualShock","很多 Switch 一个是红色一个是蓝色。"],
["What does 'NPC' mean in games?","a non-player character","a new power cube","next player chance","no points counted","Shopkeepers are often NPCs.","游戏里的 NPC 是什么意思？","非玩家角色","新能量方块","下一个玩家的机会","不计分","商店老板常常是 NPC。"],
["What does a 'checkpoint' in a game do?","lets you restart from there","ends the game","takes away lives","doubles your score","Mario's checkpoint is a flag.","游戏里的“存档点（检查点）”有什么用？","可以从那里重新开始","结束游戏","扣掉生命","分数翻倍","马力欧的检查点是一面旗子。"],
["Which company made the PlayStation?","Sony","Nintendo","Microsoft","Sega","Microsoft makes the Xbox.","PlayStation 是哪家公司做的？","索尼","任天堂","微软","世嘉","Xbox 是微软做的。"],
["Which game company created Sonic?","Sega","Nintendo","Sony","Capcom","Sonic was Sega's answer to Mario.","哪家游戏公司创造了索尼克？","世嘉","任天堂","索尼","卡普空","索尼克是世嘉用来对抗马力欧的角色。"],
["Mario Kart: what do you collect on the track to go a little faster?","coins","stars only","rings","bananas","Up to 10 coins in most games.","马力欧赛车：在赛道上收集什么能跑得快一点？","金币","只有星星","金环","香蕉","大多数版本最多 10 枚金币。"],
["Super Mario Bros. Wonder: what flower changes the world in wild ways?","the Wonder Flower","the Fire Flower","the Ice Flower","the Super Star","Pipes can start walking!","超级马力欧兄弟 惊奇：哪种花会让世界发生奇妙的变化？","惊奇花","火焰花","冰之花","无敌星","水管甚至会走路！"]
]);
/* questions for the Game Realm: pick a game series first, like the anime picker */
function genGames(){const it=zhItem(ANIME_ZH,showPick(GAMES));return choiceQ({prompt:it[0],correct:{t:it[1]},wrong:[it[2],it[3],it[4]].map(t=>({t})),steps:[qz(`The answer is ${it[1]}.`,`答案是${it[1]}。`),...(it[5]?[it[5]]:[])],say:[L(it[0])],sayAns:[L(it[1])],long:true})}
