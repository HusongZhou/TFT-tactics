// Editorial notes follow the same Set 19.2 tiers and sources as guides.json.
// The first value summarizes the trait. The rest follow its existing breakpoints.
const traitNotes = {
  DA_MissFortune19_UniqueTrait: ['', '厄运小姐上场后开启伤害计分板。她的伤害按 3 倍计分，突破高分可获得战利品。'],
  DA_Arcanist19: ['全队获得法术加成，法师获得更多。', '全队获得 12%，法师获得 25%。', '全队获得 18%，法师获得 50%。', '全队获得 35%，法师获得 80%。'],
  DA_OceanSong19: ['放置乐器强化邻格友军。他们每 3 秒回复 2% 生命值，海之歌弈子还会获得攻速和法力值。',
    '1 件乐器。额外获得 25% 攻速，每 3 秒回复 5 法力值。', '2 件乐器。额外获得 45% 攻速，每 3 秒回复 9 法力值。', '每 10 秒吹来海风，为海之歌弈子回复 20% 生命值和 30 法力值。'],
  DA_Rell19_UniqueTrait: ['', '芮尔在 50% 生命值时骑乘坐骑，1.5 秒内回满生命值。骑乘后施法所需法力值减少 45，每第 3 次攻击造成直线魔法伤害，数值为双抗之和的 70% / 105% / 500%。'],
  DA_Bodyguard19: ['有护卫存活时，全队获得 15 护甲和魔抗，护卫获得更多。', '护卫获得 22 双抗。', '护卫获得 55 双抗。', '护卫获得 105 双抗。'],
  DA_Rakan19_UniqueTrait: ['', '1 星或 2 星的洛带来 2 个可放置的复制体，3 星及以上带来 9 个。复制体有他 50% 的生命值，造成 30% 的伤害，并复制他的成装、光明装备和纹章。'],
  DA_Choreographer19: ['开战时前两排获得护盾，其余友军获得伤害增幅。编舞师的加成翻倍。', '150 护盾或 6% 伤害增幅。', '225 护盾或 9% 伤害增幅。', '375 护盾或 13% 伤害增幅。', '550 护盾或 18% 伤害增幅。'],
  DA_Virtuosos19: ['古典乐弈子的技能使敌人沉醉。每累计 6 秒沉醉时间，古典乐弈子获得 1% 伤害增幅。',
    '初始伤害增幅 8%。沉醉的敌人造成的伤害降低 10%。', '初始伤害增幅 20%。沉醉的敌人阵亡时，为一名古典乐弈子回复 8% 生命值。', '初始伤害增幅 38%。沉醉的敌人阵亡时有 15% 概率加入你的备战席。'],
  DA_Collab19: ['每局的合奏成员会变化。成员造成或受到 8 次伤害后获得灵感。玩家对战中每触发 7 次灵感获得弈子。', '获得灵感的成员获得 12% 物理和法术加成。', '获得灵感的成员获得 22% 物理和法术加成。'],
  DA_Malzahar19_UniqueTrait: ['', '玛尔扎哈让商店出现 5 种神秘乐器。每种使全队获得 3% 法术加成，玛尔扎哈获得双倍。集齐 5 种并让他累计造成 60000 伤害，解锁纳什男爵。'],
  DA_Alistar19_UniqueTrait: ['', '开战时，如果你最强的阿利斯塔拥有超过 450 额外生命值，他获得 15% 伤害减免。'],
  DA_Nunu19_UniqueTrait: ['', '全队每秒回复 0.8% 最大生命值。施法 6 次后触发迪斯科狂热，全队获得 125% 攻速。'],
  DA_EDM19: ['', '贾克斯和蔚的技能获得强化。'],
  DA_Amumu19_UniqueTrait: ['', '开战时若没有相邻友军，阿木木按星级获得 25 / 40 / 55 护甲和魔抗。'],
  DA_Encore19: ['安可弈子施放带有弹体的技能时，额外发射一枚弹体。', '额外弹体拥有 25% 效能。', '额外弹体拥有 50% 效能。'],
  DA_Akali_TrueDamage19_UniqueTrait: ['', '真实伤害阿卡丽的被动随唱片切换。A 面赚取金币，B 面回复玩家生命值。'],
  DA_Frontman19: ['全队获得 100 生命值。主唱获得额外生命值，首次施法后加成提高。', '额外生命值从 15% 提升至 25%。', '额外生命值从 22% 提升至 40%。', '额外生命值从 35% 提升至 60%。'],
  DA_Zeri19_UniqueTrait: ['', '每场战斗中，你最强的泽丽首次对每个敌人造成伤害时，窃取其 8% 物理加成。'],
  DA_Heavenscale19: ['国风弈子的加成随玩家等级提高。', '每级获得 2% 物理和法术加成、2 护甲和魔抗。', '每级额外获得 2% 生命值。', '从 2 个卷轴中选择 1 个装备，其中一个可以让你升至 11 级。'],
  DA_Heartsteel19: ['每位登场成员为全队提供增益。瑟提提供 75 生命值，凯隐提供 7% 物理加成，伊泽瑞尔提供 10% 暴击率，奎桑提提供 8 双抗，拉露恩提供 7% 法术加成，永恩提供 5% 全能吸血，厄斐琉斯提供 6% 攻速。纹章提供 3% 伤害减免，娑娜提供 5% 治疗和护盾强度。',
    '激活上场成员的团队增益。', '选择 1 位成员强化其技能。', '再选择 1 位成员强化。', '心之钢成员额外获得团队增益的 140%。',
    '选择「棱彩巡演：心之钢」。激活 7 心之钢后，成员需造成 175000 物理伤害和 100000 魔法伤害，抵挡 150000 伤害并治疗 32000 生命值。完成后巡演车造成物理伤害并击飞敌人，成员属性提升。'],
  DA_Hitmaker19: ['音乐制作人获得 12% 物理加成。装备最多的成员获得更高加成。', '1 人获得 20% 物理加成。', '2 人各获得 45% 物理加成。'],
  DA_Teemo19_UniqueTrait: ['', '提莫登场时，高能流行弈子每造成或受到 2500 伤害，额外获得 1 点热力。'],
  DA_GlitterBomb19: ['每次玩家对战后，成员按星级提供 3 / 6 / 12 / 40 点热力，每次参与击杀再加 1 点。热力升级可获得战利品。', '100 生命值、10% 攻速。', '150 生命值、15% 攻速、1.5 倍热力。', '200 生命值、20% 攻速、2.5 倍热力。', '350 生命值、33% 攻速、3 倍热力。'],
  DA_Illbeats19: ['在混音器中分配分贝，其他友军获得一半加成。金币选项最高有 24% 概率在击杀时掉落金币，第 4 阶段每次 1 金币，第 6 阶段起每次 2 金币。', '可分配 10 分贝。', '可分配 16 分贝。', '可分配 18 分贝，混音效果提升 50%。'],
  DA_Seraphine19_IndieTrait: ['萨勒芬妮在战斗后吸引粉丝，为你提供一个随机弈子。将弈子升至三星可以强化她的技能。', '萨勒芬妮登场，战斗结束后获得弈子。', '成为明日新星，获得订阅奖励，额外向目标附近敌人发射音符。', '成为超级巨星，高音会命中所有敌人。'],
  DA_IonicSpark19: ['粉丝约每 4 秒为离子火花成员送出礼物。', '100 生命值。粉丝来信回复 2% 生命值并提供 7% 攻速。', '225 生命值。专属礼物提供 25% 物理或法术加成。', '400 生命值。每 2 次玩家对战额外获得金币和消耗品。',
    '选择「棱彩巡演：离子火花」。激活 7 离子火花期间，用至少 2 星的弈子收集 10 个签名，再上场 10 名成员。粉丝会越来越频繁地涌上舞台造成魔法伤害，成员获得额外生命值。'],
  DA_Janna19_UniqueTrait: ['', '开战时，最强的迦娜向前释放龙卷风，按星级击飞路径上的敌人 1.25 / 1.75 / 99 秒。'],
  DA_Jazz19: ['每激活一个非独特羁绊，全队就获得一份加成。', '1% 生命值和 1% 伤害增幅。', '1.5% 生命值和 1.5% 伤害增幅。', '爵士乐弈子额外获得 50% 的羁绊加成。'],
  DA_Juggernaut19: ['主宰的生命值越低，伤害减免越高。', '18% 至 25% 伤害减免。', '28% 至 35% 伤害减免。', '35% 至 48% 伤害减免。'],
  DA_KDA19: ['根据登场 K/DA 成员的总星级解锁歌曲。开战时和 8 秒后各触发一次。', 'POP/STARS：施法所需法力值降低 8%。', 'DRUM GO DUM：获得 12% 生命值的护盾，持续 8 秒。', 'VILLAIN：获得 45% 攻速，在 8 秒内衰减。', 'I’LL SHOW YOU：此前歌曲的效果提升 25%。', 'WATCH ME：所有敌人被晕眩 0.8 秒。', 'FIRESTARTER：在 8 秒内造成相当于敌人 8% 最大生命值的魔法伤害。', '选择「棱彩巡演：K/DA」并达到 21 星。GIRLS 会从低费成员开始，在战斗中将成员升至 4 星。'],
  DA_Manager19: ['聚光灯格内的弈子在开战时和之后每 5 秒获得加成。', '获得 6% 物理和法术加成。', '额外获得 8 法力值。', '每次触发时额外掉落 1 金币。'],
  DA_Nidalee19_UniqueTrait: ['', '生命值高于 75% 时，奈德丽施放「猛扑派对」并变成美洲狮，否则施放「生命之舞」。低于 50% 时恢复人形。'],
  DA_Gwen19_UniqueTrait: ['', '前 12 秒，你最强的格温会受到薄雾保护，免受攻击。雾内友军获得 10% 伤害减免。'],
  DA_MysticInstrument19: ['', '通过作曲家买齐 5 种乐器，并让玛尔扎哈累计造成 60000 伤害，即可解锁纳什男爵。收集的乐器不占上场位置。'],
  DA_BaronNashor19_UniqueTrait: ['', '纳什男爵占用 2 个人口且不可阻挡。首次施法时按星级窃取每个敌人 5% / 30% / 30% 的物理加成、法术加成、攻速和暴击率。'],
  DA_Pentakill19: ['成员获得物理和法术加成。最先降至 10% 生命值以下的若干敌人会被处决，并在原地生成友方食尸鬼。', '15% 加成，最多处决 2 人。', '35% 加成，最多处决 3 人。', '40% 加成，最多处决 4 人。首名敌人阵亡时改为召唤铁处女。', '选择「棱彩巡演：五杀乐队」。激活 7 五杀乐队时完成五杀，选出光明使者，由其完成 55 次击杀并升至 10 级。完成后定期造成物理伤害并治疗队友。'],
  DA_Prodigy19: ['全队获得 1 法力回复，天才获得更多。', '天才获得 2 法力回复。', '天才获得 3 法力回复。', '天才获得 5 法力回复。', '天才获得 6 法力回复，并按技能伤害的 10% 治疗生命值最低的友军。'],
  DA_Sona19_UniqueTrait: ['', '娑娜登场时选择一支乐队，获得其羁绊。她的额外物理加成和攻速会转化为法术加成。'],
  DA_RnB19: ['', '全队受到的技能伤害减少 6%。', '你最强的梅尔与芮尔建立连接。芮尔分担梅尔受到伤害的 70%，并按梅尔造成伤害的 25% 回复生命值。'],
  DA_DrMundo19_UniqueTrait: ['', '蒙多医生立即提供一份唱片合约，此后每 4 回合再提供一份。携带者获得 5% 伤害增幅，每次击杀使蒙多永久获得 25 生命值。将携带者放回备战席或出售即可收回合约。'],
  DA_Renegade19: ['非主流弈子获得精准、暴击率和暴击伤害。', '15% 暴击率、12% 暴击伤害。', '20% 暴击率、16% 暴击伤害。', '25% 暴击率、20% 暴击伤害。', '35% 暴击率、22% 暴击伤害和 10% 伤害减免。'],
  DA_Seraphine19_RisingStarTrait: ['', '将一名弈子升至三星，萨勒芬妮获得订阅奖励，向目标附近的敌人发射额外音符。'],
  DA_DemonVision19: ['摇滚恶魔弈子的星级越高，炼狱偶像越强。', '召唤炼狱偶像。', '炼狱偶像回复相当于摇滚恶魔弈子造成伤害的 10% 的生命值。', '施法时向敌人最密集处额外发射一次爆破。', '炼狱偶像存活时，每 3 秒发射两枚飞弹，重复造成摇滚恶魔弈子伤害的 18%，转化为魔法伤害。'],
  DA_Mosher19: ['舞者获得攻击速度和全能吸血。生命值越低，全能吸血越高，最多翻倍。', '20% 攻速、8% 基础全能吸血。', '35% 攻速、10% 基础全能吸血。', '55% 攻速、12% 基础全能吸血。'],
  DA_Seraphine19_SuperstarTrait: ['', '将 4 名弈子升至三星，萨勒芬妮的高音会对所有敌人造成魔法伤害。'],
  DA_Swiftstriker19: ['全队获得 10% 攻速。迅击鼓手每 2 秒叠加一次额外攻速，最多 5 层。', '每层 5% 攻速。', '每层 8% 攻速。', '每层 15% 攻速。', '每层 22% 攻速。'],
  DA_Garen19_UniqueTrait: ['', '盖伦降至 35% 生命值时获得持续 6 秒的护盾，数值等于本场战斗中他获得的治疗和护盾总量的一半。'],
  DA_TwistedFate19_UniqueTrait: ['', '崔斯特与最近的友军结为探戈舞伴。双方获得 15% 攻速，造成伤害时施加 1% 灼烧和 33% 重伤，持续 3 秒。'],
  DA_Trickshot19: ['花式射手的攻击和技能会弹射。每次弹射的伤害取决于上一次命中的伤害。', '弹射 1 次，伤害为上次的 22%。', '弹射 1 次，伤害为上次的 30%。', '弹射 2 次，每次伤害为上次的 30%。'],
  DA_TrueDamage19: ['A 面靠胜利、B 面靠失败积攒珠光贵气。每 4 回合可选择兑换奖励或继续积攒。', 'A 面额外造成 18% 真实伤害，每次击杀获得 2 点，获胜再得 15 点。B 面失败获得 22 点，每次连败额外获得 4 点，获胜损失存量的 10%。', 'A 面额外造成 30% 真实伤害，每次击杀获得 4 点，获胜再得 20 点。B 面战斗后获得 2 经验并回复 2 玩家生命值。', '选择「棱彩巡演：真实伤害」，激活 5 真实伤害并完成指定胜负顺序。成员额外造成 99% 真实伤害。A 面获得双倍珠光贵气并定期造成真实伤害，B 面使成员变大、获得额外生命值和治疗，击杀掉落金币，获胜不再损失珠光贵气。'],
};

