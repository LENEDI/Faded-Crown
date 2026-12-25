'use strict';
(()=>{
const D=KD,{Mesh,Engine}=K3,$=id=>document.getElementById(id),clone=o=>JSON.parse(JSON.stringify(o)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const KEY='faded-crown-v1',MAX=20;
let serial=100,mode='home',selected=null,tool=null,placeRot=0,hover=null,modalName='',dirty=true,noticeTimer,frameTime=0,simTime=0,uiTimer=0,saveTimer=0,engine,ctx,battle=null,creator=null,keys=new Set(),drag=null,lastTime=performance.now();
let tour=false,buildOpen=false,glowEvent=null;let titleOpen=false,codex={tab:'building',asset:'hall',level:1,anim:'idle',rotate:false},codexReturn='home',scout=null,frameDt=0,lastRain=0;
function initial(){return {version:1,started:false,name:'继承人',hero:{level:1,gear:'shield',pet:false},claimed:{},armyPresets:[],sandboxArmyPresets:[],layouts:[],sandboxLayouts:[],gold:850,crystal:520,ember:15,earned:0,home:D.startBuildings.map((b,i)=>({...b,id:i+1,rot:0})),sandbox:clone(D.startBuildings).map((b,i)=>({...b,id:i+50,rot:0})),army:clone(D.recommended),sandboxArmy:clone(D.recommended),technology:0,cleared:{},visual:{building:{},troop:{}},maps:[],pending:{gold:0,crystal:0,ember:0},tutorial:0,tutorialSkip:false,settings:{music:.36,effects:.52,muted:false,quality:'high',weather:'auto',cycle:true,shake:true},stats:{built:0,upgraded:0,battles:0,won:0,works:0},updated:Date.now()}}
let state=initial(),lastGood='',saveNotice='';
function readSave(text){
 if(text.length>4500000)throw Error('存档过大');
 let obj=JSON.parse(text),out=CrownFiles.restore(obj,initial(),checkMap);
 out.started=obj.started??true;
 serial=Math.max(100,...out.home.map(b=>b.id),...out.sandbox.map(b=>b.id),...out.maps.map(m=>Math.max(m.id,...m.buildings.map(b=>b.id))))+1;
 return out
}
for(let key of [KEY,KEY+'-previous']){
 try{
  let raw=localStorage.getItem(key);if(!raw)continue;
  state=readSave(raw);lastGood=raw;
  if(key!==KEY)saveNotice='主存档异常，已从上一份本地存档恢复';
  break
 }catch(e){saveNotice='存档读取异常，可在设置中恢复本地备份'}
}
function hasStoredGame(){try{return !!localStorage.getItem(KEY)}catch(e){return false}}
function save(){if(rehearsal)return true;
 try{
  state.updated=Date.now();let text=JSON.stringify(state);
  if(lastGood&&lastGood!==text)try{localStorage.setItem(KEY+'-previous',lastGood)}catch{}
  localStorage.setItem(KEY,text);lastGood=text;
  $('status').textContent='● 已保存 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false});return true
 }catch(e){$('status').textContent='保存失败 · 请导出备份';return false}
}
const audioState={started:false,tracks:{},last:0};
function audioInit(){if(audioState.started)return;audioState.started=true;for(let [n,f] of Object.entries({music:'music.mp3',ambient:'ambient.mp3',click:'click.mp3',hit:'hit.mp3',magic:'magic.mp3'})){let a=new Audio('assets/audio/'+f);a.preload='auto';a.loop=n==='music'||n==='ambient';audioState.tracks[n]=a;}audioUpdate()}
function audioUpdate(){let s=state.settings;if(!audioState.started)return;for(let [n,a] of Object.entries(audioState.tracks)){a.volume=s.muted?0:(n==='music'?s.music:n==='ambient'?s.effects*.55:s.effects);if(a.loop){if(s.muted||a.volume===0)a.pause();else a.play().catch(()=>{})}}}
function sfx(n){if(!audioState.started||state.settings.muted)return;let a=audioState.tracks[n];if(!a)return;if(n==='hit'&&performance.now()-audioState.last<190)return;audioState.last=performance.now();try{a.currentTime=0;a.play().catch(()=>{})}catch(e){}}
function toast(msg){$('notification').textContent=msg;$('notification').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notification').classList.remove('show'),2400)}
function hallLevel(){return Math.max(1,state.home.find(b=>b.type==='hall')?.level||1)}
function capacity(){return D.capacity+Math.max(0,state.home.filter(b=>b.type==='camp').length-1)*8+state.home.filter(b=>b.type==='camp').reduce((n,b)=>n+(b.level-1)*6,0)+(hallLevel()-1)*4}
function currentArmy(){return mode==='sandbox'?state.sandboxArmy:state.army}
function pop(army=currentArmy()){return Object.entries(army).reduce((n,[k,c])=>n+(D.troops[k]?.pop||0)*c,0)}
function storageCap(k){let hall=hallLevel(),v=state.home.filter(b=>b.type==='vault').reduce((n,b)=>n+b.level,0);return k==='gold'?1600+hall*450+v*700:k==='crystal'?950+hall*300+v*420:120+hall*75+v*100}
function deposit(k,amount){let accepted=Math.max(0,Math.min(amount,storageCap(k)-state[k]));state[k]+=accepted;return accepted}
function unlocked(d){return (d.unlock||1)<=hallLevel()}
function buildings(){return mode==='sandbox'?state.sandbox:state.home}
function fund(cost,currency='gold'){return mode==='sandbox'||state[currency]>=cost}
function spend(cost,currency='gold'){if(mode!=='sandbox')state[currency]-=cost}
function visualBuilding(k){return state.visual.building[k]||{}}
function visualTroop(k){return state.visual.troop[k]||{}}
function center(b){return{x:b.x+D.buildings[b.type].foot/2,z:b.z+D.buildings[b.type].foot/2}}
function occupancy(list,x,z,type,ignore=null,tiles=null){let ft=D.buildings[type].foot;if(x<0||z<0||x+ft>MAX||z+ft>MAX)return false;if(tiles)for(let i=x;i<x+ft;i++)for(let j=z;j<z+ft;j++)if(tiles[j*MAX+i]>=3)return false;return !list.some(b=>b.id!==ignore&&!b.dead&&x<b.x+D.buildings[b.type].foot&&x+ft>b.x&&z<b.z+D.buildings[b.type].foot&&z+ft>b.z)}
function addBuilding(list,type,x,z,rot=0){const b={id:++serial,type,x,z,rot,level:1};list.push(b);return b}
function updateResources(){let inf=mode==='sandbox'||(mode==='battle'&&battle?.sandbox);$('resources').innerHTML=[['金币',state.gold,'◈',D.colors.gold],['辉晶',state.crystal,'✦',D.colors.crystal],['余烬',state.ember,'♨',D.colors.ember]].map(([n,v,i,c])=>`<div class="resource"><small>${n}</small><b><i style="color:${c}">${i}</i>${inf?'∞':Math.floor(v).toLocaleString('zh-CN')}</b></div>`).join('')}
function button(act,label,cls='',extra=''){return `<button data-act="${act}" class="${cls}" ${extra}>${label}</button>`}
function section(title,html){return `<div class="section"><h3>${title}</h3>${html}</div>`;if(scroll&&$('modal').firstElementChild)$('modal').firstElementChild.scrollTop=scroll}
function card(html){return `<div class="card">${html}</div>`;if(scroll&&$('modal').firstElementChild)$('modal').firstElementChild.scrollTop=scroll}
function escape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function dockButton(act,icon,name,sub='',active=false,cls='',extra=''){return `<button data-act="${act}" class="${active?'active ':''}${cls}" ${extra}><span>${icon}</span>${name}${sub?'<small>'+sub+'</small>':''}</button>`}
// --- V0.2 experience, encyclopaedia and growth ---
// Visuals, training and tactical commands. No user-created mesh enters a battle snapshot.
const portraitKeys=['guard','ranger','giant','breaker','mage','wing','healer','scout','sentinel','ram','hero','pet','fallen','lord','ancient','advisor'];
function portrait(k,cls=''){let n=portraitKeys.indexOf(k);if(n<0)return '';return '<i aria-hidden="true" class="portrait '+cls+'" style="background-position:'+((n%4)*100/3)+'% '+(Math.floor(n/4)*100/3)+'%"></i>'}
function rank(k){return state.ranks?.[k]||0}
function training(){
 const own=state.home.find(b=>b.type==='lab'),max=own?Math.min(3,own.level+1):0;
 showModal('training','<div class="kicker">THE ROYAL ACADEMY</div><h1>兵种专精</h1><p>'+(own?'研究院 '+own.level+' 级 · 每次训练增加基础生命 8% 和攻击／治疗 10%。当前最高强化 +'+max:'升级议事厅至 2 级并建造星辉研究院后，即可单独强化兵种。')+'</p><div class="split">'+Object.entries(D.troops).map(([k,d])=>{
  let n=rank(k),fee=55+n*65;return card('<div class="row">'+portrait(k)+'<div style="flex:1"><strong>'+d.name+'　+'+n+'</strong><div class="small">生命 '+Math.round(d.hp*(1+n*.08))+' · '+(d.heal?'治疗 ':'攻击 ')+Math.round(d.dmg*(1+n*.10))+'</div></div>'+button('rank:'+k,!unlocked(d)?'未解锁':n>=3?'已精通':n>=max?'研究院等级不足':'强化 ✦ '+fee,'mini',!unlocked(d)||n>=max||state.crystal<fee?'disabled':'')+'</div>')}).join('')+'</div><div class="row" style="margin-top:16px">'+button('army','返回编组')+button('closeModal','完成','primary')+'</div>')
}
function landscape(m){
 if(m.layout!=='ford')return null;
 return Array.from({length:400},(_,i)=>{let x=i%20,z=Math.floor(i/20);return z===10||z===11?((x>=4&&x<=6)||(x>=13&&x<=15)?1:3):0});
}
function lateLayout(m,push){
 if(m.layout==='ford'){
  push('mine',3,3,true,3);push('crystal',9,2,true,2);push('ember',15,3,true,3);
  for(let x of [3,7,12,16])push('tower',x,8,true,2);
  push('mortar',9,6,true,2);push('storm',11,4,true,2);
  for(let x=6;x<15;x++)if(x!==10)push('wall',x,5,true,2)
 }else if(m.layout==='oath'){
  push('hall',9,3,true,3);for(let x of[4,7,13,16])push('tower',x,7,true,2);
  for(let x of[5,13])push('mortar',x,4,true,2);
  for(let z of[6,10])for(let x=3;x<=16;x++)push('wall',x,z,true,2)
 }else if(m.layout==='crown'){
  push('hall',9,3,true,4);
  for(let x of[3,16])push('storm',x,6,true,3);
  for(let x of[5,8,12,15])push('tower',x,9,true,3);
  for(let x of[6,12])push('mortar',x,4,true,2);
  for(let x=2;x<=17;x++)if(x!==4&&x!==15)push('wall',x,11,true,2);
  for(let x=7;x<=13;x++)push('wall',x,7,true,3);
  for(let z=3;z<7;z++)for(let x of[7,13])if(z>5||x===7&&z===3||x===13&&z===3)push('wall',x,z,true,2)
 }
}
function sealed(b){return battle?.m.seal&&b.type==='hall'&&battle.bs.some(x=>x.enemy&&!x.dead&&x.type==='storm')}
function commandAt(b){
 if(!b||b.dead||!b.enemy||sealed(b)){toast('请选择未受结界保护的敌方建筑');return}
 battle.focus=b;battle.focusTime=9;battle.orders--;battle.ordering=false;
 for(let u of battle.units)if(!u.enemy)u.search=0;
 toast('全军集火 · '+D.buildings[b.type].name);renderBattleUI()
}
function advanceSpecial(dt){
 if(battle.focusTime>0){battle.focusTime-=dt;if(battle.focusTime<=0||battle.focus.dead){battle.focus=null;battle.focusTime=0;for(let u of battle.units)u.search=0}}
 for(let x of [...battle.bs,...battle.units])if(x.frozen>0)x.frozen-=dt;
 let l=battle.m.layout;
 if(['ford','oath','crown'].includes(l)&&battle.elapsed>=[5,21,39][battle.reinforcements]&&battle.reinforcements<(l==='crown'?3:l==='oath'?2:1)){
  let n=battle.reinforcements++;let types=l==='crown'?['sentinel','guard','mage','ranger','guard','scout']:['guard','ranger','scout','guard'];
  for(let i=0;i<types.length;i++)spawn(types[i],(n%2?13:2)+i*.7,1.35,true);
  toast('北方援军抵达 · 第 '+(n+1)+' 队')
 }
}
function cityExercise(){
 let list=buildings();
 if(!list.some(b=>b.type==='hall')||!list.some(b=>D.buildings[b.type].damage)){toast('请至少建造一座防御塔');return}
 if(!list.every(b=>b.z>=2)){toast('请为演练留出北侧两行空地');return}
 let c={name:'守卫自己的王国',defend:true,buildings:clone(list),zone:11,from:mode};
 startBattle(0,c,true)
}
function castleTour(){
 if(!engine)return;titleOpen=true;document.body?.classList.toggle('touring',true);tour=true;dirty=true;resetCam()
}
function toggleTour(){tour=false;document.body?.classList.remove('touring');dirty=true;resetCam()}
// First Watch — the first story mission is played with the actual economy, units and AI.
// A replay temporarily owns an independent state; the writer never serializes it.
let lesson=null,rehearsal=null;
const lessons=[
 ['advisor','收回第一笔矿税','重建王国要靠金币。点击矿场上的金色标记，收取各处送来的物资。','收取物资',[6,1.46,9],[8.4,10.5,19,.69,.35]],
 ['guard','守住南边的路','弩炮堡会自动射击入侵者。点击标出的空地，花 130 金币建一座。','建造弩炮堡',[7.5,.15,13.5],[9,11.8,18,.75,.33]],
 ['advisor','升级王国的核心','弩炮堡已经就位。花 357 金币升级议事厅，就能招募法师、骑兵和祭司。','升级议事厅',[10.5,2.4,10.5],[10,11,17,.55,.27]],
 ['hero','收复失落的边境','营地已经集结好一支小队。首战的补给由我承担，以后出征会消耗辉晶。','率军出征',[10,1.03,15],[10,12.9,19,.65,.37]],
 ['giant','先让巨卫吸引火力','摧毁北面的敌方议事厅就能赢。先在绿色区域放下两名巨卫，他们能扛住弩炮。','部署两名巨卫',[10,.08,16.8],[10,11.98,31,1.07,.04]],
 ['ranger','让游侠跟上','时间已暂停。前排能挡住弩箭，现在从后方增援游侠、铁卫、工兵和英雄。','派出后援',[10,.06,18.45],[10,14.6,23,.95,.04]],
 ['mage','用落星轰击弩炮堡','时间仍然暂停。落星能炸伤一片敌军。点亮起的敌塔施法，随后军队会自动进攻。','施放落星',[6.5,1.11,8.5],[9.2,11.3,24,.88,.15]],
 ['hero','等待攻破敌方议事厅','部队正在自动作战。奥林已经上阵，点击下方战旗，让全军的攻击更猛烈。','举起战旗',null,[10,10,26,.92,.17]]
];
function beginWatch(resume=false){
 if(lesson||mode==='battle')return;
 hideTitle();closeModal();keys.clear();drag=null;
 let step=0;
 if(!resume&&state.started){rehearsal={state,creator,serial};state=initial();creator=null}
 if(resume){step=Math.min(3,state.watch||0)}
 else{state.pending.gold+=75;state.pending.crystal+=35}
 state.started=true;state.tutorialSkip=false;mode='home';battle=null;setMode('home');
 lesson={step:-1};document.body.classList.add('watch');watchStep(step,true)
}
function watchStep(i,cut=false){
 let [who,title,tip,verb,point,view]=lessons[i];lesson.step=i;
 if(i<4)state.watch=i;
 lesson.from={...engine.camera};lesson.to={x:view[0],z:view[1],distance:view[2],pitch:view[3],angle:view[4],y:i<4?.79:.17,ortho:false};lesson.start=simTime-(cut?1:0);
 if(cut)Object.assign(engine.camera,lesson.to);
 if(battle){battle.paused=i===5||i===6;battle.selected=i===4?'giant':'ranger';if(i===6)battle.spell='fire';renderBattleUI()}
 selected=null;tool=null;
 let n=i+1;
 let label=i===0?'领取':i===1?'建造':i===2?'升级':i===3?'出征':i===4?'前排':i===5?'后排':i===6?'法术':'决胜';
 $('watch').innerHTML='<div class="coachPanel"><div class="coachHead">'+portrait(who,'large')+'<div><div class="coachIndex">'+(rehearsal?'独立练习':'新手引导')+'　'+n+' / 8　·　'+label+'</div><h2>'+title+'</h2></div></div><div class="steps">'+lessons.map((_,k)=>'<i class="'+(k<=i?'lit':'')+'"></i>').join('')+'</div><p>'+tip+'</p><div class="coachBottom">'+(point?'<span>点击场景中的金色标记</span>':button('watchNext:'+i,'⚑　'+verb,'primary'))+button('watchSkip',rehearsal?'退出练习':'跳过引导','ghost mini')+'</div></div>'+
 (point?'<button class="watchSpot" id="watchSpot" data-act="watchNext:'+i+'"><b>'+verb+'</b><em>⌄</em><i></i></button>':'')+
 '<div class="watchRibbon">'+(i<4?'重建边境要塞':i<7?'摧毁北方的敌方议事厅':'部队自动作战中')+'</div>';
 $('watch').hidden=false;dirty=true;updateResources();save()
}
function watchCamera(){
 if(!lesson)return;
 let f=clamp((simTime-lesson.start)/.62,0,1);f=f*f*(3-2*f);
 for(let k of ['x','y','z','distance','angle','pitch'])engine.camera[k]=lesson.from[k]+(lesson.to[k]-lesson.from[k])*f;
 engine.camera.ortho=false
}
function watchSpot(){
 if(!lesson||lesson.step===7)return;
 let p=engine.project(...lessons[lesson.step][4]),el=$('watchSpot');
 if(!p||!el)return;
 el.style.left=clamp(p.x,102,engine.width-102)+'px';el.style.top=clamp(p.y,92,engine.height-39)+'px'
}
function endWatch(){
 if(!lesson)return;
 let stage=lesson.step;lesson=null;document.body.classList.remove('watch');$('watch').innerHTML='';$('watch').hidden=true;
 if(rehearsal){
  state=rehearsal.state;creator=rehearsal.creator;serial=rehearsal.serial;rehearsal=null;mode='home';battle=null;
  setMode('home');toast('练习结束，已返回原来的王国');return
 }
 delete state.watch;state.tutorialSkip=true;
 if(mode==='battle'&&battle&&!battle.ended){
  battle.paused=false;battle.spell=null;resetCam();renderBattleUI();
 }else if(mode==='home'){setMode('home')}
 save()
}
function advanceWatch(i){
 if(!lesson||lesson.step!==i||!$('modal').hidden)return;
 switch(i){
 case 0:collect();break;
 case 1:build('tower',{x:7.5,z:13.5});break;
 case 2:selected=state.home.find(b=>b.type==='hall');if(selected.level===1)upgrade();break;
 case 3:startBattle(0);if(mode!=='battle'){endWatch();return}break;
 case 4:battle.selected='giant';deploy({x:9.47,z:16.83});deploy({x:10.53,z:16.83});break;
 case 5:deployAll();break;
 case 6:spellAt({x:6.5,z:8.5},'fire');battle.spell=null;break;
 case 7:if(battle.spellUses.rally>0)spellAt({x:10,z:10},'rally');$('watch').innerHTML='<div class="watchRibbon">战旗已升起　·　摧毁敌方议事厅</div><div class="watchFast">'+button('speed','切换倍速')+button('watchSkip',rehearsal?'结束练习':'自由操作')+'</div>';return
 }
 $('notification').classList.remove('show');watchStep(i+1)
}
function lessonEnd(win,stars,reward){
 let practice=!!rehearsal;
 if(!practice){delete state.watch;state.tutorialSkip=true;state.firstWatch=true;save()}
 showModal('firstVictory','<div class="kicker">'+(practice?'独立练习 · 不计入主线':'第一章 · 失落的边境')+'</div><div class="resultStars">'+('★'.repeat(stars)+'☆'.repeat(3-stars))+'</div><h1>'+(win?'边境已收复':'重新集结')+'</h1><p>'+(win?'你学会了收取物资、建塔、升级和前后排部署。下一战要夺下三座资源设施。':'尽快派出后援，并在开战时用落星轰击敌塔。')+'</p>'+
 (practice?'<p>原来的城镇、战役和创作都已保留。</p>':(win?'<div class="helpbox">战利品　金币 +'+reward[0]+'　辉晶 +'+reward[1]+'　余烬 +'+reward[2]+'</div>':'')+'<label>给继承人取名（可选）<input id="watchName" type="text" maxlength="18" placeholder="继承人"></label>')+
 '<div class="stack" style="margin-top:16px">'+button('watchDone',practice?'返回我的王国':'回城 · 自由建造','primary')+(practice||!win?'':button('watchNextMission','查看第二关'))+'</div>',true)
}
function finishWatch(next){
 let practice=!!rehearsal;
 if(!practice){let name=($('watchName')?.value||'').trim();if(name)state.name=name.slice(0,18)}
 closeModal();battle=null;mode='home';endWatch();if(next&&!practice)missionDetail(1)
}
function manual(){
 if(mode==='battle'&&!battle.ended){battle.preInfoPause=battle.paused;battle.paused=true}
 let topic=mode==='battle'?'先放下巨卫，再用游侠支援。按 X 可以一次派出所有剩余部队。':mode==='creator'?'从左侧选模型，右侧修改。点保存后，王国会使用这份外观。':mode==='codex'?'左栏选对象，按住鼠标拖动旋转。右栏向下滚动，可进入编辑。':'点击建筑可以升级或搬迁。选「建造」后再点空地，就能放下新建筑。';
 showModal('info','<div class="kicker">随身手册</div><h1>下一步做什么？</h1><p>'+topic+'</p>'+card('<b>金币</b>　建造和升级建筑<br><b>辉晶</b>　派兵、研究、强化兵种<br><b>余烬</b>　培养英雄、解锁战宠<br>点击「一键收取」把待收物资存入仓库。')+card('<b>鼠标</b>　左键选择，滚轮拉近，右键环绕<br><b>战斗</b>　按空格暂停，按 G 举起战旗<br><b>创作</b>　简易换装，专业修改模型，地图可单独试玩。')+'<div class="stack">'+(mode==='home'?button('watchBegin','重玩实战教学 · 保留当前存档','primary')+button('rename','更改继承人姓名'):'')+button('closeModal','返回游戏')+'</div>',true)
}

function taskNext(){
 if(!state.stats.built){action('build:tower');toast('点击亮起的空地建造弩炮堡')}
 else if(!state.stats.upgraded){selected=state.home.find(b=>b.type==='hall');tool=null;renderUI();toast('在建筑面板中升级议事厅')}
 else openCampaign()
}
function taskCard(){
 let n=[state.stats.built,state.stats.upgraded,state.stats.won].filter(Boolean).length,t=tutorialText();
 if(state.firstWatch&&state.cleared[0]&&!state.cleared[1]&&!state.hideTip)return '<div class="tutor"><div class="row">'+portrait('advisor')+'<strong>通往余烬矿场</strong>'+button('hideTip','×','mini ghost')+'</div><p>「建造」可建研究院。用「军队」调整阵容，再去占领三座资源设施。</p>'+button('mission:1','查看下一关　→','full primary')+'</div>';
 if(state.tutorialSkip||n===3)return '';
 return '<div class="tutor"><div class="row">'+portrait('advisor')+'<div><div class="kicker">复兴指引　'+(n+1)+' / 3</div><strong>'+t[0]+'</strong></div>'+button('skipTutorial','跳过','mini ghost')+'</div><p>'+t[1].replace('选择任意建筑','从建造菜单选一座建筑')+'</p>'+button('taskNext',n===0?'建造弩炮堡　◈ 130':n===1?'定位议事厅':'展开战役地图','full primary')+'</div>'
}
function buildShelf(){
 let box=$('left');box.dataset.open='yes';buildOpen=true;
 box.innerHTML='<div class="row between"><div class="kicker">王国建设</div>'+button('shelf','收起　×','mini')+'</div>'+box.innerHTML.slice(box.innerHTML.indexOf('<div class="section">'));
}
function homeHUD(){
 const sb=mode==='sandbox',has=!!selected,open=buildOpen;
 $('right').dataset.open=has?'yes':'no';$('left').dataset.open=open?'yes':'no';
 if(open)buildShelf();
 $('guidance').innerHTML=sb||open||has||tool?'':taskCard();
 $('quick').innerHTML=sb?button('sandboxOptions','沙盒战术设置')+button('customMaps','自制地图'):button('collect','<span class="harvest">◈</span> 一键收取 <b id="harvestCount">'+pendingCount()+'</b>','harvestBtn');
 $('dock').innerHTML=dockButton('shelf','⚒','建造','',open)+dockButton('army','⚔','军队')+dockButton('campaign','✦','出征','','','primary')+dockButton('exercise','♜','守城')+dockButton(sb?'layoutPresets':'progress','♛',sb?'阵型':'成长')+dockButton('overview','☰','管理')+(tool?dockButton('cancel','×','取消'):'');
 $('modeHint').textContent=tool==='move'?'点击空地确认位置 · Esc 取消':tool==='build:wall'?'左键按住拖动可连续铺墙 · 每格 35 金币 · Esc 取消':tool?.startsWith('build:')?'点击空地放置 '+D.buildings[tool.slice(6)].name+' · R 旋转 · Esc 取消':'';
}
function pendingCount(){return Object.values(state.pending).reduce((sum,v)=>sum+Math.floor(v),0)}
function overview(){
 let sb=mode==='sandbox';showModal('overview','<div class="kicker">ROYAL DOMAIN</div><h1>'+escape(state.name)+'的王国</h1>'+card('<div class="keyval">建筑总数<b>'+buildings().length+'</b></div><div class="keyval">人口<b>'+pop()+' / '+(sb?64:capacity())+'</b></div><div class="keyval">战斗科技<b>Lv.'+(sb?state.sandboxTech||0:state.technology)+'</b></div>')+(!sb?card(['gold','crystal','ember'].map((k,i)=>'<div class="keyval">'+['金币','辉晶','余烬'][i]+'<b>'+state[k]+' / '+storageCap(k)+'　待收 '+Math.floor(state.pending[k])+'</b></div>').join('')):'')+'<div class="stack">'+button('layoutPresets','保存或载入阵型')+(sb?button('sandboxOptions','演练设置'):button('research','研究全军科技 · ✦ '+(140+state.technology*100))+button('training','单兵专精')+button('progress','任务、英雄与战宠'))+button('closeModal','返回王国','primary')+'</div>',true)
}
function mapOverview(){
 let stars=Object.values(state.cleared).reduce((a,b)=>a+b,0),next=Object.keys(state.cleared).length;
 let coords=[[10,70],[25,49],[38,68],[48,33],[61,53],[73,29],[83,57],[91,22]];
 let buttons=D.missions.map((m,i)=>{let [x,y]=coords[i],lock=i>next&&mode!=='sandbox',n=state.cleared[i]||0;return '<button class="pin '+(lock?'locked':n?'cleared':'current')+'" style="left:'+x+'%;top:'+y+'%" data-act="mission:'+i+'" '+(lock?'disabled':'')+'><span>'+(lock?'◇':m.icon)+'</span><b>'+m.name+'</b><small>'+(n?'★'.repeat(n)+'☆'.repeat(3-n):lock?'尚未解锁':m.label)+'</small></button>'}).join('');
 showModal('campaign','<div class="kicker">THE LOST REALM</div><h1>王国征途</h1><p>已收复 '+next+' / '+D.missions.length+'　 ·　 战役勋星 '+stars+' / '+D.missions.length*3+'</p><div class="atlas"><canvas id="atlas" width="1400" height="680"></canvas>'+buttons+'</div><div class="row between" style="margin-top:16px"><span class="small">选择据点可查看任务、侦察地形与编组军队。</span>'+button('mission:'+Math.min(next,7),next>=8?'重返王都':'继续征程　→','primary')+'</div>');
 drawAtlas(coords)
}
function drawAtlas(coords){
 let c=$('atlas').getContext('2d');if(!c?.createLinearGradient)return;
 let r=Art.seeded(900),w=1400,h=680,g=c.createLinearGradient(0,0,w,h);if(!g)return;
 g.addColorStop(0,'#195762');g.addColorStop(1,'#092a3c');c.fillStyle=g;c.fillRect(0,0,w,h);
 function poly(p,col,edge,line=1){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke()}}
 for(let i=0;i<750;i++){let x=r()*w,y=r()*h;c.fillStyle='#a7e2d224';c.fillRect(x,y,r()*38,1.6)}
 let coast=[[0,220],[190,160],[240,59],[420,70],[520,131],[711,14],[990,79],[1154,4],[1400,0],[1400,458],[1220,522],[1040,413],[1000,560],[857,522],[676,614],[440,560],[349,666],[170,605],[0,644]],points=[];
 coast.forEach(([x,y],j)=>{let [a,b]=coast[(j+1)%coast.length];for(let i=0;i<17;i++)points.push([x+(a-x)*i/17+r()*31,y+(b-y)*i/17+r()*26])});
 g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#9c9e66');g.addColorStop(.42,'#628661');g.addColorStop(.8,'#69643f');g.addColorStop(1,'#a58148');
 poly(points,g,'#a9e1cd38',26);poly(points,g,'#fae5a1',3);
 c.save();c.clip();
 for(let i=0;i<15000;i++){c.fillStyle=i%2?'#fbe4ac19':'#152e2818';c.fillRect(r()*w,r()*h,2+r()*4,2)}
 for(let k of[0,1,2]){c.beginPath();for(let y=0;y<h;y++){let x=290+k*367+Math.sin(y/87)*50+Math.cos(y/26)*18;c.lineTo(x,y)}c.lineWidth=14;c.strokeStyle='#92beb0';c.stroke();c.lineWidth=10;c.strokeStyle='#26697b';c.stroke()}
 for(let j=0;j<26;j++){let a=r()*w,b=r()*h;for(let k=0;k<25;k++){let x=a+r()*135,y=b+Math.sin(k)*35+r()*55;poly([[x,y],[x-7,y+15],[x+6,y+16]],j%2?'#294f42':'#38604a')}}
 for(let j=0;j<5;j++){for(let k=0;k<14;k++){let x=j*315+k*16,y=170+Math.sin(x/117)*97+r()*44,s=25+r()*34;poly([[x,y-s],[x-s*.73,y],[x+s*.63,y]],'#394f47');poly([[x,y-s],[x,y],[x+s*.63,y]],'#859174');poly([[x,y-s],[x-s*.24,y-s*.65],[x,y-s*.75],[x+s*.22,y-s*.62]],'#e0d6ab')}}
 c.restore();c.beginPath();coords.forEach(([x,y])=>c.lineTo(x*14,y*6.8));c.strokeStyle='#112d29bb';c.lineWidth=8;c.stroke();c.setLineDash([9,10]);c.strokeStyle='#f6e1a2';c.lineWidth=4;c.stroke()
}

function updateTitle(){
 let resumable=Number.isInteger(state.watch)&&state.watch>=0&&state.watch<=3;
 $('titleActions').innerHTML=(state.started?button(resumable?'watchResume':'continue',resumable?'继续新手引导　→':'继续王国　→','primary')+button('watchBegin','新手实战 · 独立练习'):button('watchBegin','新手启程　·　边玩边学','primary')+button('continue','自由开局　→'))+button('titleSandbox','自由沙盒')+button('titleCodex','王国百科')+button('titleCreator','创作工作室')+button('titleSettings','游戏设置')+button('newGame','开启新的征途 · 自定义姓名','titleNew');

}
function openTitle(){if(mode==='battle'&&!battle?.ended){toast('请先结束当前战斗');return}closeModal();mode='home';selected=null;tool=null;titleOpen=true;$('titleScreen').hidden=false;document.body?.classList.add('title-open');document.body?.classList.remove('inspect-mode');updateTitle();dirty=true;resetCam()}
function hideTitle(){if(tour)toggleTour();titleOpen=false;$('titleScreen').hidden=true;document.body?.classList.remove('title-open')}
function startJourney(newGame=false){hideTitle();if(!newGame)delete state.watch;if(newGame){let old=state;state=initial();for(let key of ['settings','maps','visual','visualHistory'])if(old[key])state[key]=old[key];state.started=true;state.name=($('playerName')?.value||'继承人').trim().slice(0,18)||'继承人';battle=null;creator=null;save()}else state.started=true;setMode('home');save();if(newGame)showModal('welcome',`<div class="kicker">序章 · 王冠余烬</div><h1>王冠已逝，王国未亡。</h1><div class="storyHead">${portrait('hero','large')}<b>奥林 · 断冕骑士</b><p>欢迎归来，${escape(state.name)}。最后的边境要塞仍在。请先修复这里的文明火种，再与我一道收回失落的领土。</p></div><div class="helpbox">在下方选择建造，点击空地放置；点击建筑查看功能与升级；滚轮缩放、中键或右键旋转。首次战役可使用推荐军队。</div><div class="row">${button('closeModal','自由建造','primary')}${button('watchNamed','边玩边学','primary')}</div>`,true)}
function openNew(){hideTitle();showModal('newGame',`<div class="kicker">NEW KINGDOM</div><h1>新的征途</h1><p>为你的王国继承人命名。</p><input type="text" id="playerName" maxlength="18" value="${escape(state.name==='继承人'?'':state.name)}" placeholder="继承人的名字" style="margin:10px 0"><p class="small">新征途会重置主线进度，保留你的外观、地图作品和设置。</p><div class="row">${button('confirmNew','确认开启','primary')}${button('menu','返回主菜单')}</div>`,true)}
function dataFor(t,k){return t==='building'?D.buildings[k]:k==='hero'?D.hero:k==='pet'?D.pet:t==='spell'?D.spells[k]:D.troops[k]}
function loreFor(t,k){return D.lore[t]?.[k]||D.lore.troop[k]||['','',dataFor(t,k)?.desc||'','']}
function codexList(t){return t==='building'?D.buildings:t==='troop'?{...D.troops,hero:D.hero,pet:D.pet}:t==='spell'?D.spells:Object.fromEntries(D.story.map((s,i)=>[i,{name:D.missions[i].name,icon:D.missions[i].icon}]))}
function statBlock(n,v){return '<div><small>'+n+'</small><strong>'+v+'</strong></div>'}
function infoStats(t,k,lvl=1){let d=dataFor(t,k);if(!d)return '';let rows=[];
 if(t==='building'){rows.push(['生命值',Math.round(d.hp*(1+(lvl-1)*.35))],['占地',d.foot+'×'+d.foot],['建造金币',d.cost||'核心'],['最高等级',d.max]);if(d.damage)rows.push(['防御伤害',Math.round(d.damage*(1+(lvl-1)*.25))],['防御范围',d.range]);if(['mine','crystal','ember'].includes(k))rows.push(['每10秒生产',d.rate*lvl]);}
 else if(t==='spell')rows.push(['效果强度',d.power],['作用范围',d.r],['初始次数',['rally','frost'].includes(k)?1:2]);
 else if(k==='pet')rows.push(['生命值',d.hp],['每次恢复',d.heal],['治疗半径',d.r],['间隔',d.rate+'秒']);
 else rows.push(['基础生命值',d.hp],['基础攻击力',d.dmg],['攻击间隔',d.rate+'秒'],['攻击范围',d.range],['移动速度',d.speed],['人口',d.pop],['基础成本',d.cost]);
 return '<div class="statblocks">'+rows.map(([n,v])=>statBlock(n,v)).join('')+'</div>'}
function goCodex(t='building',k='hall'){
 if(mode==='battle'&&battle&&!battle.ended){let d=dataFor(t,k),l=loreFor(t,k);battle.preInfoPause=battle.paused;battle.paused=true;showModal('info',`<div class="kicker">${l[0]}</div><h1>${d.name}</h1>${infoStats(t,k)}<p>${l[2]}</p><div class="advice">${l[3]}</div>${button('closeModal','返回战场','primary full')}`,true);return}
 if(mode!=='codex'){codexReturn=mode==='scout'?'home':mode;hideTitle();setMode('codex')}
 codex={...codex,tab:t,asset:k,level:1,anim:'idle',rotate:false};resetCam();dirty=true;renderUI();
}
function renderCodex(){
 let c=codex,t=c.tab,k=c.asset,lib=codexList(t),d=lib[k]||Object.values(lib)[0],l=t==='story'?null:loreFor(t,k);
 $('sceneTitle').textContent=t==='story'?'失落王国编年史':d.name;$('sceneSub').textContent=t==='story'?'世界观 · 王国战役':(l[0]||'王国百科')+' · 实时 3D 预览';
 $('left').innerHTML=`<div class="kicker">ROYAL ARCHIVE</div><h2>王国百科</h2><div class="codex-tabs">${[['building','建筑'],['troop','军团'],['spell','法术'],['story','历史']].map(([k,n])=>button('codexTab:'+k,n,k===t?'active':'')).join('')}</div>${Object.entries(lib).map(([k,e])=>`<button class="choice ${k===c.asset?'active':''}" data-act="codexAsset:${k}">${t==='troop'?portrait(k):'<span class="ico">'+(e.icon||'✦')+'</span>'}<span><strong>${e.name}</strong><small>${t==='story'?D.story[+k].chapter:(loreFor(t,k)[1]||e.role||'王国资产')}</small></span></button>`).join('')}`;
 if(t==='story'){$('dock').innerHTML=dockButton('codexBack','↶','返回');$('modeHint').textContent='在左侧选择章节，阅读王国历史及任务';let i=+k,story=D.story[i],m=D.missions[i];$('right').innerHTML=`<div class="kicker">${story.chapter}</div><h2>${escape(m.name)}</h2><span class="tag">${story.faction}</span><div class="storyHead"><b>${story.speaker}</b><p>${story.quote}</p></div><p class="lore">${story.after}</p><div class="advice">目标：${m.goal}<br>${story.tip}</div>${button('codexBack','返回王国','full primary')}`;return}
 let dt=dataFor(t,k);let official=t==='building'?dt.max:0;
 $('right').innerHTML=`<div class="modelHero">${t==='troop'?portrait(k,'large'):''}<div class="en">${l[0]}</div><h2>${dt.name}</h2><span class="tag">${l[1]||dt.role||'官方规则'}</span></div>${infoStats(t,k,c.level)}${t==='building'?section('等级结构预览',`<div class="row wrap">${Array.from({length:dt.max},(_,i)=>button('codexLevel:'+(i+1),'Lv.'+(i+1),c.level===i+1?'active mini':'mini')).join('')}</div>`):''}${section('背景故事',`<p class="lore">${l[2]}</p>`)}${section('战术建议',`<div class="advice">${l[3]}</div>${l[4]?'<p class="small">注意：'+l[4]+'</p>':''}<div class="small">${dt.unlock?'议事厅 '+dt.unlock+' 级解锁':'基础可用'}</div>`)}${t==='troop'&&k!=='pet'?section('动作预览',`<div class="toolgrid">${[['idle','待机'],['walk','行走'],['attack','攻击']].map(([v,n])=>button('codexAnim:'+v,n,c.anim===v?'active':'')).join('')}</div>`):''}${(t==='building'||t==='troop'&&k!=='pet')?button('codexEdit','进入外观创作','primary full'):''}${button('codexBack','返回之前界面','full')}`;
 $('modeHint').textContent='鼠标拖拽环绕 · 滚轮缩放 · 右侧切换等级或动作';$('dock').innerHTML=dockButton('camReset','⌖','镜头复位')+dockButton('codexRotate','⟳','自动环绕','',c.rotate)+dockButton('frontView','▤','正视图')+dockButton('topView','▦','顶视图')+dockButton('codexBack','↶','返回','','','primary');
}
function openProgress(){
 let hero=state.hero,gear=D.gear[hero.gear],can=hallLevel()>=2&&state.home.some(b=>b.type==='shrine'),rs=state.stats;
 showModal('progress',`<div class="kicker">ROYAL COUNCIL · 王国成长</div><h1>${escape(state.name)}的王国</h1><div class="split">${card(`<h3>王国繁荣度</h3><div class="statblocks">${statBlock('继承人等级',1+Math.floor(state.earned/100))}${statBlock('议事厅等级',hallLevel())}${statBlock('建造数量',rs.built)}${statBlock('战役胜利',rs.won)}</div><p class="small">通过升级、获胜与任务获取王国经验。</p>`)}${card(`${portrait('hero','large')}<h3>奥林 · 断冕骑士</h3><div class="keyval">英雄等级<b>${hero.level}/5</b></div><div class="keyval">装备<b>${gear.name}</b></div><div class="keyval">战宠<b>${hero.pet?'露米 · 辉晶灵':'未装备'}</b></div><p class="small">${can?'圣殿已激活英雄成长。':'升级议事厅至2级并建设英雄圣殿'}</p>${button('heroUpgrade','提升英雄 · ♨ '+(18+hero.level*12),'primary full',!can||hero.level>=5?'disabled':'')}${Object.entries(D.gear).map(([k,g])=>button('equip:'+k,g.name+' · '+g.desc,hero.gear===k?'full active':'full',!can?'disabled':'')).join('')}${button('petToggle',hero.pet?'解除战宠协同':'契约露米 · ♨ 20','full',!can?'disabled':'')}`)}</div>${section('王国任务与成就',D.achievements.map(a=>card(`<div class="row between"><div><strong>${a.name}</strong><div class="small">${a.desc} · ${Math.min(a.n,rs[a.key]||0)}/${a.n}</div></div>${button('claim:'+a.id,state.claimed[a.id]?'已领取':'领取 '+a.reward,'mini primary',state.claimed[a.id]||(rs[a.key]||0)<a.n?'disabled':'')}</div><div class="meter"><i style="width:${Math.min(100,(rs[a.key]||0)/a.n*100)}%"></i></div>`)).join(''))}`);
}
function canGrowHero(){return hallLevel()>=2&&state.home.some(b=>b.type==='shrine')}
function openPresets(which='army'){
 if(mode!=='home'&&mode!=='sandbox')return;let key=which==='army'?(mode==='sandbox'?'sandboxArmyPresets':'armyPresets'):(mode==='sandbox'?'sandboxLayouts':'layouts'),items=state[key];let title=which==='army'?'阵容预设':'王国阵型';
 showModal('presets',`<div class="kicker">LOCAL LOADOUTS</div><h1>${title}</h1><p class="small">保存当前${which==='army'?'军队搭配':'建筑布局'}，可随时载入。主线与沙盒分别管理。</p><input type="text" id="presetName" maxlength="24" placeholder="预设名称" value="我的${title}"><div class="row" style="margin:10px 0">${button('presetSave:'+which,'保存当前配置','primary')}${button('closeModal','关闭')}</div>${items.map((p,i)=>card(`<div class="row between"><div><b>${escape(p.name)}</b><div class="small">${which==='army'?'人口 '+pop(p.data):p.data.length+' 座建筑'}</div></div><div class="row">${button('presetLoad:'+which+'-'+i,'载入','mini')}${button('presetDelete:'+which+'-'+i,'删除','mini danger')}</div></div>`)).join('')}`,true)
}
function scoutMission(i){let sb=mode==='sandbox';if(!sb&&i>Object.keys(state.cleared).length)return;closeModal();scout={id:i,from:sb?'sandbox':'home',bs:battleLayout(D.missions[i])};mode='scout';document.body?.classList.remove('inspect-mode');selected=null;dirty=true;resetCam();renderUI()}
function renderScout(){let i=scout.id,m=D.missions[i];$('sceneTitle').textContent=m.name;$('sceneSub').textContent='战前侦察 · 不消耗资源';$('left').innerHTML=`<div class="kicker">RECONNAISSANCE</div><h2>战场侦察</h2>${card(`<h3>${m.goal}</h3><p class="small">${D.story[i].tip}</p>`)}${section('防御情报',scout.bs.filter(b=>D.buildings[b.type].damage).map(b=>button('scoutPick:'+b.id,D.buildings[b.type].name+' · 范围 '+D.buildings[b.type].range,'full')).join(''))}`;$('right').innerHTML=`<div class="kicker">INTELLIGENCE</div><h2>${selected?D.buildings[selected.type].name:'敌情分析'}</h2>${selected?infoStats('building',selected.type,selected.level):card(`<div class="keyval">建筑数<b>${scout.bs.length}</b></div><div class="keyval">防御数<b>${scout.bs.filter(b=>D.buildings[b.type].damage).length}</b></div><p class="small">点击防御塔查看射程，规划部署路线。</p>`)}${button('scoutBack','返回战役详情','full')}${button('scoutPrepare','编组军队','full primary')}`;$('modeHint').textContent='点击敌方建筑查看生命与攻击范围 · 绿色边界为部署区';$('dock').innerHTML=dockButton('scoutBack','↶','返回')+dockButton('scoutPrepare','⚔','编组','','','primary')+dockButton('camReset','⌖','复位')}

function renderUI(){
 document.body?.classList.toggle('realm',mode==='home'||mode==='sandbox');
 document.body?.classList.toggle('war',mode==='battle');
 document.body?.classList.toggle('archive',mode==='codex');
 if(mode!=='home'&&mode!=='sandbox'){$('guidance').innerHTML='';$('quick').innerHTML=''}
 updateResources();document.querySelectorAll('#mainNav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode||(mode==='battle'&&b.dataset.mode==='campaign')));
 if(mode==='home'||mode==='sandbox')renderHome();else if(mode==='creator')renderCreator();else if(mode==='battle')renderBattleUI();else if(mode==='codex')renderCodex();else if(mode==='scout')renderScout();
}
function tutorialText(){if(state.stats.built===0)return ['重建边境要塞','选择任意建筑，点击空地放置。','建造'];if(state.stats.upgraded===0)return ['王国的成长','点击议事厅或其他建筑，升级一次。','升级'];if(state.stats.won===0)return ['夺回失落的边境','打开战役，选择首个关卡并部署军队。','战斗'];return ['继续复兴王国','完成更多战役，升级科技或探索创作工作室。','探索']}
function renderHome(){
 const sandbox=mode==='sandbox',bs=buildings(),d=selected?D.buildings[selected.type]:null,t=tutorialText();
 $('sceneTitle').textContent=sandbox?'自由沙盒':'边境要塞';$('sceneSub').textContent=sandbox?'自由建设 · 无限资源 · 独立进度':['','荒废边境','复兴城镇','翡翠要塞','荣耀王都'][hallLevel()]+' · 议事厅 '+hallLevel()+' 级';
 $('left').innerHTML=`<div class="kicker">${sandbox?'SANDBOX':'KINGDOM'}</div><h2>${sandbox?'自由建造':'王国管理'}</h2>`+
 (!sandbox&&!state.tutorialSkip?card(`<div class="row between"><span class="tag">新手任务</span>${button('skipTutorial','跳过','mini ghost')}</div><h3 style="margin-top:9px">${t[0]}</h3><div class="small">${t[1]}</div><div class="meter"><i style="width:${[state.stats.built,state.stats.upgraded,state.stats.won].filter(Boolean).length*33.33}%"></i></div>`):'')+
 section('建造建筑',Object.entries(D.buildings).filter(([k])=>k!=='hall').map(([k,x])=>`<button class="choice ${tool==='build:'+k?'active':''}" data-act="build:${k}" ${!sandbox&&!unlocked(x)?'disabled':''}><span class="ico">${x.icon}</span><span><strong>${x.name}</strong><small>${!sandbox&&!unlocked(x)?'议事厅 '+x.unlock+' 级解锁':sandbox?'无限资源':'◈ '+x.cost} · ${D.lore.building[k][1]}</small></span></button>`).join(''))+
 section('管理',button('army','⚔ 军队阵容','full')+button('progress','♛ 王国成长','full')+button('codexOpen','▤ 王国百科','full')+button('layoutPresets','▦ 阵型管理','full')+button('campaign','✧ 战役地图','full primary')+(sandbox?button('customMaps','试玩自制地图','full')+button('sandboxBattle','演练战斗','full')+button('sandboxOptions','沙盒战术设置','full'):''));
 if(!selected||!d)$('right').innerHTML=`<div class="kicker">YOUR DOMAIN</div><h2>${sandbox?'沙盒概览':'王国发展'}</h2>`+
 card(`<div class="row"><div class="iconCircle">♛</div><div><strong>${escape(state.name)} · 继承人</strong><div class="small">王国等级 ${hallLevel()} · 战役 ${Object.keys(state.cleared).length}/8</div></div></div><div class="meter"><i style="width:${hallLevel()/4*100}%"></i></div>`)+
 section('资源收集',`<div class="keyval">待收金币<b class="gold">${sandbox?'∞':Math.floor(state.pending.gold)}</b></div><div class="keyval">待收辉晶<b style="color:#80c6d4">${sandbox?'∞':Math.floor(state.pending.crystal)}</b></div><div class="keyval">待收余烬<b>${sandbox?'∞':Math.floor(state.pending.ember)}</b></div>${!sandbox?`<div class="small">仓储上限 · 金币 ${storageCap('gold')} / 辉晶 ${storageCap('crystal')} / 余烬 ${storageCap('ember')}</div>`:''}${button('collect','收集全部资源','full primary')}`)+
 section('成长与科技',`<div class="keyval">建筑数<b>${bs.length}</b></div><div class="keyval">军队容量<b>${pop()} / ${sandbox?64:capacity()}</b></div><div class="keyval">战斗科技<b>Lv.${state.technology}</b></div>${button('research','研究战斗科技','full')}`)+
 section('下一步',button('campaign','前往战役','full primary')+button('codexOpen','查看百科','full')+button('progress','王国任务与成就','full')+button('creator','进入创作工作室','full'));
 else $('right').innerHTML=`<div class="kicker">BUILDING</div><div class="row"><div class="iconCircle">${d.icon}</div><div><h2 style="margin:0">${d.name}</h2><span class="tag">等级 ${selected.level}</span></div></div><p class="small">${d.desc}</p>`+
 section('建筑信息',`<div class="keyval">生命值<b>${Math.round(d.hp*(1+(selected.level-1)*.35))}</b></div><div class="keyval">占地<b>${d.foot} × ${d.foot}</b></div>${['mine','crystal','ember'].includes(selected.type)?`<div class="keyval">生产 / 10 秒<b>${d.rate*selected.level}</b></div>`:''}${d.damage?`<div class="keyval">防御伤害<b>${Math.round(d.damage*(1+.25*(selected.level-1)))}</b></div><div class="keyval">攻击范围<b>${d.range}</b></div>`:''}`)+
 section('升级预览',selected.level<d.max?`<div class="levelrow"><span>生命值</span><span>${Math.round(d.hp*(1+(selected.level-1)*.35))} → <b class="up">${Math.round(d.hp*(1+selected.level*.35))}</b></span></div>${selected.type==='hall'?'<div class="small">升级解锁更多建筑、兵种与成长系统。</div>':''}`:'<div class="small">已完成该建筑的最高等级。</div>')+section('操作',`<div class="stack">${button('infoB:'+selected.type,'查看3D图鉴','')}${button('upgrade',selected.level>=d.max?'已达最高等级':'升级 · ◈ '+Math.round((d.cost||230)*(.9+selected.level*.65)),'primary',selected.level>=d.max?'disabled':'')}${button('move','移动建筑','')}${button('rotate','旋转建筑 (R)','')}${button('inspect','3D 近距离观察','')}${button('delete','拆除建筑','danger',selected.type==='hall'?'disabled':'')}${button('deselect','取消选择','ghost')}</div>`);
 $('dock').innerHTML=[dockButton('collect','◈','收集资源'),dockButton('army','⚔','军队'),dockButton('campaign','✧','战役','','', 'primary'),dockButton('progress','♛','成长'),dockButton('codexOpen','▤','百科'),dockButton('creator','▣','创作'),...(tool?[dockButton('cancel','×','取消')]:[])].join('');
 $('modeHint').textContent=tool?.startsWith('build:')?'点击空地放置 '+D.buildings[tool.split(':')[1]].name+' · R 旋转 · ESC 取消':tool==='move'?'点击合法空地，确认建筑的新位置':sandbox?'无限资源 · 可独立测试阵型':'点击建筑查看信息 · 选择左侧建筑进行建造';homeHUD();
}
function collect(){if(mode==='sandbox'){toast('沙盒模式资源无限');return}let n=Math.floor(state.pending.gold+state.pending.crystal+state.pending.ember);if(!n){toast('资源正在生产，请稍候');return}let added=0;for(let k of['gold','crystal','ember']){let a=deposit(k,Math.floor(state.pending[k]));state.pending[k]-=a;added+=a}save();renderUI();if(!added){toast('仓储已满，建造或升级储藏库');return}sfx('magic');toast('收集资源成功 +' + added)}
function build(type,p){let bs=buildings(),d=D.buildings[type];if(!d||mode==='home'&&!unlocked(d)){toast('建筑尚未解锁');return}let x=Math.floor(p.x-d.foot/2+.5),z=Math.floor(p.z-d.foot/2+.5);if(!occupancy(bs,x,z,type)){toast('此处不可建设：建筑重叠或超出边界');return}if(!fund(d.cost)){toast('金币不足');return}spend(d.cost);selected=addBuilding(bs,type,x,z,placeRot);glowEvent={...center(selected),t:simTime};if(type!=='wall')buildOpen=false;state.stats.built+=mode==='home'?1:0;if(type!=='wall')tool=null;dirty=true;save();renderUI();sfx('hit');toast(d.name+' 已建成')}
function upgrade(){if(!selected)return;let d=D.buildings[selected.type],cost=Math.round((d.cost||230)*(.9+selected.level*.65));if(selected.level>=d.max)return;if(!fund(cost)){toast('金币不足');return}spend(cost);selected.level++;glowEvent={...center(selected),t:simTime};if(mode==='home'){state.stats.upgraded++;state.earned+=20}dirty=true;save();renderUI();sfx('magic');toast(d.name+' 升至 '+selected.level+' 级')}
function research(){if(mode==='sandbox'){toast('沙盒可自由测试，无需科技成本');return}if(!state.home.some(b=>b.type==='lab')){toast('需要先建设星辉研究院（议事厅 2 级）');return}if(state.technology>=5){toast('科技已满级');return}let c=140+state.technology*100;if(state.crystal<c){toast('辉晶不足，需要 '+c);return}state.crystal-=c;state.technology++;save();renderUI();toast('军队强化完成：等级 '+state.technology)}
function showModal(name,html,narrow=false){let scroll=modalName===name?$('modal').firstElementChild?.scrollTop||0:0;modalName=name;$('modal').dataset.panel=name;$('modal').hidden=false;$('modal').innerHTML=`<div class="dialog ${narrow?'narrow':''}"><button class="close mini" data-act="closeModal" aria-label="关闭">✕</button>${html}</div>`;if(scroll&&$('modal').firstElementChild)$('modal').firstElementChild.scrollTop=scroll}
function closeModal(){if(modalName==='settings'&&battle&&!battle.ended){battle.paused=!!battle.preSettingsPause;renderBattleUI()}if(modalName==='info'&&battle&&!battle.ended)battle.paused=!!battle.preInfoPause;if(modalName==='retreat'&&battle&&!battle.ended)battle.paused=!!battle.preRetreatPause;$('modal').hidden=true;modalName='';$('modal').innerHTML=''}
function openCampaign(){
 if(mode==='battle'){toast('请先结束当前战斗');return}
 mapOverview()
}
function openArmy(next=null){if(next!==null&&D.missions[next]?.fixed){let m=D.missions[next];showModal('fixed','<div class="kicker">誓约军团 · 固定阵容</div><h1>'+m.name+'</h1><p>此役使用当地驻军，保留你的常用编队。</p>'+Object.entries(m.fixed).map(([k,n])=>card('<div class="row">'+portrait(k)+D.troops[k].name+' ×'+n+'</div>')).join('')+button('start:'+next,'率领驻军出战','full primary'),true);return}showModal('army',`<div class="kicker">ARMY · 阵容配置</div><h1>军队编组</h1><div class="row between"><span>军队容量</span><strong class="gold">${pop()} / ${mode==='sandbox'?64:capacity()}</strong></div><div class="meter"><i style="width:${clamp(pop()/(mode==='sandbox'?64:capacity())*100,0,100)}%"></i></div><div class="split">${Object.entries(D.troops).map(([k,d])=>card(`<div class="row">${portrait(k)}<div style="flex:1"><strong>${d.name}</strong><div class="small">${d.role} · 人口 ${d.pop} · 生命 ${d.hp} / 攻击 ${d.dmg}${mode!=='sandbox'&&rank(k)?' · 专精 +'+rank(k):''}</div><div class="small">基础补给 ${d.cost} · ${d.unlock?'议事厅 '+d.unlock+' 级':'基础兵种'}</div>${button('infoT:'+k,'查看3D介绍','mini ghost info')}</div><div class="row">${button('armyMinus:'+k,'−','mini',(currentArmy()[k]||0)<=0?'disabled':'')}<b>${currentArmy()[k]||0}</b>${button('armyPlus:'+k,'+','mini',(!unlocked(d)&&mode!=='sandbox')||pop()+d.pop>(mode==='sandbox'?64:capacity())?'disabled':'')}</div></div>`)).join('')}</div><div class="row" style="margin-top:10px">${button('recommended','推荐阵容')}${button('clearArmy','清空阵容')}${button('armyPresets','阵容预设')}${mode==='sandbox'?'':button('training','单兵专精')}${button(next!==null?'start:'+next:'saveArmy',next!==null?'开始战斗':'保存阵容','primary')}${next!==null?button('campaign','返回战役','ghost'):''}</div><p class="small" style="margin-top:10px">编组免费。开战时消耗少量辉晶补给，失败后可重新训练。英雄与法术为独立战术资源。</p>`);$('modal').dataset.next=next===null?'':next}
function missionDetail(i){let m=D.missions[i];showModal('mission',`<div class="kicker">CHAPTER ${i+1} · ${m.label}</div><h1>${escape(m.name)}</h1><span class="tag">${D.story[i].faction}</span><div class="storyHead">${portrait(D.story[i].speaker.startsWith('奥林')?'hero':'advisor','large')}<b>${D.story[i].speaker}</b><p>${D.story[i].quote}</p></div><p>${m.desc}</p><div class="advice">战术建议：${D.story[i].tip}</div>${card(`<h3>战斗目标</h3><p>${m.goal}</p><div class="keyval">限时<b>${m.time} 秒</b></div><div class="keyval">通关奖励<b class="gold">◈ ${m.reward[0]} · ✦ ${m.reward[1]}</b></div><div class="keyval">额外战勋<b>迅速完成 · 保存有生力量</b></div>`)}<div class="stack">${button('scout:'+i,'3D 侦察敌方阵型','full')}${button('prepare:'+i,m.fixed?'查看固定阵容':'配置军队并出战','primary full')}${m.fixed?'':button('start:'+i,'使用当前阵容出战','full')}${button('campaign','返回战役地图','ghost full')}</div>`,true)}
function openSettings(){if(mode==='battle'&&battle&&!battle.ended){battle.preSettingsPause=battle.paused;battle.paused=true}let s=state.settings;showModal('settings',`<div class="kicker">SETTINGS</div><h1>设置</h1><div class="settingrow"><span>画质档位</span><select data-setting="quality">${[['low','低'],['medium','中'],['high','高'],['ultra','极致']].map(([v,n])=>'<option value="'+v+'" '+(s.quality===v?'selected':'')+'>'+n+'</option>').join('')}</select></div><div class="settingrow"><span>主城天气</span><select data-setting="weather">${[['auto','自动晴雨'],['clear','晴朗'],['rain','雨天']].map(([v,n])=>'<option value="'+v+'" '+(s.weather===v?'selected':'')+'>'+n+'</option>').join('')}</select></div><div class="settingrow"><span>昼夜交替</span><input type="checkbox" data-setting="cycle" ${s.cycle?'checked':''}></div><div class="settingrow"><span>战斗镜头反馈</span><input type="checkbox" data-setting="shake" ${s.shake?'checked':''}></div><div class="settingrow"><span>背景音乐</span><input aria-label="背景音乐音量" type="range" min="0" max="1" step=".05" data-setting="music" value="${s.music}"></div><div class="settingrow"><span>游戏音效</span><input aria-label="游戏音效音量" type="range" min="0" max="1" step=".05" data-setting="effects" value="${s.effects}"></div><div class="settingrow"><span>全部静音</span><input aria-label="全部静音" type="checkbox" data-setting="muted" ${s.muted?'checked':''}></div><div class="stack" style="margin-top:12px">${button('saveNow','立即保存')}${button('backup','导出本地存档备份')}${button('restore','从本地备份恢复')}<input id="restoreInput" type="file" accept=".json,application/json" hidden>${button('resetConfirm','重置所有游戏进度','danger')}</div><p class="small" style="margin-top:10px">游戏进度仅存于当前浏览器。保存备份文件可防止清理缓存造成丢失。</p>`,true)}
function setMode(m){if(mode==='battle'&&battle&&!battle.ended){toast('请先完成或结束当前战斗');return}if(m==='campaign'){hideTitle();openCampaign();return}hideTitle();closeModal();mode=m;if(m==='home'&&!state.started)state.started=true;buildOpen=false;document.body?.classList.toggle('inspect-mode',m==='codex'||m==='creator');selected=null;tool=null;hover=null;if(m==='creator'&&!creator)creator=newCreator('building');resetCam();dirty=true;renderUI()}
function resetCam(){if(!engine)return;let c=engine.camera;Object.assign(c,{x:10,z:10,y:0,angle:.55,pitch:.96,distance:mode==='creator'&&creator?.tab!=='map'?6.8:Math.max(40,Math.min(47,43*(($('gl').clientHeight||720)/($('gl').clientWidth||960)))),ortho:false});if((mode==='creator'&&creator?.tab!=='map')||mode==='codex'&&codex.tab!=='story'){
  // Leave space for the nameplate, helmet and bottom toolbar at the default zoom.
  const target=mode==='codex'?codex:creator;
  const troop=target.tab==='troop',giant=troop&&target.asset==='giant';
  const hall=target.tab==='building'&&target.asset==='hall';
  const tier=hall&&mode==='codex'?codex.level-1:0;
  const distance=troop?(giant?6.32:target.asset==='hero'?4.94:4.36):(hall?9.24+tier*.94:7.9);
  const y=troop?(giant? .977:.753):(hall?1.35+tier*.313:1.48);
  Object.assign(c,{x:10,z:10,y,pitch:.225,distance,angle:.38})
 }if(mode==='home'||mode==='sandbox')Object.assign(c,{distance:21.65,pitch:.71,y:.76,angle:.395,x:10.1,z:10.8});
 if(mode==='battle'||mode==='scout')Object.assign(c,{distance:34.5,pitch:1.07,y:0,angle:.065,x:10,z:12});
 if(titleOpen)Object.assign(c,{x:7.7,z:9.5,y:.92,angle:.72,pitch:.40,distance:19.7,ortho:false});$('camMode').textContent='透视'}
function battleLayout(m){
 let bs=[],push=(type,x,z,enemy=true,level=1)=>{let d=D.buildings[type],hp=Math.round(d.hp*(1+(level-1)*.35)),b={id:++serial,type,x,z,rot:0,level,enemy,hp,max:hp,cd:.4,dead:false};bs.push(b);return b};
 if(m.layout==='border'){push('hall',9,5);push('tower',6,8);push('tower',13,8);push('mine',5,4);push('crystal',14,4);for(let x=8;x<=11;x++)push('wall',x,10)}
 else if(m.layout==='mine'){push('mine',5,5);push('crystal',10,5);push('ember',14,6);push('tower',8,9);push('tower',12,9);push('mortar',9,2);for(let x=7;x<13;x++)push('wall',x,11)}
 else if(m.layout==='fort'){push('hall',9,4);push('tower',7,6);push('tower',13,6);push('storm',10,2);push('mortar',5,5);push('mine',14,4);for(let x=4;x<=16;x++){push('wall',x,8);if(x!==4&&x!==16)push('wall',x,3)}for(let z=4;z<8;z++){push('wall',4,z);push('wall',16,z)}}
 else if(m.layout==='defend'){push('hall',9,13,false);push('tower',6,12,false);push('tower',13,12,false);push('mortar',9,10,false);for(let x=5;x<15;x++)if(x!==9&&x!==10)push('wall',x,9,false)}
 else if(m.layout==='ruin'){push('tower',6,7);push('tower',13,7);push('mortar',9,9);push('storm',10,4);for(let x=7;x<13;x++)push('wall',x,5);for(let z=6;z<10;z++)push('wall',7,z);push('decor',10,2)}
 lateLayout(m,push);return bs;
}
function startBattle(i,custom=null,forceSandbox=false){
 let sandbox=forceSandbox||mode==='sandbox',m=custom?{name:custom.name||'自定义挑战',kind:custom.defend?'defend':'siege',label:custom.defend?'守城演练':'自定义',goal:custom.defend?'保护自己的议事厅，抵挡三波入侵':'摧毁敌方议事厅',reward:[0,0,0],time:custom.defend?100:160,layout:'custom'}:D.missions[i];
 if(!m)return;if(pop()===0&&!sandbox&&!m.fixed){toast('请先编组军队');return}let army={...Object.fromEntries(Object.keys(D.troops).map(k=>[k,0])),...clone(m.fixed||(custom?.defend&&custom.from==='home'?state.army:sandbox?state.sandboxArmy:state.army))};if(sandbox&&pop(army)===0)army=clone(D.recommended);if(!sandbox&&!m.fixed&&(pop(army)>capacity()||Object.entries(army).some(([k,c])=>c>0&&(!D.troops[k]||!unlocked(D.troops[k]))))){toast('请调整军队阵容：容量或兵种解锁条件不满足');return}
 let fee=Math.max(5,Math.round(Object.entries(army).reduce((n,[k,v])=>n+(D.troops[k]?.cost||0)*v,0)*.1));if(lesson)fee=0;if(!sandbox&&state.crystal<fee){toast('辉晶不足，补给需要 '+fee);return}if(!sandbox){state.crystal-=fee;state.stats.battles++}
 let list=custom?custom.buildings.filter(b=>b.type!=='decor').map(b=>({...b,id:++serial,enemy:!custom.defend,hp:Math.round(D.buildings[b.type].hp*(1+.35*(b.level-1))),max:Math.round(D.buildings[b.type].hp*(1+.35*(b.level-1))),cd:.5,dead:false})):battleLayout(m);
 let h=state.hero||{level:1,gear:'shield',pet:false},gear=D.gear[h.gear]||D.gear.shield,heroDef={...D.hero,hp:Math.round(D.hero.hp*(1+(h.level-1)*.12)*(sandbox?1:gear.hp)),dmg:Math.round(D.hero.dmg*(1+(h.level-1)*.1)*(sandbox?1:gear.attack))};
 if(sandbox)heroDef={...D.hero};
 battle={id:i,m,sandbox,orders:2,ordering:false,focusTime:0,focus:null,reinforcements:0,ranks:sandbox?{}:clone(state.ranks||{}),returnTo:custom?.defend?custom.from:custom&&mode==='creator'?'creator':null,heroDef,tech:sandbox?(state.sandboxTech||0):state.technology,petEnabled:sandbox?!!state.sandboxPet:!!h.pet,heroBoost:!sandbox?(gear.boost||0):0,petClock:2,pet:null,damage:{},heal:0,shake:0,custom:custom?clone(custom):null,originalArmy:clone(army),bs:list,tiles:custom?.tiles||landscape(m),army,units:[],fx:[],time:m.time,elapsed:0,paused:false,speed:1,ended:false,selected:Object.keys(army).find(k=>army[k]>0)||'hero',spell:null,spellUses:{heal:2,fire:2,rally:1,frost:1},heroDeployed:false,heroSkill:false,boost:0,wave:0,spawned:0,score:0,initialCount:Object.values(army).reduce((a,b)=>a+b,0)+1,placed:0,deadFriends:0,navVersion:0,nav:null,rescue:m.kind==='rescue'?{id:++serial,type:'scout',x:10.5,z:2.3,hp:250,max:250,active:false,moving:false,angle:0,path:[],cd:0}:null,customZone:custom?.zone||16};
 hideTitle();mode='battle';document.body?.classList.remove('inspect-mode');selected=null;tool=null;closeModal();resetCam();dirty=true;save();renderUI();toast(m.goal+' · 选择兵种，在绿色部署区放兵');
}
function buildNav(){let ar=new Uint8Array(400);for(let b of battle.bs){if(b.dead)continue;let f=D.buildings[b.type].foot;for(let z=b.z;z<b.z+f;z++)for(let x=b.x;x<b.x+f;x++)if(x>=0&&x<20&&z>=0&&z<20)ar[z*20+x]=1}if(battle.tiles)battle.tiles.forEach((v,i)=>{if(v>=3)ar[i]=1});battle.nav=ar}
function route(u,t,reach){
 if(!battle.nav)buildNav();let ar=battle.nav,xx=clamp(Math.floor(u.x),0,19),zz=clamp(Math.floor(u.z),0,19),start=zz*20+xx,q=[start],prev=new Int16Array(400).fill(-2),idx=0,end=-1;prev[start]=-1;
 while(idx<q.length){let a=q[idx++],x=a%20,z=Math.floor(a/20);
 if(Math.hypot(x+.5-t.x,z+.5-t.z)<=reach+.13){end=a;break}
 for(let [dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){let X=x+dx,Z=z+dz,v=Z*20+X;if(X<0||Z<0||X>=20||Z>=20||ar[v]||prev[v]!==-2)continue;prev[v]=a;q.push(v)}
 }
 if(end===-1)return null;let p=[];for(let v=end;v!==start&&v!==-1;v=prev[v])p.push({x:v%20+.5,z:Math.floor(v/20)+.5});return p.reverse();
}
function nearest(list,u,weight=()=>1){let best=null,s=Infinity;for(let a of list){let t=a.type&&D.buildings[a.type]&&a.level?center(a):a,dd=dist(t,u)*weight(a);if(dd<s){best=a;s=dd}}return best}
function troopDef(u){return u.type==='hero'?(u.enemy?D.hero:battle?.heroDef||D.hero):D.troops[u.type]||D.troops.guard}
function spawn(type,x,z,enemy=false){
 const d=type==='hero'?(enemy?D.hero:battle.heroDef||D.hero):D.troops[type],f=enemy?1:1+(battle.tech||0)*.075+(battle.ranks[type]||0)*.08,id=++serial;
 battle.units.push({id,order:battle.units.length,type,x,z,enemy,attackTime:0,hitTime:0,hp:Math.round(d.hp*f),max:Math.round(d.hp*f),cd:.3,angle:enemy?0:Math.PI,moving:false,search:0,target:null,path:[],version:-1});if(type==='hero'&&!enemy&&battle.petEnabled)battle.pet={x:x+.35,z:z+.25,type:'pet',hp:D.pet.hp,id:++serial,angle:Math.PI};return battle.units.at(-1)
}
function legalDeploy(p){let zone=battle.m.kind==='defend'?11:battle.customZone;return p&&p.x>.1&&p.z>=zone&&p.x<19.9&&p.z<19.9&&!battle.bs.some(b=>!b.dead&&p.x>=b.x&&p.x<b.x+D.buildings[b.type].foot&&p.z>=b.z&&p.z<b.z+D.buildings[b.type].foot)&&(!battle.tiles||battle.tiles[Math.floor(p.z)*20+Math.floor(p.x)]<3)}
function deploy(p,n=1){let k=battle.selected;if(!legalDeploy(p)){toast('请在绿色部署区的空地放置部队');return}
 if(k==='hero'){if(battle.heroDeployed){toast('英雄已经部署');return}spawn(k,p.x,p.z);battle.heroDeployed=true;battle.placed++;sfx('click');renderBattleUI();return}
 if(!battle.army[k]){toast('该兵种已全部部署');return}
 for(let i=0;i<n&&battle.army[k]>0;i++){let pp={x:clamp(p.x+(i%3-1)*.18,.2,19.8),z:clamp(p.z+Math.floor(i/3)*.2,.2,19.8)};if(!legalDeploy(pp))pp=p;spawn(k,pp.x,pp.z);battle.army[k]--;battle.placed++}sfx('click');renderBattleUI()
}
function deployAll(){let z=battle.m.kind==='defend'?14.8:Math.max(16.5,battle.customZone+.4),i=0;for(let k of Object.keys(battle.army)){let n=battle.army[k];for(let j=0;j<n;j++){let p={x:3.2+((i*1.27)%13.5),z:z+(i%3)*.55};if(!legalDeploy(p))p={x:2.5+(i%12),z:Math.min(19.4,Math.max(battle.customZone+.3,18.3))};if(!legalDeploy(p)){outer:for(let zz=19;zz>=battle.customZone;zz--)for(let xx=0;xx<20;xx++){let test={x:(xx+i)%20+.5,z:zz+.5};if(legalDeploy(test)){p=test;break outer}}}if(legalDeploy(p)){spawn(k,p.x,p.z);battle.army[k]--;battle.placed++;i++}}}if(!battle.heroDeployed){let p={x:10,z:18};if(!legalDeploy(p)){outer:for(let z=19;z>=battle.customZone;z--)for(let x=0;x<20;x++){let pos={x:x+.5,z:z+.5};if(legalDeploy(pos)){p=pos;break outer}}}if(legalDeploy(p)){spawn('hero',p.x,p.z);battle.heroDeployed=true;battle.placed++}}toast('军队已按可用部署区集结');renderBattleUI()}
function hit(target,amount,x,z,color='#f2cd83',source=null){
 if(!target||target.hp<=0||sealed(target))return;let dealt=Math.min(amount,target.hp);if(source&&!source.enemy&&target.enemy){let key=source.type||'spell';battle.damage[key]=(battle.damage[key]||0)+dealt}target.hitTime=.28;target.hp-=amount;battle.fx.push({x,z,y:.7,life:.5,color,kind:'hit'});sfx('hit');
 if(target.hp<=0){target.hp=0;if(target.level){target.dead=true;battle.nav=null;battle.navVersion++;dirty=true;if(target.enemy)battle.score++;battle.shake=Math.max(battle.shake,.24)}else if(!target.enemy&&target!==battle.rescue)battle.deadFriends++;battle.fx.push({x,z,y:.22,life:1,color:'#c8beae',kind:'blast'})}
}
function spellAt(p,k){if(battle.spellUses[k]<=0)return;let s=D.spells[k];if(k==='rally'){if(!battle.units.some(u=>!u.enemy&&u.hp>0&&u.type==='hero')){toast('需要存活的英雄');return}battle.boost=10+(battle.heroBoost||0);}
 battle.spellUses[k]--;if(k==='frost'){for(let x of [...battle.bs,...battle.units])if(x.enemy&&x.hp>0&&dist(p,x.level?center(x):x)<=s.r)x.frozen=5}else if(k==='fire'){for(let b of battle.bs.filter(b=>b.enemy&&!b.dead)){let c=center(b);if(dist(c,p)<=s.r)hit(b,s.power,c.x,c.z,'#ffc077',{type:'fire'})}for(let u of battle.units.filter(u=>u.enemy&&u.hp>0)){if(dist(u,p)<=s.r)hit(u,s.power,u.x,u.z,'#ffc077',{type:'fire'})}}else for(let u of battle.units.filter(u=>!u.enemy&&u.hp>0)){if(dist(u,p)<=s.r){battle.heal+=Math.min(s.power,u.max-u.hp);u.hp=Math.min(u.max,u.hp+s.power)}}
 battle.fx.push({x:p.x,z:p.z,y:.06,life:1.25,color:k==='frost'?'#8decff':k==='fire'?'#ffc478':'#91f0bd',kind:'spell',radius:s.r});battle.spell=null;sfx('magic');toast(s.name+' 已释放');renderBattleUI()
}
function targetAlive(t){return t&&t.hp>0&&!t.dead}
function aiStep(u,dt){
 const d=troopDef(u);u.cd-=dt;u.search-=dt;u.attackTime=Math.max(0,(u.attackTime||0)-dt);u.hitTime=Math.max(0,(u.hitTime||0)-dt);if(u.hp<=0||u.frozen>0){u.moving=false;return}
 if(d.heal&&!u.enemy){let h=nearest(battle.units.filter(v=>v!==u&&!v.enemy&&v.hp>0&&v.hp<v.max-5),u);if(h){let dd=dist(u,h);if(dd<d.range){u.moving=false;if(u.cd<=0){let amount=d.dmg*(1+.10*(battle.ranks[u.type]||0));battle.heal+=Math.min(amount,h.max-h.hp);h.hp=Math.min(h.max,h.hp+amount);u.attackTime=.42;u.cd=d.rate;battle.fx.push({x:h.x,z:h.z,y:.7,life:.45,color:'#a5f1bb',kind:'hit'})}return}moveDirect(u,h,dt,d.speed);return}}
 let enemyUnits=battle.units.filter(v=>v.enemy!==u.enemy&&v.hp>0),enemyBs=battle.bs.filter(b=>b.enemy!==u.enemy&&!b.dead&&!sealed(b));
 if(u.search<=0||!targetAlive(u.target)||u.version!==battle.navVersion){u.search=.6+(u.order%5)*.08;u.version=battle.navVersion;
 let near=nearest(enemyUnits,u);let target=near&&dist(near,u)<(u.enemy?4.6:3.8)?near:nearest(enemyBs,u,b=>d.wallBonus&&b.type==='wall'?.3:u.type==='giant'&&D.buildings[b.type].damage?.64:b.type==='wall'?1.45:1);
 if(!target&&enemyUnits.length)target=near;
 if(!u.enemy&&battle.focusTime>0&&targetAlive(battle.focus)&&(!near||dist(near,u)>1.65))target=battle.focus;
 if(target&&!target.level&&!d.fly&&dist(target,u)>d.range+.22&&route(u,target,d.range+.22)===null&&enemyBs.length)target=nearest(enemyBs,u);
 
 if(!target&&!u.enemy&&battle.rescue&&!battle.rescue.active){u.target=null;let r=battle.rescue,rr=route(u,r,1.5);u.path=rr||[]}
 else {u.target=target;u.path=[];if(target&&target.level&&!d.fly){let p=center(target),reach=d.range+D.buildings[target.type].foot*.5;u.path=route(u,p,reach);if(u.path===null){
 let walls=enemyBs.filter(b=>b.type==='wall').sort((a,b)=>dist(center(a),u)-dist(center(b),u));for(let w of walls){let r=route(u,center(w),d.range+.5);if(r){u.target=w;u.path=r;break}}if(u.path===null)u.path=[]}
 }}
 }
 let v=u.target;if(!targetAlive(v)){if(u.path?.length){if(dist(u,u.path[0])<.12)u.path.shift();if(u.path.length)moveDirect(u,u.path[0],dt,d.speed)}else u.moving=false;return}
 let pos=v.level?center(v):v,range=d.range+(v.level?D.buildings[v.type].foot*.5:.22),dd=dist(u,pos);u.angle=Math.atan2(pos.x-u.x,pos.z-u.z);
 if(dd<=range+.06){u.moving=false;if(u.cd<=0){u.cd=d.rate;let p=d.dmg*(u.enemy?1:1+(battle.tech||0)*.12+(battle.ranks[u.type]||0)*.10)*(battle.boost>0&&!u.enemy?1.45:1);if(v.type==='wall')p*=d.wallBonus||1;u.attackTime=.42;hit(v,p,pos.x,pos.z,u.enemy?'#e47e66':'#f2d485',u);if(d.splash){for(let b of enemyBs){if(b!==v&&dist(center(b),pos)<d.splash)hit(b,p*.45,center(b).x,center(b).z,'#efb48b',u)}for(let o of enemyUnits)if(o!==v&&dist(o,pos)<d.splash)hit(o,p*.45,o.x,o.z,'#efb48b',u)}
 battle.fx.push({kind:'beam',x:u.x,z:u.z,y:d.fly?1.7:.8,tx:pos.x,tz:pos.z,ty:v.level?1:.6,life:.18,color:u.enemy?'#e99376':'#f5dc9c'});}}
 else {if(d.fly||!v.level){if(!d.fly&&blocked(u.x+(pos.x-u.x)/dd*.30,u.z+(pos.z-u.z)/dd*.30)){let p=route(u,pos,range);if(p?.length)moveDirect(u,p[0],dt,d.speed);else u.search=0}else moveDirect(u,pos,dt,d.speed)}else{if(u.path?.length){if(dist(u,u.path[0])<.13)u.path.shift();if(u.path.length)moveDirect(u,u.path[0],dt,d.speed);else {let cx=u.x+(pos.x-u.x)/dd*.15,cz=u.z+(pos.z-u.z)/dd*.15;if(!blocked(cx,cz))moveDirect(u,pos,dt,d.speed);else u.moving=false}}else u.moving=false}}
}
function blocked(x,z){if(!battle.nav)buildNav();let a=Math.floor(x),b=Math.floor(z);return a<0||a>=20||b<0||b>=20||battle.nav[b*20+a]}
function moveDirect(u,p,dt,speed){let dx=p.x-u.x,dz=p.z-u.z,len=Math.hypot(dx,dz);if(len<.06){u.moving=false;return}u.angle=Math.atan2(dx,dz);let step=Math.min(len,dt*speed),nx=u.x+dx/len*step,nz=u.z+dz/len*step;if(troopDef(u)?.fly||!blocked(nx,nz)){u.x=nx;u.z=nz;u.moving=true}else if(!blocked(nx,u.z)){u.x=nx;u.moving=true}else if(!blocked(u.x,nz)){u.z=nz;u.moving=true}else u.moving=false}
function waveSpawn(){const types=battle.wave===0?['guard','guard','ranger','guard','scout']:battle.wave===1?['giant','guard','ranger','ranger','breaker','scout']:['giant','giant','mage','guard','ranger','breaker','wing'];for(let i=0;i<types.length;i++){spawn(types[i],3+i*2.2,.9+(i%2)*.4,true)}battle.wave++;toast('敌军第 '+battle.wave+' 波来袭！')}
function updateBattle(dt){
 if(battle.ended||battle.paused||lesson&&lesson.step<7)return;if(battle.placed===0)return;dt*=battle.speed;battle.elapsed+=dt;advanceSpecial(dt);battle.time=Math.max(0,battle.time-dt);battle.boost=Math.max(0,battle.boost-dt);battle.shake=Math.max(0,battle.shake-dt);
 if(battle.m.kind==='defend'&&battle.wave<3&&battle.elapsed>[4,32,60][battle.wave])waveSpawn();
 for(let u of battle.units)aiStep(u,dt);
 if(battle.pet){let h=battle.units.find(u=>!u.enemy&&u.type==='hero'&&u.hp>0);if(!h){battle.pet.hp=0}else{let p=battle.pet;p.x+=(h.x+.4-p.x)*Math.min(1,dt*4);p.z+=(h.z+.3-p.z)*Math.min(1,dt*4);p.angle=h.angle;battle.petClock-=dt;if(battle.petClock<=0){battle.petClock=D.pet.rate;for(let u of battle.units.filter(u=>!u.enemy&&u.hp>0&&dist(u,p)<=D.pet.r)){let heal=Math.min(D.pet.heal,u.max-u.hp);battle.heal+=heal;u.hp+=heal;if(heal)battle.fx.push({x:u.x,z:u.z,y:.76,life:.42,kind:'hit',color:'#a4e8c4'})}}}}
 
 // prevent crowd overlap gently
 for(let i=0;i<battle.units.length;i++){let a=battle.units[i];if(a.hp<=0)continue;for(let j=i+1;j<battle.units.length;j++){let b=battle.units[j];if(b.hp<=0||a.enemy!==b.enemy||!!troopDef(a).fly!==!!troopDef(b).fly)continue;let dx=a.x-b.x,dz=a.z-b.z,r=Math.hypot(dx,dz);if(r<.35&&r>.001){let k=(.35-r)*.5*dt*5,ax=a.x+dx/r*k,az=a.z+dz/r*k,bx=b.x-dx/r*k,bz=b.z-dz/r*k;if(!blocked(ax,az)){a.x=ax;a.z=az}if(!blocked(bx,bz)){b.x=bx;b.z=bz}}}}
 for(let b of battle.bs){if(b.dead)continue;let d=D.buildings[b.type];if(!d.damage||b.frozen>0)continue;b.cd-=dt;if(b.cd>0)continue;let c=center(b),ts=battle.units.filter(u=>u.enemy!==b.enemy&&u.hp>0&&dist(u,c)<d.range&&(b.type!=='mortar'||!troopDef(u).fly));if(b.enemy&&battle.rescue?.active&&battle.rescue.hp>0&&dist(battle.rescue,c)<d.range)ts.push(battle.rescue);let u=nearest(ts,c,u=>b.type==='storm'&&troopDef(u)?.fly?.5:1);if(!u){b.cd=.3;continue}b.cd=d.rate;hit(u,d.damage*(1+(b.level-1)*.25),u.x,u.z,'#e89e7a');if(b.type==='mortar')for(let a of ts)if(a!==u&&dist(a,u)<1.25)hit(a,d.damage*.5,a.x,a.z,'#e89e7a');battle.fx.push({kind:'beam',x:c.x,z:c.z,y:1.8,tx:u.x,tz:u.z,ty:.8,life:.26,color:'#ffbd77'})}
 if(battle.rescue){let r=battle.rescue;if(!r.active&&battle.units.some(u=>!u.enemy&&u.hp>0&&dist(u,r)<2.2)){r.active=true;toast('信使已获救！正在向南部撤离。');r.path=[]}
 if(r.active&&r.hp>0){r.cd-=dt;if(r.cd<=0){r.cd=.6;r.path=route(r,{x:10,z:18.7},.8)||[]}if(r.path.length){if(dist(r,r.path[0])<.15)r.path.shift();if(r.path.length)moveDirect(r,r.path[0],dt,1.55)}}}
 battle.fx.forEach(e=>e.life-=dt);battle.fx=battle.fx.filter(e=>e.life>0);
 let alive=battle.units.filter(u=>!u.enemy&&u.hp>0).length,reserve=Object.values(battle.army).reduce((s,n)=>s+n,0)+(battle.heroDeployed?0:1),m=battle.m.kind,win=false,lose=false;
 if(m==='siege')win=!battle.bs.some(b=>b.enemy&&b.type==='hall'&&!b.dead);
 if(m==='raid')win=!battle.bs.some(b=>b.enemy&&['mine','crystal','ember'].includes(b.type)&&!b.dead);
 if(m==='defend'){lose=battle.bs.some(b=>!b.enemy&&b.type==='hall'&&b.dead);win=battle.wave===3&&!battle.units.some(u=>u.enemy&&u.hp>0)&&!lose;if(battle.time<=0&&!lose)win=true}
 if(m==='rescue'){win=battle.rescue.active&&battle.rescue.z>17.9;lose=battle.rescue.hp<=0}
 if((battle.time<=0&&!win)||(alive===0&&reserve===0&&m!=='defend'&&!(m==='rescue'&&battle.rescue?.active)))lose=true;
 if(win||lose)finishBattle(win);
}
function battleReview(win){
 let b=battle,goals=['夺取主要目标','剩余时间超过 28%','至少 40% 已部署部队生还'];
 let passed=[win,b.time>b.m.time*.28,b.placed-b.deadFriends>=b.placed*.4];
 let advice=['在两翼放下巨卫承受弩炮攻击，再让游侠跟进。','先击毁资源建筑。用集火令标记最远的熔炉。','让破城工兵跟着巨卫前进，用落星清理内墙后的火力点。','第一波保留治疗，第二、三波在塔下迎击。','接近信使后注意撤离路线，留下一次治疗。','分兵两桥，或派风羽骑兵越过河面，霜环压制对岸弩炮。','将战车与铁卫部署在同一翼，破开城墙后使用战旗。','先标记两座风暴尖塔。结界解除前王宫免疫伤害。'];
 return '<div class="helpbox">'+(win?goals.map((g,i)=>(passed[i]?'✓ ':'○ ')+g).join('　'):'战术提示　'+(b.custom?(b.custom.defend?'在北侧预留入侵通道，给弩炮创造交叉火力。':'检查陆路通道，把前排集中在防御火力较弱的一侧。'):advice[b.id]))+'</div>'
}
function finishBattle(win,retreat=false){if(battle.ended)return;battle.ended=true;battle.won=win;battle.paused=true;let stars=win?1+(battle.time>battle.m.time*.28?1:0)+(battle.placed-battle.deadFriends>=battle.placed*.4?1:0):0,rew=battle.m.reward||[0,0,0],repeat=state.cleared[battle.id]? .42:1,reward=win?rew.map(v=>Math.round(v*repeat)): [0,0,0];
 if(!battle.sandbox){if(win){state.earned+=75+stars*15;state.stats.won++;state.cleared[battle.id]=Math.max(state.cleared[battle.id]||0,stars);reward=[deposit('gold',reward[0]),deposit('crystal',reward[1]),deposit('ember',reward[2])]}else{state.gold=Math.max(0,state.gold-30);state.crystal=Math.max(0,state.crystal-20)}save()}
 if(lesson){lessonEnd(win,stars,reward);sfx(win?'magic':'hit');return}
 let msg=battle.sandbox?'沙盒结果不会改变王国进度':win?'王国获得新的成长资源。':'战败补给损耗：30 金币、20 辉晶。可重新训练。';
 showModal('result',`<div class="kicker">BATTLE REPORT · 战斗结算</div><h1 style="text-align:center">${win?'胜利 · 旧冕复兴':retreat?'撤退':'战斗失败'}</h1><div class="resultStars">${'★'.repeat(stars)+'☆'.repeat(3-stars)}</div><p style="text-align:center">${escape(battle.m.name)} · ${msg}</p>${battleReview(win)}${card(`<div class="keyval">摧毁建筑<b>${battle.score}</b></div><div class="keyval">部署部队<b>${battle.placed}</b></div><div class="keyval">友军阵亡<b>${battle.deadFriends}</b></div><div class="keyval">治疗总量<b>${Math.round(battle.heal||0)}</b></div>${Object.entries(battle.damage||{}).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>'<div class="keyval">'+(D.troops[k]?.name||D.spells[k]?.name||D.hero.name)+' 伤害<b>'+Math.round(n)+'</b></div>').join('')}${win&&!battle.sandbox?`<div class="keyval">金币 / 辉晶 / 余烬<b class="gold">${reward.join(' / ')}</b></div>`:''}`)}<div class="row" style="justify-content:center">${button('battleExit',battle.returnTo==='creator'?'返回地图工坊':battle.returnTo==='home'?'返回王国':battle.sandbox?'返回沙盒':'返回王国','primary')}${button('retryBattle','再战一次','')}${button('campaignAfter','战役地图','ghost')+(win&&!battle.sandbox&&battle.id<7?button('nextLevel','下一关 →','primary'):'')}</div>${win&&!battle.custom?'<div class="storyHead"><b>'+D.story[battle.id].speaker+'</b><p>'+D.story[battle.id].after+'</p></div>':''}`,true);sfx(win?'magic':'hit');renderBattleUI()}
function renderBattleUI(){
 if(!battle)return;let b=battle,m=b.m,live=b.units.filter(u=>!u.enemy&&u.hp>0).length;
 $('sceneTitle').textContent=m.name;$('sceneSub').textContent=m.label+' · '+m.goal;
 let timer=Math.ceil(b.time),time=String(Math.floor(timer/60)).padStart(2,'0')+':'+String(timer%60).padStart(2,'0');
 let objective=!b.placed?'部署首名单位后开始计时':m.seal&&b.bs.some(sealed)?'结界生效 · 请先摧毁两座风暴尖塔':m.kind==='raid'?`${3-b.bs.filter(x=>x.enemy&&!x.dead&&['mine','crystal','ember'].includes(x.type)).length}/3 处资源设施`:m.kind==='defend'?`第 ${b.wave}/3 波 · ${b.units.filter(u=>u.enemy&&u.hp>0).length} 名敌军`:m.kind==='rescue'?b.rescue.active?'正在护送信使':'寻找并接近信使':`${b.bs.filter(x=>x.enemy&&x.dead).length}/${b.bs.filter(x=>x.enemy).length} 栋建筑摧毁`;
 $('left').innerHTML=`<div class="kicker">MISSION · ${m.label}</div><h2>${escape(m.name)}</h2>${card(`<div class="big gold">${time}</div><div class="meter"><i style="width:${100*b.time/m.time}%"></i></div><b>${m.goal}</b><div class="small">${objective}</div>`)}${section('部署军队',Object.entries(D.troops).filter(([k])=>(b.originalArmy[k]||0)>0||b.army[k]>0).map(([k,d])=>`<button data-act="deploy:${k}" class="choice ${b.selected===k?'active':''}" ${!b.army[k]?'disabled':''}>${portrait(k)}<span><strong>${d.name} ×${b.army[k]}</strong><small>${d.role} · HP ${d.hp} · 人口 ${d.pop}</small></span></button>`).join(''))}${button('deploy:hero',D.hero.icon+' '+D.hero.name+' · '+(b.heroDeployed?'已部署':'可部署'),'full',b.heroDeployed?'disabled':'')}${button('deployAll','快速集结全部军队','full primary')}${button('infoT:'+b.selected,'当前兵种详细资料','full ghost')}`;
 let focus=m.kind==='defend'?b.bs.find(x=>!x.enemy&&x.type==='hall'):b.bs.find(x=>x.enemy&&x.type==='hall');
 $('right').innerHTML=`<div class="kicker">BATTLEFIELD</div><h2>战场情报</h2>${card(`<div class="keyval">友军存活<b>${live}</b></div><div class="keyval">部署人数<b>${b.placed}</b></div><div class="keyval">摧毁建筑<b>${b.score}</b></div>${focus?`<div class="keyval">议事厅生命值<b>${Math.ceil(focus.hp)} / ${focus.max}</b></div><div class="meter"><i style="width:${focus.hp/focus.max*100}%"></i></div>`:''}${b.rescue?`<div class="keyval">信使生命值<b>${Math.ceil(b.rescue.hp)} / ${b.rescue.max}</b></div>`:''}`)}${section('战术法术',Object.entries(D.spells).map(([k,s])=>`<button data-act="spell:${k}" class="choice ${b.spell===k?'active':''}" ${b.spellUses[k]<=0?'disabled':''}><span class="ico">${s.icon}</span><span><strong>${s.name} ×${b.spellUses[k]}</strong><small>${s.desc}</small></span></button>`).join(''))}${section('战斗控制',`<div class="row">${button('pause',b.paused?'继续':'暂停')}${button('speed',b.speed+'× 速度')}${button('retreat','撤退','danger')}</div>`)}`;
 $('dock').innerHTML=Object.entries(D.troops).filter(([k])=>b.army[k]>0).map(([k,d])=>dockButton('deploy:'+k,portrait(k),d.name,'×'+b.army[k],b.selected===k&&!b.spell)).join('')+(!b.heroDeployed?dockButton('deploy:hero',portrait('hero'),'英雄','×1',b.selected==='hero'&&!b.spell):'')+dockButton('spell:heal','✚','治疗','×'+b.spellUses.heal,b.spell==='heal','',b.spellUses.heal?'':'disabled')+dockButton('spell:fire','✦','落星','×'+b.spellUses.fire,b.spell==='fire','',b.spellUses.fire?'':'disabled')+dockButton('spell:frost','❄','霜环','×'+b.spellUses.frost,b.spell==='frost','',b.spellUses.frost?'':'disabled')+dockButton('spell:rally','⚑','鼓舞','×'+b.spellUses.rally,false,'',b.heroDeployed&&b.spellUses.rally?'':'disabled')+(m.kind!=='defend'?dockButton('focus','◎','集火','×'+b.orders,b.ordering,'',b.orders?'':'disabled'):'');
 $('quick').innerHTML='<div class="combatKeys">'+(Object.values(b.army).some(n=>n>0)||!b.heroDeployed?button('deployAll','全部集结 X','primary'):'')+button('pause',b.paused?'继续':'暂停')+button('speed',b.speed+'×')+button('retreat','撤退','danger')+'</div>';
 $('modeHint').textContent=b.paused?'已暂停 · 空格继续':b.ordering?'选择敌方建筑 · 全军优先攻击 9 秒':b.focusTime>0?'全军集火中 · '+Math.ceil(b.focusTime)+' 秒':b.spell?'点击战场施放 '+D.spells[b.spell].name:b.placed&&!Object.values(b.army).some(n=>n>0)?'Q 治疗　E 落星　F 霜环　G 鼓舞　V 集火':'点击绿色区域部署 · Shift + 点击连放 3 名 · 空格暂停';
}
function newCreator(tab){return{tab,style:'simple',motion:'walk',vertexMode:false,vertexKey:null,asset:tab==='troop'?'guard':'hall',edit:clone(tab==='troop'?visualTroop('guard'):visualBuilding('hall')),map:{name:'我的边境战场',buildings:[{id:++serial,type:'hall',x:9,z:5,level:1,rot:0}],tiles:Array(400).fill(0),zone:16},mapTool:'hall',pick:null,wire:false,grid:true,animate:true,history:[],future:[],projectId:null}}
function snapshot(){if(drag?.brushing){if(drag.captured)return;drag.captured=true}let c=creator;c.history.push(clone({edit:c.edit,map:c.map,asset:c.asset,pick:c.pick,projectId:c.projectId}));if(c.history.length>25)c.history.shift();c.future=[]}
function historyMove(redo){let c=creator,from=redo?c.future:c.history,to=redo?c.history:c.future;if(!from.length){toast('没有可'+(redo?'重做':'撤销')+'的操作');return}to.push(clone({edit:c.edit,map:c.map,asset:c.asset,pick:c.pick,projectId:c.projectId}));Object.assign(c,from.pop());dirty=true;renderUI()}
function assetPick(k){let c=creator;c.paint=false;c.surface=null;c.vertexKey=null;c.asset=k;c.edit=clone((c.tab==='building'?visualBuilding(k):visualTroop(k)));c.history=[];c.future=[];resetCam();dirty=true;renderUI()}
function paintUI(c){
 if(c.style!=='pro'||c.asset==='ram')return '';
 let brush=c.brush||'palette';
 return section('局部材质与浮雕',button('painting',c.paint?'退出画笔':'启用模型画笔','full '+(c.paint?'active':''))+
 (c.paint?'<div class="row between"><span>笔刷颜色</span><input aria-label="面颜色" id="ink" type="color" value="'+(c.ink||'#f3bf52')+'"></div><div class="toolgrid">'+[['palette','同色材质'],['face','单面上色'],['lift','面挤出'],['erase','还原']].map(([k,v])=>button('brush:'+k,v,brush===k?'active':'')).join('')+'</div>'+
 (brush==='lift'?'<label>挤出量<input type="range" id="relief" min=".01" max=".16" step=".01" value="'+(c.relief||.06)+'"></label>':'')+
 '<p class="small">点击'+(c.tab==='building'?'建筑':'角色躯干或头部')+'上色。拖动环绕，Ctrl+Z 撤销。还原优先移除单面编辑，再移除同色材质修改。</p><div class="small">'+Object.keys(c.edit.faces||{}).length+' / 96 个细节面 · '+Object.keys(c.edit.palette||{}).length+' / 48 种材质</div>':''))
}
// Project the same rigid mesh and joint transform used by the GPU. Use perspective
// correct depth for intersecting faces, independent of the simulation hitboxes.
function paintAt(px,py){
 let c=creator,job=c.surface;if(!job)return;
 let {geom:g,model:m}=job,d=g.data,nearest=Infinity,idx=-1,sign=1;
 function project(i){
  let x=d[i],y=d[i+1],z=d[i+2];
  return engine.project(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14])
 }
 for(let i=0;i<g.baseFaces*27;i+=27){
  let a=project(i),b=project(i+9),q=project(i+18);if(!a||!b||!q)continue;
  let det=(b.y-q.y)*(a.x-q.x)+(q.x-b.x)*(a.y-q.y);if(Math.abs(det)<.01)continue;
  let u=((b.y-q.y)*(px-q.x)+(q.x-b.x)*(py-q.y))/det,v=((q.y-a.y)*(px-q.x)+(a.x-q.x)*(py-q.y))/det,w=1-u-v;
  if(u<0||v<0||w<0)continue;
  let depth=engine.camera.ortho?u*a.depth+v*b.depth+w*q.depth:1/(u/a.depth+v/b.depth+w/q.depth);
  if(depth<nearest){nearest=depth;idx=i;sign=det>0?-1:1}
 }
 if(idx===-1){toast('请点击可编辑的模型表面');return}
 let brush=c.brush||'palette',color=c.ink||'#f3bf52',key=g.labels?.[idx/27]||Art.surfaceKey(d,idx),base=g.swatches?.[idx/27]||Art.swatch(d,idx);
 let f=c.edit.faces||{},pal=c.edit.palette||{};
 if(brush==='palette'&&!(base in pal)&&Object.keys(pal).length>=48||['face','lift'].includes(brush)&&!(key in f)&&Object.keys(f).length>=96){toast('已达编辑上限，请还原部分修改');return}
 snapshot();
 if(brush==='erase'){if(f[key])delete f[key];else delete pal[base]}
 else if(brush==='palette')pal[base]=color;
 else f[key]={color,depth:brush==='lift'?sign*(c.relief||.06):0};
 c.edit.faces=f;c.edit.palette=pal;renderUI()
}
function renderCreator(){let c=creator,t=c.tab,lib=t==='troop'?{...D.troops,hero:D.hero}:D.buildings,def=lib[c.asset]||D.buildings.hall;
 $('sceneTitle').textContent=t==='map'?'地图工坊':t==='building'?'建筑工坊':'兵种工坊';$('sceneSub').textContent=t==='map'?'场景编辑 · 地图验证':'原创外观编辑 · 战斗属性锁定';
 $('left').innerHTML=`<div class="kicker">CREATOR STUDIO</div><h2>创作工作室</h2><div class="creator-tabs">${[['building','建筑'],['troop','兵种'],['map','地图']].map(([k,n])=>button('creatorTab:'+k,n,c.tab===k?'active':'')).join('')}</div>`+
 (t==='map'?section('场景工具',`<div class="toolgrid">${Object.entries(D.buildings).filter(([k])=>!['lab','camp','shrine'].includes(k)).map(([k,d])=>button('mapTool:'+k,d.icon+' '+d.name,c.mapTool===k?'active':'')).join('')}</div>`)+section('地表画笔',`<div class="toolgrid">${D.terrain.map((n,i)=>button('mapTool:terrain'+i,n,c.mapTool==='terrain'+i?'active':'')).join('')}${button('mapTool:erase','擦除对象',c.mapTool==='erase'?'active':'')}${button('mapTool:select','选择对象',c.mapTool==='select'?'active':'')}</div>`)+section('地图工程',button('maps','打开已保存地图','full')+button('newMap','新建地图','full')):section('资源库',Object.entries(lib).map(([k,d])=>`<button class="choice ${c.asset===k?'active':''}" data-act="asset:${k}">${t==='troop'?portrait(k):'<span class="ico">'+d.icon+'</span>'}<span><strong>${d.name}</strong><small>${t==='troop'?d.role:'3D 建筑模型'}</small></span></button>`).join('')))+section('工作模式',`<div class="toolgrid">${[['simple','简易'],['pro','专业'],['show','展示']].map(([v,n])=>button('creatorStyle:'+v,n,c.style===v?'active':'')).join('')}</div>`)+section('操作记录',`<div class="row">${button('undo','↶ 撤销','mini',!c.history.length?'disabled':'')}${button('redo','↷ 重做','mini',!c.future.length?'disabled':'')}</div>`)+section('本地工程',button('projectOut','导出当前工程','full')+button('projectIn','打开工程文件','full')+'<input id="projectInput" type="file" accept=".bldproj,.troopproj,.mapproj" hidden>');
 if(t==='map'){
 let picked=c.map.buildings.find(b=>b.id===c.pick);$('right').innerHTML=`<div class="kicker">MAP INSPECTOR</div><h2>地图属性</h2><label class="small">工程名称<input data-edit="name" type="text" maxlength="30" value="${escape(c.map.name)}"></label>${card(`<div class="keyval">建筑数量<b>${c.map.buildings.length}</b></div><div class="keyval">地形网格<b>20 × 20</b></div><span class="small">部署区起始行</span><input type="range" data-edit="zone" min="13" max="18" step="1" value="${c.map.zone}"><div class="small">南部第 ${c.map.zone} 行及以下</div>`)}${picked?card(`<h3>${D.buildings[picked.type].name}</h3><div class="keyval">位置<b>${picked.x}, ${picked.z}</b></div><div class="toolgrid">${button('mapMove','移动')}${button('mapRotate','旋转')}${button('mapDelete','删除','danger')}</div>`):'<p class="small">选择对象可移动、旋转和删除。绿色区域为部署区。</p>'}${section('工程操作',`<div class="stack">${button('validateMap','检查地图')}${button('saveMap','保存本地地图','primary')}${button('testMap','独立试玩地图')}${button('copyMap','另存副本')+button('newMap','新建工程','ghost')}</div>`)}`;
 }else{
 let e=c.edit;let official=state.visual[t][c.asset]||{};let col=e.color||def.color;$('right').innerHTML=`<div class="kicker">ASSET INSPECTOR</div><div class="row"><div class="iconCircle">${def.icon}</div><div><h2 style="margin:0">${def.name}</h2><span class="tag">官方属性锁定</span></div></div><div class="helpbox">以下参数只影响外观，不改变碰撞、数值或攻击技能。</div>${paintUI(c)}${section('视觉变换',`<div class="row between"><span>主材质颜色</span><input aria-label="模型颜色" type="color" data-edit="color" value="${col}"></div><div class="small">横向比例 · ${Math.round((e.scale||1)*100)}%</div><input aria-label="横向比例" type="range" data-edit="scale" min=".8" max="1.18" step=".02" value="${e.scale||1}"><div class="small">高度比例 · ${Math.round((e.height||1)*100)}%</div><input aria-label="高度比例" type="range" data-edit="height" min=".8" max="1.25" step=".025" value="${e.height||1}">`)}${section('装饰部件',`<div class="toolgrid">${[['','无'],['flag','旗帜'],['gem','辉晶'],['gold','金饰']].map(([k,n])=>button('decor:'+k,n,(e.decor||'')===k?'active':'')).join('')}</div>`)}${t==='troop'?section('装备外观',`<p class="small">头部</p><div class="toolgrid">${[['default','原型'],['hood','兜帽'],['bare','无头盔']].map(([v,n])=>button('headgear:'+v,n,(e.headgear||'default')===v?'active':'')).join('')}</div><p class="small">盔甲材质</p><div class="toolgrid">${[['','原型'],['silver','银钢'],['gold','鎏金'],['dark','深铁'],['leather','皮革']].map(([v,n])=>button('armor:'+v,n,(e.armor||'')===v?'active':'')).join('')}</div>`):section('屋顶材质',`<div class="toolgrid">${[['','原型'],['slate','蓝灰岩板'],['copper','古铜']].map(([v,n])=>button('roof:'+v,n,(e.roof||'')===v?'active':'')).join('')}</div>`)}${c.style==='pro'?section('专业网格变形',`<p class="small">对模型上部网格顶点进行有界变形。该形态只作用于渲染网格。</p><label class="small">顶部提拉 · ${Math.round((e.meshLift||0)*100)}<input data-edit="meshLift" type="range" min="-.25" max=".40" step=".025" value="${e.meshLift||0}"></label><label class="small">顶部展宽 · ${Math.round((e.meshWiden||0)*100)}%<input data-edit="meshWiden" type="range" min="-.22" max=".22" step=".02" value="${e.meshWiden||0}"></label><label class="small">网格扭转 · ${Math.round((e.meshTwist||0)*57.3)}°<input data-edit="meshTwist" type="range" min="-.45" max=".45" step=".025" value="${e.meshTwist||0}"></label>${button('vertexMode',c.vertexMode?'退出顶点选择':'选择并编辑焊接顶点','full '+(c.vertexMode?'active':''))}${c.vertexKey?`<div class="small">选中顶点 · 局部 XYZ 位移</div>${['X','Y','Z'].map((n,i)=>'<label class="small">'+n+' <input type="range" data-edit="vertex'+i+'" min="-.18" max=".18" step=".01" value="'+(e.vertexDeltas?.[c.vertexKey]?.[i]||0)+'"></label>').join('')}${button('vertexReset','还原此顶点','full')}`:'<div class="small">开启选择后点击模型。单个位置的全部共享顶点将一同编辑。</div>'}`):''}${section('模型视图',`<div class="toolgrid">${button('wire','线框',c.wire?'active':'')}${button('toggleGrid','网格',c.grid?'active':'')}${button('frontView','正视图')}${button('topView','顶视图')}${button('viewAngle:'+Math.PI,'后视图')}${button('viewAngle:'+(Math.PI/2),'左视图')}${button('viewAngle:'+(-Math.PI/2),'右视图')}${t==='troop'?button('creatorAnimate:idle','待机',c.motion==='idle'?'active':'')+button('creatorAnimate:walk','行走',c.motion==='walk'?'active':'')+button('creatorAnimate:attack','攻击',c.motion==='attack'?'active':''):''}</div>`)}${section('应用外观',`<div class="stack">${button('saveVisual','保存并应用外观','primary')}${button('resetVisual','恢复原始外观')}${button('restoreVisual','恢复上次保存','ghost')}${button('saveVersion','另存外观版本')}${button('versions','历史版本')}</div><p class="small">官方 ${t==='troop'?'生命值 '+def.hp+' · 攻击 '+def.dmg:'生命值 '+def.hp+' · 占地 '+def.foot+'×'+def.foot}（不受编辑影响）</p>`)}`;
 }
 $('dock').innerHTML=[dockButton('undo','↶','撤销','',false,'',!c.history.length?'disabled':''),dockButton('redo','↷','重做','',false,'',!c.future.length?'disabled':''),dockButton('wire','▧','线框','',c.wire),dockButton('camReset','⌖','复位'),dockButton(t==='map'?'saveMap':'saveVisual','▣','保存','',false,'primary'),...(t==='map'?[dockButton('testMap','▶','试玩')]:[dockButton('resetVisual','↺','还原')])].join('');
 $('modeHint').textContent=t==='map'?'按住左键连绘地形和城墙 · R 旋转 · 绿色为部署区':c.paint?'点击模型绘制 · 拖动旋转 · Ctrl+Z 撤销':'自由旋转 / 缩放观察 · 右侧调整模型外观';
}
function checkMap(c=creator.map){if(!c.buildings.some(b=>b.type==='hall'))return '地图必须包含一座议事厅';if(c.buildings.filter(b=>b.type==='hall').length!==1)return '地图只能有一座议事厅';if(c.buildings.some(b=>b.z+D.buildings[b.type].foot>c.zone))return '建筑不得侵入南部部署区';for(let b of c.buildings)if(!occupancy(c.buildings,b.x,b.z,b.type,b.id,c.tiles))return '存在碰撞、障碍占地或越界建筑';
 let legal=0;for(let z=c.zone;z<20;z++)for(let x=0;x<20;x++)if(c.tiles[z*20+x]<3)legal++;if(legal<12)return '部署区可用空间不足';
 // Flood fill non-water traversable terrain (walls and structures are destructible in siege)
 let q=[],seen=new Set();for(let z=c.zone;z<20;z++)for(let x=0;x<20;x++)if(c.tiles[z*20+x]<3){let i=z*20+x;q.push(i);seen.add(i)}for(let a of q){let x=a%20,z=Math.floor(a/20);for(let [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){let xx=x+dx,zz=z+dz,i=zz*20+xx;if(xx>=0&&xx<20&&zz>=0&&zz<20&&!seen.has(i)&&c.tiles[i]<3){seen.add(i);q.push(i)}}}let h=c.buildings.find(b=>b.type==='hall');if(!seen.has(h.z*20+h.x))return '议事厅与部署区没有可达的陆地通路';return null}
function mapClick(p){let c=creator,x=clamp(Math.floor(p.x),0,19),z=clamp(Math.floor(p.z),0,19),t=c.mapTool;if(p.x<0||p.z<0||p.x>=20||p.z>=20)return;
 let hit=c.map.buildings.find(b=>x>=b.x&&x<b.x+D.buildings[b.type].foot&&z>=b.z&&z<b.z+D.buildings[b.type].foot);
 if(t==='select'){c.pick=hit?.id||null;renderUI();return}
 if(t==='move'){let b=c.map.buildings.find(b=>b.id===c.pick);if(!b)return;if(!occupancy(c.map.buildings,x,z,b.type,b.id,c.map.tiles)||z+D.buildings[b.type].foot>c.map.zone){toast('无效位置');return}snapshot();b.x=x;b.z=z;c.mapTool='select'}
 else if(t==='erase'){if(hit){snapshot();c.map.buildings=c.map.buildings.filter(b=>b!==hit);c.pick=null}else {snapshot();c.map.tiles[z*20+x]=0}}
 else if(t.startsWith('terrain')){let k=+t.slice(7);if(k>=3&&hit){toast('建筑下不能绘制障碍');return}snapshot();c.map.tiles[z*20+x]=k}
 else{if(!D.buildings[t])return;if(!occupancy(c.map.buildings,x,z,t,null,c.map.tiles)||z+D.buildings[t].foot>c.map.zone){toast('此处不可放置：碰撞、浅水或部署区');return}if(t==='hall'&&c.map.buildings.some(b=>b.type==='hall')){toast('只允许一座议事厅');return}snapshot();let b=addBuilding(c.map.buildings,t,x,z,placeRot);c.pick=b.id}
 dirty=true;if(!drag?.brushing)renderUI()
}
function exportProject(){
 let c=creator,isMap=c.tab==='map',ext={map:'mapproj',building:'bldproj',troop:'troopproj'}[c.tab];
 if(isMap&&checkMap()){toast(checkMap());return}
 let value={format:'old-crown',version:1,kind:c.tab,...(isMap?{map:c.map}:{asset:c.asset,appearance:c.edit})};
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));a.download='Crown-'+(isMap?'map':c.asset)+'.'+ext;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function importProject(text){
 let entry=CrownFiles.project(JSON.parse(text));
 if(entry.map){if(checkMap(entry.map))throw Error('无效地图');for(let b of entry.map.buildings)b.id=++serial}
 creator=Object.assign(newCreator(entry.tab),entry);resetCam();dirty=true;renderUI();toast('本地作品已打开，保存后应用')
}
function saveMap(){let err=checkMap();if(err){toast(err);return}let p=clone(creator.map);p.name=p.name.trim()||'未命名地图';p.id=creator.projectId||++serial;creator.projectId=p.id;let i=state.maps.findIndex(m=>m.id===p.id);if(i<0)state.maps.push(p);else state.maps[i]=p;state.stats.works++;if(!save()){toast('保存失败，请先导出工程文件');return}toast('自定义地图「'+p.name+'」已保存在本地');renderUI()}
function openMaps(play=false){showModal(play?'customMaps':'maps',`<div class="kicker">LOCAL PROJECTS</div><h1>本地地图作品</h1>${state.maps.length?state.maps.map(m=>card(`<div class="row between"><div><strong>${escape(m.name)}</strong><div class="small">${m.buildings.length} 个建筑 · 本地作品</div></div><div class="row">${button((play?'playMap:':'loadMap:')+m.id,play?'试玩':'打开','primary mini')}${button('delMap:'+m.id,'删除','danger mini')}</div></div>`)).join(''):'<p class="small">暂无作品。请在地图工坊中设计并保存一张地图。</p>'}${button('openMapCreator','进入地图工坊','full')}`,true)}

function rebuild(){
 let m=new Mesh();m.jobs=[];
 if(titleOpen&&!tour){engine.setStatic(m);dirty=false;return}
 if(mode==='creator'&&creator.tab!=='map'||mode==='codex'&&codex.tab!=='story'){Art.archiveHall(m);if(mode==='creator'&&creator.grid){for(let j=-6;j<=6;j++){m.box(10+j,.001,10,.017,.012,12,'#a1b0a7');m.box(10,.001,10+j,12,.012,.017,'#a1b0a7')}}}
 else{
 let list,theme,tiles;if(mode==='home'||mode==='sandbox'){list=buildings();theme='home'}else if(mode==='battle'){list=battle.bs;theme=battle.m.layout;tiles=battle.tiles}else if(mode==='scout'){list=scout.bs;theme=D.missions[scout.id].layout;tiles=landscape(D.missions[scout.id])}else if(mode==='codex'&&codex.tab==='story'){list=state.home;theme='home'}else if(mode==='creator'){list=creator.map.buildings;theme='editor';tiles=creator.map.tiles}else {list=[];theme='home'}
 engine.footprints(list);Art.terrain(m,theme,tiles);
 if(mode==='home'||mode==='sandbox'){Art.village(m,list,list.find(b=>b.type==='hall')?.level||1,!!tool);// decorative paths and ruined corners, unobstructive accents
 for(let x=0;x<20;x++){if(!list.some(b=>x>=b.x&&x<b.x+D.buildings[b.type].foot&&10>=b.z&&10<b.z+D.buildings[b.type].foot))for(let k=0;k<4;k++)m.bevel(x+.25+(k%2)*.5,.012,10.5+(Math.floor(k/2)-.5)*.37,.46,.035,.34,.022,['#ac997c','#afa288','#bcb095','#958e78'][(x*7+k)%4])}
 for(let z=7;z<18;z++){if(!list.some(b=>10>=b.x&&10<b.x+D.buildings[b.type].foot&&z>=b.z&&z<b.z+D.buildings[b.type].foot))for(let k=0;k<4;k++)m.bevel(10.5+(k%2-.5)*.36,.013,z+.25+Math.floor(k/2)*.5,.34,.035,.46,.018,['#9a8e76','#bcb79a','#ada08a','#999881'][(z+k)%4])}
 for(let pos of[[1.2,2.1],[2.1,1.2],[18.4,1.1],[18.4,18.8],[1.4,18.8]]){if(!list.some(b=>dist(center(b),{x:pos[0],z:pos[1]})<1.6))Art.tree(m,pos[0],pos[1],.9,false)}
 }
 if(mode==='battle'||mode==='creator'||mode==='scout'){let z=mode==='battle'?(battle.m.kind==='defend'?11:battle.customZone):mode==='scout'?D.missions[scout.id].kind==='defend'?11:16:creator.map.zone;for(let i=0;i<20;i++){let c=i%2?'#92f7bd':'#b1f2c1';m.box(i+.5,.035,z,.90,.032,.075,c);for(let j=z;j<20;j++)if((i+j)%2===0&&!(tiles?.[j*20+i]>=3)&&!list.some(b=>!b.dead&&i>=b.x&&i<b.x+D.buildings[b.type].foot&&j>=b.z&&j<b.z+D.buildings[b.type].foot))m.box(i+.5,.003,j+.5,.83,.012,.83,'#8fb38b')}}
 if((mode==='battle'&&!battle.custom)||mode==='scout'){
  // Remnants of the imperial road. All stones are visual ground detail.
  let r=Art.seeded(241);
  for(let z=1;z<16;z++)for(let j=-1;j<=1;j++){
   let x=10.4+j*.51+Math.sin(z*.49)*.75;if(r()<.21||tiles?.[z*20+Math.floor(x)])continue;
   for(let n=0;n<2;n++)m.bevel(x+r()*.05,.012,z+n*.48,.46,.026,.43,.01,r()>.38?'#beb499':'#a5a88a');
  }
  for(let i=0;i<48;i++){
   let x=r()*20,z=r()*15;if(x>2&&x<18||tiles?.[Math.floor(z)*20+Math.floor(x)])continue;
   for(let j=0;j<5;j++)m.sphere(x+r()*.35,.048,z+r()*.4,.055,.055,.048,j%4?'#6e9643':'#fcce73',5,3);
  }
 }
 for(let b of list){if(b.dead)Art.ruin(m,b);else Art.building(m,b,visualBuilding(b.type),b.enemy)}
 if(mode==='battle'&&battle.rescue){m.ring(10,.027,18.7,1.05,.12,'#d5f2a8',32)}
 if(mode==='battle'&&battle.m.kind==='raid'){for(let b of list.filter(b=>['mine','crystal','ember'].includes(b.type)&&!b.dead)){let p=center(b);m.ring(p.x,.03,p.z,1.2,.075,'#e7c76b')}}
 }
 engine.setStatic(m);dirty=false;
}
function renderWorld(t){watchCamera();if(dirty)rebuild();let m=new Mesh();engine.relic=titleOpen&&!tour;engine.preview=mode==='codex'||mode==='creator'&&creator.tab!=='map';
 if(titleOpen&&!tour){if(ctx)ctx.clearRect(0,0,9999,9999);Object.assign(engine.camera,{x:10,z:10,y:.11,angle:.15,pitch:.32,distance:3.7,ortho:false});Art.relic(m,t);engine.t=t;engine.daylight=1;engine.rain=0;engine.quality='medium';engine.render(m);return}
 if(!(mode==='creator'&&creator.wire))m.jobs=[];
 if(glowEvent&&t-glowEvent.t<1.2&&['home','sandbox'].includes(mode)){
 let o=glowEvent,dt=t-o.t;for(let j=0;j<24;j++){let a=j*2.4,r=.75+.5*Math.sin(j*4.3)+dt*.28,y=dt*(1.48+j%4*.39);m.sphere(o.x+Math.sin(a)*r,y,o.z+Math.cos(a)*r,.036,.069,.036,'#ffdb59',5,3)}m.ring(o.x,.048,o.z,.81+dt,.075,'#f8d064')
 }
 
 if(mode==='home'||mode==='sandbox'){
 if(lesson?.step===1){let r=.75+.055*Math.sin(t*3);m.ring(7.5,.04,13.5,r,.053,'#ffe1a0',42);m.box(7.5,.022,13.5,.99,.025,.99,'#cfb470')}
 if(selected){let p=center(selected),d=D.buildings[selected.type];m.ring(p.x,.047,p.z,d.foot*.64,.075,'#efda94');if(d.range)m.ring(p.x,.025,p.z,d.range,.035,'#e3c88b',64)}
 if(tool){for(let i=0;i<=20;i++){m.box(10,.028,i,20,.014,.018,'#b2d390');m.box(i,.028,10,.018,.014,20,'#b2d390')}if(tool==='build:tower'&&!state.stats.built&&!state.tutorialSkip)m.ring(7.5,.05,13.5,.66+.07*Math.sin(t*4),.088,'#fff6a3')}
 if(hover&&tool){let type=tool==='move'?selected?.type:tool.startsWith('build:')?tool.split(':')[1]:null;if(type){let d=D.buildings[type],x=Math.floor(hover.x-d.foot/2+.5),z=Math.floor(hover.z-d.foot/2+.5),valid=occupancy(buildings(),x,z,type,tool==='move'?selected?.id:null);for(let i=0;i<d.foot;i++)for(let j=0;j<d.foot;j++)m.box(x+i+.5,.03,z+j+.5,.94,.04,.94,valid?'#b3d8a1':'#d1816c');if(valid)m.ring(x+d.foot/2,.052,z+d.foot/2,d.foot*.65,.06,'#e6e9a5')}}
 // small visible citizens wandering plaza; deterministic routes independent of game logic
 for(let i=0;i<3;i++){let x=8.1+i*1.45+Math.sin(t*.33+i)*.6,z=12.45+Math.cos(t*.28+i)*.35; if(!buildings().some(b=>x>=b.x&&x<b.x+D.buildings[b.type].foot&&z>=b.z&&z<b.z+D.buildings[b.type].foot))Art.unit(m,{type:'guard',x,z,id:i,moving:true,angle:t*.3+i},{scale:.61,height:.65,color:'#657f77'},t)}
 }
 if(mode==='codex'&&codex.tab!=='story'){let c=codex,k=c.asset;if(c.tab==='building'){let d=D.buildings[k];Art.building(m,{type:k,x:10-d.foot/2,z:10-d.foot/2,level:c.level},visualBuilding(k))}
 else if(c.tab==='troop'){Art.unit(m,{type:k,x:10,z:10,id:1,moving:c.anim==='walk',anim:c.anim,angle:0},visualTroop(k),t)}
 else {let s=D.spells[k],col=k==='fire'?'#efbd70':'#a5dfc1';for(let a=0;a<3;a++)m.ring(10,.10+a*.14,10,.62+a*.34+Math.sin(t*2+a)*.12,.07,col,40);Art.crystal(m,10,1.0+Math.sin(t*2)*.12,10,.38,.85,col);for(let j=0;j<16;j++){let a=j*2.399+t*.8;m.sphere(10+Math.sin(a)*(j%3+1)*.40,.3+(j%5)*.35,10+Math.cos(a)*(j%3+1)*.40,.045,.07,.045,col,6,3)}}}
 if(mode==='scout'&&selected){let p=center(selected),d=D.buildings[selected.type];m.ring(p.x,.05,p.z,d.foot*.56,.08,'#f0cd8e',40);if(d.range)m.ring(p.x,.033,p.z,d.range,.05,'#df9b73',80)}
 if(mode==='creator'){
 let c=creator;if(c.tab==='building'){let def=D.buildings[c.asset];Art.building(m,{type:c.asset,x:10-def.foot/2,z:10-def.foot/2,level:1},c.edit)}else if(c.tab==='troop'){Art.unit(m,{x:10,z:10,type:c.asset,moving:c.motion==='walk'&&!c.vertexMode,anim:c.vertexMode?'idle':c.motion,id:1,angle:c.style==='show'?Math.sin(t*.4)*.45:0},c.edit,t)}else{
 if(c.pick){let b=c.map.buildings.find(v=>v.id===c.pick);if(b){let p=center(b);m.ring(p.x,.04,p.z,D.buildings[b.type].foot*.65,.07,'#efda94')}}
 if(hover){let x=Math.floor(hover.x),z=Math.floor(hover.z);if(x>=0&&z>=0&&x<20&&z<20)m.ring(x+.5,.04,z+.5,.55,.08,'#efda94')}
 }
 }
 if(engine.preview){for(let i=0;i<29;i++){let a=i*2.4+t*.11,x=10+(1.38+.08*(i%12))*Math.cos(a),z=10+1.9*Math.sin(a);m.sphere(x,.06+(i*.39+t*.15)%2.8,z,.011,.018,.011,i%2?'#fae597':'#6bdbb0',5,3)}}
 if(mode==='creator'&&creator.paint)creator.surface=m.jobs?.[0];
 if(mode==='creator'&&creator.vertexMode&&creator.vertexKey){let p=Art.editablePoints(creator.tab,creator.asset,creator.edit).find(p=>p.key===creator.vertexKey);if(p)m.sphere(...p.position,.052,.052,.052,'#e8f786',10,5)}
 if(mode==='battle'){
 for(let u of battle.units){if(u.hp>0)Art.unit(m,u,visualTroop(u.type),t);else if(u.hp===0&&battle.elapsed<2)m.sphere(u.x,.13,u.z,.16,.1,.16,'#738a81',6,3)}
 if(battle.pet?.hp>0)Art.unit(m,battle.pet,{},t);if(battle.rescue?.hp>0)Art.unit(m,battle.rescue,{color:'#d4bd8a',decor:'flag'},t);
 for(let b of [...battle.bs,...battle.units])if(b.hp>0&&(b.frozen>0||b===battle.focus||sealed(b))){let p=b.level?center(b):b,r=b.level?D.buildings[b.type].foot*.68:.58,col=b.frozen>0?'#82ecff':b===battle.focus?'#ff8649':'#c285fe';for(let j=0;j<3;j++)m.ring(p.x,.075+(j*.58+t*.84)%1.7,p.z,r,.052,col,36)}
 if(hover&&!battle.ended){let r=battle.spell?D.spells[battle.spell].r:.38;if(r<10)m.ring(hover.x,.047,hover.z,r,.065,battle.spell?'#ffdb83':legalDeploy(hover)?'#ccf6bd':'#e07b68',32)}
 for(let fx of battle.fx){if(fx.kind==='beam'){let p=1-Math.min(1,fx.life/.26),x=fx.x+(fx.tx-fx.x)*p,z=fx.z+(fx.tz-fx.z)*p,y=fx.y+(fx.ty-fx.y)*p+Math.sin(p*Math.PI)*.35;let q=Math.max(0,p-.23);m.beam([fx.x+(fx.tx-fx.x)*q,fx.y+(fx.ty-fx.y)*q+Math.sin(q*Math.PI)*.35,fx.z+(fx.tz-fx.z)*q],[x,y,z],.031,fx.color);m.sphere(x,y,z,.07,.07,.07,'#f9dca0',7,4);}else if(fx.kind==='spell')m.ring(fx.x,.065,fx.z,fx.radius*(.8+fx.life*.12),.10,fx.color,32);else {let rad=fx.kind==='blast'?.45:.15;m.sphere(fx.x,fx.y+(1-fx.life)*.4,fx.z,rad*(1.2-fx.life*.3),.1+rad,.1+rad,fx.color,6,4);m.ring(fx.x,.045,fx.z,rad*1.8,.045,fx.color,20);for(let k=0;k<(fx.kind==='blast'?11:4);k++){let a=k*2.399+fx.x,t=1-fx.life,rr=(fx.kind==='blast'?.63:.25)*t;m.bevel(fx.x+Math.cos(a)*rr,.16+Math.sin(t*Math.PI)*(.32+(k%3)*.16),fx.z+Math.sin(a)*rr,.065,.065,.065,.015,fx.color)}}}
 }
 let envMode=['home','sandbox'].includes(mode);engine.quality=state.settings.quality||'high';engine.t=t;engine.daylight=envMode&&state.settings.cycle?Math.max(.34,.74+.26*Math.cos(t/180*Math.PI*2)):1;engine.rain=envMode?(state.settings.weather==='rain'?1:state.settings.weather==='auto'&&Math.floor(t/75)%4===2?.75:0):0;
 if(envMode&&state.settings.quality!=='low'){
 for(let i=0;i<14;i++){let a=i*2.399+t*.18,x=10+Math.sin(a)*(2.5+i*.57),z=10+Math.cos(a)*(3+i*.47),y=.12+(Math.sin(t*.7+i)*.5+.5)*1.2;m.sphere(x,y,z,.018,.021,.018, i%2?'#e3d9ae':'#a2d5aa',5,3)}
 let b=buildings().find(b=>b.type==='crystal');if(b){let c=center(b);for(let i=0;i<8;i++){let a=i*Math.PI/4+t*.52;m.sphere(c.x+.78*Math.cos(a),1.46+Math.sin(t*2+i)*.14,c.z+.78*Math.sin(a),.053,.065,.053,'#9ce4de',6,3)}}
 
 }
 let shake=mode==='battle'&&battle.shake>0&&state.settings.shake?battle.shake*.23*Math.sin(t*109):0;engine.camera.x+=shake;engine.render(m,mode==='creator'&&creator.wire);engine.camera.x-=shake;drawOverlay();watchSpot()
}
function drawOverlay(){let c=$('overlay'),w=engine.width,h=engine.height,rd=Math.min(devicePixelRatio||1,({low:.8,medium:1,high:1.5,ultra:2})[state.settings.quality]||1.5);if(c.width!==Math.round(w*rd)||c.height!==Math.round(h*rd)){c.width=Math.round(w*rd);c.height=Math.round(h*rd)}ctx.setTransform(rd,0,0,rd,0,0);ctx.clearRect(0,0,w,h);if(engine.rain>.2){ctx.strokeStyle='rgba(192,221,224,.28)';ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<115;i++){let xx=(i*97.37+simTime*127)%w,yy=(i*43.71+simTime*521)%h;ctx.moveTo(xx,yy);ctx.lineTo(xx-8,yy+24)}ctx.stroke()}if(mode==='battle'&&battle?.shake>0&&state.settings.shake){ctx.fillStyle='rgba(230,202,145,'+(battle.shake*.12)+')';ctx.fillRect(0,0,w,h)}
 const label=(x,y,z,str,color='#fff4d4')=>{let p=engine.project(x,y,z);if(!p)return;ctx.font='bold 11px Microsoft YaHei, sans-serif';ctx.textAlign='center';let wi=ctx.measureText(str).width+12;ctx.fillStyle='#1b3339d8';ctx.beginPath();ctx.roundRect(p.x-wi/2,p.y-9,wi,19,5);ctx.fill();ctx.fillStyle=color;ctx.fillText(str,p.x,p.y+4)};
 const hp=(x,y,z,hp,max,enemy,w=30)=>{let p=engine.project(x,y,z);if(!p)return;ctx.fillStyle='#223236ce';ctx.fillRect(p.x-w/2-1,p.y-1,w+2,5);ctx.fillStyle=enemy?'#db806a':'#a2deb0';ctx.fillRect(p.x-w/2,p.y,w*clamp(hp/max,0,1),3)};
 if((mode==='home'||mode==='sandbox')&&!titleOpen){
 if(engine.quality!=='low'&&typeof ctx.createRadialGradient==='function'&&ctx.createRadialGradient(0,0,0,0,0,1)){
  for(let b of buildings().filter(b=>b.type==='ember'||b.type==='mine')){
   let p=center(b);
   for(let j=0;j<8;j++){
    let f=(simTime*.285+j*.125)%1,q=engine.project(p.x-.382+f*.52,1.79+f*1.27,p.z-.442+.15*Math.sin(f*7));
    if(!q)continue;
    let rad=(.07+.25*f)*engine.height/q.depth,grad=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,rad);
    grad.addColorStop(0,'rgba(255,246,230,'+(.255*(1-f))+')');grad.addColorStop(1,'rgba(235,237,226,0)');ctx.fillStyle=grad;ctx.fillRect(q.x-rad,q.y-rad,rad*2,rad*2)
   }
  }
 }
 if(lesson){}else if(selected){let p=center(selected);label(p.x,selected.type==='hall'?3.7+selected.level*.27:selected.type==='tower'?3:2.35,p.z,D.buildings[selected.type].name+' Lv.'+selected.level)}
 else{let hall=buildings().find(b=>b.type==='hall');if(hall){let p=center(hall);label(p.x,3.78+hall.level*.20,p.z,'议事厅 Lv.'+hall.level)}}
 }
 if(mode==='battle'&&battle.placed===0&&!battle.ended){
  let z=battle.m.kind==='defend'?11:battle.customZone;
  let points=[[0,z],[20,z],[20,20],[0,20]].map(([x,y])=>engine.project(x,.05,y));
  if(points.every(Boolean)){
   ctx.save();ctx.beginPath();points.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();
   ctx.fillStyle='rgba(15,175,111,.16)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#b0ffbb';ctx.stroke();ctx.restore();
   if(!lesson&&battle.m.kind!=='defend')label(10,.16,z+.82,'▼　点击空地部署，或按 X 全部集结　▼','#d6ffbc')
  }
 }
 if(mode==='battle'){for(let b of battle.bs){if(b.dead)continue;let p=center(b),y=b.type==='hall'?4.0:b.type==='tower'?3.02:b.type==='wall'?1.30:2.35;hp(p.x,y,p.z,b.hp,b.max,b.enemy,b.type==='hall'?54:34);if(b.type==='hall')label(p.x,y+.22,p.z,sealed(b)?'封印中':b.enemy?'敌方核心':'王国核心');if(b.frozen>0)label(p.x,y+.35,p.z,'❄ '+Math.ceil(b.frozen),'#99eeff');if(battle.focus===b)label(p.x,y+.70,p.z,'◎ 集火','#ffc28c')}
 for(let u of battle.units)if(u.hp>0)hp(u.x,(u.type==='giant'?2.17:u.type==='hero'||u.type==='sentinel'?2.1:1.69)+(troopDef(u).fly?1:0),u.z,u.hp,u.max,u.enemy,22);
 if(battle.rescue?.hp>0){label(battle.rescue.x,1.75,battle.rescue.z,battle.rescue.active?'信使 · 撤离中':'被困的信使','#f3df99');hp(battle.rescue.x,1.43,battle.rescue.z,battle.rescue.hp,battle.rescue.max,false,32)}
 }
}
function action(a){if(!a)return;audioInit();if(a!=='collect')sfx('click');
 let [k,arg]=a.split(':');const sb=mode==='sandbox';
 if(k==='hideTip'){state.hideTip=true;save();renderUI();return}
 if(k==='watchBegin'){beginWatch();return}
 if(k==='watchResume'){beginWatch(true);return}
 if(k==='watchNamed'){state.started=false;beginWatch();return}
 if(k==='watchNext'){advanceWatch(+arg);return}
 if(k==='watchDone'||k==='watchNextMission'||k==='closeModal'&&modalName==='firstVictory'){finishWatch(k==='watchNextMission');return}
 if(k==='watchSkip'){endWatch();return}
 if(lesson&&k!=='speed')return;
 if(k==='manual'){manual();return}
 if(k==='rename'){showModal('rename','<h2>更改继承人姓名</h2><input id="royalName" maxlength="18" value="'+escape(state.name)+'">'+button('applyName','保存姓名','primary full'),true);return}
 if(k==='applyName'){state.name=($('royalName').value.trim()||state.name).slice(0,18);save();closeModal();toast('已更名为 '+state.name);return}
 if(k==='shelf'){dirty=true;buildOpen=!buildOpen;selected=null;tool=null;renderUI();return}
 if(k==='overview'){overview();return}
 if(k==='taskNext'){taskNext();return}
 if(k==='exercise'){cityExercise();return}
 if(k==='training'){training();return}
 if(k==='tour'){if(tour)toggleTour();else castleTour();return}
 if(k==='rank'){let lab=state.home.find(b=>b.type==='lab'),n=rank(arg),fee=55+65*n;if(lab&&D.troops[arg]&&unlocked(D.troops[arg])&&n<Math.min(3,lab.level+1)&&state.crystal>=fee){state.ranks||={};state.ranks[arg]=n+1;state.crystal-=fee;save();training();sfx('magic')}return}
 if(k==='nextLevel'){let id=battle.id+1;action('battleExit');missionDetail(id);return}
 if(k==='focus'&&battle?.orders&&battle.m.kind!=='defend'){battle.ordering=!battle.ordering;battle.spell=null;renderBattleUI();return}
 if(k==='closeModal'){if(modalName==='result'){action('battleExit');return}closeModal()}
  else if(k==='menu')openTitle()
 else if(k==='continue')startJourney(false)
 else if(k==='newGame')openNew()
 else if(k==='confirmNew')startJourney(true)
 else if(k==='titleSandbox'){hideTitle();setMode('sandbox')}
 else if(k==='titleCodex'){hideTitle();goCodex('building','hall')}
 else if(k==='titleCreator'){hideTitle();setMode('creator')}
 else if(k==='titleSettings')openSettings()
 else if(k==='codexOpen')goCodex('building','hall')
 else if(k==='infoB')goCodex('building',arg)
 else if(k==='infoT')goCodex('troop',arg)
 else if(k==='codexTab'){codex.tab=arg;codex.asset=Object.keys(codexList(arg))[0];codex.level=1;codex.anim='idle';resetCam();dirty=true;renderUI()}
 else if(k==='codexAsset'){codex.asset=arg;codex.level=1;codex.anim='idle';resetCam();dirty=true;renderUI()}
 else if(k==='codexLevel'){codex.level=+arg;resetCam();renderUI()}
 else if(k==='codexAnim'){codex.anim=arg;renderUI()}
 else if(k==='codexRotate'){codex.rotate=!codex.rotate;renderUI()}
 else if(k==='codexBack'){const target=['home','sandbox','creator'].includes(codexReturn)?codexReturn:'home';setMode(target)}
 else if(k==='codexEdit'){let tab=codex.tab,asset=codex.asset;setMode('creator');creator=newCreator(tab);assetPick(asset)}
 else if(k==='progress')openProgress()
 else if(k==='heroUpgrade'){if(!canGrowHero()||state.hero.level>=5)return;let fee=18+state.hero.level*12;if(state.ember<fee){toast('余烬不足');return}state.ember-=fee;state.hero.level++;save();openProgress();toast('英雄成长：等级 '+state.hero.level)}
 else if(k==='equip'){if(!canGrowHero()||!D.gear[arg])return;state.hero.gear=arg;save();openProgress();toast('已更换英雄装备')}
 else if(k==='petToggle'){if(!canGrowHero())return;if(!state.hero.pet&&!state.hero.petOwned){if(state.ember<20){toast('余烬不足');return}state.ember-=20;state.hero.petOwned=true}state.hero.pet=!state.hero.pet;save();openProgress()}
 else if(k==='claim'){let a=D.achievements.find(x=>x.id===arg);if(a&&!state.claimed[arg]&&(state.stats[a.key]||0)>=a.n){let gain=deposit('gold',a.reward);state.claimed[arg]=true;state.earned+=30;save();openProgress();toast('领取成就奖励 '+gain)}}
 else if(k==='armyPresets')openPresets('army')
 else if(k==='layoutPresets')openPresets('layout')
 else if(k==='presetSave'){let which=arg,key=which==='army'?(sb?'sandboxArmyPresets':'armyPresets'):(sb?'sandboxLayouts':'layouts'),data=clone(which==='army'?currentArmy():buildings());if(state[key].length>=12){toast('最多保存12个预设');return}state[key].push({name:($('presetName')?.value||'预设 '+(state[key].length+1)).slice(0,24),data});save();openPresets(which)}
 else if(k==='presetLoad'||k==='presetDelete'){let [which,id]=arg.split('-'),key=which==='army'?(sb?'sandboxArmyPresets':'armyPresets'):(sb?'sandboxLayouts':'layouts'),item=state[key][+id];if(!item)return;
  if(k==='presetDelete'){state[key].splice(+id,1);save();openPresets(which);return}
  if(which==='army'){if(!sb&&(pop(item.data)>capacity()||Object.entries(item.data).some(([k,n])=>n>0&&!unlocked(D.troops[k])))){toast('当前军队容量或解锁条件不满足');return}state[sb?'sandboxArmy':'army']=clone(item.data)}
  else { // only restore a position/rotation layout for the SAME existing assets; never duplicate or regenerate buildings
    let bs=buildings(),lookup=new Map(item.data.map(x=>[x.id,x]));if(bs.length!==item.data.length||bs.some(b=>!lookup.has(b.id)||lookup.get(b.id).type!==b.type)){toast('建筑清单已变化，请重新保存阵型');return}
    for(let b of bs){let old=lookup.get(b.id);b.x=old.x;b.z=old.z;b.rot=old.rot}selected=null;dirty=true}
  save();closeModal();renderUI();toast('预设已载入')}
 else if(k==='scout')scoutMission(+arg)
 else if(k==='scoutPick'&&scout){selected=scout.bs.find(x=>x.id===+arg);renderScout()}
 else if(k==='scoutBack'||k==='scoutPrepare'){let id=scout.id,from=scout.from;scout=null;setMode(from);if(k==='scoutPrepare')openArmy(id);else missionDetail(id)}
 else if(k==='creatorStyle'){creator.paint=false;creator.style=arg;creator.wire=arg==='pro';creator.vertexMode=false;creator.vertexKey=null;if(arg==='show')creator.motion='idle';renderUI()}
 else if(k==='painting'){creator.paint=!creator.paint;creator.wire=false;creator.vertexMode=false;creator.motion='idle';creator.surface=null;renderUI()}
 else if(k==='brush'){creator.brush=arg;renderUI()}
 else if(k==='vertexMode'){creator.paint=false;creator.vertexMode=!creator.vertexMode;creator.motion='idle';creator.vertexKey=null;creator.wire=true;renderUI();toast(creator.vertexMode?'点击线框模型上的顶点进行选择':'已退出顶点选择')}
 else if(k==='vertexReset'&&creator.vertexKey){snapshot();delete creator.edit.vertexDeltas?.[creator.vertexKey];renderUI()}
 else if(k==='headgear'||k==='armor'||k==='roof'||k==='shield'){snapshot();creator.edit[k]=arg;renderUI()}
 else if(k==='creatorAnimate'){creator.motion=arg;renderUI()}
 else if(k==='viewAngle'){Object.assign(engine.camera,{angle:+arg,pitch:.08,ortho:true});$('camMode').textContent='正交'}
 else if(k==='saveVersion'){if(!state.visualHistory)state.visualHistory={};let key=creator.tab+':'+creator.asset;let h=state.visualHistory[key]||[];h.push({date:Date.now(),value:clone(creator.edit)});state.visualHistory[key]=h.slice(-8);save();toast('外观历史版本已保存')}
 else if(k==='versions'){let key=creator.tab+':'+creator.asset;showModal('versions',`<h2>外观历史版本</h2>${(state.visualHistory?.[key]||[]).map((h,i)=>card(new Date(h.date).toLocaleString('zh-CN')+button('restoreVersion:'+i,'恢复','mini'))).join('')||'<p class="small">还没有保存的历史版本。</p>'}`,true)}
 else if(k==='restoreVersion'){let h=state.visualHistory?.[creator.tab+':'+creator.asset]?.[+arg];if(h){snapshot();creator.edit=clone(h.value);closeModal();renderUI()}}

 else if(k==='campaign')openCampaign()
 else if(k==='mission')missionDetail(+arg)
 else if(k==='prepare')openArmy(+arg)
 else if(k==='army')openArmy()
 else if(k==='armyPlus'||k==='armyMinus'){let c=currentArmy()[arg]||0,d=D.troops[arg],next=$('modal').dataset.next;if(k==='armyPlus'&&((!sb&&!unlocked(d))||pop()+d.pop>(sb?64:capacity())))return;currentArmy()[arg]=Math.max(0,c+(k==='armyPlus'?1:-1));openArmy(next===''?null:+next);save()}
 else if(k==='recommended'||k==='clearArmy'){let next=$('modal').dataset.next;state[sb?'sandboxArmy':'army']=k==='recommended'?clone(D.recommended):Object.fromEntries(Object.keys(D.troops).map(t=>[t,0]));openArmy(next===''?null:+next);save()}
 else if(k==='saveArmy'){save();closeModal();renderUI();toast('阵容已保存')}
 else if(k==='start'){if(!sb&&+arg>Object.keys(state.cleared).length){toast('请先完成前置战役');return}startBattle(+arg)}
 else if(k==='build'){buildOpen=false;dirty=true;tool=a;selected=null;placeRot=0;renderUI()}
 else if(k==='collect')collect()
 else if(k==='research'){closeModal();research()}
 else if(k==='upgrade')upgrade()
 else if(k==='move'){if(!selected)return;dirty=true;tool='move';renderUI()}
 else if(k==='rotate'&&(mode==='home'||mode==='sandbox')){if(selected){selected.rot=((selected.rot||0)+1)%4;dirty=true;save();renderUI()}}
 else if(k==='delete'&&(mode==='home'||mode==='sandbox')){if(selected&&selected.type!=='hall'){let bs=buildings(),d=D.buildings[selected.type];if(mode==='home'&&['mine','crystal'].includes(selected.type)&&bs.filter(b=>b.type===selected.type).length===1){toast('请保留最后一座'+d.name+'，以便持续生产');return}if(mode==='home')deposit('gold',Math.floor(d.cost*.35));bs.splice(bs.indexOf(selected),1);selected=null;tool=null;dirty=true;save();renderUI();toast('建筑已拆除')}}
 else if(k==='inspect'&&selected){let p=center(selected);Object.assign(engine.camera,{x:p.x,z:p.z,y:1,distance:5.6,pitch:.45,ortho:false});toast('自由观察 · 点击镜头复位返回')}
 else if(k==='deselect'||k==='cancel'){selected=null;tool=null;if(battle){battle.spell=null;battle.ordering=false}buildOpen=false;dirty=true;renderUI()}
 else if(k==='skipTutorial'){state.tutorialSkip=true;save();renderUI()}
 else if(k==='creator')setMode('creator')
 else if(k==='creatorTab'){let old=creator,m=old?.map,pid=old?.projectId;creator=newCreator(arg);if(m){creator.map=m;creator.projectId=pid}resetCam();dirty=true;renderUI()}
 else if(k==='asset')assetPick(arg)
 else if(k==='decor'){snapshot();creator.edit.decor=arg;renderUI()}
 else if(k==='wire'){creator.paint=false;creator.wire=!creator.wire;renderUI()}
 else if(k==='toggleGrid'){creator.grid=!creator.grid;dirty=true;renderUI()}
 else if(k==='animate'){creator.animate=!creator.animate;renderUI()}
 else if(k==='frontView'){Object.assign(engine.camera,{angle:0,pitch:.08,ortho:true});$('camMode').textContent='正交'}
 else if(k==='topView'){Object.assign(engine.camera,{pitch:1.55,ortho:true});$('camMode').textContent='正交'}
 else if(k==='camReset')resetCam()
 else if(k==='undo')historyMove(false)
 else if(k==='redo')historyMove(true)
 else if(k==='saveVisual'){let c=creator;state.visual[c.tab][c.asset]=clone(c.edit);dirty=true;state.stats.works++;if(!save()){toast('保存失败，请先导出工程文件');return}toast('外观已应用到王国与战斗 · 官方属性不变')}
 else if(k==='resetVisual'){snapshot();creator.edit={};renderUI();toast('已恢复默认外观，保存后正式应用')}
 else if(k==='restoreVisual'){snapshot();creator.edit=clone(state.visual[creator.tab][creator.asset]||{});renderUI()}
 else if(k==='mapTool'){creator.mapTool=arg;renderUI()}
 else if(k==='mapMove'){creator.mapTool='move';renderUI()}
 else if(k==='mapRotate'){let b=creator.map.buildings.find(b=>b.id===creator.pick);if(b){snapshot();b.rot=((b.rot||0)+1)%4;dirty=true;renderUI()}}
 else if(k==='mapDelete'){snapshot();creator.map.buildings=creator.map.buildings.filter(b=>b.id!==creator.pick);creator.pick=null;dirty=true;renderUI()}
 else if(k==='validateMap'){toast(checkMap()||'地图验证通过：有效目标、部署区与通路')}
 else if(k==='projectIn')$('projectInput')?.click()
 else if(k==='projectOut')exportProject()
 else if(k==='copyMap'){let err=checkMap();if(err){toast(err);return}creator.projectId=null;creator.map.name=creator.map.name.slice(0,25)+' · 副本';saveMap()}
 else if(k==='saveMap')saveMap()
 else if(k==='newMap'){snapshot();creator.map={name:'新建战场',buildings:[{id:++serial,type:'hall',x:9,z:5,level:1,rot:0}],tiles:Array(400).fill(0),zone:16};creator.projectId=null;creator.pick=null;dirty=true;renderUI()}
 else if(k==='testMap'){let e=checkMap();if(e){toast(e);return}startBattle(0,clone(creator.map),true)}
 else if(k==='maps'||k==='customMaps')openMaps(k==='customMaps')
 else if(k==='openMapCreator'){setMode('creator');action('creatorTab:map')}
 else if(k==='loadMap'){let m=state.maps.find(m=>m.id===+arg);if(m){setMode('creator');creator=newCreator('map');creator.map=clone(m);creator.projectId=m.id;resetCam();dirty=true;renderUI()}}
 else if(k==='playMap'){let m=state.maps.find(m=>m.id===+arg);if(m)startBattle(0,clone(m),true)}
 else if(k==='delMap'){state.maps=state.maps.filter(m=>m.id!==+arg);save();openMaps(modalName==='customMaps')}
 else if(k==='sandboxOptions')showModal('sandboxOptions',`<h1>沙盒战术设置</h1><p class="small">仅沙盒试炼生效，不改变主线进度。</p><div class="keyval">科技等级<b>${state.sandboxTech||0}</b></div><div class="row">${button('sandboxTech','切换测试科技')}${button('sandboxPet',state.sandboxPet?'战宠：开启':'战宠：关闭')}</div>${D.missions.map((m,i)=>button('sandboxMission:'+i,m.name+' · '+m.label,'full')).join('')}`,true)
 else if(k==='sandboxTech'){state.sandboxTech=((state.sandboxTech||0)+1)%6;save();action('sandboxOptions')}
 else if(k==='sandboxPet'){state.sandboxPet=!state.sandboxPet;save();action('sandboxOptions')}
 else if(k==='sandboxMission')startBattle(+arg,null,true)
 else if(k==='sandboxBattle')startBattle(0,null,true)
 else if(k==='deploy'&&battle){battle.ordering=false;battle.spell=null;battle.selected=arg;renderBattleUI()}
 else if(k==='deployAll'&&battle)deployAll()
 else if(k==='spell'&&battle){if(battle.spellUses[arg]<=0)return;battle.ordering=false;if(arg==='rally')spellAt({x:10,z:10},arg);else {battle.spell=battle.spell===arg?null:arg;renderBattleUI()}}
 else if(k==='pause'&&battle&&!battle.ended){battle.paused=!battle.paused;renderBattleUI()}
 else if(k==='speed'&&battle){battle.speed=battle.speed===1?2:battle.speed===2?3:1;renderBattleUI()}
 else if(k==='retreat'&&battle){battle.preRetreatPause=battle.paused;showModal('retreat',`<h2>确认撤退？</h2><p class="small">撤退将按战斗失败结算。</p><div class="row">${button('confirmRetreat','确认撤退','danger')}${button('closeModal','继续战斗','primary')}</div>`,true);battle.paused=true}
 else if(k==='confirmRetreat'&&battle)finishBattle(false,true)
 else if(k==='battleExit'||k==='campaignAfter'){let sb=battle?.sandbox,returnTo=battle?.returnTo;battle=null;mode=returnTo|| (sb?'sandbox':'home');setMode(mode);if(k==='campaignAfter')openCampaign()}
 else if(k==='retryBattle'){let b=battle;mode=b.returnTo||(b.sandbox?'sandbox':'home');closeModal();battle=null;setMode(mode);startBattle(b.id,b.custom,b.sandbox)}
 else if(k==='saveNow'){toast(save()?'游戏已保存':'存储空间不足，请导出备份')}
 else if(k==='backup'){save();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='The-Faded-Crown-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 else if(k==='restore')$('restoreInput')?.click()
 else if(k==='resetConfirm'){showModal('reset',`<h2>重置游戏？</h2><p>这将删除当前浏览器中的王国进度及所有本地创作。建议先导出备份。</p><div class="row">${button('resetNow','确认重置','danger')}${button('closeModal','取消','primary')}</div>`,true)}
 else if(k==='resetNow'){lastGood='';try{localStorage.removeItem(KEY+'-previous')}catch{}state=initial();battle=null;creator=null;mode='home';selected=null;tool=null;save();setMode('home');audioUpdate();toast('游戏已重置')}
}
document.addEventListener('click',e=>{audioInit();let b=e.target.closest('button[data-act]');if(b&&!b.disabled)action(b.dataset.act);let nav=e.target.closest('button[data-mode]');if(nav&&!lesson)setMode(nav.dataset.mode)});
document.addEventListener('input',e=>{let v=e.target;if(v.id==='ink'&&creator)creator.ink=v.value;if(v.id==='relief'&&creator)creator.relief=+v.value;if(v.dataset.setting){let k=v.dataset.setting;state.settings[k]=v.type==='checkbox'?v.checked:(['quality','weather'].includes(k)?v.value:+v.value);audioUpdate();save()}if(v.dataset.edit&&creator&&mode==='creator'){let k=v.dataset.edit;if(k==='name')creator.map.name=v.value;else if(k==='zone')creator.map.zone=+v.value;else if(k.startsWith('vertex')&&creator.vertexKey){let a=creator.edit.vertexDeltas||{};if(Object.keys(a).length>=96&&!a[creator.vertexKey])return;let del=a[creator.vertexKey]||[0,0,0];del[+k.slice(6)]=clamp(+v.value,-.18,.18);a[creator.vertexKey]=del;creator.edit.vertexDeltas=a}else creator.edit[k]=k==='color'?v.value:+v.value;dirty=true}});
document.addEventListener('change',e=>{let v=e.target;if(v.dataset.edit&&creator){if(v.dataset.edit!=='name')renderUI()}if(['projectInput','restoreInput'].includes(v.id)&&v.files?.[0]){
 let f=v.files[0],isProject=v.id==='projectInput';v.value='';
 if(f.size>(isProject?180000:4500000)){toast('文件过大，请检查格式');return}
 f.text().then(text=>{
  if(isProject){if(mode==='creator')importProject(text);return}
  if(modalName!=='settings')return;
  let incoming=readSave(text);state=incoming;battle=null;creator=null;mode='home';let stored=save();setMode('home');audioUpdate();toast(stored?'存档恢复成功':'已读取，但本地存储不足，请另存备份')
 }).catch(()=>toast('文件损坏、地图不合规或版本不兼容，原数据已保留'))
}});
document.addEventListener('pointerdown',e=>{if(e.target.dataset?.edit&&creator&&e.target.dataset.edit!=='name')snapshot()});
$('brand').onclick=e=>{e.preventDefault();openTitle()};$('menuButton').onclick=openTitle;$('settings').onclick=openSettings;
$('camReset').onclick=resetCam;$('camLeft').onclick=()=>engine.camera.angle-=.3;$('camRight').onclick=()=>engine.camera.angle+=.3;$('camMode').onclick=()=>{let c=engine.camera;c.ortho=!c.ortho;$('camMode').textContent=c.ortho?'正交':'透视'};
function hitBuilding(px,py,p,list){let b=list.find(b=>!b.dead&&p&&p.x>=b.x&&p.x<b.x+D.buildings[b.type].foot&&p.z>=b.z&&p.z<b.z+D.buildings[b.type].foot);let best=null,ds=Infinity;for(let a of list){if(a.dead)continue;let c=center(a),q=engine.project(c.x,a.type==='wall'?.5:a.type==='hall'?1.65:1.12,c.z);if(q){let d=Math.hypot(px-q.x,py-q.y);if(d<Math.max(15,engine.width/45)&&d<ds){best=a;ds=d}}}return best||b}
function clickWorld(e){if(!engine||!$('modal').hidden)return;const r=$('gl').getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;
 if(lesson){
  let i=lesson.step;if(i>=7){advanceWatch(i);return}
  let p=engine.project(...lessons[i][4]);
  if(p&&Math.hypot(px-p.x,py-p.y)<94){advanceWatch(i);return}
  let left=engine.pick(px,py);
  if(i===4&&legalDeploy(left)){battle.selected='giant';deploy(left,2);watchStep(5);return}
  if(i===5&&legalDeploy(left)){advanceWatch(i);return}
  if(i===6&&left&&dist(left,{x:6.5,z:8.5})<2.25){advanceWatch(i);return}
  toast('点击金色标记，或按回车键继续');return
 }
 if(mode==='creator'&&creator.paint){paintAt(px,py);return}
 if(mode==='creator'&&creator.tab!=='map'&&creator.vertexMode){let pts=Art.editablePoints(creator.tab,creator.asset,creator.edit),best=null,score=Infinity;for(let item of pts){let p=engine.project(...item.position);if(!p)continue;let d=Math.hypot(px-p.x,py-p.y);if(d<19&&d+p.depth*.12<score){best=item;score=d+p.depth*.12}}if(best){creator.vertexKey=best.key;renderUI();toast('已选择网格顶点，可调整局部 XYZ')}else toast('请点击线框模型上的顶点');return}
 const p=engine.pick(px,py);if(!p)return;
 if(mode==='battle'){if(battle.ended||battle.paused)return;if(battle.ordering){commandAt(hitBuilding(px,py,p,battle.bs));return}if(p.x<0||p.x>20||p.z<0||p.z>20)return;if(battle.spell)spellAt(p,battle.spell);else deploy(p,e.shiftKey?3:1);return}
 if(mode==='creator'){if(creator.tab==='map')mapClick(p);return}if(mode==='codex'||titleOpen)return;if(mode==='scout'){selected=hitBuilding(px,py,p,scout.bs);renderScout();return}
 if(tool?.startsWith('build:')){build(tool.split(':')[1],p);return}if(tool==='move'&&selected){let f=D.buildings[selected.type].foot,x=Math.floor(p.x-f/2+.5),z=Math.floor(p.z-f/2+.5);if(!occupancy(buildings(),x,z,selected.type,selected.id)){toast('此处不可摆放');return}selected.x=x;selected.z=z;tool=null;dirty=true;save();renderUI();return}
 selected=hitBuilding(px,py,p,buildings())||null;renderUI()
}
const canvas=$('gl');canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{audioInit();drag={x:e.clientX,y:e.clientY,button:e.button,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!engine)return;const r=canvas.getBoundingClientRect();hover=engine.pick(e.clientX-r.left,e.clientY-r.top);if(drag){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>2)drag.moved=true;if(drag.button===0&&drag.moved&&hover&&!titleOpen&&$('modal').hidden){
 let map=mode==='creator'&&creator.tab==='map'&&/^(terrain[0-7]|wall|erase)$/.test(creator.mapTool),wall=(mode==='home'||mode==='sandbox')&&tool==='build:wall';
 if(map||wall){
  let from=drag.last||engine.pick(drag.x-r.left,drag.y-r.top)||hover;
  drag.brushing=true;drag.last=hover;drag.cells??=new Set();
  let n=Math.min(80,Math.max(1,Math.ceil(Math.hypot(hover.x-from.x,hover.z-from.z)*2)));
  for(let j=0;j<=n;j++){
   let x=Math.floor(from.x+(hover.x-from.x)*j/n),z=Math.floor(from.z+(hover.z-from.z)*j/n);
   if(x<0||z<0||x>=20||z>=20||drag.cells.has(z*20+x))continue;
   drag.cells.add(z*20+x);
   if(map)mapClick({x:x+.5,z:z+.5});else if(occupancy(buildings(),x,z,'wall'))build('wall',{x:x+.5,z:z+.5});
  }
 }
}if(drag.button===1||drag.button===2||(drag.button===0&&(mode==='creator'&&creator.tab!=='map'||mode==='codex'))){engine.camera.angle-=dx*.008;engine.camera.pitch=clamp(engine.camera.pitch+dy*.007,.10,1.55);drag.x=e.clientX;drag.y=e.clientY}}});
canvas.addEventListener('pointerup',e=>{let a=drag;drag=null;if(a&&a.button===0&&!a.moved)clickWorld(e);else if(a?.brushing){dirty=true;renderUI()}});canvas.addEventListener('pointercancel',()=>{drag=null});canvas.addEventListener('pointerleave',()=>{if(!drag)hover=null});
canvas.addEventListener('wheel',e=>{e.preventDefault();engine.camera.distance=clamp(engine.camera.distance*(e.deltaY>0?1.09:.91),(mode==='creator'&&creator.tab!=='map'||mode==='codex')?2.4:4.5,(mode==='creator'&&creator.tab!=='map'||mode==='codex')?11:51)},{passive:false});
window.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;let k=e.key.toLowerCase();if(lesson){
  if(e.repeat)return;
  if(modalName==='firstVictory'){if(k==='escape'||k==='enter')finishWatch(false)}
  else if(k==='escape')endWatch();else if(k==='enter'||k==='g'&&lesson.step===7)advanceWatch(lesson.step);return
 }if(k==='escape'){if(tour){toggleTour();return}if(!$('modal').hidden){if(modalName==='result'){action('battleExit');return}closeModal()}else action('cancel');return}if(!$('modal').hidden)return;if(mode==='battle'&&!battle.ended){if(['q','e','f','g','v','x'].includes(k)){action(({q:'spell:heal',e:'spell:fire',f:'spell:frost',g:'spell:rally',v:'focus',x:'deployAll'})[k]);return}if(/^[1-9]$/.test(k)){let a=Object.keys(battle.originalArmy).filter(k=>battle.originalArmy[k]);if(a[+k-1])action('deploy:'+a[+k-1]);return}}if(k===' '&&mode==='battle'){e.preventDefault();action('pause')}if(k==='r'){if(tool?.startsWith('build:'))placeRot=(placeRot+1)%4;else if(mode==='creator'&&creator.tab==='map')action('mapRotate');else action('rotate')}if(k==='delete'){if(mode==='creator'&&creator.tab==='map')action('mapDelete');else action('delete')}if(e.ctrlKey&&mode==='creator'&&(k==='z'||k==='y')){e.preventDefault();action(k==='z'?'undo':'redo')}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k)}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();save()});window.addEventListener('beforeunload',save);
