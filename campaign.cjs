// Win all eight campaign missions in sequence from a fresh main-story save.
// No sandbox, stat injection, simulated revenue or save edits.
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

T.action('newGame');node('playerName').value='行旅者';T.action('confirmNew');T.closeModal();
const s=T.getState();
T.build('tower',{x:7.5,z:13.5});T.action('taskNext');T.action('upgrade');assert.equal(s.home[0].level,2);
function train(roster){
 T.action('army');T.action('clearArmy');
 for(let [k,n] of Object.entries(roster)){
   for(let j=0;j<n;j++) T.action('armyPlus:'+k);
   assert.equal(s.army[k],n);
 }
 T.action('saveArmy')
}
for(let i=0;i<8;i++){
 if(i===5){
   T.build('camp',{x:3,z:6});T.action('upgrade');
   T.build('lab',{x:2,z:11});T.action('research');T.action('research');
   T.build('shrine',{x:16,z:6});T.action('petToggle');T.closeModal();
   assert.equal(s.technology,2);assert.equal(s.hero.pet,true);
   train({ranger:4,wing:4,giant:2,healer:2});
 }
 if(i===7)train({giant:3,ranger:6,mage:2,healer:3,guard:6});
 T.action('campaign');T.action('mission:'+i);T.action('start:'+i);
 let b=T.getBattle();assert.ok(b);assert.equal(b.sandbox,false);assert.equal(b.id,i);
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

 assert.ok(b.won,'Campaign failed at '+i);
 console.log('PASS',i+1,b.m.name,'stars',s.cleared[i],'gold',s.gold,'crystal',s.crystal,'ember',s.ember,'time',b.elapsed.toFixed(2));
 T.action('battleExit');
}
assert.equal(s.stats.won,8);assert.equal(Object.keys(s.cleared).length,8);assert.equal(T.getMode(),'home');
console.log('MAIN STORY COMPLETED');
