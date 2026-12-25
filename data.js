'use strict';
window.KD={
 version:1, size:20, capacity:32,
 buildings:{
 hall:{name:'王国议事厅',icon:'♜',desc:'复兴王国的核心。升级以解锁科技与建筑。',cost:0,hp:1200,foot:3,color:'#3f817e',max:4},
 mine:{name:'铸币矿场',icon:'◈',desc:'积累金币，用于建设和升级。',cost:160,hp:340,foot:2,color:'#b58a4e',rate:10,max:4},
 crystal:{name:'辉晶采集站',icon:'✦',desc:'采集辉晶，用于训练与研究。',cost:180,hp:300,foot:2,color:'#49a7bd',rate:8,max:4},
 ember:{name:'余烬熔炉',icon:'♨',desc:'炼制高级资源余烬。',cost:260,hp:450,foot:2,color:'#a75833',rate:2,max:4,unlock:2},
 vault:{name:'王冠储藏库',icon:'▣',desc:'扩充金币、辉晶和余烬储存上限。',cost:190,hp:520,foot:2,color:'#b09a64',max:4},
 camp:{name:'征召营地',icon:'⚔',desc:'训练军队。升级提高军队容量。',cost:200,hp:360,foot:2,color:'#396f78',max:4},
 lab:{name:'星辉研究院',icon:'✧',desc:'强化部队的作战能力。',cost:280,hp:420,foot:2,color:'#618e9a',max:4,unlock:2},
 tower:{name:'弩炮堡',icon:'♜',desc:'远程单体防御，可攻击地面和空中。',cost:130,hp:390,foot:1,color:'#46939a',damage:28,range:5.1,rate:1.15,max:4},
 mortar:{name:'迫击塔',icon:'●',desc:'范围防御，攻击地面单位。',cost:230,hp:490,foot:2,color:'#9b7651',damage:44,range:5.5,rate:2,max:4,unlock:2},
 storm:{name:'风暴尖塔',icon:'ϟ',desc:'优先攻击空中单位。',cost:250,hp:440,foot:1,color:'#7e81b3',damage:42,range:5.8,rate:1.8,max:4,unlock:2},
 wall:{name:'城墙',icon:'▦',desc:'阻挡地面部队，攻破后方可通行。',cost:35,hp:220,foot:1,color:'#a4a293',max:4},
 shrine:{name:'英雄圣殿',icon:'⚜',desc:'英雄能够释放一次强大的主动技能。',cost:320,hp:500,foot:2,color:'#b89c5b',max:4,unlock:2},
 decor:{name:'纪念石碑',icon:'❖',desc:'装饰王国，纪念逝去的王冠。',cost:60,hp:180,foot:1,color:'#a3b9ac',max:1}
 },
 troops:{
 guard:{name:'铁卫',icon:'⚔',role:'前排近战',hp:155,dmg:22,rate:.85,range:.72,speed:2.1,pop:1,cost:15,color:'#4e8c88'},
 ranger:{name:'林地游侠',icon:'➶',role:'远程输出',hp:80,dmg:25,rate:1.1,range:3.5,speed:2.35,pop:2,cost:24,color:'#57985e'},
 giant:{name:'山岩巨卫',icon:'⬟',role:'重装坦克',hp:580,dmg:58,rate:1.4,range:.85,speed:1.25,pop:5,cost:55,color:'#9a8069'},
 breaker:{name:'破城工兵',icon:'✹',role:'城墙克制',hp:110,dmg:38,rate:1.15,range:.68,speed:2.6,pop:3,cost:30,color:'#b46c43',wallBonus:3.3},
 mage:{name:'星火术士',icon:'✦',role:'范围魔法',hp:95,dmg:39,rate:1.55,range:3.7,speed:1.8,pop:4,cost:45,color:'#a567bb',splash:1.35,unlock:2},
 wing:{name:'风羽骑兵',icon:'❯',role:'空中突袭',hp:190,dmg:31,rate:1.15,range:2.1,speed:2.8,pop:4,cost:50,color:'#81b8cf',fly:true,unlock:2},
 healer:{name:'辉光祭司',icon:'✚',role:'治疗辅助',hp:90,dmg:24,rate:1,range:3.2,speed:1.9,pop:3,cost:36,color:'#e0c77a',heal:true,unlock:2},
 scout:{name:'幻影斥候',icon:'◇',role:'高速突袭',hp:105,dmg:20,rate:.7,range:.7,speed:3.8,pop:2,cost:25,color:'#6b7898'}
 },
 hero:{name:'奥林 · 断冕骑士',icon:'♛',role:'英雄 · 战旗鼓舞',hp:650,dmg:66,rate:.9,range:1.05,speed:1.95,pop:0,cost:0,color:'#dfba67'},
 spells:{heal:{name:'辉光庇护',icon:'✚',desc:'治疗目标范围内友军',power:130,r:3.1},fire:{name:'落星',icon:'✦',desc:'对范围内敌方造成伤害',power:180,r:2.5},rally:{name:'战旗鼓舞',icon:'⚑',desc:'全军治疗并强化攻击 10 秒',power:75,r:30}},
 missions:[
 {name:'失落的边境',kind:'siege',label:'攻城',desc:'攻破残存的边境堡垒，夺回旧王国的第一块土地。',goal:'摧毁敌方议事厅',reward:[420,210,12],time:150,icon:'♜',layout:'border'},
 {name:'余烬矿场',kind:'raid',label:'资源争夺',desc:'夺取三座生产设施，补给重建工程。',goal:'摧毁三处资源设施',reward:[560,260,24],time:150,icon:'◆',layout:'mine'},
 {name:'破碎之墙',kind:'siege',label:'攻城',desc:'城墙与交叉火力构成要塞。工兵和重装前锋是关键。',goal:'突破城墙，摧毁敌方议事厅',reward:[700,340,38],time:165,icon:'▦',layout:'fort'},
 {name:'长夜守卫',kind:'defend',label:'守卫',desc:'敌军将分批抵达。部署军队，守住我们的议事厅。',goal:'抵御三波敌军并保护议事厅',reward:[760,360,45],time:105,icon:'⚑',layout:'defend'},
 {name:'遗迹回声',kind:'rescue',label:'救援',desc:'打开遗迹通道，接近并护送被困的信使撤离。',goal:'保护信使抵达南部安全区',reward:[920,430,65],time:170,icon:'✧',layout:'ruin'}
 ],
 terrain:['草原','石板','荒土','浅水','松林','岩石','低丘','高崖'],
 recommended:{guard:8,ranger:5,giant:2,breaker:1,scout:0,mage:0,wing:0,healer:0},
 startBuildings:[{type:'hall',x:9,z:9,level:1},{type:'mine',x:5,z:8,level:1},{type:'crystal',x:13,z:8,level:1},{type:'camp',x:9,z:14,level:1},{type:'tower',x:5,z:12,level:1},{type:'decor',x:12,z:13,level:1}],
 colors:{gold:'#e1b568',crystal:'#7bd3dc',ember:'#e8946d'}
};
