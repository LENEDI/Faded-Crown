'use strict';
(()=>{
const {Mesh,tint}=K3;
const stone='#c2b698',dark='#777e76',trim='#d7ba78',teal='#3a7778',wood='#71543c',iron='#52666c';
function seeded(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function tree(m,x,z,s=1,pine=false){m.group(x,0,z,0,s,s,s,()=>{m.cyl(0,.43,0,.14,.105,.86,wood,7);if(pine){for(let i=0;i<3;i++)m.cyl(0,.8+i*.45,0,.58-i*.1,0,.9,['#4e785e','#5e8e65','#78a471'][i],8)}else{m.sphere(0,1.12,0,.63,.66,.59,'#4c855d',8,5);m.sphere(.34,1.37,-.12,.43,.49,.42,'#71a866',8,5);m.sphere(-.33,1.25,.2,.41,.42,.44,'#659a60',8,5);m.sphere(.03,1.69,.06,.38,.35,.37,'#84b071',8,5)}})}
function rock(m,x,z,s=1){m.group(x,0,z,.5,s,s,s,()=>m.sphere(0,.18,0,.43,.27,.36,'#8c9b94',6,4))}
function terrain(m,theme='home',tiles=null){
 const rnd=seeded(theme==='home'?7:theme.length*89),pal=theme==='ruin'?['#769273','#809a74','#8ba17a']:theme==='fort'?['#8e9673','#899d73','#97a07a']:['#83a675','#86a977','#80a272','#88aa78'];
 // floating stone island, ocean surface
 m.box(10,-1.23,10,72,.15,72,'#629b9e');m.box(10,-.66,10,22,.98,22,'#6f8b83');m.box(10,-.18,10,21.3,.35,21.3,'#b4b18d');
 // Layered coastal shelves and clusters of trees on the outer shore.
 for(let i=0;i<24;i++){let side=i%4,t=1+((i*7.43)%18),x=side===0?-1.6:side===1?21.6:t,z=side===2?-1.6:side===3?21.6:t;let a=.9+rnd()*.65;
 m.group(x,-.68,z,rnd()*6.28,a,1,a,()=>{m.cyl(0,.04,0,.88,.64,.72,'#718b83',6);m.cyl(0,.40,0,.65,.55,.25,'#a4ae86',6);m.sphere(.16,.48,-.13,.4,.19,.39,'#869b85',6,4)});
 if(i%3===1){tree(m,x,z,.8+rnd()*.55,i%2===0);rock(m,x+.27,z-.21,.52)}}
 // Fragments of abandoned walls on little offshore ruins: original game world scenery.
 for(let k=0;k<4;k++){let x=[-4,24,4,16][k],z=[5,15,-4,24][k];m.cyl(x,-.83,z,1.55,1.32,.55,'#9aa88f',7);m.group(x,-.5,z,k*.75,1,1,1,()=>{m.box(0,.17,0,1.45,.25,.95,'#899487');for(let j=0;j<3;j++){let h=.35+j*.24;m.box(-.48+j*.47,h/2,0,.38,h,.38,'#c4b99b');m.box(-.48+j*.47,h+.04,0,.43,.08,.43,'#a8a38d')}m.sphere(.55,.24,.48,.32,.22,.35,'#7e9d7b',7,4)})};
 for(let x=0;x<20;x++)for(let z=0;z<20;z++){let k=tiles?.[z*20+x]||0,c=k===1?'#a7a79a':k===2?'#a99373':k===3?'#68a4b0':pal[Math.floor(rnd()*pal.length)];m.box(x+.5,-.035,z+.5,1.009,.075,1.009,c);if(!k&&rnd()<.17){let px=x+.1+rnd()*.8,pz=z+.1+rnd()*.8;for(let i=0;i<3;i++){m.tri([px+i*.045,0,pz],[px+i*.045+.035,0,pz+.025],[px+i*.045+.013,.09+rnd()*.09,pz], '#6b925d');}}}
 // stone coastline and flowers, pines beyond play area
 for(let i=0;i<36;i++){let side=i%4,t=rnd()*20,x=side===0?-.65:side===1?20.65:t,z=side===2?-.65:side===3?20.65:t;rock(m,x,z,.5+rnd()*.65);if(i%3===0)tree(m,x+(side===0?-.25:side===1?.25:0),z+(side===2?-.25:side===3?.25:0),.7+rnd()*.35,true)}
 for(let i=0;i<45;i++){let side=i%4,t=rnd()*19+.5,x=side===0?.17:side===1?19.8:t,z=side===2?.17:side===3?19.8:t;if(i%2) m.sphere(x,.075,z,.085,.065,.085,['#e6c97c','#efe4cf','#a1bdd2'][i%3],5,3);}
 // distant little islands, rocks, water ripples
 for(let i=0;i<13;i++){let a=i*2*Math.PI/13,x=10+30*Math.cos(a),z=10+30*Math.sin(a);m.cyl(x,-.9,z,2.1,1.5,.6,'#9ba88c',7);tree(m,x,z,1.6,true);rock(m,x+1,z,.9)}
 for(let i=0;i<50;i++){let x=-13+rnd()*46,z=-13+rnd()*46;if(x>-2&&x<22&&z>-2&&z<22)continue;m.box(x,-1.142,z,.35+rnd()*1.5,.015,.035,'#a7c8bd')}
}
function shadow(m,r=.6){m.cyl(.16,.013,.15,r*1.08,r*1.08,.012,'#759365',18);m.cyl(.1,.02,.13,r*.85,r*.85,.012,'#667f5d',16)}
function band(m,x,y,z,w,h,d){m.box(x,y,z,w,h,d,trim)}
function arch(m,y,z,w=.4,h=.7){m.box(0,y+h*.35,z,w,h*.7,.055,'#344c4d');m.sphere(0,y+h*.69,z,w/2,w/2,.035,'#344c4d',8,4);m.box(0,y-.025,z+.03,w+.1,.06,.13,stone)}
function flag(m,x,y,z,c=teal){m.cyl(x,y+.37,z,.028,.025,.88,trim,6);m.quad([x,y+.75,z],[x+.53,y+.64,z+.035],[x+.5,y+.28,z+.035],[x,y+.38,z],c);m.box(x+.24,y+.47,z+.05,.06,.15,.02,trim);m.sphere(x,y+.83,z,.06,.06,.06,trim,7,4)}
function towerTop(m,r=.43,col=teal){m.cyl(0,1.04,0,r*.8,r*.75,1.55,stone,8);m.cyl(0,1.82,0,r*1.15,r*1.1,.22,dark,8);m.cyl(0,2,0,r*1.13,r*1.1,.12,trim,8);for(let i=0;i<6;i++){let a=i*Math.PI/3;m.group(Math.sin(a)*r*.83,2.13,Math.cos(a)*r*.83,a,1,1,1,()=>m.box(0,0,0,.18,.28,.19,stone))}m.cyl(0,2.25,0,.13,.1,.4,iron,8);m.cyl(0,2.48,0,r*.7,r*.7,.13,col,8);m.group(0,2.57,0,.2,1,1,1,()=>{m.box(0,0,0,.18,.16,.63,wood);m.beam([-.32,.07,.25],[.32,.07,.25],.04,trim);m.beam([-.32,.07,.25],[0,.07,.48],.025,iron);m.beam([.32,.07,.25],[0,.07,.48],.025,iron)})}
function building(m,b,visual={},enemy=false,ghost=false){
 let def=KD.buildings[b.type]||KD.buildings.hall,ft=def.foot,lv=b.level||1,col=visual.color||def.color;
 const cx=b.x+ft/2,cz=b.z+ft/2;
 m.group(cx,0,cz,(b.rot||0)*Math.PI/2,1,1,1,()=>{
 if(b.type!=='wall'){shadow(m,ft*.53);m.box(0,.07,0,ft*.91,.14,ft*.91,'#8a937c');m.box(0,.15,0,ft*.86,.04,ft*.86,'#c5bc9c')}
 const scale=visual.scale||1,ys=visual.height||1;
 m.group(0,0,0,0,scale,ys,scale,()=>{
 switch(b.type){
 case 'hall':{
 let h=1.48+lv*.16;m.box(0,.22+h/2,0,1.92,h,1.84,stone);m.box(0,.43,0,2,.16,1.94,dark);band(m,0,1.22,0,1.98,.13,1.95);m.roof(0,.22+h,0,2.3,.82,2.13,col);arch(m,.2,.96,.48,.94);
 for(let x of[-.72,.72]){m.box(x,1.04,.936,.28,.42,.07,'#435c60');m.box(x,1.43,.96,.36,.07,.09,trim);m.box(x,.16,1.1,.58,.18,.4,dark)}
 for(let x of[-1.06,1.06]){m.cyl(x,.88,-.67,.38,.35,1.55,stone,8);m.cyl(x,1.72,-.67,.49,.43,.18,dark,8);m.cyl(x,2.10,-.67,.49,0,.68,col,8);m.sphere(x,2.45,-.67,.07,.07,.07,trim,6,4)}
 for(let x of[-.77,.77]){m.box(x,.9,.985,.085,.93,.105,trim);m.box(x,1.42,.98,.17,.085,.15,trim)}m.box(0,1.78,.93,1.85,.075,.12,trim);flag(m,0,2.75,-.47,enemy?'#bd6655':col);m.box(0,.12,1.19,.7,.19,.45,dark);m.box(0,.07,1.37,.86,.13,.34,stone);m.box(0,1.35,1,.33,.42,.08,enemy?'#b66250':teal);m.box(0,1.42,1.055,.16,.05,.02,trim);break}
 case 'mine':{
 m.box(0,.54,0,1.5,.83,1.31,wood);m.roof(0,.96,0,1.75,.55,1.54,col);m.box(0,.57,.68,.52,.66,.08,'#3b3a32');m.box(-.46,.45,.78,.12,.76,.12,stone);m.box(.46,.45,.78,.12,.76,.12,stone);m.box(0,.18,.94,.7,.19,.42,dark);
 for(let k of[-1,1])m.box(k*.15,.19,1,.055,.07,.69,iron);
 m.group(.56,.33,-.25,.2,1,1,1,()=>{m.box(0,.1,.8,.48,.32,.5,wood);m.box(0,.29,.8,.37,.12,.33,'#e6c46e');for(let k of[-1,1])m.cyl(k*.25,.02,.8,.13,.13,.1,iron,7)});break}
 case 'crystal':{
 m.cyl(0,.46,0,.73,.61,.6,dark,10);m.cyl(0,.82,0,.66,.66,.16,trim,10);m.cyl(0,.98,0,.49,.43,.16,col,10);for(let i=0;i<4;i++){let a=i*Math.PI/2;m.cyl(.59*Math.sin(a),.82,.59*Math.cos(a),.105,.1,.9,stone,6)}
 m.cyl(0,1.45,0,.19,.44,.64,col,6);m.cyl(0,2,0,.44,0,.47,'#86d8d9',6);m.cyl(0,1.0,0,0,.19,.27,col,6);m.ring(0,1.02,0,.62,.06,'#b0e6dd',16);break}
 case 'vault':{
 m.box(0,.72,0,1.58,1.10,1.46,stone);m.box(0,.22,0,1.72,.15,1.62,dark);m.roof(0,1.28,0,1.75,.62,1.67,col);
 m.box(0,.62,.755,.72,.85,.10,iron);for(let x of[-.44,.44])m.box(x,.69,.81,.13,1.0,.14,trim);
 m.box(0,.77,.825,.72,.08,.07,trim);m.sphere(0,.66,.84,.13,.13,.07,'#e2ca90',8,4);
 for(let j of[-1,1]){m.box(j*.57,1.27,.77,.19,.18,.15,trim);m.box(j*.58,.26,.84,.40,.20,.31,wood)}
 break}
 case 'camp':{
 for(let i of[-.55,.55]){m.box(i,.30,0,.83,.36,1.26,stone);m.roof(i,.48,0,.98,.77,1.42,col);m.box(i,.56,.67,.3,.48,.05,'#4d5045');m.box(i,.17,.73,.55,.09,.23,wood)}flag(m,-.72,.96,-.5,enemy?'#b86e5b':col);break}
 case 'lab':case 'shrine':{
 m.cyl(0,.86,0,.76,.72,1.36,stone,8);m.cyl(0,1.61,0,.83,.85,.15,trim,8);m.cyl(0,2.01,0,.9,.09,.75,col,8);m.sphere(0,2.43,0,.17,.19,.17,'#d2e4be',8,5);arch(m,.17,.73,.44,.7);for(let i=0;i<4;i++){let a=i*Math.PI/2;m.cyl(Math.sin(a)*.77,.77,Math.cos(a)*.77,.105,.1,1.1,dark,6)}break}
 case 'ember':{
 m.cyl(0,.64,0,.8,.7,1,stone,10);m.cyl(0,1.2,0,.73,.75,.22,iron,10);m.cyl(0,1.5,0,.49,.29,.5,col,8);m.cyl(0,1.83,0,.22,.2,.35,iron,8);m.sphere(0,2.04,0,.15,.27,.15,'#ffb35b',8,5);arch(m,.18,.75,.48,.51);m.box(0,.5,.80,.3,.29,.04,'#e08b40');break}
 case 'tower':towerTop(m,.42,col);break;
 case 'mortar':{
 m.cyl(0,.41,0,.72,.72,.49,dark,10);m.cyl(0,.71,0,.65,.65,.16,trim,10);m.cyl(0,1.03,0,.39,.34,.52,iron,10);m.cyl(0,1.35,0,.43,.43,.18,iron,10);m.cyl(0,1.46,0,.26,.26,.03,'#182c33',10);for(let i=0;i<4;i++){let a=i*Math.PI/2;m.box(.66*Math.sin(a),.84,.66*Math.cos(a),.19,.28,.19,stone)}break}
 case 'storm':{
 m.cyl(0,.88,0,.42,.30,1.6,stone,8);m.cyl(0,1.75,0,.46,.4,.22,dark,8);m.cyl(0,2.02,0,.06,.31,.35,col,6);m.cyl(0,2.44,0,.31,0,.48,'#c5beda',6);for(let i=0;i<4;i++){let a=i*Math.PI/2;m.beam([Math.cos(a)*.28,1.75,Math.sin(a)*.28],[Math.cos(a)*.36,2.3,Math.sin(a)*.36],.055,trim)}break}
 case 'wall':{
 shadow(m,.46);m.box(0,.39,0,.99,.77,.65,col);m.box(0,.78,0,1.01,.15,.76,tint(col,1.14));for(let x of[-.33,0,.33])m.box(x,.93,0,.22,.22,.54,tint(col,1.16));m.box(0,.42,.334,.95,.027,.028,'#7b8275');m.box(.15,.61,.34,.025,.24,.03,'#7b8275');break}
 case 'decor':{m.box(0,.17,0,.7,.25,.7,dark);m.cyl(0,.47,0,.33,.2,.46,stone,4);m.cyl(0,.92,0,.2,0,.54,col,4);break}
 }
 if(lv>1&&b.type!=='wall'){for(let x of[-ft*.36,ft*.36])m.box(x,.22,ft*.38,.14,.18,.14,'#e0bd75');}
 if(visual.decor){if(visual.decor==='flag')flag(m,ft*.31,1.5,ft*.27,col);else if(visual.decor==='gem')m.sphere(0,2.6,0,.22,.28,.22,'#7bded3',6,4);else if(visual.decor==='gold')m.box(0,.32,ft*.31,ft*.7,.07,.05,'#e4c078')}
 });
 if(enemy&&b.type!=='wall')m.ring(0,.023,0,ft*.48,.035,'#c56d59',20);
 if(ghost)m.ring(0,.025,0,ft*.57,.07,'#a3e5a2',24);
 });
}
function unit(m,u,visual={},t=0){
 let d=u.type==='hero'?KD.hero:KD.troops[u.type]||KD.troops.guard,scale=u.type==='giant'?1.42:u.type==='hero'?1.18:1;let c=visual.color||d.color;
 const fly=d.fly?1.02+Math.sin(t*4)*.12:0,bob=u.moving?Math.sin(t*10+(u.id||0))*.055:0,phase=u.moving?Math.sin(t*10+(u.id||0))*.17:0;
 m.group(u.x,0,u.z,u.angle||0,1,1,1,()=>{shadow(m,.29*scale);m.group(0,fly+bob,0,0,scale*(visual.scale||1),scale*(visual.height||1),scale*(visual.scale||1),()=>{
 let skin='#dab992';const hostile=u.enemy;c=hostile?'#b26c5c':c;
 // two legs and boots, torso, face and helmet
 for(let k of[-1,1]){m.box(k*.11,.24,k*phase,.155,.34,.17,iron);m.box(k*.11,.09,k*phase+.05,.18,.15,.27,'#3e4d50')}
 m.cyl(0,.58,0,.22,.30,.39,c,8);m.box(0,.42,0,.4,.08,.31,wood);m.box(0,.45,.17,.095,.09,.055,trim);m.sphere(0,.94,0,.21,.23,.20,skin,9,5);m.sphere(0,1.06,-.015,.226,.16,.218,iron,8,4);m.box(0,1.09,.015,.07,.15,.36,trim);
 for(let k of[-1,1]){m.sphere(k*.28,.73,0,.13,.15,.13,c,7,4);m.box(k*.31,.52,k*-phase,.12,.29,.12,skin)}
 m.box(-.075,.955,.185,.047,.032,.027,'#303e3d');m.box(.075,.955,.185,.047,.032,.027,'#303e3d');
 switch(u.type){
 case 'guard':case 'hero':case 'scout':m.box(-.34,.55,.16,.34,.47,.075,c);m.box(-.34,.55,.21,.05,.39,.025,trim);m.beam([.34,.37,.16],[.36,1.03,.35],.045,'#d0dfdc');m.box(.35,.46,.15,.24,.06,.07,trim);break;
 case 'ranger':m.beam([.35,.29,.12],[.39,.8,.23],.028,wood);m.beam([.39,.8,.23],[.35,.96,.12],.028,wood);m.beam([.35,.29,.12],[.35,.96,.12],.013,'#ece3c7');m.cyl(0,.88,-.22,.09,.09,.55,wood,6);break;
 case 'giant':m.sphere(.31,.44,.14,.22,.23,.20,stone,8,5);m.sphere(-.31,.44,.14,.22,.23,.20,stone,8,5);break;
 case 'breaker':m.sphere(.32,.48,.2,.205,.19,.19,'#4b5255',8,5);m.beam([.32,.67,.2],[.37,.76,.2],.027,trim);break;
 case 'mage':case 'healer':m.beam([.3,.12,.2],[.3,1.24,.2],.035,wood);m.sphere(.3,1.31,.2,.11,.15,.11,u.type==='mage'?'#d39df7':'#f8db8b',7,5);break;
 case 'wing':for(let k of[-1,1]){let w=.57+Math.sin(t*8)*.1;m.tri([0,.69,-.15],[k*w,.84,-.3],[k*.24,.48,.26],'#c3dbe0');m.tri([k*w,.84,-.3],[k*.66,.62,.24],[k*.24,.48,.26],c)}break;
 }
 if(visual.decor==='flag')m.box(0,.65,-.22,.42,.56,.065,c);if(visual.decor==='gold')m.cyl(0,1.18,0,.21,.21,.065,trim,9);if(visual.decor==='gem')m.sphere(0,.69,.24,.11,.13,.07,'#8ce3dc',7,4);
 if(u.type==='hero')flag(m,-.37,1.03,-.12,trim);
 })})
}
function ruin(m,b){const d=KD.buildings[b.type];m.group(b.x+d.foot/2,0,b.z+d.foot/2,0,1,1,1,()=>{m.box(0,.05,0,d.foot*.84,.1,d.foot*.83,'#798177');for(let i=0;i<5;i++)m.group(Math.sin(i*2.4)*d.foot*.3,.16,Math.cos(i*2.4)*d.foot*.3,i,1,1,1,()=>m.box(0,0,0,.26,.23,.37,stone));})}
window.Art={terrain,building,unit,tree,rock,ruin,shadow,seeded};
})();
