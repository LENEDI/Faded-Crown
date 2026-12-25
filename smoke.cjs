/* Headless game-state and renderer-data smoke tests, no browser dependency. */
const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),path=require('path');
const nodes=new Map(),store=new Map(),errors=[],listeners={};
const noop=()=>{};
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),getUniformLocation:()=>({})},{get:(t,k)=>k in t?t[k]:noop});
const ctx=new Proxy({measureText:s=>({width:s.length*7})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>(t[k]=v,true)});
function node(id){if(!nodes.has(id))nodes.set(id,{id,hidden:id==='modal',dataset:{},style:{},classList:{add:noop,remove:noop,toggle:noop},clientWidth:960,clientHeight:720,width:960,height:720,innerHTML:'',textContent:'',addEventListener:noop,getContext:t=>t==='webgl'?gl:ctx,getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture:noop,click:noop,closest:()=>null});return nodes.get(id)}
const sandbox={console,document:{body:{classList:{add:noop,remove:noop,toggle:noop}},getElementById:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>(listeners[name]||=[]).push(fn),createElement:()=>node('temp')},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},performance:{now:()=>100},devicePixelRatio:1,window:null,addEventListener:noop,requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Date,Math,JSON,Number,parseInt,Float32Array,Uint8Array,Int16Array,Array,Object,Set,Blob,URL,Audio:class{play(){return Promise.resolve()}pause(){}},};sandbox.window=sandbox;vm.createContext(sandbox);
for(const file of ['data.js','content.js','engine.js','art.js','../assets/forge/cast.js','forge.js','premium-art.js','projects.js','game.js']){let code=fs.readFileSync(path.join(__dirname,'../src',file),'utf8');if(file==='game.js')code=code.replace(/\}\)\(\);\s*$/, 'window.__test={readSave,importProject,action,setMode,renderWorld,clickWorld,startBattle,deployAll,deploy,updateBattle,spellAt,checkMap,saveMap,mapClick,build,upgrade,occupancy,save,closeModal,getState:()=>state,getMode:()=>mode,getBattle:()=>battle,getCreator:()=>creator,getEngine:()=>engine};})();');vm.runInContext(code,sandbox,{filename:file})}
const T=sandbox.__test;
function ok(msg){console.log('PASS '+msg)}
assert.ok(node('titleActions').innerHTML.includes('开启新的征途'));T.action('newGame');node('playerName').value='翡翠继承人';T.action('confirmNew');assert.equal(T.getState().name,'翡翠继承人');T.closeModal();assert.equal(node('titleScreen').hidden,true);ok('Title menu and named new kingdom');
T.action('codexOpen');assert.equal(T.getMode(),'codex');assert.ok(node('right').innerHTML.includes('背景故事'));T.action('codexTab:troop');T.action('codexAsset:giant');assert.ok(node('right').innerHTML.includes('580'));assert.ok(node('right').innerHTML.includes('优先'));T.renderWorld(0);T.action('codexEdit');assert.equal(T.getCreator().asset,'giant');assert.equal(T.getMode(),'creator');ok('3D encyclopaedia with gameplay stats, lore, tactics, and editor link');
T.setMode('home');T.renderWorld(0);assert.equal(T.getMode(),'home');assert.ok(T.getEngine().count>1000);ok('Home mesh contains actual 3D geometry');
const engine=T.getEngine(),p=engine.project(10,0,13),q=engine.pick(p.x,p.y);assert.ok(Math.hypot(q.x-10,q.z-13)<1e-8);ok('3D camera projection and mouse ground picking round-trip');
let s=T.getState(),old=s.home.length,gold=s.gold;T.build('tower',{x:3.5,z:13.5});assert.equal(s.home.length,old+1);assert.equal(s.gold,gold-130);T.build('tower',{x:3.5,z:13.5});assert.equal(s.home.length,old+1);T.upgrade();assert.equal(s.home.at(-1).level,2);ok('Build, collision validation, resource debit, upgrade');
let beforeScout=s.crystal;T.action('scout:0');assert.equal(T.getMode(),'scout');assert.ok(node('left').innerHTML.includes('战场侦察'));T.renderWorld(0);T.action('scoutBack');T.closeModal();assert.equal(s.crystal,beforeScout);ok('Battle reconnaissance is free and shows defence information');
T.action('armyPresets');node('presetName').value='标准军团';T.action('presetSave:army');assert.equal(s.armyPresets.length,1);let oldArmy=JSON.stringify(s.army);T.action('army');T.action('clearArmy');T.action('armyPresets');T.action('presetLoad:army-0');assert.equal(JSON.stringify(s.army),oldArmy);ok('Army preset save/load');
T.action('layoutPresets');node('presetName').value='边境部署';T.action('presetSave:layout');let savedX=s.home[0].x;s.home[0].x=7;T.action('presetLoad:layout-0');assert.equal(s.home[0].x,savedX);ok('Layout position restore without duplicating buildings');
T.setMode('sandbox');const before=s.gold;T.build('mine',{x:2,z:6});assert.equal(s.gold,before);assert.equal(s.home.length,old+1);T.action('army');let storyArmy=JSON.stringify(s.army);T.action('clearArmy');assert.equal(JSON.stringify(s.army),storyArmy);assert.equal(Object.values(s.sandboxArmy).reduce((x,y)=>x+y,0),0);T.action('recommended');T.closeModal();ok('Sandbox buildings, army and economy isolated');
T.setMode('creator');T.action('creatorTab:troop');T.getCreator().edit={color:'#cc6677',scale:1.15,decor:'gold'};T.action('saveVisual');assert.equal(s.visual.troop.guard.color,'#cc6677');assert.equal(sandbox.KD.troops.guard.hp,155);T.renderWorld(2);ok('Troop appearance applies without changing canonical combat stats');
T.action('creatorTab:building');T.getCreator().edit={color:'#224455',height:1.2,decor:'flag'};T.action('saveVisual');assert.equal(s.visual.building.hall.color,'#224455');T.renderWorld(1);ok('Building appearance persisted and rendered');
T.action('creatorStyle:pro');T.action('vertexMode');let cr=T.getCreator();let pts=sandbox.Art.editablePoints('building','hall',cr.edit);assert.ok(pts.length>100);let chosen=pts.find(p=>p.position[1]>2.2);assert.ok(chosen);
T.renderWorld(0);let screen=T.getEngine().project(...chosen.position);T.clickWorld({clientX:screen.x,clientY:screen.y});assert.ok(cr.vertexKey);let vk=cr.vertexKey,pt0=sandbox.Art.editablePoints('building','hall',cr.edit).find(p=>p.key===vk).position;
for(let fn of listeners.input)fn({target:{dataset:{edit:'vertex1'},value:'.14',type:'range'}});let pt1=sandbox.Art.editablePoints('building','hall',cr.edit).find(p=>p.key===vk).position;assert.ok(pt1[1]>pt0[1]+.1);T.action('saveVisual');assert.equal(s.visual.building.hall.vertexDeltas[vk][1],.14);assert.equal(sandbox.KD.buildings.hall.hp,1200);T.action('saveVersion');assert.ok(s.visualHistory['building:hall'].length);ok('Actual welded vertex editing, persistence and local version history');
T.action('creatorTab:map');assert.equal(T.checkMap(),null);T.action('mapTool:tower');T.mapClick({x:3.5,z:4.5});assert.equal(T.getCreator().map.buildings.length,2);T.action('undo');assert.equal(T.getCreator().map.buildings.length,1);T.action('redo');assert.equal(T.getCreator().map.buildings.length,2);T.saveMap();assert.equal(s.maps.length,1);T.renderWorld(1);ok('Map edit, undo/redo, validation, save');
T.startBattle(0,s.maps[0],true);T.deployAll();T.renderWorld(1);assert.ok(T.getBattle().placed>0);ok('Custom map playable');
function runMission(i){
 if(i>=5){s.sandboxTech=i===5?0:2;s.sandboxPet=i>=6;s.sandboxArmy=i===5?{ranger:4,wing:4,giant:2,healer:2}:{giant:3,ranger:6,mage:2,healer:3,guard:6}}
 T.startBattle(i,null,true);let b=T.getBattle();T.updateBattle(.05);assert.equal(b.time,b.m.time);
 T.deployAll();
 for(let j=0;j<Math.ceil(b.m.time*20+100)&&!b.ended;j++){
  T.updateBattle(.05);
  if(i>=5){
   if(j===65||j===97)T.spellAt({x:i===5?5:i===6?7:6,z:i===5?8:9},'fire');
   if(j===122)T.spellAt({x:i===5?15:13,z:8},'frost');
   if(j===155||j===309)T.spellAt({x:j===155?12:6,z:j===155?10:6},'heal');
   if(j===175)T.spellAt({x:10,z:10},'rally');
  }else{
   if(j===100||j===400)T.spellAt({x:10,z:i===3?12:7},'fire');
   if(j===200)T.spellAt({x:10,z:10},'heal');
   if(j===300)T.spellAt({x:10,z:10},'rally');
  }
 }
 console.log('OUTCOME',i,b.won,b.time,b.bs.filter(x=>!x.dead).map(x=>x.type).join(','));assert.ok(b.ended && b.won, 'Mission '+i+' should be winnable');console.log('MISSION '+i+' '+b.m.kind+' destroyed='+b.score+' survivors='+b.units.filter(u=>!u.enemy&&u.hp>0).length+' time='+b.time.toFixed(1)+' objectiveRemaining='+b.bs.filter(b=>b.enemy&&!b.dead).length+' rescue='+JSON.stringify(b.rescue&&{x:b.rescue.x,z:b.rescue.z,active:b.rescue.active,hp:b.rescue.hp}));T.renderWorld(1);return b;}