// These are short Chinese labels for overseas guides, not official comp names.
const comps = {
  'classical-jhin': '古典乐烬',
  'juggernaut-vayne': '主宰薇恩',
  'hyperpop-ziggs': '高能流行吉格斯',
  'punch-line': '爆梗重拳瑟提',
  'bite-marks': '齿痕伊莉丝',
  'jazz-fusion': '爵士乐金克丝',
  rock: '摇滚恶魔薇恩',
  'kda-reroll': 'K/DA 妮蔻追三星',
  'academy-sona-max-cap': '合奏娑娜',
  'academy-samira-qiyana': '非主流奇亚娜',
  'academy-jazz-pentakill': '迅击鼓手凯尔',
  'academy-lucian-ez': '安可伊泽瑞尔',
  'academy-firestarter': 'K/DA 阿狸、阿卡丽与卡莎',
  'academy-gu-damage': '真实伤害阿卡丽与亚索',
  'academy-sad-sax': '阿木木与巴德',
  'academy-kaynarina': '舞者凯隐与卡特琳娜',
  'academy-jaxdd': '护卫电子舞曲贾克斯',
  'academy-jugg-karthus': '主宰卡尔萨斯',
  'academy-lifeguard-on-duty-renekton': '救生员值班中 · 雷克顿',
  'academy-axe-crescendo-olaf': '狂斧渐强音 · 奥拉夫',
  'academy-dancin-n-prancin-lillia': '我又蹦又唱 · 莉莉娅',
  'academy-hes-electric-kennen': '他是电 他是光 · 凯南',
  'academy-tibbers-i-cant-see-the-stage-annie': '举高点，提伯斯！我看不到舞台 · 安妮',
  'academy-draven-kaisa': '大触打击乐德莱文与卡莎',
  'academy-graves-juggs': '主宰非主流格雷福斯',
  'academy-ashe-reroll': '雷克顿、艾希与贾克斯',
  'academy-ad-juggs-vayne': '主宰花式射手薇恩',
  'academy-vlad-romance': '爵士乐泽丽与弗拉基米尔',
  'academy-ahri-yuumi': 'K/DA 阿狸与悠米',
  'academy-jazz-vayne': '爵士乐薇恩与史密奇',
  'academy-swiftstriker-graves': '迅击鼓手格雷福斯',
  'swiftstriker-zeri': '迅击鼓手泽丽',
  'gu-feng-xayah': '国风霞',
  'rock-aurora': '摇滚恶魔阿萝拉',
  'slayer-briar-reroll': '舞者贝蕾亚',
  'trickshot-draven-reroll': '花式射手德莱文',
  'beach-pop-taliyah': '海之歌塔莉垭',
  'bodyguard-jax-reroll': '护卫贾克斯',
  'heartsteel-ahri': '心之钢阿狸',
  'ionic-spark-gwen': '离子火花格温',
  'k-da-ahri': 'K/DA 阿狸',
  'pentakill-kayle': '五杀乐队凯尔',
  'prodigy-malzahar': '天才玛尔扎哈',
  'heartsteel-aphelios': '心之钢厄斐琉斯',
  'beach-pop-ashe-reroll': '海之歌艾希',
  'mobalytics-hype-train': '高能流行吉格斯与萨勒芬妮',
  'mobalytics-two-much-draven': '德莱文、阿木木与卡莎',
  'mobalytics-gu-feng-groove': '国风霞与孙悟空',
  'mobalytics-smeech-operator': '史密奇、凯尔与约里克',
  'mobalytics-backline-bangers': '洛克与阿萝拉',
  'mobalytics-k-da-world-tour': 'K/DA 阿狸与阿卡丽',
  'academy-chordekaiser': '五杀乐队莫德凯撒与奈德丽',
  'academy-xayah-flex': '爵士乐霞',
  'academy-sad-senna': '真实伤害赛娜',
  'true-damage-akali': '真实伤害阿卡丽',
  'juggernaut-annie': '主宰安妮',
  'rock-pyke': '摇滚恶魔派克',
};

