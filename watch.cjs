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

const click=T.action;
const step=()=>sandbox.KingdomDebug.lesson();
click('watchBegin');let s=T.getState();
assert.equal(step(),0);assert.ok(s.started);assert.ok(node('watch').innerHTML.includes('收取物资'));
click('watchNext:0');assert.equal(s.gold,925);assert.equal(s.crystal,555);
click('watchNext:0');assert.equal(step(),1);assert.equal(s.gold,925);ok('Duplicate step cannot collect twice');
click('watchNext:1');assert.equal(s.home.length,7);assert.equal(s.gold,795);
assert.equal(T.readSave(store.get('faded-crown-v1')).watch,2);
click('watchNext:2');assert.equal(s.home[0].level,2);assert.equal(s.gold,438);
click('watchNext:3');let b=T.getBattle();assert.equal(s.crystal,555);assert.ok(!b.sandbox);
click('watchNext:4');assert.equal(b.placed,2);assert.ok(b.units.every(v=>v.type==='giant'));
T.updateBattle(.05);assert.equal(b.elapsed,0);click('watchNext:5');assert.equal(b.placed,17);assert.ok(b.heroDeployed);
for(let j=0;j<500;j++)T.updateBattle(.05);assert.equal(b.elapsed,0);ok('Free first mission, two giants, rest of roster and frozen clock during instructions');
click('watchNext:6');assert.equal(b.spellUses.fire,1);assert.ok(b.bs.find(x=>x.x===6&&x.z===8).hp<390);
click('watchNext:7');assert.ok(b.boost>0);for(let i=0;i<3000&&!b.ended;i++)T.updateBattle(.05);
assert.ok(b.won);assert.equal(s.cleared[0],3);node('watchName').value='归来者';click('watchDone');
assert.equal(s.name,'归来者');assert.equal(T.getMode(),'home');assert.equal(step(),null);assert.equal(s.watch,undefined);
ok('First victory, permanent home, chosen name and campaign progress');
let before=JSON.stringify(s),raw=store.get('faded-crown-v1');
click('watchBegin');assert.notEqual(T.getState(),s);click('watchNext:0');T.save();assert.equal(store.get('faded-crown-v1'),raw);
click('watchSkip');assert.equal(JSON.stringify(T.getState()),before);
click('watchBegin');for(let i=0;i<8;i++)click('watchNext:'+i);
for(let i=0;i<3000&&!T.getBattle().ended;i++)T.updateBattle(.05);
click('watchDone');assert.equal(JSON.stringify(T.getState()),before);assert.equal(store.get('faded-crown-v1'),raw);
ok('Exit mid-lesson or finish replay without replacing story progress');
let byKind={};
for(let k of ['guard','giant','ranger','breaker','hero']){
 let m=new sandbox.K3.Mesh();m.jobs=[];sandbox.Art.unit(m,{type:k,x:10,z:10,angle:0,id:2},{},0);
 assert.equal(m.jobs.length,5);let max=0,min=2;
 for(let {geom,model} of m.jobs){
  let d=geom.data;assert.ok(d.every(Number.isFinite));
  for(let i=0;i<d.length;i+=9){
   let h=d[i]*model[1]+d[i+1]*model[5]+d[i+2]*model[9]+model[13];
   max=Math.max(max,h);min=Math.min(min,h)
  }
 }
 assert.ok(min>-.085&&min<.16&&max>1.43&&max<2.65,k+' axis test '+min+' '+max);
 byKind[k]=[min.toFixed(2),max.toFixed(2)]
}
console.log('Blender model height bounds',JSON.stringify(byKind));ok('Five units, finite geometry and correct upright axis');
console.log('FIRST WATCH PASSED')