for(let i=0;i<8;i++)runMission(i);
s.sandboxArmy=JSON.parse(JSON.stringify(sandbox.KD.recommended));s.sandboxPet=false;s.sandboxTech=0;T.setMode('home');let storyGold=s.gold;T.startBattle(0);T.deployAll();let main=T.getBattle();for(let j=0;j<3500&&!main.ended;j++)T.updateBattle(.05);assert.ok(main.won);assert.ok(s.gold>storyGold);assert.ok(s.cleared[0]);ok('Main campaign rewards and progression');assert.ok(Object.values(main.damage).reduce((a,b)=>a+b,0)>0);ok('Per-unit combat damage telemetry');
T.setMode('home');s.home[0].level=2;s.gold=10000;s.ember=300;T.build('shrine',{x:2,z:4});assert.ok(s.home.some(b=>b.type==='shrine'));T.action('heroUpgrade');assert.equal(s.hero.level,2);T.action('equip:sword');assert.equal(s.hero.gear,'sword');T.action('petToggle');assert.equal(s.hero.pet,true);T.closeModal();T.startBattle(0);T.deployAll();let hb=T.getBattle();assert.ok(hb.heroDef.dmg>66&&hb.pet);let testHero=hb.units.find(x=>x.type==='hero');testHero.hp-=40;hb.petClock=.01;T.updateBattle(.05);assert.ok(hb.heal>0);for(let j=0;j<130;j++)T.updateBattle(.05);assert.ok(hb.units.some(x=>x.type==='hero'));ok('Heroes level up, equipment affects combat snapshot, pet deploys and heals');
T.startBattle(0,null,true);let sb=T.getBattle();assert.equal(sb.heroDef.dmg,66);assert.equal(sb.tech,s.sandboxTech||0);ok('Sandbox hero and technology isolated');
T.action('retreat');T.action('confirmRetreat');T.action('battleExit');T.setMode('home');T.action('claim:found');assert.ok(s.claimed.found);let rewardAfter=s.gold;T.action('claim:found');assert.equal(s.gold,rewardAfter);T.closeModal();ok('Achievements can only be claimed once');
T.setMode('sandbox');T.action('army');T.action('clearArmy');T.action('armyPlus:ram');T.action('armyPlus:sentinel');assert.equal(s.sandboxArmy.ram,1);assert.equal(s.sandboxArmy.sentinel,1);T.closeModal();T.startBattle(2,null,true);T.deployAll();assert.ok(T.getBattle().units.some(x=>x.type==='ram'));assert.ok(T.getBattle().units.some(x=>x.type==='sentinel'));T.renderWorld(0);ok('Elite unit and siege machine are playable');
T.action('retreat');T.action('confirmRetreat');T.action('battleExit');T.setMode('home');for(let fn of listeners.input)fn({target:{dataset:{setting:'quality'},value:'low',type:'select-one'}});assert.equal(s.settings.quality,'low');T.renderWorld(0);assert.equal(T.getEngine().quality,'low');ok('Effective graphics quality switch');T.setMode('home');T.save();assert.equal(JSON.parse(store.get('faded-crown-v1')).visual.troop.guard.color,'#cc6677');ok('Local serialization');
let recovered=T.readSave(store.get('faded-crown-v1'));assert.equal(recovered.name,s.name);assert.equal(recovered.visual.building.hall.vertexDeltas[vk][1],.14);
let invalid=JSON.parse(store.get('faded-crown-v1'));invalid.home[0].x=100;assert.throws(()=>T.readSave(JSON.stringify(invalid)));
assert.throws(()=>T.readSave('not valid json'));ok('Save file round trip, invalid lot and malformed JSON rejected');
let original=s.gold,prior=JSON.stringify(s.home);T.action('exercise');let drill=T.getBattle();assert.ok(drill.sandbox&&drill.returnTo==='home');T.deployAll();
for(let j=0;j<2500&&!drill.ended;j++)T.updateBattle(.05);
assert.ok(drill.ended);assert.equal(s.gold,original);assert.equal(JSON.stringify(s.home),prior);T.action('battleExit');ok('City defence drill ends, preserving layout and treasury');
T.setMode('creator');T.action('creatorTab:building');T.action('creatorStyle:pro');T.action('painting');T.action('brush:lift');T.renderWorld(1);
let item=T.getCreator(),beforeFaces=item.surface.geom.data.length;let pt=T.getEngine().project(10,1.5,10);T.clickWorld({clientX:pt.x,clientY:pt.y});assert.equal(Object.keys(item.edit.faces).length,1);
T.renderWorld(1);assert.equal(item.surface.geom.data.length,beforeFaces+162);T.action('undo');assert.ok(!item.edit.faces);T.action('redo');T.action('saveVisual');
let design=JSON.stringify({format:'old-crown',version:1,kind:'building',asset:'hall',appearance:item.edit});T.importProject(design);assert.ok(T.getCreator().edit.faces);ok('Projected surface pick, extrusion, side triangles, undo / redo and local building project');
let giant={format:'old-crown',version:1,kind:'troop',asset:'giant',appearance:{hp:99999,dmg:880,speed:88,color:'#223344'}};
T.importProject(JSON.stringify(giant));T.action('saveVisual');assert.equal(s.visual.troop.giant.hp,undefined);assert.equal(s.visual.troop.giant.dmg,undefined);assert.equal(sandbox.KD.troops.giant.hp,580);assert.equal(sandbox.KD.troops.giant.dmg,58);
giant.appearance.color='not-a-color';assert.throws(()=>T.importProject(JSON.stringify(giant)));ok('Imported troop projects cannot write gameplay values');
let mapProject={format:'old-crown',version:1,kind:'map',map:s.maps[0]};let bad=JSON.parse(JSON.stringify(mapProject));bad.map.tiles.fill(7,240,260);
assert.throws(()=>T.importProject(JSON.stringify(bad)));T.importProject(JSON.stringify(mapProject));assert.ok(!T.checkMap());T.action('copyMap');assert.equal(s.maps.length,2);ok('Impassable cliff cuts rejected, map project import and duplicate');
T.save();let valid=store.get('faded-crown-v1');store.set('faded-crown-v1-previous',valid);store.set('faded-crown-v1','{damaged');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8'),sandbox,{filename:'recovery.js'});
let restored=sandbox.KingdomDebug.state();assert.equal(restored.name,s.name);assert.equal(restored.maps.length,2);assert.ok(restored.visual.building.hall.faces);ok('Fresh reload from secondary local copy after corrupting primary save');
console.log('ALL CORE SMOKE CHECKS PASSED');