const openings = {
  'classical-jhin': '前期先升星前排，让擅长物理输出的弈子替烬带装备过渡。',
  'juggernaut-vayne': '前排要能扛住第一轮技能。薇恩到场前，可以让远程物理弈子先用她的装备。',
  'hyperpop-ziggs': '前期高能流行来牌多、吉格斯有对子时，可以在低等级同时追主力和前排的三星。',
  'punch-line': '拿到「爆梗重拳」后让瑟提主攻。前期瑟提多时适合在 5 级慢搜。',
  'bite-marks': '需要「齿痕」。优先追三星伊莉丝，搭配能给她争取输出时间的前排。',
  'jazz-fusion': '8 级用金克丝和前排稳住血量，多开非独特羁绊提高爵士乐加成。',
  rock: '先用摇滚恶魔前排给派克和薇恩争取时间，升到 8 级再找约里克。',
  'kda-reroll': '前期让妮蔻和莉莉娅带装备过渡，慢搜低费 K/DA 成员追三星。',
};

const augmentNotes = {
  DA_AdvancedLoan: ['看经济选择', '提前拿钱可以抢等级或凑利息，但下一个强化符文会降一档。'],
  DA_TradeSector: ['适合追三星', '越早拿到，免费刷新的次数越多。适合需要多张低费主力的阵容。'],
  DA_PrismaticTicket: ['适合追三星', '频繁刷新商店时收益更高。以升级为主时，能触发的次数会少一些。'],
  DA_Jazz19_DigOnThis: ['爵士乐专属', '场上已有爵士乐成员时更容易用上。赠送的卢锡安和加里奥可以帮你开羁绊。'],
  DA_DemonVision19_RockAllNite: ['摇滚恶魔专属', '适合已确定玩摇滚恶魔的阵容。尽量保护炼狱偶像，让加成持续叠加。'],
  DA_BoxingLessons: ['适合多前排', '前排弈子越多，团队生命值加成越高。远程主力仍应站在安全的位置。'],
  DA_Sett19_HeroAugment: ['核心强化', '适合前期慢搜瑟提，搭配近战物理装备，再补心之钢成员。'],
  DA_Elise19_HeroAugment: ['核心强化', '前期伊莉丝来牌多、有法系装备时可选。优先追三星，并给她安排保护。'],
};

