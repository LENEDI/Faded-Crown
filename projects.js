/* Private offline file formats. Only data fields understood by the renderer are copied. */
'use strict';
window.CrownFiles=(()=>{
 const valid=(test)=>{if(!test)throw Error('不支持的文件内容')};
 const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
 const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 function appearance(src){
  valid(src&&typeof src==='object'&&!Array.isArray(src));let out={};
  if(src.color!=null){valid(/^#[0-9a-f]{6}$/i.test(src.color));out.color=String(src.color)}
  for(let [k,choices] of Object.entries({headgear:['default','bare','hood'],armor:['','silver','gold','dark','leather'],roof:['','slate','copper'],decor:['','flag','gem','gold']})){
   if(src[k]!==undefined){valid(choices.includes(src[k]));out[k]=src[k]}
  }
  for(let [k,[a,b]] of Object.entries({scale:[.8,1.18],height:[.8,1.25],meshLift:[-.25,.4],meshWiden:[-.22,.22],meshTwist:[-.45,.45]})){
   if(src[k]!==undefined){valid(Number.isFinite(src[k])&&src[k]>=a&&src[k]<=b);out[k]=src[k]}
  }
  if(src.faces){
   let keys=Object.keys(src.faces);valid(keys.length<=96);out.faces={};
   for(let k of keys){
    let f=src.faces[k];valid(k.length<100&&k.split(';').length===3&&k.split(';').every(part=>/^-?\d{1,8},-?\d{1,8},-?\d{1,8}$/.test(part))&&/^#[0-9a-f]{6}$/i.test(f.color)&&Number.isFinite(f.depth)&&Math.abs(f.depth)<=.18);
    out.faces[k]={color:String(f.color),depth:f.depth}
   }
  }
  if(src.palette){
   valid(Object.keys(src.palette).length<=48);out.palette={};
   for(let [k,col] of Object.entries(src.palette)){valid(/^#[0-9a-f]{6}$/i.test(k)&&/^#[0-9a-f]{6}$/i.test(col));out.palette[k]=String(col)}
  }
  if(src.vertexDeltas){
   let keys=Object.keys(src.vertexDeltas);valid(keys.length<=96);out.vertexDeltas={};
   for(let k of keys){let d=src.vertexDeltas[k];valid(/^-?\d{1,8},-?\d{1,8},-?\d{1,8}$/.test(k)&&Array.isArray(d)&&d.length===3&&d.every(n=>Number.isFinite(n)&&Math.abs(n)<=.18));out.vertexDeltas[k]=d.slice()}
  }
  return out
 }
 function lot(bs){
  valid(Array.isArray(bs)&&bs.length>=1&&bs.length<=400);let grid=new Set(),ids=new Set();
  let result=bs.map(b=>{
   valid(own(KD.buildings,b.type)&&integer(b.id,1,1e9)&&!ids.has(b.id));ids.add(b.id);
   let def=KD.buildings[b.type],size=def.foot;
   valid(integer(b.x,0,20-size)&&integer(b.z,0,20-size)&&integer(b.level,1,def.max)&&integer(b.rot??0,0,3));
   for(let z=b.z;z<b.z+size;z++)for(let x=b.x;x<b.x+size;x++){let i=z*20+x;valid(!grid.has(i));grid.add(i)}
   return {id:b.id,type:b.type,x:b.x,z:b.z,rot:b.rot??0,level:b.level}
  });valid(result.filter(b=>b.type==='hall').length===1);return result
 }
 function map(src){
  valid(typeof src.name==='string'&&src.name.length<=30&&integer(src.zone,13,18)&&Array.isArray(src.tiles)&&src.tiles.length===400&&src.tiles.every(n=>integer(n,0,KD.terrain.length-1)));
  return {name:src.name,tiles:src.tiles.slice(),buildings:lot(src.buildings),zone:src.zone}
 }
 function project(doc){
  valid(doc?.format==='old-crown'&&doc.version===1);
  if(doc.kind==='map')return {tab:'map',map:map(doc.map)};
  valid(doc.kind==='building'?own(KD.buildings,doc.asset):doc.kind==='troop'&&(own(KD.troops,doc.asset)||doc.asset==='hero'));
  return {tab:doc.kind,asset:doc.asset,edit:appearance(doc.appearance)}
 }
 function army(a){valid(a&&typeof a==='object'&&!Array.isArray(a)&&Object.entries(a).every(([k,q])=>own(KD.troops,k)&&integer(q,0,500)));return a}
 function restore(src,defaults,checkMap){
  valid(src?.version===1&&src.settings&&src.visual&&src.army&&typeof src.name==='string');
  let s={...defaults,...src,settings:{...defaults.settings,...src.settings},hero:{...defaults.hero,...src.hero},stats:{...defaults.stats,...src.stats},pending:{...defaults.pending,...src.pending}};
  s.home=lot(s.home);s.sandbox=lot(s.sandbox);army(s.army);army(s.sandboxArmy);
  valid(['gold','crystal','ember'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&Number.isFinite(s.pending[k]))&&[s.settings.music,s.settings.effects].every(n=>Number.isFinite(n)&&n>=0&&n<=1));
  for(let t of ['troop','building']){
   s.visual[t]??={};
   for(let [asset,data] of Object.entries(s.visual[t]))s.visual[t][asset]=project({format:'old-crown',version:1,kind:t,asset,appearance:data}).edit
  }
  if(s.visualHistory)for(let versions of Object.values(s.visualHistory))for(let v of versions)v.value=appearance(v.value);
  for(let p of [...s.armyPresets,...s.sandboxArmyPresets])army(p.data);
  for(let p of [...s.layouts,...s.sandboxLayouts])p.data=lot(p.data);
  s.maps=s.maps.map(m=>{let obj=map(m);valid(integer(m.id,1,1e9)&&!checkMap(obj));return {...obj,id:m.id}});
  valid(s.cleared&&s.claimed&&Object.keys(s.cleared).every(k=>integer(+k,0,KD.missions.length-1)&&integer(s.cleared[k],0,3)));
  valid(integer(s.technology,0,20)&&integer(s.hero.level,1,100)&&own(KD.gear,s.hero.gear)&&Object.values(s.ranks||{}).every(n=>integer(n,0,3)));
  return s
 }
 return {project,restore,appearance}
})();