function tick(now){
 let dt=Math.min(.18,Math.max(0,(now-lastTime)/1000));lastTime=now;simTime+=dt;
 if(engine&&keys.size&&!titleOpen){let a=engine.camera.angle,speed=engine.camera.distance*.35*dt;let up=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),rt=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);engine.camera.x=clamp(engine.camera.x+(-Math.sin(a)*up+Math.cos(a)*rt)*speed,-5,25);engine.camera.z=clamp(engine.camera.z+(-Math.cos(a)*up-Math.sin(a)*rt)*speed,-5,25)}
 if(mode==='battle'&&battle&&!battle.ended){let steps=Math.max(1,Math.ceil(dt*battle.speed/.05));for(let i=0;i<steps;i++)updateBattle(dt/steps);uiTimer+=dt;if(uiTimer>1&&$('modal').hidden){uiTimer=0;renderBattleUI()}}
 saveTimer+=dt;if(saveTimer>=1){saveTimer=0;for(let b of state.home){let d=D.buildings[b.type];if(d.rate&&['mine','crystal','ember'].includes(b.type)){let k=b.type==='mine'?'gold':b.type==='crystal'?'crystal':'ember';state.pending[k]=Math.min(5000,state.pending[k]+d.rate*b.level/10)}}if(mode==='home'&&$('harvestCount'))$('harvestCount').textContent=pendingCount();if(Math.floor(simTime)%8===0)save()}
 if(engine){if(titleOpen&&tour){engine.camera.angle=.72+Math.sin(simTime*.055)*.29;engine.camera.distance=20+Math.sin(simTime*.077)*.8}else if(mode==='codex'&&codex.rotate)engine.camera.angle+=dt*.32;else if(mode==='creator'&&creator?.style==='show'&&creator.tab!=='map'&&!drag)engine.camera.angle+=dt*.18;renderWorld(simTime)}requestAnimationFrame(tick)
}
try{engine=new Engine(canvas);ctx=$('overlay').getContext('2d');resetCam();renderUI();requestAnimationFrame(tick)}catch(e){console.error(e);$('fallback').hidden=false;renderUI()}
if(!hasStoredGame())save();if(engine)openTitle();if(saveNotice)toast(saveNotice);
document.addEventListener('click',e=>{if(e.target.closest('[data-act="skipWelcome"]')){state.tutorialSkip=true;save();closeModal();renderUI()}});
window.KingdomDebug={lesson:()=>lesson?.step??null,textured:()=>!!engine?.ready,state:()=>clone(state),mode:()=>mode,battle:()=>battle?{id:battle.id,sandbox:battle.sandbox,time:battle.time,army:clone(battle.army),units:battle.units.map(u=>({type:u.type,hp:u.hp,x:u.x,z:u.z,enemy:u.enemy})),bs:battle.bs.map(b=>({type:b.type,hp:b.hp,x:b.x,z:b.z,dead:b.dead})),ended:battle.ended,score:battle.score}:null,project:(x,y,z)=>engine.project(x,y,z)};
})();