const plans = {
  'Fast 8': '速八', 'Fast 9': '速九', '4-Cost Fast 8': '速八找四费',
  'Low-cost reroll': '低费追三星', Reroll: '追三星',
  '1-Cost Reroll': '一费追三星', '2-Cost Reroll': '二费追三星', '3-Cost Reroll': '三费追三星',
  'Level 5 slow roll': '5 级慢搜', 'Level 6 slow roll': '6 级慢搜', 'Level 7 slow roll': '7 级慢搜',
};

// Search only. The cards always use the official display names.
const nicknames = {
  阿狸: '狐狸', 阿利斯塔: '牛头', 艾希: '寒冰', 伊泽瑞尔: 'EZ', 伊芙琳: '寡妇',
  贾克斯: '武器 武器大师', 格雷福斯: '男枪', 内瑟斯: '狗头', 孙悟空: '猴子', 厄运小姐: '女枪 MF',
  迦娜: '风女', 莫德凯撒: '铁男', 李青: '盲僧 瞎子', 凯尔: '天使', 雷克顿: '鳄鱼',
  卡尔萨斯: '死歌', 卡特琳娜: '卡特', 弗拉基米尔: '吸血鬼', 蕾欧娜: '日女', 伊莉丝: '蜘蛛',
  薇恩: 'VN', 吉格斯: '炸弹人', 斯维因: '乌鸦', 娑娜: '琴女', 奈德丽: '豹女', 瑟提: '腕豪',
  崔丝塔娜: '小炮', 鬼索的狂暴之刃: '羊刀', 朔极之矛: '青龙刀', 蓝霸符: '蓝buff',
  珠光护手: '法爆', 最后的轻语: '轻语', 灭世者的死亡之帽: '大帽 帽子', 莫雷洛秘典: '鬼书',
  棘刺背心: '反甲', 石像鬼石板甲: '石像鬼',
};

