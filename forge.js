// Unpack Blender's split normals, indexed triangles and material slots once.
'use strict';
window.Forge=(()=>{
 const db=window.Cast,cache=new Map(),colors=Object.keys(db.palette);
 function unpack(k){
  if(cache.has(k))return cache.get(k);
  let [count,str]=db.parts[k];let bytes;
  if(typeof atob==='function'){let binary=atob(str);bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)}
  else{
   const lookup='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
   bytes=new Uint8Array(Math.floor(str.replace(/=+$/,'').length*.75));
   let index=0,bits=0,val=0;
   for(let char of str){if(char==='=')break;val=val*64+lookup.indexOf(char);bits+=6;if(bits>=8){bits-=8;bytes[index++]=val>>bits;val&=(1<<bits)-1}}
  }
  let v=new DataView(bytes.buffer),pts=new Float32Array(count*6),ids=new Uint8Array(count);
  for(let j=0;j<count;j++){
   for(let a=0;a<3;a++){pts[j*6+a]=v.getInt16(j*10+a*2,true)/5000;pts[j*6+3+a]=v.getInt8(j*10+6+a)/127}
   ids[j]=v.getUint8(j*10+9)
  }
  let info={pts,ids,faces:new Uint16Array(bytes.buffer,count*10)};cache.set(k,info);return info
 }
 function add(g,key,col={}){
  let {pts,ids,faces}=unpack(key),pal=colors.map(k=>K3.rgb(col[k]||'#'+db.palette[k])),d=g.data;
  for(let id of faces){
   let i=id*6,c=pal[ids[id]];d.push(pts[i],pts[i+1],pts[i+2],pts[i+3],pts[i+4],pts[i+5],c[0],c[1],c[2])
  }
 }
 function hall(g,level,color,enemy){
  let jade=enemy?'#773030':color;
  for(let j=1;j<=level;j++)add(g,'Hall.tier'+j,{jade,green:K3.tint(jade,1.23),pine:K3.tint(jade,.63),slate:K3.tint(jade,.51),wall:enemy?'#af9581':'#cbbea2'})
 }
 function unit(k,v,hostile){
  if(!['giant','guard','ranger','breaker','hero'].includes(k))return;
  let g=new K3.Mesh(),legs=[],arms=[],d=k==='hero'?KD.hero:KD.troops[k],tokens={};
  let c=hostile?'#9c4133':v.color||(k==='hero'?'#215e65':k==='ranger'?'#285432':k==='guard'?'#25645d':d.color);
  Object.assign(tokens,{jade:c,pine:K3.tint(c,.57),green:K3.tint(c,.85)});
  let metal={silver:'#9aaeba',gold:'#bf8b40',leather:'#8a5240',dark:'#23313b'}[v.armor];
  if(metal)tokens.iron=metal;
  if(k==='giant'){
   let stone=metal||v.color||(hostile?'#aa6a55':'#8d8b79');
   Object.assign(tokens,{rock:K3.tint(stone,.84),gray:stone,pale:K3.tint(stone,1.19),dark:K3.tint(stone,.53)});
   if(hostile)tokens.gem='#fd7c36'
  }
  add(g,k+'.torso',tokens);
  let head=v.headgear==='bare'?'bare':v.headgear==='hood'?'hood':'normal';
  add(g,k+'.'+(k==='giant'?'normal':head),tokens);
  if(k==='giant'&&head!=='normal'){
   if(head==='hood')g.loft(0,0,[[1.43,.26,.224],[1.59,.218,.19],[1.68,.114,.102],[1.78,.02,.02]],c,18);
   else g.cyl(0,1.514,0,.243,.236,.044,'#d6ae60',18);
  }
  for(let j of [-1,1]){let leg=new K3.Mesh(),arm=new K3.Mesh();add(leg,k+'.leg'+j,tokens);add(arm,k+'.arm'+j,tokens);legs.push(leg);arms.push(arm)}
  return {torso:g,legs,arms}
 }
 function kit(g,k,col,enemy){
  let c=enemy?'#932a23':col;
  add(g,'Court.'+k,{jade:c,pine:K3.tint(c,.69)})
 }
 return {hall,unit,kit,cache}
})();
