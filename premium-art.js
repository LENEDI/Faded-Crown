'use strict';
// Original Faded Crown sculptural asset library. All geometry generated offline or
// at runtime from the same reusable mesh descriptions, with material vertex colors.
(()=>{
const {Mesh,tint,V}=K3,old=Art;
const P={stone:'#c9bc9d',light:'#e1d3b2',ash:'#958c76',joint:'#716f63',trim:'#b98d46',gold:'#e0b66a',iron:'#455b60',dark:'#253d42',silver:'#b7c5c1',wood:'#72513b',woodlight:'#a27a51',jade:'#38695e',jade2:'#498a78',moss:'#759068',gem:'#65d7d5'};
const cache=new Map(),ucache=new Map(),env=new Map();
function rng(i){return old.seeded(i)}
function local(m,fn){fn(m);return m}
function stoneBlock(m,x,y,z,w,h,d,c=P.stone,b=.035){m.bevel(x,y,z,w,h,d,b,c)}
function mould(m,y,w,d,h=.1,col=P.light){m.bevel(0,y,0,w,h,d,.025,col)}
function peg(m,x,y,z,r=.026,col=P.gold){m.sphere(x,y,z,r,r,r,col,6,4)}
function medallion(m,x,y,z,r=.18,c=P.gold){
 // sculpted crown: boss, perimeter, three raised points
 m.group(x,y,z,0,1,1,1,()=>{m.sphere(0,0,0,r,r,.035,P.dark,10,5);for(let j=0;j<12;j++){let a=j*Math.PI/6;peg(m,Math.cos(a)*r*.92,Math.sin(a)*r*.92,.021,.018,c)}
 m.box(0,-r*.32,.038,r*1.18,r*.21,.018,c);for(let j=-1;j<=1;j++){let a=[j*r*.45,-r*.14,.047],b=[j*r*.45-r*.19,-r*.14,.047],q=[j*r*.45,r*(j===0?.64:.39),.047];m.tri(b,a,q,c);m.tri(a,[j*r*.45+r*.20,-r*.14,.047],q,c)}});
}
function banners(m,x,y,z,w=.26,h=.55,col=P.jade){
 m.beam([x-w*.64,y,z],[x+w*.64,y,z],.028,P.gold);for(let j=0;j<=5;j++){let yy=y-h*j/5,t=.045*Math.sin(j*1.2),w1=w*(j===5?.66:1),ww=w*(j===4?1:j===5?.66:1);if(j<5){let yy2=y-h*(j+1)/5,z2=.045*Math.sin((j+1)*1.2),wn=w*(j===4?.65:1);m.quad([x-w1/2,yy,z+t],[x+w1/2,yy,z+t],[x+wn/2,yy2,z+z2],[x-wn/2,yy2,z+z2],j%2?tint(col,1.05):col)}}m.box(x,y-h*.44,z+.052,.065,.10,.018,P.gold);peg(m,x-w*.65,y,z,.034);peg(m,x+w*.65,y,z,.034);
}
function brickFace(m,w,h,y,z,c=P.stone,seed=1){
 let r=rng(seed),rows=Math.ceil(h/.21),hh=h/rows;
 for(let j=0;j<rows;j++){let count=Math.max(2,Math.round(w/.40)),step=w/count;for(let k=-1;k<=count;k++){let l=Math.max(-w/2,-w/2+k*step+(j%2)*step/2),right=Math.min(w/2,-w/2+(k+1)*step+(j%2)*step/2);if(right-l<.075)continue;
 let cc=tint(c,.91+r()*.17);m.bevel((l+right)/2,y+j*hh+hh/2,z,right-l-.016,hh-.014,.056,.014,cc);
 }}
}
function facade(m,w,h,y,z,c=P.stone,seed=1){brickFace(m,w,h,y,z,c,seed)}
function arch(m,x,y,z,w,h,trim=P.light,inside=P.dark,door=false){
 // deep opening plus curved voussoirs and recessed shutters or stone door.
 m.group(x,y,z,0,1,1,1,()=>{
 let rr=w/2,base=h-rr; m.box(0,base/2,.03,w,base,.046,inside);
 for(let i=0;i<10;i++){let a=i*Math.PI/10,b=(i+1)*Math.PI/10;m.tri([0,base,.049],[rr*Math.cos(a),base+rr*Math.sin(a),.049],[rr*Math.cos(b),base+rr*Math.sin(b),.049],inside)}
 for(let k of[-1,1]){stoneBlock(m,k*(rr+.06),base/2,.08,.12,base,.13,trim,.017)}
 let seg=8;for(let j=0;j<seg;j++){let a=j*Math.PI/seg+.015,b=(j+1)*Math.PI/seg-.015,R=rr+.13,p=(ang,rad,z)=>[rad*Math.cos(ang),base+rad*Math.sin(ang),z];m.quad(p(a,rr,.145),p(a,R,.145),p(b,R,.145),p(b,rr,.145),tint(trim,.97+j%2*.08));m.quad(p(a,R,.035),p(a,R,.145),p(b,R,.145),p(b,R,.035),P.ash)}
 m.bevel(0,.015,.12,w+.24,.09,.22,.025,P.ash);
 if(door){for(let k=0;k<5;k++){let xx=(k-2)*w/5;m.box(xx,base*.48,.063,w/5-.015,base*.92,.028,tint(P.wood,.86+k*.045));}for(let yy of[base*.22,base*.75]){m.bevel(0,yy,.089,w-.04,.055,.035,.012,P.iron);for(let k of[-1,1])peg(m,k*w*.36,yy,.113,.018)}peg(m,.16,base*.50,.13,.043,P.gold)}
 else{m.box(0,base*.5,.072,.036,base,.023,P.gold);m.box(0,base*.5,.073,w,.028,.024,P.gold);m.box(0,base*.5,.044,w*.77,base*.7,.009,'#5f9393')}
 });
}
function timber(m,x,y,z,w,h,d){m.bevel(x,y,z,w,h,d,.025,P.wood);m.box(x,y,z+d/2+.008,w*.15,h*.85,.015,P.woodlight)}
function shingled(m,x,y,z,w,h,d,c=P.jade,steps=5){
 // broad moulded eaves, staggered individual glazed shingles, ridge crest
 m.group(x,y,z,0,1,1,1,()=>{
 m.roof(0,0,0,w,h,d,c);m.bevel(0,.018,0,w+.12,.10,d+.12,.04,P.dark);m.bevel(0,.08,0,w+.07,.07,d+.10,.025,P.gold);
 for(let side of[-1,1])for(let j=0;j<steps;j++){
 let y1=h*j/steps+.05,y2=h*(j+1)/steps+.045,xx1=side*w*.5*(1-j/steps),xx2=side*w*.5*(1-(j+1)/steps);
 let tile=d/Math.max(5,Math.round(d/.22)),num=Math.round(d/tile);for(let k=-1;k<=num;k++){
 let z0=Math.max(-d*.5,-d*.5+k*tile+(j%2)*tile*.5),z1=Math.min(d*.5,-d*.5+(k+1)*tile+(j%2)*tile*.5-.022);if(z1-z0<.035)continue;let cl=tint(c,.85+((j*7+k*13+17)%7)*.053);
 m.quad([xx1,y1,z0],[xx1,y1,z1],[xx2,y2,z1],[xx2,y2,z0],cl);m.beam([xx1,y1+.01,z0],[xx1,y1+.01,z1],.016,tint(c,.69));
 }}
 m.beam([0,h+.06,-d*.54],[0,h+.06,d*.54],.055,P.gold);for(let k of[-1,1]){m.sphere(0,h+.095,k*d*.54,.10,.08,.10,P.gold,8,4);m.cyl(0,h+.2,k*d*.52,.063,0,.18,P.gold,7)}
 });
}
function coneRoof(m,x,y,z,r,h,c=P.jade,n=12){
 m.group(x,y,z,0,1,1,1,()=>{m.cyl(0,.035,0,r,r,.14,P.dark,n);m.cyl(0,.115,0,r*1.05,r*.98,.055,P.gold,n);
 let layers=6;for(let j=0;j<layers;j++){let r1=r*(1-j/layers),r2=r*(1-(j+1)/layers);m.cyl(0,.15+h*(j+.5)/layers,0,r1,r2,h/layers+.025,tint(c,.87+j*.045),n);if(j<layers-1)m.cyl(0,.15+h*j/layers,0,r1*1.03,r1*1.02,.035,tint(c,.67),n);}
 m.cyl(0,h+.18,0,.10,.045,.12,P.gold,8);m.sphere(0,h+.27,0,.07,.072,.07,P.gold,8,5);m.cyl(0,h+.405,0,.054,0,.19,P.gold,8)
 })
}
function royalTower(m,x,z,rad,h,c,lv=1){
 m.group(x,0,z,0,1,1,1,()=>{
 m.cyl(0,.19,0,rad*1.2,rad*1.2,.25,P.ash,12);m.cyl(0,.4,0,rad*1.1,rad*.91,.20,P.light,12);
 let y=.52;let rows=Math.ceil((h-y)/.22);for(let j=0;j<rows;j++){let hh=(h-y)/rows;for(let k=0;k<12;k++){let ang=k*Math.PI/6+(j%2)*Math.PI/12,a=ang-.24,b=ang+.24,r=rad*.94;let p=(t,Y,s)=>[Math.cos(t)*s,Y,Math.sin(t)*s];m.quad(p(a,y+j*hh,r),p(b,y+j*hh,r),p(b,y+(j+1)*hh-.012,r),p(a,y+(j+1)*hh-.012,r),tint(P.stone,.91+((k+j*3)%7)*.022))}}
 m.cyl(0,h-.06,0,rad,rad,.20,P.ash,12);m.cyl(0,h+.08,0,rad*1.10,rad*1.06,.10,P.light,12);m.cyl(0,h+.19,0,rad*1.17,rad*1.14,.12,P.gold,12);
 for(let a=0;a<4;a++){m.group(0,0,0,a*Math.PI/2,1,1,1,()=>{arch(m,0,h*.45,rad*.94,.21,.37,P.light,P.dark);})}
 if(lv>=3){for(let j=0;j<8;j++){let a=j*Math.PI/4;m.group(Math.sin(a)*rad*.85,h+.28,Math.cos(a)*rad*.85,a,1,1,1,()=>m.bevel(0,0,0,.18,.24,.16,.024,P.light))}}
 coneRoof(m,0,h+.24,0,rad*1.16,.64+lv*.07,c);
 });
}
function crystal(m,x,y,z,r=.42,h=1.05,c=P.gem){
 m.group(x,y,z,.27,1,1,1,()=>{let p=(a,yy,rr)=>[Math.cos(a)*rr,yy,Math.sin(a)*rr];for(let j=0;j<6;j++){let a=j*Math.PI/3,b=(j+1)*Math.PI/3,cl=tint(c,.76+j*.072);m.tri([0,h*.59,0],p(a,h*.13,r),p(b,h*.13,r),tint(cl,1.1));m.quad(p(a,h*.13,r),p(a,-h*.22,r*.7),p(b,-h*.22,r*.7),p(b,h*.13,r),cl);m.tri([0,-h*.46,0],p(b,-h*.22,r*.7),p(a,-h*.22,r*.7),tint(cl,.78));}
 m.beam([0,h*.57,0],[r*.84,h*.14,r*.46],.015,'#a8eee7');
 });
}
function barrel(m,x,z,s=1,c=P.wood){m.group(x,0,z,0,s,s,s,()=>{m.loft(0,0,[[.01,.13],[.07,.17],[.22,.19],[.38,.16],[.43,.13]],c,10);for(let y of[.08,.34])m.cyl(0,y,0,.177,.177,.035,P.iron,10);m.cyl(0,.435,0,.14,.14,.018,P.woodlight,10);})}
function crate(m,x,z,s=.32){stoneBlock(m,x,s*.5,z,s,s,s,P.wood,.025);for(let y of[.04,s-.04])m.box(x,y,z+s*.51,s+.015,.035,.022,P.woodlight);m.group(x,s*.5,z+s*.52,0,1,1,1,()=>{m.beam([-s*.45,-s*.43,0],[s*.43,s*.43,0],.022,P.woodlight)})}
function tileBase(m,ft){
 m.bevel(0,.045,0,ft*.96,.09,ft*.96,.045,'#768475');m.bevel(0,.12,0,ft*.91,.10,ft*.91,.028,P.ash);
 let n=Math.round(ft*4);for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i===0||j===0||i===n-1||j===n-1) m.bevel((i-(n-1)/2)*ft*.86/n,.18,(j-(n-1)/2)*ft*.86/n,ft*.86/n-.016,.054,ft*.86/n-.016,.012,tint(P.light,.87+((i*13+j*7)%5)*.046));
}
function detailedBuilding(m,k,lv,col,enemy){
 if(k==="hall"&&window.Forge){Forge.hall(m,lv,col,enemy);return}
 const ft=KD.buildings[k].foot;if(k!=='wall'&&CORE.includes(k))tileBase(m,ft);
 if(window.Forge&&['crystal','mine','wall','tower','camp'].includes(k))Forge.kit(m,k,col,enemy);
 switch(k){
 case 'hall':{
 let h=1.25+lv*.20,tw=1.85,dep=1.44;
 stoneBlock(m,0,.28,0,2.38,.22,1.95,P.ash);stoneBlock(m,0,.48,0,2.20,.21,1.70,P.light);stoneBlock(m,0,.60+h/2,0,tw,h,dep,P.stone);
 for(let a=0;a<4;a++){m.group(0,0,0,a*Math.PI/2,1,1,1,()=>{let front=a%2===0,w=front?tw:dep,z=(front?dep:tw)/2+.029;facade(m,w,h,.60,z,P.stone,lv+a*9);if(a===0){arch(m,0,.60,z,.55,.86+lv*.07,P.light,P.dark,true);for(let s of[-1,1]){arch(m,s*.64,1.00,z,.22,.42);banners(m,s*.72,.96+h,z+.11,.29,.51,enemy?'#9f4e4c':col)}}else {for(let s of[-1,1])arch(m,s*w*.23,.90+h*.23,z,.20,.42);}})
 }
 mould(m,.61+h+.03,2.03,1.63,.12,P.ash);mould(m,.61+h+.14,2.20,1.80,.105,P.light);mould(m,.61+h+.23,2.24,1.85,.06,P.gold);
 shingled(m,0,.61+h+.27,0,2.32,.69+lv*.09,1.99,col,6);
 // Ornamental central dormer and royal standard over the gate.
 stoneBlock(m,0,.61+h+.38,.72,.56,.52,.42,P.light);arch(m,0,.61+h+.14,.95,.29,.28,P.gold,P.dark);shingled(m,0,.61+h+.66,.73,.67,.27,.49,col,4);
 medallion(m,0,.61+h-.07,.80,.20);
 for(let s of[-1,1]){royalTower(m,s*1.05,-.52,.33+(lv-1)*.02,1.94+lv*.23,col,lv);stoneBlock(m,s*1.03,.42,.61,.24,.60,.30,P.light)}
 for(let i=0;i<4;i++)stoneBlock(m,0,.16+i*.09,1.10-i*.14,.91-i*.045,.09,.39,P.light,.025);
 let fy=.61+h+1.19+lv*.09;m.beam([0,fy-.50,0],[0,fy+.35,0],.025,P.gold);m.quad([0,fy+.30,0],[.58,fy+.24,.07],[.58,fy-.08,.09],[0,fy-.12,0],enemy?'#a54847':col);m.beam([0,fy+.30,0],[.58,fy+.24,.07],.018,P.gold);peg(m,0,fy+.35,0,.045);
 if(lv>=2){for(let s of[-1,1]){stoneBlock(m,s*.85,.38,1.04,.45,.45,.40,P.light);m.cyl(s*.85,.67,1.04,.11,.13,.18,P.gold,8);crystal(m,s*.85,.84,1.04,.105,.28,P.gem)}}
 if(lv>=3){for(let s of[-1,1]){stoneBlock(m,s*1.10,1.48,.38,.48,1.9,.48,P.stone);coneRoof(m,s*1.10,2.44,.38,.30,.60,col)}}
 if(lv>=3){
 for(let k of[-1,1]){royalTower(m,k*.61,-1.04,.25,2.16+lv*.31,col,lv);banners(m,k*1.09,2.18,.645,.32,.75,enemy?'#9b3030':col)}
 m.loft(0,-.67,[[2.02,.52],[3.39,.47],[3.44,.54],[3.55,.54]],P.light,8);coneRoof(m,0,3.56,-.67,.59,.82,col);
 }
 if(lv===4){m.cyl(0,.61+h+1.0,0,.25,.23,.62,P.light,12);coneRoof(m,0,.61+h+1.33,0,.30,.68,col);medallion(m,0,.61+h+1.3,.26,.12)}
 break;}
 case 'mine':{
 stoneBlock(m,0,.32,-.29,1.57,.26,1.25,P.ash);stoneBlock(m,0,.80,-.29,1.58,.83+lv*.065,1.21,P.stone);facade(m,1.54,.77,.43,.34,P.ash,3);
 arch(m,0,.28,.40,.64,.85,P.light,'#272f2e',false);
 for(let k of[-1,1]){timber(m,k*.73,.72,.36,.145,1.03,.15);timber(m,k*.56,.64,-.83,.12,.80,.12);m.beam([k*.72,.43,.5],[k*.45,.92,.5],.047,P.woodlight)}
 shingled(m,0,1.25,-.28,1.80,.50,1.42,col,5);
 for(let s of[-1,1]){m.beam([s*.17,.23,.42],[s*.17,.23,.94],.035,P.iron);m.box(s*.17,.18,.66,.11,.035,.66,P.wood)}for(let i=0;i<5;i++)m.box(0,.19,.42+i*.12,.48,.037,.06,P.woodlight);
 m.group(.43,0,.55,.4,1,1,1,()=>{m.bevel(0,.40,0,.52,.30,.4,.06,P.wood);m.bevel(0,.55,0,.55,.07,.44,.025,P.iron);for(let a of[-1,1])for(let b of[-1,1])m.group(a*.27,.24,b*.13,Math.PI*.5,1,1,1,()=>{m.sphere(0,0,0,.11,.11,.043,P.iron,9,5);peg(m,0,0,.05,.047,P.gold)});for(let j=0;j<6;j++)m.sphere(Math.cos(j*2.4)*.16,.58+(j%2)*.06,Math.sin(j*2.4)*.10,.10,.075,.085,'#d8a956',7,4)});
 barrel(m,-.68,.60,.91);if(lv>=2){crate(m,-.67,-.70,.35);for(let i=0;i<3;i++)m.sphere(-.6-i*.06,.27+i*.04,.65,.085,.07,.085,'#ebc16c',7,4)}
 if(lv>=3){stoneBlock(m,.59,.80,-.65,.29,1.02,.29,P.ash);m.cyl(.59,1.35,-.65,.18,.18,.13,P.iron,9);for(let i=0;i<3;i++)m.box(.59,1.2-i*.18,-.65,.33,.04,.33,P.light)}
 break;}
 case 'crystal':{
 m.cyl(0,.31,0,.81,.76,.22,P.ash,12);m.cyl(0,.48,0,.79,.72,.14,P.light,12);m.cyl(0,.62,0,.60,.55,.18,P.dark,12);m.cyl(0,.78,0,.66,.59,.12,P.gold,12);m.cyl(0,.92,0,.55,.44,.19,P.jade,12);m.ring(0,1.025,0,.57,.07,P.gem,32);
 for(let j=0;j<4;j++){let a=j*Math.PI/2;m.group(Math.sin(a)*.65,0,Math.cos(a)*.65,a,1,1,1,()=>{stoneBlock(m,0,.57,0,.23,.66,.24,P.stone);m.bevel(0,.95,0,.31,.12,.33,.04,P.gold);m.beam([0,1.01,0],[0,1.45,-.25],.066,P.iron);crystal(m,0,1.49,-.25,.10,.31,P.gem)})}
 crystal(m,0,1.62+lv*.13,0,.44+.015*lv,1.16+lv*.13,col);
 if(lv>=2){for(let j=0;j<8;j++){let a=j*Math.PI/4;m.sphere(Math.sin(a)*.68,1.14+lv*.06,Math.cos(a)*.68,.07,.09,.07,P.gem,7,4)}}
 if(lv>=3){for(let k of[-1,1])m.beam([k*.58,.8,0],[k*.57,2.06,0],.04,P.gold);m.ring(0,1.85,0,.80,.035,P.gold,32)}
 break;}
 case 'camp':{
 if(window.Forge){
  if(lv>=2)for(let j=0;j<lv-1;j++)barrel(m,-.84+.24*j,-.77,.72);
  if(lv>=3)for(let j of [-1,1]){m.beam([.81*j,.22,.78],[.81*j,1.72,.78],.026,P.gold);banners(m,.81*j,1.62,.78,.24,.54,col)}
  if(lv===4)crystal(m,0,1.526,0,.143,.404,P.gem);
  break;
 }
 for(let s of[-1,1]){
 m.group(s*.47,0,-.09,0,1,1,1,()=>{
 stoneBlock(m,0,.26,0,.79,.14,1.39,P.ash);timber(m,-.31,.50,.54,.08,.49,.08);timber(m,.31,.50,.54,.08,.49,.08);m.box(0,.45,0,.71,.36,1.23,P.wood);
 // Canvas pavilion, relief seam piping and awning
 let c=s===1?tint(col,1.09):col;let a=[-.43,.59,-.69],b=[.43,.59,-.69],d=[-.43,.59,.69],f=[.43,.59,.69],u=[0,1.43,-.69],v=[0,1.43,.69];m.quad(a,u,v,d,c);m.quad(b,f,v,u,tint(c,.93));m.tri(a,b,u,P.light);m.tri(d,v,f,P.light);
 for(let j=0;j<5;j++){let z=-.65+j*.32;m.beam([-.43,.60,z],[0,1.43,z],.018,P.light);m.beam([.43,.60,z],[0,1.43,z],.018,P.light)}m.beam([0,1.44,-.77],[0,1.44,.75],.032,P.gold);m.box(0,.48,.68,.32,.51,.04,P.dark);m.beam([-.19,.36,.74],[-.19,.85,.74],.032,P.woodlight);m.beam([.19,.36,.74],[.19,.85,.74],.032,P.woodlight);
 })}
 for(let s of[-1,1]){m.beam([s*.82,.13,.78],[s*.82,1.55,.78],.041,P.gold);banners(m,s*.82,1.46,.80,.24,.53,enemy?'#a54e48':col)}
 // Shield rack, training targets and supplies
 m.beam([-.37,.38,.9],[.37,.38,.9],.032,P.wood);for(let k of[-1,0,1]){m.beam([k*.25,.21,.91],[k*.25,.78,.91],.021,P.woodlight);m.sphere(k*.25,.57,.93,.11,.125,.045,P.iron,8,5);peg(m,k*.25,.57,.98,.035)}
 if(lv>=2){barrel(m,-.85,-.77,.66);crate(m,.82,-.81,.27)}if(lv>=3){m.cyl(0,.42,-.78,.16,.16,.35,P.ash,8);crystal(m,0,.80,-.78,.11,.37,P.gem)}
 break;}
 case 'tower':{
 m.cyl(0,.28,0,.46,.44,.16,P.ash,12);m.cyl(0,.42,0,.43,.40,.15,P.light,12);let h=1.45+lv*.14;let rows=7;
 for(let j=0;j<rows;j++){let yy=.5+(j+.5)*h/rows;m.cyl(0,yy,0,.36-j*.003,.36-j*.003,h/rows-.013,tint(P.stone,.92+(j%3)*.052),10)}
 arch(m,0,.50,.36,.20,.48,P.light,P.dark,true);for(let a=0;a<4;a++)m.group(0,0,0,a*Math.PI/2,1,1,1,()=>{m.bevel(0,h+.29,.29,.11,.53,.09,.018,P.gold);m.box(0,h*.7,.365,.105,.19,.035,P.dark)});
 m.cyl(0,h+.53,0,.45,.50,.20,P.ash,12);m.cyl(0,h+.71,0,.51,.51,.13,P.light,12);m.cyl(0,h+.81,0,.48,.48,.07,P.gold,12);for(let j=0;j<6;j++){let a=j*Math.PI/3;m.group(Math.cos(a)*.42,h+.92,Math.sin(a)*.42,a,1,1,1,()=>m.bevel(0,0,0,.16,.22,.16,.023,P.stone))}
 m.cyl(0,h+.93,0,.14,.14,.27,P.iron,10);m.group(0,h+1.14,0,.23,1,1,1,()=>{m.bevel(0,.01,0,.17,.15,.59,.027,P.wood);m.beam([-.39,.07,.05],[0,.1,.25],.037,P.gold);m.beam([0,.1,.25],[.39,.07,.05],.037,P.gold);m.beam([-.39,.07,.05],[0,.07,-.32],.013,P.light);m.beam([.39,.07,.05],[0,.07,-.32],.013,P.light);m.beam([0,.095,-.27],[0,.095,.43],.028,P.iron);m.cyl(0,.04,0,.14,.14,.09,col,9);});
 if(lv>=2){crystal(m,0,h+1.15,-.28,.075,.21,P.gem)}if(lv>=3){for(let k of[-1,1])m.beam([k*.35,h+.58,0],[k*.34,1.0,0],.032,P.gold)}
 break;}
 case 'wall':{
 stoneBlock(m,0,.12,0,.99,.23,.81,P.ash,.045);let h=.70+lv*.12;stoneBlock(m,0,.23+h/2,0,.96,h,.63,col,.034);
 for(let s of[-1,1])m.group(0,0,0,s===1?0:Math.PI,1,1,1,()=>{brickFace(m,.94,h,.23,.333,tint(col,1.04),lv+1);});
 stoneBlock(m,0,h+.28,0,1.02,.14,.76,P.light,.031);for(let n of[-.34,0,.34]){stoneBlock(m,n,h+.42,0,.21,.19,.72,P.light,.024);stoneBlock(m,n,h+.52,0,.24,.063,.77,P.ash,.015)}
 if(lv>=3){m.bevel(0,h*.57,.38,.12,.38,.09,.02,P.gold);medallion(m,0,h*.62,.434,.10)}
 break;}
 default:old.building(m,{type:k,x:-ft/2,z:-ft/2,level:lv,rot:0},{color:col},enemy);break;
 }
}
const CORE=['hall','mine','crystal','camp','tower','wall'];
function variant(m,k,v,ft){
 if(v.decor==='flag'){m.beam([ft*.32,.2,ft*.35],[ft*.32,1.55,ft*.35],.027,P.gold);banners(m,ft*.32,1.55,ft*.35,.32,.5,v.color||P.jade)}
 if(v.decor==='gem')crystal(m,ft*.30,.65,ft*.30,.12,.40,P.gem);
 if(v.decor==='gold')medallion(m,0,.58,ft*.43,.14,P.gold)
}
function building(m,b,visual={},enemy=false,ghost=false){
 const d=KD.buildings[b.type],ft=d.foot,lv=b.level||1,col=visual.color||d.color;
 let key=[b.type,lv,col,enemy,visual.decor||'',visual.roof||'',visual.meshLift||0,visual.meshWiden||0,visual.meshTwist||0,JSON.stringify(visual.vertexDeltas||{}),JSON.stringify(visual.faces||{}),JSON.stringify(visual.palette||{})].join('|'),geom=cache.get(key);
 if(!geom){geom=new Mesh();detailedBuilding(geom,b.type,lv,visual.roof==='slate'?'#566a7d':visual.roof==='copper'?'#a47852':col,enemy);variant(geom,b.type,visual,ft);finishMesh(geom,visual);if(cache.size>(visual.faces||visual.palette?22:80))cache.clear();cache.set(key,geom)}
 let x=b.x+ft/2,z=b.z+ft/2;m.instance(geom,x,0,z,(b.rot||0)*Math.PI/2,visual.scale||1,visual.height||1,visual.scale||1);
 if(enemy&&b.type!=='wall')m.ring(x,.025,z,ft*.48,.046,'#bd6259',24);
 if(ghost)m.ring(x,.036,z,ft*.56,.06,'#b5f0ab',28)
}
// Local surface overrides are keyed by unmodified positions. A different level
// can reuse a surface only if all three original vertices actually match.
function surfaceKey(d,i){return [0,9,18].map(o=>pointKey(d[i+o],d[i+o+1],d[i+o+2])).join(';')}
function finishMesh(g,v){
 const d=g.data,limit=d.length;
 g.baseFaces=limit/27;
 const relief=v.faces&&Object.keys(v.faces).length,paint=v.palette&&Object.keys(v.palette).length;
 if(relief||paint||v.vertexDeltas||v.meshTwist||v.meshWiden||v.meshLift){
  g.labels=[];g.swatches=[];
  for(let i=0;i<limit;i+=27){g.labels.push(surfaceKey(d,i));g.swatches.push(swatch(d,i))}
 }
 if(v.vertexDeltas||v.meshTwist||v.meshWiden||v.meshLift)deform(g,v);
 if(!relief&&!paint)return;
 for(let i=0;i<limit;i+=27){
  let f=v.faces?.[g.labels[i/27]],color=f?.color||v.palette?.[g.swatches[i/27]];
  if(!color)continue;
  let shift=V.mul(d.slice(i+3,i+6),f?.depth||0),orig=[0,9,18].map(j=>d.slice(i+j,i+j+3)),top=orig.map(a=>V.add(a,shift)),rgb=K3.rgb(color);
  for(let k=0;k<3;k++){
   for(let j=0;j<3;j++){d[i+9*k+j]=top[k][j];d[i+9*k+6+j]=rgb[j]}
   if(f?.depth){let next=(k+1)%3;g.quad(orig[k],orig[next],top[next],top[k],tint(color,.78))}
  }
 }
}
function swatch(d,i){return '#'+d.slice(i+6,i+9).map(a=>Math.max(0,Math.min(255,Math.round(a*255))).toString(16).padStart(2,'0')).join('')}
function pointKey(x,y,z){return [x,y,z].map(n=>Math.round(n*10000)).join(',')}
function editPoint(x,y,z,v){
 let f=Math.max(0,Math.min(1,y/2.8)),a=(v.meshTwist||0)*f,c=Math.cos(a),s=Math.sin(a),off=v.vertexDeltas?.[pointKey(x,y,z)]||[0,0,0];
 return [(x*c+z*s)*(1+(v.meshWiden||0)*f)+off[0],y+(v.meshLift||0)*f*f+off[1],(-x*s+z*c)*(1+(v.meshWiden||0)*f)+off[2]]
}
function deform(geom,v){
 let d=geom.data;for(let j=0;j<d.length;j+=9){let x=d[j],y=d[j+1],z=d[j+2],p=editPoint(x,y,z,v);d[j]=p[0];d[j+1]=p[1];d[j+2]=p[2];}
 // recalculate face normals when the user changes welded positions.
 for(let j=0;j<d.length;j+=27){let a=d.slice(j,j+3),b=d.slice(j+9,j+12),c=d.slice(j+18,j+21),n=V.norm(V.cross(V.sub(b,a),V.sub(c,a)));for(let k of[3,12,21]){d[j+k]=n[0];d[j+k+1]=n[1];d[j+k+2]=n[2]}}
}
let editCache=new Map();
function editablePoints(tab,k,v={}){
 if(tab==='troop'&&['ram','pet'].includes(k))return [];
 let ck=[tab,k,v.color,v.roof,v.armor,v.headgear,v.decor].join('|'),base=editCache.get(ck);if(!base){let g;
 if(tab==='building'){g=new Mesh();let d=KD.buildings[k];detailedBuilding(g,k,1,v.color||d.color,false);variant(g,k,v,d.foot)}
 else {let d=KD.troops[k]||KD.hero;g=bodyParts(k==='sentinel'?'hero':k,v.color||d.color,{...v,meshLift:0,meshWiden:0,meshTwist:0,vertexDeltas:null,faces:null,palette:null},false).torso}
 let map=new Map();for(let i=0;i<g.data.length;i+=9){let p=g.data.slice(i,i+3),key=pointKey(...p);if(p[1]>.25)map.set(key,p)}base=[...map.entries()];if(editCache.size>20)editCache.clear();editCache.set(ck,base)}
 let ss=(v.scale||1)*(tab==='troop'?(k==='giant'?1.3:k==='scout'?.91:k==='hero'?1.14:1):1),ys=(tab==='building'?1:ss)*(v.height||1);
 return base.map(([key,p])=>{let r=editPoint(...p,v);return{key,position:[10+r[0]*ss,.02+r[1]*ys,10+r[2]*ss]}});
}

function plate(m,x,y,z,w,h,d,col=P.iron){m.bevel(x,y,z,w,h,d,Math.min(w,h,d)*.19,col)}
function weapon(m,type,c,skin){
 if(type==='guard'||type==='hero'||type==='scout'){
  // Forged broad sword with a beveled pointed double edge.
  m.beam([0,-.05,.06],[0,-.05,.20],.036,P.wood);m.bevel(0,-.05,.22,.16,.045,.055,.013,P.gold);m.sphere(0,-.05,.045,.047,.042,.04,P.gold,7,4);
  let a=[-.047,-.05,.25],b=[.047,-.05,.25],d=[-.051,-.05,.68],e=[.051,-.05,.68],f=[0,-.05,.84],ridge=[0,-.005,.69],rr=[0,-.005,.25];
  m.quad(a,rr,ridge,d,P.silver);m.quad(rr,b,e,ridge,'#829d9d');m.tri(d,ridge,f,P.silver);m.tri(ridge,e,f,'#93b2b0');m.tri(a,b,e,P.iron);m.tri(a,e,d,P.iron);m.tri(d,e,f,P.iron);
 }else if(type==='ranger'){
  let arr=[];for(let j=0;j<=8;j++){let a=-Math.PI*.46+j*Math.PI*.92/8;arr.push([.035,Math.sin(a)*.36-.08,.27+Math.cos(a)*.23])}for(let j=0;j<8;j++)m.beam(arr[j],arr[j+1],.027,j%2?P.woodlight:P.wood);m.beam(arr[0],arr.at(-1),.008,P.light);m.beam([0,-.13,.13],[0,-.13,.74],.013,P.silver);m.cyl(0,-.13,.45,.023,.023,.05,P.gold,6);
 }else if(type==='breaker'){
  m.sphere(0,-.20,.20,.16,.16,.17,'#48545a',10,6);m.cyl(0,-.035,.20,.055,.045,.095,P.gold,8);m.beam([0,-.015,.20],[.09,.065,.21],.016,P.woodlight);m.sphere(.09,.07,.21,.031,.033,.031,'#f8c574',6,4);
  for(let j=0;j<6;j++){let a=j*Math.PI/3;peg(m,Math.cos(a)*.158,-.20,Math.sin(a)*.158+.20,.024,P.gold)}
 }else if(type==='mage'||type==='healer'){
  m.beam([0,-.68,.11],[0,.62,.11],.028,P.woodlight);m.beam([0,.10,.11],[0,.30,.11],.048,P.gold);m.cyl(0,.62,.11,.081,.065,.09,P.gold,8);crystal(m,0,.79,.11,.115,.36,type==='mage'?'#b98bdc':'#f2d68c');
 }else if(type==='wing'){
  m.beam([0,-.28,.06],[0,.03,.71],.036,P.woodlight);m.beam([0,.03,.71],[0,.065,.89],.053,P.silver);
 }
}
function bodyParts(type,c,v,hostile){
 let part=window.Forge?.unit(type,v,hostile);
 if(part){
  let g=part.torso;
  if(v.decor==='gem')crystal(g,0,1.1,.234,.06,.163,P.gem);
  if(v.decor==='flag'){g.beam([.17,.7,-.21],[.17,1.94,-.21],.013,P.gold);banners(g,.17,1.948,-.21,.22,.39,c)}
  if(v.decor==='gold')for(let side of [-1,1])medallion(g,side*.158,1.06,.198,.069);
  finishMesh(g,v);return part
 }
 let stone=type==='giant',hero=type==='hero',ranger=type==='ranger',breaker=type==='breaker',caster=type==='mage'||type==='healer',wing=type==='wing',scout=type==='scout';
 let main=hostile?'#a9544d':c,skin=stone?'#a5a18d': '#d4a980',leather=type==='ranger'||type==='scout'?'#725f46':P.wood,armor=stone?'#8d8f81':type==='ranger'||type==='scout'?'#5c6a50':caster?'#7e6d83':breaker?'#647878':P.iron;
 if(v.armor==='silver')armor='#a7b5bc';if(v.armor==='dark')armor='#39464d';if(v.armor==='gold')armor='#c4a262';if(v.armor==='leather')armor='#906649';
 let torso=new Mesh(),legs=[],arms=[],s=.0;
 if(stone){
  // Carved stone golem: articulated slabs, asymmetrical cracks and luminous core.
  torso.loft(0,0,[[.53,.23,.17],[.69,.33,.23],[.80,.38,.22],[1.05,.35,.24],[1.16,.22,.18]],['#777c71','#a6a28c','#939885'],9,.19);
  for(let k of[-1,1]){torso.bevel(k*.25,.88,.08,.26,.37,.31,.058,k===1?'#9da18d':'#899083');torso.bevel(k*.24,1.1,-.03,.23,.24,.30,.06,'#b0a68f')}
  torso.loft(0,0,[[1.14,.17,.15],[1.22,.24,.20],[1.45,.24,.18],[1.58,.12,.13]],['#a5a38f','#858e83','#afb3a1'],8,.15);
  torso.bevel(0,1.32,.17,.24,.15,.10,.029,'#687875');torso.box(-.073,1.35,.234,.081,.046,.018,P.gem);torso.box(.073,1.35,.234,.081,.046,.018,P.gem);torso.bevel(0,1.24,.21,.19,.054,.055,.02,'#c5b9a0');
  crystal(torso,0,.90,.25,.13,.33,P.gem);for(let k of[-1,1]){torso.beam([k*.075,.85,.268],[k*.25,.74,.245],.015,P.gem);torso.beam([k*.25,.74,.245],[k*.28,.64,.22],.012,P.gem)}
  for(let k of[-1,1]){let l=new Mesh();l.bevel(0,-.17,0,.27,.33,.30,.066,k<0?'#949780':'#8a9387');l.bevel(0,-.39,.06,.32,.18,.40,.06,'#b1ac94');l.beam([-.09,-.13,.156],[.11,-.23,.156],.016,P.gem);legs.push(l);
    let a=new Mesh();a.bevel(0,-.04,0,.34,.32,.37,.067,'#a9a58f');a.sphere(0,-.22,0,.15,.16,.15,'#6c8277',7,4);a.bevel(0,-.34,.045,.30,.25,.30,.06,'#9da18c');a.bevel(0,-.48,.09,.37,.28,.35,.065,'#a8ab92');a.beam([-.12,-.45,.267],[.12,-.51,.267],.016,P.gem);arms.push(a)}
 }else{
  // Body, layered shirt and armoured cuirass. Deliberately distinct non-cubic profiles.
  torso.loft(0,0,[[.53,.15,.12],[.59,.195,.14],[.68,.205,.148],[.79,.225,.16],[.96,.274,.157],[1.04,.20,.128],[1.10,.11,.10]],main,12,.07);
  if(caster){torso.loft(0,0,[[.14,.24,.18],[.35,.22,.16],[.65,.155,.12],[.73,.18,.13]],main,12);for(let k=0;k<8;k++){let a=k*Math.PI/4;torso.beam([Math.sin(a)*.19,.64,Math.cos(a)*.13],[Math.sin(a)*.24,.17,Math.cos(a)*.18],.012,P.gold)}}
  else{
   torso.loft(0,0,[[.74,.20,.141],[.83,.23,.169],[.98,.263,.168],[1.043,.18,.132]],armor,10,.06);
   for(let j=0;j<3;j++)torso.bevel(0,.78+j*.075,.151+j*.009,.30+j*.028,.09,.065,.026,tint(main,.82+j*.06));
  }
  torso.cyl(0,.612,0,.213,.204,.07,leather,12);torso.bevel(0,.61,.171,.10,.083,.041,.013,P.gold);torso.bevel(0,.61,.195,.055,.044,.025,.008,P.dark);
  for(let k of[-1,1]){torso.bevel(k*.16,.59,-.018,.089,.17,.13,.017,leather);for(let y of[.58,.66])peg(torso,k*.16,y,.045,.017,P.gold)}
  if(!caster){torso.loft(0,0,[[.48,.18,.14],[.55,.19,.14],[.60,.20,.147]],main,12);for(let k of[-1,1]){torso.bevel(k*.12,.53,.122,.11,.16,.055,.02,tint(armor,1.12));torso.bevel(k*.16,.53,-.08,.10,.15,.078,.023,armor)}}
  if(hero||ranger||caster||v.decor==='flag'){
   let cc=hero?'#244f58':ranger?'#49684b':tint(main,.83);torso.quad([-.22,1.02,-.10],[.22,1.02,-.10],[.31,.42,-.27],[-.31,.42,-.27],cc);torso.quad([-.31,.42,-.27],[.31,.42,-.27],[.28,.36,-.29],[-.28,.36,-.29],tint(cc,.82));for(let k of[-1,1])torso.beam([k*.22,1.02,-.11],[k*.31,.42,-.27],.015,P.gold)
  }
  torso.loft(0,0,[[1.04,.108,.097],[1.105,.11,.105],[1.18,.105,.099]],skin,10);
  // sculpted face and hair, defined brows, nose, ear and helmet seams, not a featureless sphere
  torso.loft(0,0,[[1.14,.095,.10],[1.18,.135,.129],[1.25,.165,.142],[1.38,.172,.137],[1.48,.12,.106],[1.51,.06,.06]],skin,14,-.08);
  for(let k of[-1,1]){
   torso.sphere(k*.167,1.29,-.008,.035,.058,.033,skin,7,4);torso.bevel(k*.069,1.336,.131,.080,.034,.024,.009,'#3d4441');torso.box(k*.064,1.335,.147,.033,.022,.009,'#f4e7d2');torso.box(k*.063,1.335,.153,.012,.022,.006,'#233e42');torso.beam([k*.03,1.371,.144],[k*.108,1.378,.133],.012,'#604836');
  }
  torso.bevel(0,1.302,.153,.047,.072,.072,.016,skin);torso.box(0,1.22,.136,.083,.016,.014,'#8e5f53');torso.bevel(0,1.193,.105,.104,.04,.067,.013,tint(skin,.92));
  let helmet=v.headgear||'default';if(helmet==='bare'){torso.sphere(0,1.43,-.03,.171,.105,.139,'#4b4039',10,5)}
  else if(ranger||caster||scout||helmet==='hood'){
   let hood=hero?main:tint(main,.83);torso.loft(0,-.035,[[1.38,.181,.144],[1.48,.159,.143],[1.57,.10,.11],[1.63,.02,.028]],hood,12,.15);torso.quad([-.18,1.40,.02],[-.16,1.22,-.018],[-.11,1.11,-.13],[-.19,1.46,-.07],hood);torso.quad([.18,1.40,.02],[.16,1.22,-.018],[.11,1.11,-.13],[.19,1.46,-.07],hood);torso.beam([-.165,1.39,.076],[0,1.48,.13],.013,P.light);torso.beam([.165,1.39,.076],[0,1.48,.13],.013,P.light)
  }else{
   torso.loft(0,-.013,[[1.38,.185,.16],[1.48,.178,.152],[1.56,.112,.11],[1.61,.036,.043]],armor,14);
   torso.bevel(0,1.39,.130,.32,.065,.058,.012,P.gold);for(let k of[-1,1])torso.bevel(k*.158,1.28,.015,.062,.19,.112,.017,armor);
   torso.beam([0,1.61,-.03],[0,1.41,.166],.025,P.gold);torso.loft(0,-.025,[[1.60,.07,.10],[1.67,.065,.09],[1.70,.025,.03]],hero?'#d5b765':main,8)
  }
  if(hero){
   for(let j=-2;j<=2;j++){torso.bevel(j*.058,1.69+Math.abs(j)*-.013,.087,.047,.15-Math.abs(j)*.025,.045,.014,P.gold)}
   medallion(torso,0,.93,.205,.106,P.gold);crystal(torso,0,1.7,.05,.055,.14,P.gem);
  }else if(!caster)medallion(torso,0,.947,.184,.075,P.gold);
  if(ranger){torso.beam([-.154,.73,-.18],[-.20,1.43,-.22],.088,P.wood);torso.beam([-.154,.79,-.18],[-.19,.91,-.19],.097,P.gold);for(let i=0;i<4;i++){let a=i*Math.PI/2,xx=-.20+Math.cos(a)*.036,zz=-.22+Math.sin(a)*.04;torso.beam([xx,1.3,zz],[xx,1.58+i*.019,zz],.011,P.woodlight);torso.beam([xx,1.52,zz],[xx-.034,1.58+i*.019,zz],.022,P.light)}}
  if(breaker){torso.bevel(0,.83,-.177,.38,.38,.19,.043,P.wood);for(let i of[-1,1]){torso.beam([i*.14,.70,-.23],[i*.14,1.04,-.23],.027,P.gold);torso.sphere(i*.23,.60,-.14,.10,.10,.11,'#696a58',8,5)}}
  if(v.decor==='gem')crystal(torso,0,.90,.22,.075,.18,P.gem);
  if(v.decor==='gold')torso.cyl(0,1.625,0,.146,.15,.06,P.gold,12);
  if(wing){for(let k of[-1,1]){for(let j=0;j<5;j++){let pp=[k*.12,1.02,-.14],a=[k*(.38+j*.065),1.15-j*.10,-.15],b=[k*(.68+j*.04),.94-j*.14,-.24];torso.tri(pp,a,b,tint('#d7e0db',1-j*.04));torso.tri(pp,b,[k*.21,.69-j*.03,-.27],tint(main,1.12))}}}
  for(let k of[-1,1]){
   let l=new Mesh();l.loft(0,0,[[-.26,.076,.078],[-.14,.087,.091],[-.02,.095,.1],[.04,.094,.09]],caster?main:leather,9);l.bevel(0,-.24,.048,.153,.19,.14,.029,armor);l.bevel(0,-.40,.051,.177,.128,.25,.027,P.iron);l.bevel(0,-.36,.12,.173,.055,.14,.015,tint(armor,1.2));l.bevel(0,-.30,.087,.16,.055,.09,.012,P.gold);legs.push(l);
   let a=new Mesh();a.sphere(0,-.02,0,.12,.127,.125,armor,10,5);a.loft(0,0,[[-.23,.066,.066],[-.13,.073,.073],[-.03,.087,.086]],main,9);a.bevel(0,-.23,.013,.143,.187,.143,.03,armor);a.bevel(0,-.16,.045,.14,.05,.10,.015,P.gold);a.sphere(0,-.36,.02,.066,.082,.065,skin,8,5);a.bevel(0,-.31,.02,.132,.08,.124,.02,armor);
   if(k===1)a.group(0,-.31,-.012,0,1,1,1,()=>weapon(a,type,main,skin));
   else if(type==='guard'||hero||v.shield==='round'){
    // layered heraldic shield in front of forearm
    a.sphere(0,-.24,.10,.19,.255,.055,P.dark,12,6);a.sphere(0,-.24,.156,.17,.235,.034,tint(main,1.12),12,6);for(let j=0;j<12;j++){let p=j*Math.PI/6;peg(a,Math.cos(p)*.16,-.24+Math.sin(p)*.225,.176,.018,P.gold)}medallion(a,0,-.24,.193,.107,P.gold)
   }
   arms.push(a);
  }
 }
 // Silhouettes and insignia distinguish a troop even at strategy zoom.
 if(stone){
  for(let i=0;i<17;i++){let a=i*2.4,x=Math.sin(a)*.26,z=Math.cos(a)*.15;torso.sphere(x,1.13+i%3*.022,z,.104,.06,.082,i%2?'#588236':'#799942',7,4)}
  for(let k of[-1,1]){for(let j=0;j<3;j++)crystal(torso,k*(.31+j*.052),1.19-j*.04,-.05,.045,.32-j*.046,main);
   torso.beam([k*.14,1.36,.20],[k*.025,1.345,.25],.029,'#4d544d');
   torso.beam([k*.15,1.37,.194],[k*.04,1.36,.215],.012,main);
   for(let j=0;j<3;j++)torso.bevel(k*(.155+j*.045),.86-j*.036,.21,.047,.06,.108,.012,main);
  }
  torso.cyl(0,1.556,0,.167,.153,.075,main,9);
 }else{
  let hair=breaker?'#9f4d24':ranger?'#ad572e':hero?'#583833':caster?'#825079':'#3f3029';
  for(let k of [-1,1]){
   if(hero||breaker){for(let j=0;j<6;j++){let x=k*(.015+.022*j);torso.loft(x,.128-.009*j,[[1.047+j*.016,.012,.021],[1.17+j*.009,.042,.057],[1.217+j*.009,.038,.038]],hair,7)}}
   if(ranger||caster||scout)for(let j=0;j<4;j++){torso.loft(k*(.134+j*.023),.07-.045*j,[[.89+.055*j,.017,.013],[1.12,.049,.046],[1.38,.038,.028]],hair,7)}
   let a=arms[k<0?0:1];a.loft(0,0,[[-.09,.134,.137],[.008,.161,.163],[.071,.144,.13],[.122,.088,.098]],armor,10);
   a.cyl(0,-.065,0,.148,.152,.031,P.gold,10);
   if(breaker){torso.sphere(k*.076,1.34,.152,.076,.068,.045,P.gold,12,6);torso.sphere(k*.076,1.34,.175,.056,.047,.036,'#1c6c74',12,6)}
   if(hero||type==='guard')for(let j=0;j<3;j++)a.beam([k*.08,-.03+j*.03,.123],[k*.035,.01+j*.03,.154],.008,P.gold);
  }
  if(type==='guard'&&!v.headgear)for(let j=0;j<9;j++)torso.sphere(0,1.66+.098*Math.sin(j*.438),-.029-j*.041,.044,.092,.070,tint(main,1.22-j*.041),7,5);
  if(scout){torso.bevel(0,1.241,.133,.277,.107,.08,.025,P.dark);torso.beam([-.11,1.27,.18],[.11,1.225,.18],.014,main)}
  if(hero||ranger||caster){for(let j=0;j<12;j++){let x=(j-6)*.047,z=-.174-.024*Math.sin(j*1.65);torso.quad([x*.72,1.05,-.142],[(x+.047)*.72,1.05,-.142],[x+.047,.34,z-.141],[x,.34,z-.158],tint(main,.58+.23*Math.cos(j*1.65)));torso.beam([x,.34,z-.158],[x+.047,.34,z-.141],.011,P.gold)}}
 }
 polishFigure(torso,arms,legs,type,main,armor,v);
 finishMesh(torso,v);
 return {torso,legs,arms}
}
function unit(m,u,visual={},t=0){
 if(u.type==='pet'||u.type==='ram'){
  if(u.type==='pet'){
   let key='pet:'+visual.color,geom=ucache.get(key);if(!geom){geom=new Mesh();crystal(geom,0,.62,0,.16,.41,visual.color||P.gem);geom.sphere(0,.78,.08,.18,.19,.145,'#9ac7b6',10,6);for(let k of[-1,1]){geom.sphere(k*.075,.80,.206,.034,.048,.018,P.dark,7,4);geom.tri([k*.13,.86,0],[k*.36,.95,-.03],[k*.14,.58,-.10],P.gem);crystal(geom,k*.23,.57,0,.06,.16,P.gold)}ucache.set(key,geom)}
   m.instance(geom,u.x,.23+Math.sin(t*4)*.13,u.z,u.angle||0,1);return
  }
  let key='ram:'+visual.color+'|'+visual.decor,geom=ucache.get(key);if(!geom){geom=new Mesh();let c=visual.color||'#887453';geom.bevel(0,.38,0,.88,.35,1.21,.065,P.iron);geom.bevel(0,.71,-.08,.84,.39,.98,.065,c);geom.bevel(0,.99,-.15,.86,.17,.97,.04,P.gold);shingled(geom,0,1.05,-.12,.94,.34,1.01,c,4);for(let k of[-1,1]){geom.beam([k*.43,.75,-.54],[k*.43,.75,.51],.055,P.iron);for(let j=0;j<4;j++)geom.sphere(k*.45,.25,-.45+j*.3,.075,.18,.18,P.iron,8,4);geom.box(k*.47,.25,0,.15,.15,1.18,P.dark)}
    geom.beam([0,.69,-.33],[0,.69,.96],.14,P.woodlight);geom.cyl(0,.69,.82,.15,.15,.15,P.iron,8);geom.group(0,.69,.99,0,1,1,1,()=>{geom.sphere(0,0,0,.19,.16,.20,P.iron,10,5);for(let k of[-1,1])geom.beam([k*.13,.05,.02],[k*.25,.14,.22],.05,P.gold)});medallion(geom,0,.81,.48,.15);if(visual.decor==='gem')crystal(geom,0,1.46,-.20,.1,.24,P.gem);ucache.set(key,geom)}
   m.instance(geom,u.x,Math.sin(t*9)*.008,u.z,u.angle||0,visual.scale||1,visual.height||1,visual.scale||1);return
 }
 let d=u.type==='hero'?KD.hero:KD.troops[u.type]||KD.troops.guard,stone=u.type==='giant',hero=u.type==='hero',c=visual.color||d.color;
 let key=[u.type,c,visual.color,visual.decor,visual.armor,visual.headgear,visual.shield,visual.meshLift,visual.meshWiden,visual.meshTwist,JSON.stringify(visual.vertexDeltas||{}),JSON.stringify(visual.faces||{}),JSON.stringify(visual.palette||{}),!!u.enemy].join('|'),p=ucache.get(key);if(!p){p=bodyParts(u.type==='sentinel'?'hero':u.type,c,visual,!!u.enemy);if(ucache.size>(visual.faces||visual.palette?28:88))ucache.clear();ucache.set(key,p)}
 let s=(stone?1.30:hero?1.14:u.type==='scout'?.91:1)*(visual.scale||1),sy=s*(visual.height||1),walking=!!u.moving,phase=t*(stone?6.5:10)+(u.id||1)*.89,step=walking?Math.sin(phase):0;
 let attack=u.anim==='attack'?Math.sin(t*7)*.7:(u.attackTime||0)>0?Math.sin(Math.min(1,u.attackTime/.42)*Math.PI)*1.45:0,fly=d.fly?.93+Math.sin(t*5)*.13:0;
 let breath=Math.sin(t*2.3+(u.id||0)),stride=walking?Math.abs(step):0;
 let base=.011+(walking?.029*stride:0)+fly,x=u.x,z=u.z;
 // Contact shadow as separate flat geometry; scaled solely for visual presentation.
 if(!d.fly)m.cyl(x,.013,z,(stone?.34:.22)*s,(stone?.34:.22)*s,.009, '#637c60',12);
 m.group(x,base,z,u.angle||0,s,sy,s,()=>{
 let swing=u.attackTime>0||u.anim==='attack'?attack:0;
 m.instance(p.torso,0,.004*breath,0,swing*.18-step*.067,1,1+.005*breath,1,(walking?.036:0)+swing*.072-(u.hitTime||0)*.29,step*.023);
 for(let i=0;i<2;i++){
  let sign=i===0?-1:1,rx=step*(stone?.36:.52)*sign;
  m.instance(p.legs[i],sign*(stone?.20:.108), .51+.035*Math.max(0,sign*step),0,0,1,1,1,rx);
  let ar=step*-.31*sign+breath*.021+(u.type==='ranger'?(i===1?-attack*.88:-attack*.56):stone?-attack*.85:i===0?-attack:-attack*.29);m.instance(p.arms[i],sign*(stone?.41:.273),stone?1.08:1.005,0,0,1,1,1,ar,sign*(stone?.08:.05))
 }
 });
}
// Larger, layered river-valley environments. The playable square stays on y=0;
// all sculpted terrain outside it is scenery and cannot affect occupancy/pathfinding.
function treeV(m,x,y,z,s=1,pine=false,seed=1){
 let rr=rng(seed),c=['#52745a','#648b5e','#759b6a','#8db17b'];m.group(x,y,z,rr()*6.28,s,s,s,()=>{
 m.loft(0,0,[[0,.15],[.32,.13],[.80,.085],[1.35,.044]],P.wood,7);
 for(let i=0;i<3;i++){let a=i*2.09;m.beam([0,.8,0],[Math.cos(a)*.42,1.24,Math.sin(a)*.42],.048,P.wood)}
 if(!pine){
   for(let q=0;q<40;q++){
    let a=q*2.399,b=rr()*1.48-.58,u=Math.cos(b)*(.74+rr()*.19),v=1.52+Math.sin(b)*.78,xx=u*Math.sin(a),zz=u*Math.cos(a);
    let w=.13+rr()*.12;
    let hue=tint(c[q%4],.79+rr()*.32);
    for(let j=0;j<3;j++){
     let x=xx+Math.sin(j*2.1)*w*.52,z=zz+Math.cos(j*2.1)*w*.52;
     m.tri([xx,v+.15,zz],[x+w*.86,v-.071,z+w*.48],[x-w*.97,v-.07,z-w*.65],hue)
    }
   }
 }
 if(pine){for(let j=0;j<3;j++){let r=.68-j*.14;m.loft(0,0,[[.54+j*.43,r],[.87+j*.43,r*.76],[1.25+j*.43,r*.16],[1.44+j*.43,.018]],c[j],9,.12*j)}}else{
 m.sphere(0,1.32,0,.64,.73,.57,c[0],9,6);for(let j=0;j<5;j++){let a=j*Math.PI*2/5,r=.38+rr()*.12;m.sphere(Math.cos(a)*r,1.38+rr()*.32,Math.sin(a)*r,.37+rr()*.13,.43+rr()*.14,.40,c[j%3+1],8,5)}m.sphere(0,1.92,0,.39,.39,.38,c[3],8,5);
 }
 })
}
function cliffRock(m,x,y,z,s=1,seed=0){
 let r=rng(seed+88);m.group(x,y,z,r()*6.28,s,s,s,()=>{m.loft(0,0,[[-.08,.6,.48],[.13,.74,.61],[.62,.54,.45],[.86,.27,.23]],['#86918a','#687e7c','#a2aa97','#7f8f86'],7,.3);m.sphere(-.18,.15,.28,.31,.24,.25,'#839477',7,4)})
}
function riverX(z){return -5.4+Math.sin(z*.17)*1.4+Math.sin(z*.07+1)*.8}
function terrainHeight(x,z){
 let outside=Math.max(-x,x-20,-z,z-20,0);if(outside<=.65)return -.05;
 let river=riverX(z),riverDist=Math.abs(x-river);if(riverDist<2.2&&z>-16)return -1.18+riverDist*.13;
 let noise=Math.sin(x*.38+z*.11)*Math.cos(z*.21-x*.07)*.62+Math.sin(z*.43+x*.29)*.22;
 let ridge= Math.max(0,(-z-5)*.56)+Math.max(0,(x-24)*.29)+Math.max(0,(-x-11)*.40);
 let fall=Math.min(1,outside/4);return -.1+fall*(noise*.85+ridge+.42+Math.max(0,outside-7)*.10);
}
function terrain(m,theme='home',tiles=null){
 let envKey=theme+':'+(tiles?tiles.join(''):'');let mm=env.get(envKey);
 if(mm){m.instance(mm);return}
 mm=new Mesh();let r=rng(theme==='home'?113:theme.length*93);
 // valley floor: triangulated continuous sculpted surrounding landscape
 const X=-26,Z=-26,STEP=2;for(let x=X;x<46;x+=STEP)for(let z=Z;z<46;z+=STEP){
 if(x>=0&&z>=0&&x<20&&z<20)continue;
 let a=[x,terrainHeight(x,z),z],b=[x,terrainHeight(x,z+STEP),z+STEP],c=[x+STEP,terrainHeight(x+STEP,z+STEP),z+STEP],d=[x+STEP,terrainHeight(x+STEP,z),z];
 let hh=(a[1]+b[1]+c[1]+d[1])/4,pal=hh>6?['#7b8780','#8b9388','#899384']:hh>1.6?['#6e8d6b','#809676','#75916e']:['#80a16e','#84a36f','#87a773'];let color=pal[Math.floor(r()*pal.length)];mm.tri(a,b,c,tint(color,.95+r()*.07));mm.tri(a,c,d,tint(color,.95+r()*.06))
 }
 // continuous river ribbons with banks, rapids and waterfall at upstream edge.
 for(let z=-16;z<46;z+=1.0){let x=riverX(z),x2=riverX(z+1);mm.quad([x-2.3,-.38,z],[x-2.3+(x2-x),-.38,z+1],[x2+2.3,-.38,z+1],[x+2.3,-.38,z],z%2===0?'#478f9f':'#4d99a5');
 if(Math.floor(z)%3===0){mm.beam([x-1.05,-.365,z+0.4],[x+.8,-.365,z+.42],.024,'#9dc9c5');mm.beam([x+.15,-.364,z+.74],[x+1.4,-.364,z+.72],.018,'#8fbfc0')}}
 let rx=riverX(-16);for(let i=0;i<13;i++){let xx=rx-1.7+i*.28,top=terrainHeight(xx,-18)-.15;if(top>.0){mm.quad([xx,-.37,-15.8],[xx+.22,-.37,-15.8],[xx+.24,top,-17.5],[xx,top,-17.5],i%3===0?'#c7e5df':'#77bcca');}}
 // uninterrupted grassy grid, slight material variation, no distracting checkerboard.
 let palettes=theme==='ruin'?['#81946f','#849973','#7e906c']:theme==='fort'?['#8d9874','#8a9671','#89936f']:['#87a975','#8aab77','#87a773','#8dab78'];
 for(let x=0;x<20;x++)for(let z=0;z<20;z++){
 let k=tiles?.[z*20+x]||0,c=k===1?'#b1b3a0':k===2?'#ab9471':k===3?'#5e9eaa':palettes[Math.floor(r()*palettes.length)];
 mm.quad([x,0,z],[x,0,z+1],[x+1,0,z+1],[x+1,0,z],c);
 if(k===0&&r()<.28){let xx=x+.15+r()*.7,zz=z+.15+r()*.7;for(let i=0;i<3;i++)mm.tri([xx+i*.035,.001,zz],[xx+i*.035+.045,.002,zz+.035],[xx+i*.035+.017,.08+r()*.065,zz+.015], '#6e935c')}
 if(k===4)treeV(mm,x+.5,0,z+.5,.96,true,x*20+z);if(k===5)cliffRock(mm,x+.5,0,z+.5,.79,x*20+z);if(k===6||k===7){let u=k===6?.53:.96;mm.loft(x+.5,z+.5,[[0,.65,.62],[u*.55,.55,.52],[u,.46,.48]],['#6a7264','#807b6b','#99977e'],8);mm.cyl(x+.5,u,z+.5,.48,.45,.072,'#88a253',8)}
 if(k===1){for(let j=0;j<2;j++)for(let i=0;i<2;i++)mm.bevel(x+.25+i*.50,.012,z+.25+j*.50,.47,.025,.47,.015,tint(c,.92+r()*.10))}
 }
 // ancient garden curb, bridges, old ruins and floral accents beyond the build grid
 for(let j=0;j<50;j++){
 let side=j%4,t=1+r()*18,x=side===0?-.95:side===1?20.95:t,z=side===2?-.95:side===3?20.95:t,y=terrainHeight(x,z);
 if(j%2===0)cliffRock(mm,x,y-.04,z,.30+r()*.32,j);if(j%5===0)treeV(mm,x,y,z,.82+r()*.38,j%2===0,j+2);
 if(j%3===1){mm.sphere(x,y+.13,z,.21,.14,.19,'#68944f',7,4);for(let k=0;k<4;k++){let a=k*Math.PI/2;mm.sphere(x+.14*Math.sin(a),y+.17,z+.13*Math.cos(a),.045,.04,.045,['#d8bf7e','#e2d7b4','#cbb1c7'][j%3],6,3)}}
 }
 // Forest canopy in irregular groves
 for(let j=0;j<155;j++){let x=-22+r()*62,z=-23+r()*64;if(x>-1&&x<21&&z>-1&&z<21||Math.abs(x-riverX(z))<2.8&&z>-16)continue;let y=terrainHeight(x,z);if(y<-.3)continue;treeV(mm,x,y-.07,z,.61+r()*.84,j%3===0,j+40);if(j%5===0)cliffRock(mm,x+.65,y,z+.4,.65+r()*.85,j)}
 // Dense woodland edges, ferns, meadow flowers, rock scree and exposed strata.
 for(let i=0;i<160;i++){
  let side=i%4,t=-1+r()*22,s=1.5+r()*6,x=side===0?-s:side===1?20+s:t,z=side===2?-s:side===3?20+s:t,y=terrainHeight(x,z);
  if(y<-.28||Math.abs(x-riverX(z))<2.45)continue;
  let rad=.19+r()*.29,col=['#608f55','#6e9e61','#829e5e','#88a96d'][i%4];
  mm.sphere(x,y+.15,z,rad,.20+rad*.22,rad*.85,col,7,4);if(i%4===0)mm.sphere(x+.18,y+.22,z-.07,rad*.66,.23,rad*.69,tint(col,1.14),7,4);
  if(i%5===0){for(let j=0;j<6;j++){let a=j*Math.PI/3;mm.beam([x,y+.08,z],[x+Math.cos(a)*.29,y+.30,z+Math.sin(a)*.29],.012,'#6f944e');mm.sphere(x+Math.cos(a)*.29,y+.31,z+Math.sin(a)*.29,.046,.045,.046,['#f1d689','#e3e3c0','#c2aacb'][i%3],6,3)}}
  if(i%9===0)cliffRock(mm,x+.36,y-.01,z,.40+r()*.42,i);
 }
 // warm mineral outcrops on riverbanks
 for(let j=0;j<30;j++){let z=-9+j*1.16,x=riverX(z)+(j%2?2.4:-2.6),y=terrainHeight(x,z);cliffRock(mm,x,y-.13,z,.38+r()*.36,j+99)}
 // broken watchtowers and remnant arches at the northern edge
 for(let j=0;j<5;j++){let x=1+j*3.8,z=-3.5+(j%2)*-.7,y=terrainHeight(x,z);mm.group(x,y,z,j*.19,1,1,1,()=>{stoneBlock(mm,0,.06,0,1.6,.22,.85,P.ash);for(let k of[-1,1]){let rows=3+(j+k+6)%4;for(let q=0;q<rows;q++)stoneBlock(mm,k*.60,.23+q*.235,0,.44,.22,.40,tint(P.stone,.84+q*.025));mm.sphere(k*.55,.17,.48,.28,.18,.29,'#789365',7,4)}if(j===2){for(let k=0;k<9;k++){let a=k*Math.PI/8;mm.group(Math.cos(a)*.57,.85+Math.sin(a)*.58,0,a,1,1,1,()=>stoneBlock(mm,0,0,0,.27,.24,.35,P.light));}}})}
 // Stone bridge crosses river outside the playable boundary.
 let bz=12,bx=riverX(bz);mm.group(bx,-.07,bz,0,1,1,1,()=>{for(let i=0;i<11;i++){let x=-2.65+i*.52,h=.10+.38*Math.sin(i*Math.PI/10);stoneBlock(mm,x,h,0,.50,.22,.92,P.ash);for(let s of[-1,1])stoneBlock(mm,x,h+.22,s*.52,.50,.31,.16,P.light,.028)}for(let s of[-1,1]){mm.cyl(s*2.83,.10,.58,.17,.17,.45,P.stone,9);mm.cyl(s*2.83,.10,-.58,.17,.17,.45,P.stone,9)}});
 // low mountain silhouettes give a strong geographical identity while staying outside play
 for(let j=0;j<14;j++){let x=-24+j*5.1,z=-20-(j%3)*3,y=terrainHeight(x,z);mm.group(x,y-1,z,j*.8,1,1,1,()=>mm.loft(0,0,[[0,4.1,3.6],[2.2,3.2,3.0],[5.1,1.95,1.4],[7.0+j%3,.18,.24]],['#768e85','#9ba99a','#808e87','#ccd0c0'],7,.12))}
 env.set(envKey,mm);if(env.size>2){let last=envKey;for(let k of env.keys())if(k!==last){env.delete(k);break}}m.instance(mm);
}
// Valley dressing uses the placement grid only to avoid overlaps. Scenic props
// move out of the way automatically; the simulation never tests their meshes.
function village(m,list,stage,editing=false){
 const r=rng(707),free=(x,z,w=.5)=>!list.some(b=>x+w>b.x&&x-w<b.x+KD.buildings[b.type].foot&&z+w>b.z&&z-w<b.z+KD.buildings[b.type].foot);
 function patch(x,z,sz,fn,rot=0){if(free(x,z,sz))m.group(x,.016,z,rot,1,1,1,fn)}
 function cottage(col){
  m.box(0,.14,0,1.49,.28,1.12,'#887c69');m.bevel(0,.56,0,1.36,.80,1.03,.03,'#ebcf98');
  for(let a of [-1,1]){for(let b of[-1,1])m.box(.65*a,.56,.51*b,.09,.94,.08,P.wood);
  m.box(.38*a,.72,.534,.24,.33,.05,P.dark);m.box(.38*a,.74,.57,.16,.23,.035,'#f4ba58');m.box(.38*a,.74,.59,.026,.23,.028,P.wood)}
  m.box(0,.46,.56,.33,.72,.08,P.wood);m.box(0,.93,0,1.51,.10,1.22,P.wood);
  shingled(m,0,.97,0,1.65,.60,1.38,col,4);m.box(.49,1.28,-.24,.21,.75,.23,P.stone);m.box(.49,1.62,-.24,.28,.09,.28,P.ash);
  for(let a of[-1,1])m.beam([.68*a,1,.59],[0,1.47,.59],.046,P.wood);
  m.box(0,.08,.68,.60,.13,.26,P.ash);
 }
 function stall(col){
  for(let a of[-1,1])for(let b of[-1,1])m.box(a*.65,.60,b*.4,.058,1.16,.058,P.wood);
  m.box(0,.26,.28,1.37,.42,.45,P.wood);m.box(0,.50,.28,1.46,.07,.49,P.woodlight);
  for(let i=0;i<7;i++){let x=-.78+i*.22,c=i%2?'#ffe1ac':col;
   m.quad([x,.99,.56],[x+.22,.99,.56],[x+.22,1.36,0],[x,1.36,0],c);
   m.quad([x,1.36,0],[x+.22,1.36,0],[x+.22,1.07,-.57],[x,1.07,-.57],c);
   m.tri([x,.99,.56],[x+.11,.84,.57],[x+.22,.99,.56],c)}
  for(let j=0;j<18;j++)m.sphere((j%6-2.5)*.19,.59,.17+Math.floor(j/6)*.12,.085,.08,.078,j%6<3?'#e85836':'#f4bc51',5,3);
 }
 function pine(x,z,h,seed){
   let s=rng(seed);m.cyl(x,h*.28,z,.10,.065,h*.58,'#503934',6);
   for(let a=0;a<6;a++){let y=h*(.23+.114*a),rad=h*(.28-a*.034);let top=[x,y+h*.34,z];
    for(let j=0;j<12;j++){let v=j*Math.PI/6+a*.674,co=['#153e31','#1b513e','#295841','#39644a','#477c53','#618e4f'][a];let l=[x+Math.sin(v)*rad*.72,y,z+Math.cos(v)*rad*.72],rr=[x+Math.sin(v+.525)*rad*.72,y,z+Math.cos(v+.525)*rad*.72],tip=[x+Math.sin(v+.26)*rad*(.95+s()*.32),y-s()*.22,z+Math.cos(v+.26)*rad*(.95+s()*.27)];m.tri(l,tip,top,tint(co,.84+s()*.22));m.tri(tip,rr,top,co);m.tri(l,tip,rr,tint(co,.58))}
   }
 }
 function garden(x,z,size){
  patch(x,z,size,()=>{for(let a=0;a<5;a++){let tx=(r()-.5)*size*1.4,tz=(r()-.5)*size*1.5,h=.08+r()*.18;
   m.sphere(tx,.085,tz,h*1.3,h,h,'#488642',6,4);for(let i=0;i<6;i++){let c=['#ffebac','#ffd643','#eef7fc','#ed987e'][a%4];let xx=tx+Math.sin(i*1.05)*h*.74,zz=tz+Math.cos(i*1.05)*h*.74;m.tri([xx-.054,h+.08,zz],[xx+.05,h+.12,zz+.064],[xx+.028,h+.12,zz-.06],c)}
  }})
 }
 if(!editing){
 for(let i=0;i<176;i++){
  let x=.3+r()*19.4,z=.3+r()*19.4,edge=Math.min(x,z,20-x,20-z);
  if(Math.abs(z-10.5)<.72||Math.abs(x-10.5)<.8||edge>3.6||!free(x,z,.62))continue;
  if(i%3!==1)pine(x,z,.95+1.75*r(),i+134);else treeV(m,x,0,z,.60+r()*.48,false,i+88);
 }
 for(let [j,x,z,yaw] of [[0,4.3,6.45,.5],[1,6.5,5.55,-.18],[2,8.64,4.6,-.15],[3,13.2,5.35,-.22],[4,15.45,6.6,-.42],[5,16.23,12.55,-1.8],[6,3.7,14.82,1.45],[7,14.5,15,-1.4],[8,5.2,16.26,2.9]]){
  patch(x,z,.95,()=>{if(j>=stage*2+1){
   for(let k=0;k<5;k++)m.box((k%3-1)*.46,.12+Math.floor(k/3)*.215,-.42,.44,.20,.33,P.ash);
   for(let k=0;k<6;k++)m.bevel((r()-.5)*1.4,.085,r()*.63,.23+r()*.2,.15,.27,.04,P.stone);
   m.beam([-.62,.40,-.3],[.55,.12,.61],.051,P.wood);
  }else cottage(['#b45132','#237676','#d0803d','#3d6666'][j%4])},yaw)
 }
 patch(7.8,9.1,.76,()=>stall('#c95539'),.09);patch(13.48,11.83,.79,()=>stall('#207564'),Math.PI);
 patch(8.65,13.96,.75,()=>{m.cyl(0,.19,0,.59,.59,.38,P.stone,14);m.cyl(0,.39,0,.47,.47,.035,'#57ccd2',14);m.cyl(0,.65,0,.09,.04,.6,P.gold,8);m.sphere(0,1,0,.15,.15,.15,P.gem,9,6);for(let i=0;i<8;i++){let a=i*.785;m.beam([0,.89,0],[.35*Math.sin(a),.47,.35*Math.cos(a)],.013,'#a5eaea')}});
 for(let i=0;i<26;i++){let x=1.8+r()*16.4,z=1.8+r()*16.4;if(Math.abs(z-10.5)>.9&&Math.abs(x-10.5)>.81)garden(x,z,.45+r()*.32)}
 for(let [x,z]of[[8.42,11.86],[12.56,11.86],[5.0,9.69],[15.55,9.64],[9.88,13.85],[11.20,16.65]]){
 patch(x,z,.18,()=>{m.cyl(0,.55,0,.058,.039,1.1,P.iron,7);m.cyl(0,.095,0,.139,.115,.19,P.ash,7);m.cyl(0,1.18,0,.1,.135,.27,'#ffcf58',6);m.cyl(0,1.37,0,.18,.018,.14,P.iron,6);m.sphere(0,1.46,0,.036,.06,.036,P.gold,6,3)})}
 }
 // Walkway entrance: paired gate posts, lowered at the far corners for visibility.
 for(let i=0;i<20;i++){if(i>=9&&i<=11)continue;for(let d of[0,1]){
  let x=d?i+.5:-.34,z=d?-.34:i+.5;
  m.box(x,.21,z,d?.975:.32,.50,d?.32:.975,P.ash);m.box(x,.49,z,d?.991:.41,.09,d?.41:.991,P.stone);
  if(i%4===0){m.box(x,.54,z,.52,1.1,.52,P.stone);m.box(x,1.13,z,.62,.15,.62,P.light);m.cyl(x,1.36,z,.38,.018,.35,P.jade,4)}
 }}
}
function relic(m,t){
 // The broken circlet in the title menu, crafted from separate forged segments.
 let g=new Mesh();
 for(let i=0;i<12;i++){
 let a=i*Math.PI/6;if(i===7)continue;
 g.group(Math.sin(a)*.77,0,Math.cos(a)*.77,a,1,1,1,()=>{
 g.bevel(0,0,0,.423,.25,.10,.024,'#d2a044');
 for(let y of[-.138,.14])g.bevel(0,y,0,.429,.035,.136,.012,'#ffe4a2');
 let h=i%2?.32:.56;g.tri([-.20,.12,.05],[.2,.12,.05],[0,h,.043],P.gold);
 for(let s of[-1,1])g.beam([s*.193,.122,.052],[0,h,.05],.017,'#fce4af');
 g.sphere(0,h,.05,.031,.042,.031,'#ffe4a2',7,4);
 if(i%2===0){g.sphere(0,.04,.065,.105,.132,.035,P.dark,8,5);crystal(g,0,.035,.12,.076,.19,'#5de0bc')}
 })}
 m.instance(g,10,.08*Math.sin(t*1.5),10,t*.29,1,1,1,.05,.08)
}

function archiveHall(m){
 let cacheKey='gallery-rotunda',a=cache.get(cacheKey);
 if(!a){a=new Mesh();let r=rng(948);
 a.cyl(0,-.30,0,16,16,.16,'#192835',64);
 for(let i=0;i<28;i++){
 let t=i*Math.PI/14,c=Math.sin(t),s=Math.cos(t);
 a.group(c*13.8,0,s*13.8,t,1.92,1.6,1.45,()=>{
  a.box(0,3.7,0,1.76,8.8,.22,i%2?'#152937':'#132432');
  a.box(0,.55,-.34,1.66,1.6,.38,'#263846');a.box(0,1.36,-.32,1.65,.11,.54,'#4d5d63');
  if(i%2===0){
   a.cyl(0,2.96,-1,.34,.28,6.4,'#314650',12);
   for(let y of[.03,.35,1.47,4.2,4.35])a.cyl(0,y,-1,.42,.42,.09,'#a98148',12);
   for(let j=0;j<6;j++)a.cyl(.34*Math.sin(j*1.047),2.81,-1+.34*Math.cos(j*1.047),.031,.025,5.65,'#7c8071',5)
  }else{
   a.box(0,3.50,-.26,.81,3.60,.05,'#11605d');
   for(let k of [-1,1])a.box(k*.409,3.50,-.28,.033,3.6,.05,'#be9e52');
   for(let j=0;j<8;j++){let theta=j*Math.PI/4;a.beam([0,2.52,-.303],[.33*Math.sin(theta),2.52+.5*Math.cos(theta),-.32],.017,'#f9c468')}
   a.sphere(0,2.52,-.321,.113,.15,.041,'#ffe48e',9,5)
  }
 })
 }
 for(let i=0;i<64;i++){let t=i*Math.PI/32;a.group(Math.sin(t)*1.72,0,Math.cos(t)*1.72,t,1,1,1,()=>{a.box(0,.052,0,i%4===0?.046:.026,.016,i%4===0?.158:.075,i%4===0?'#fff4bd':'#b49060');if(i%8===0)crystal(a,0,.15,0,.056,.175,'#5eebcf')})}
 for(let [y,h,w,col]of[[-.17,.18,2.18,'#0f1b27'],[-.09,.045,2.14,'#c7974c'],[-.05,.06,2.1,'#3b4456'],[-.011,.025,2.07,'#c7974c'],[.016,.034,2.04,'#263844']])a.cyl(0,y,0,w,w,h,col,64);
 for(let rad of[1.08,1.13,1.57,1.85,1.91])a.ring(0,.042,0,rad,.013,'#c79d59',80);
 for(let j=0;j<12;j++){let t=j*Math.PI/6;for(let k of[-1,1])a.beam([.95*Math.sin(t),.042,.95*Math.cos(t)],[1.50*Math.sin(t+.19*k),.042,1.50*Math.cos(t+.19*k)],.007,'#987448')}
 cache.set(cacheKey,a)}
 m.instance(a,10,0,10)
}
function polishFigure(torso,arms,legs,type,main,armor,v){
 if(type==='giant'){
  let r=rng(48),moss=['#507838','#80a03f','#a3b53e'],stone=['#727b76','#81847a','#939487','#a8a68f'];
  for(let u of[-1,1]){
   let arm=arms[u<0?0:1],leg=legs[u<0?0:1];
   for(let j=0;j<5;j++){
    let x=u*(.015+j*.043),h=.10+r()*.10;
    arm.loft(x,.06-r()*.19,[[.05,.095,.138],[h,.082,.095],[h+.14*r(),.034,.04]],stone[j%4],6,.3);
    arm.sphere(x,.144,.09,.057,.057,.095,moss[j%3],6,4);
   }
   for(let j=0;j<4;j++){
    let x=j*.078-.116;
    arm.bevel(x,-.536,.253,.077,.153,.10,.023,stone[(j+2)%4]);leg.bevel(x,-.423,.224,.076,.115,.14,.021,stone[j%4]);
    arm.beam([x,-.13,.188],[x*.74,-.03,.2],.008,'#213338')
   }
   arm.loft(.006,.05,[[-.42,.195,.196],[-.383,.194,.20],[-.35,.171,.18]],'#65523a',10);arm.cyl(.006,-.382,.05,.195,.193,.016,P.gold,10);
   for(let j=0;j<7;j++)torso.beam([u*(.15+j*.013),.67+j*.054,.24],[u*(.19+j*.013),.71+j*.054,.24],.009,j%3===0?'#60e6c8':'#324845');
   for(let j=0;j<5;j++)torso.loft(u*(.031+.03*j),.225-j*.006,[[1.126+.022*j,.014,.027],[1.226,.029,.05],[1.245,.028,.035]],stone[j%4],6)
  }
  for(let i=0;i<16;i++){let t=i*.39;torso.sphere(.131*Math.sin(t),1.564+r()*.035,.126*Math.cos(t),.045,.044,.045,moss[i%3],6,4)}
  for(let i=0;i<5;i++)crystal(torso,Math.sin(i*1.25)*.072,1.563+r()*.062,Math.cos(i*1.25)*.095,.036,.09+i*.021,'#6febb7');
 }else{
  let guard=type==='guard',hero=type==='hero';
  if(guard||hero){
   for(let k of[-1,1]){
    let a=arms[k<0?0:1],l=legs[k<0?0:1];
    for(let j=0;j<3;j++){a.loft(0,0,[[.005-j*.064,.154-j*.011,.16-j*.016],[.017-j*.064,.152-j*.011,.157-j*.016],[.05-j*.064,.143-j*.012,.144-j*.016]],j===0?P.gold:tint(armor,1.17),12)}
    a.beam([k*.134,-.012,.065],[k*.215,.122,.022],.023,P.gold);
    for(let j=0;j<3;j++)a.beam([k*.135,.01,.045],[k*(.165+j*.022),.224-j*.039,.011],.017,j===0?P.gold:P.silver);
    l.beam([0,-.32,.161],[0,-.144,.115],.011,P.gold);
    torso.beam([k*.243,1.015,.078],[k*.05,.912,.225],.021,P.gold);
    torso.beam([k*.202,.834,.149],[k*.027,.744,.18],.012,P.gold)
   }
   if(guard&&(!v.headgear||v.headgear==='default')){
    torso.loft(0,.029,[[1.14,.115,.145],[1.206,.168,.174],[1.308,.177,.178]],'#445560',12);
    for(let k of[-1,1]){
     torso.tri([0,1.165,.201],[k*.164,1.252,.121],[0,1.31,.226],k>0?'#637d84':'#9eabb0');
     torso.beam([0,1.309,.225],[k*.159,1.338,.125],.014,P.gold);
     for(let j=1;j<5;j++)torso.beam([k*.024*j,1.238+j*.005,.217-j*.015],[k*.022*j,1.285+j*.005,.228-j*.015],.007,P.dark)
    }
    torso.beam([0,1.193,.21],[0,1.414,.178],.019,P.gold);crystal(torso,0,1.418,.183,.03,.102,'#6de6bf');
   }
   let shield=arms[0];for(let j=0;j<32;j++){let t=j*Math.PI/16,f=t+Math.PI/16;shield.beam([.178*Math.cos(t),-.24+.236*Math.sin(t),.158],[.178*Math.cos(f),-.24+.236*Math.sin(f),.158],.013,P.gold)}
  }
 }
}

function setDetail(q){/* resolution/shadow quality handled by engine */}
window.Art={...old,surfaceKey,swatch,village,relic,archiveHall,building,unit,terrain,tree:(m,x,z,s,pine)=>treeV(m,x,0,z,s,pine,Math.floor(x*71+z*31)),rock:(m,x,z,s)=>cliffRock(m,x,0,z,s,Math.floor(x*71+z*31)),crystal,medallion,setDetail,editablePoints,premiumCore:CORE};
})();