export function localizeLookup(catalog, guide, zh) {
  if (catalog.version !== zh.version || guide.catalogVersion !== zh.version || guide.patch !== '19.2') {
    throw new Error('Chinese data and guides must match the active patch.');
  }
  const names = {};
  for (const type of ['champions', 'items', 'traits', 'augments']) {
    const index = names[type] = new Map();
    for (const entry of catalog[type]) {
      const local = zh[type][entry.id];
      const english = entry.name;
      Object.assign(entry, local, { english });
      entry.nicknames = nicknames[local.name]?.split(' ') ?? [];
      entry.searchAliases = [english, local.alias, local.skill, ...entry.nicknames].filter(Boolean);
      if (english === 'Akali') entry.name += entry.id === 'DA_AkaliKDA19' ? '（K/DA）' : '（真实伤害）';
      index.set(english, entry);
    }
  }
  for (const [id, traits] of Object.entries(guide.unitTraits)) {
    catalog.champions.find(unit => unit.id === id)?.searchAliases.push(...traits);
    guide.unitTraits[id] = traits.map(name => names.traits.get(name).name);
  }
  if (guide.statistics.window === 'Dec 1–17, 2026 (UTC)') guide.statistics.windowZh = '2026年12月1日至17日（UTC）';
  for (const [id, info] of Object.entries(guide.traitEffects)) {
    const [summary, ...effects] = traitNotes[id];
    if (effects.length !== info.tiers.length) throw new Error('Check trait thresholds for ' + id);
    info.summary = summary;
    info.tiers.forEach((tier, i) => { tier.effect = effects[i]; });
  }
  for (const [id, usage] of Object.entries(guide.augments)) {
    [usage.rating, usage.conditions] = augmentNotes[id];
  }
  for (const comp of guide.compositions) {
    comp.english = comp.name;
    comp.name = comps[comp.id];
    comp.opening = openings[comp.id];
    comp.plan = plans[comp.plan];
    comp.searchAliases = [comp.english, ...comp.units, ...comp.traits, ...(comp.items ?? []).flatMap(item => item.names)];
    const isTrueDamage = comp.traits.includes('True Damage') || comp.id === 'academy-hes-electric-kennen';
    const unitName = name => {
      if (name === 'Akali') return isTrueDamage ? '阿卡丽（真实伤害）' : '阿卡丽（K/DA）';
      return names.champions.get(name).name;
    };
    comp.units = comp.units.map(unitName);
    comp.traits = comp.traits.map(name => names.traits.get(name).name);
    for (const build of comp.items ?? []) {
      build.unit = unitName(build.unit);
      build.names = build.names.map(name => names.items.get(name).name);
    }
    for (const name of [...comp.units, ...(comp.items ?? []).flatMap(item => item.names)]) {
      if (nicknames[name]) comp.searchAliases.push(nicknames[name]);
    }
  }
}
