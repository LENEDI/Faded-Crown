"""Crown foundry. Run in Blender 4.3+ background mode; outputs editable .blend and packed WebGL geometry."""
import bpy, math, random, struct, base64, json
from math import pi, cos, sin, sqrt, atan2
from mathutils import Vector
from pathlib import Path
R=Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
pal=dict(iron='394952',silver='a9bac3',white='e4e2d4',black='121e29',coal='263440',brass='a3662c',gold='e4b250',light='ffe6a1',jade='18535a',pine='0d393d',aqua='46a899',gem='4cdde3',hot='c1ffff',red='8e3026',skin='b67b51',sable='492f24',leather='815033',umber='5e3824',rock='757b70',gray='95978a',pale='b6ad92',dark='3d4b45',moss='536936',leaf='889941',wall='d6c9ad',ash='988976',chalk='f0e2bf',shadow='706353',glass='f9b64e',slate='284858',plum='673347',green='266252',azure='336578')
mats=list(pal)
materials=[]
for key,col in pal.items():
 m=bpy.data.materials.new(key)
 c=[(v/255)**2.2 for v in bytes.fromhex(col)];m.diffuse_color=(*c,1);m.use_nodes=True
 bsdf=m.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*c,1)
 if key in ('silver','gold','brass','iron','light'):bsdf.inputs['Metallic'].default_value=.72;bsdf.inputs['Roughness'].default_value=.28
 if key in ('glass','gem','hot'):bsdf.inputs['Emission Color'].default_value=(*c,1);bsdf.inputs['Emission Strength'].default_value=.52
 materials.append(m)
pieces={}; tau=2*pi
def start(name):
 global N,V,F,M,S
 N=name;V=[];F=[];M=[];S=[]
def add(points,faces,color,soft=True):
 base=len(V)
 V.extend([(x,-z,y) for x,y,z in points])
 for f in faces:F.append([base+i for i in f]);M.append(mats.index(color));S.append(soft)
def end(loc=(0,0,0)):
 mesh=bpy.data.meshes.new(N)
 mesh.from_pydata(V,[],F)
 for m in materials: mesh.materials.append(m)
 for i,p in enumerate(mesh.polygons):p.material_index=M[i];p.use_smooth=S[i]
 mesh.update(); mesh.set_sharp_from_angle(angle=.86)
 obj=bpy.data.objects.new(N,mesh);group=N.split('.')[0];c=bpy.data.collections.get(group)
 if not c:c=bpy.data.collections.new(group);bpy.context.collection.children.link(c)
 c.objects.link(obj)
 x,y,z=loc;obj.location=(x,-z,y)
 mesh.calc_loop_triangles()
 attr=mesh.corner_normals
 vb=bytearray();ib=bytearray();lut={}
 for tri in mesh.loop_triangles:
  for idx in tri.loops:
   v=mesh.vertices[mesh.loops[idx].vertex_index].co
   n=attr[idx].vector
   key=struct.pack('<3h3bB',round(v.x*5000),round(v.z*5000),-round(v.y*5000),round(n.x*127),round(n.z*127),-round(n.y*127),tri.material_index)
   if key not in lut:lut[key]=len(lut);vb.extend(key)
   ib.extend(struct.pack('<H',lut[key]))
 pieces[N]=[len(lut),base64.b64encode(vb+ib).decode()]
 print(N,len(mesh.loop_triangles),len(lut),flush=True)
def lat(x,y,z,rows,c,n=16,rot=0,soft=True,warp=None):
 v=[];fs=[]
 for j,row in enumerate(rows):
  h,w=row[:2];d=row[2] if len(row)>2 else w;off=row[3] if len(row)>3 else 0
  for i in range(n):
   a=tau*i/n+rot;p=(x+sin(a)*w,y+h,z+cos(a)*d+off);v.append(warp(p,a,j) if warp else p)
  if j:
   for i in range(n):
    a=(j-1)*n+i;b=(j-1)*n+(i+1)%n;fs.append((a,b,b+n,a+n))
 fs.extend([list(range(n-1,-1,-1)),list(range(len(v)-n,len(v)))])
 add(v,fs,c,soft)
def ball(x,y,z,a,b,d,col,n=10,l=6):
 rows=[(sin(pi*(i/l-.5))*b,max(.002,cos(pi*(i/l-.5)))*a,max(.002,cos(pi*(i/l-.5)))*d) for i in range(l+1)]
 lat(x,y,z,rows,col,n)
def jewel(x,y,z,a,b,d,col):
 lat(x,y,z,[(-b,.0004,0),(0,a,d),(.46*b,.72*a,.74*d),(b,.0005,.0004)],col,6,0,False)
def pipe(points,r,c,n=7):
 pts=[Vector(p) for p in points];v=[];fs=[];u=None
 for i,p in enumerate(pts):
  vec=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  if u==None:u=Vector((1,0,0)) if abs(vec.x)<.85 else Vector((0,1,0))
  w=vec.cross(u).normalized();u=w.cross(vec).normalized();radius=r[i] if type(r)==list else r
  for j in range(n):v.append(p+(u*cos(tau*j/n)+w*sin(tau*j/n))*radius)
  if i:
   for j in range(n):
    a=(i-1)*n+j;b=(i-1)*n+(j+1)%n;fs.append((a,b,b+n,a+n))
 fs.extend([list(range(n-1,-1,-1)),list(range(len(v)-n,len(v)))])
 add(v,fs,c)
def line(a,b,r,c,n=7):pipe([a,b],r,c,n)
def panel(pts,c,th=.007):
 n=len(pts);v=pts+[(x,y,z-th) for x,y,z in pts];faces=[list(range(n)),list(range(2*n-1,n-1,-1))]
 for i in range(n):
  j=(i+1)%n;faces.append([i,n+i,n+j,j])
 add(v,faces,c,False)
def block(x,y,z,w,h,d,c,bevel=.018,rot=0):
 bevel=min(bevel,w*.15,h*.25,d*.15)
 p=[];fs=[]
 for j,(yy,shrink) in enumerate([(-h/2,bevel),(-h/2+bevel,0),(h/2-bevel,0),(h/2,bevel)]):
  a=w/2-shrink;b=d/2-shrink;q=bevel*.75
  for u,v in [(a-q,b),(a,b-q),(a,-b+q),(a-q,-b),(-a+q,-b),(-a,-b+q),(-a,b-q),(-a+q,b)]:
   p.append((x+u*cos(rot)+v*sin(rot),y+yy,z+v*cos(rot)-u*sin(rot)))
  if j:
   for k in range(8):
    a=(j-1)*8+k;b=(j-1)*8+(k+1)%8;fs.append((a,b,b+8,a+8))
 fs.extend([list(range(7,-1,-1)),list(range(24,32))]);add(p,fs,c,False)
def trim(x,y,z,r,d,h,col='gold',n=18,warp=None):
 lat(x,y,z,[(0,r*.97,d*.97),(h*.23,r,d),(h*.8,r,d),(h,r*.97,d*.97)],col,n,warp=warp)
def sigil(x,y,z,sz,col='gem'):
 for f,c,t in [(1,'brass',0),(.86,'gold',.004),(.57,col,.008)]:
  w=sz*f;panel([(x,y+w*1.36,z+t),(x-w,y,z+t),(x,y-w*1.36,z+t),(x+w,y,z+t)],c,.012)
 jewel(x,y,z+.016,sz*.33,sz*.61,.022,col)
def fan(x,y,z,side,scale):
 for i in range(5):
  u=side*scale;h=scale;ox=x+i*.016*u;oy=y+i*.016*h;oz=z+i*.004
  q=[(ox,oy,oz),(ox+.16*u,oy+(.045+i*.049)*h,oz-.035),(ox+(.27-i*.025)*u,oy+(.14+i*.056)*h,oz-.088),(ox+.078*u,oy+(.075+i*.041)*h,oz-.015)]
  panel(q,['brass','gold','light','gold','light'][i],.013)
  line(q[0],q[2],.004*h,'brass',5)
def tabard(hero=False,ranger=False):
 for k in range(-8,9):
  def a(i,j):
   x=i*.021;return (x*(1+.12*j),.695-(.28+.074*(1-abs(i/9)))*j,.151+.03*j-.055*(x/.20)**2+.009*sin(i*1.4+j))
  add([a(k,0),a(k,1),a(k+1,1),a(k+1,0)],[(0,1,2,3)],'gold' if abs(k+.5)>7 else 'jade')
  line(a(k,1),a(k+1,1),.006,'gold',4)
 sigil(0,.493,.192,.037,'gold')
 # Woven cloak with folds, flared bottom hem and an embroidered edge.
 for k in range(24):
  def q(i,j):
   t=i/12-1;return (t*(.215+.13*j),1.105-j*(.74 if ranger else .91)+j*.05*cos(t*4),-.129-.157*j+.042*sin(i*1.55+j)+.073*t*t)
  for j in range(4):
   a=j/4;b=a+.25;add([q(k,a),q(k+1,a),q(k+1,b),q(k,b)],[(0,1,2,3)],'brass' if k in (0,23) else ('red' if hero else 'pine'))
  line(q(k,1),q(k+1,1),.007,'gold',4)
def chest(hero,ranger,mech):
 lat(0,0,0,[(.46,.206,.126),(.6,.177,.123),(.79,.152,.131),(.91,.233,.158),(1.067,.247,.129),(1.105,.15,.084)],'leather' if ranger else 'coal',24)
 tabard(hero,ranger)
 for j in range(4):
  h=.652+j*.062;w=.186+j*.012
  def dip(p,a,i):return (p[0],p[1]-.038*max(0,cos(a))**4,p[2])
  lat(0,h,0,[(0,w,.155+j*.006),(.05,w+.004,.151+j*.006),(.09,w-.015,.145+j*.006)],'iron' if j%2==0 else 'coal',20,warp=dip)
  trim(0,h,0,w+.005,.159+j*.006,.012,'brass',20,dip)
 def flutes(p,a,i):
  f=1+.045*cos(10*a)*sin(pi*i/5);return (p[0]*f,p[1]-.081*max(0,cos(a))**4*(1-i/5),p[2]*f)
 lat(0,0,0,[(.905,.228,.191),(.94,.258,.203),(.992,.262,.209),(1.052,.253,.18),(1.108,.20,.132),(1.129,.151,.122)],'green' if ranger else 'iron',32,warp=flutes)
 for s in (-1,1):
  pipe([(0,.821,.194),(s*.095,.856,.183),(s*.193,.895,.118),(s*.22,.923,.085)],.011,'gold')
  pipe([(0,1.012,.207),(s*.104,1.038,.188),(s*.193,1.09,.111)],.011,'gold')
  for i in range(3):pipe([(s*.038,.94+i*.023,.212),(s*.111,.971+i*.023,.192),(s*.17,1.02+i*.018,.155)],[.008,.01,.002],'gold',6)
  if ranger:line((s*.19,.7,.086),(-s*.20,1.115,.093),.021,'leather')
 sigil(0,.976,.22,.056)
 for i in range(3):trim(0,1.069+.039*i,0,.217-i*.032,.173-i*.015,.046,'jade' if i!=1 else 'pine')
 trim(0,.685,0,.193,.162,.078,'umber')
 block(0,.72,.175,.115,.077,.022,'gold',.008);block(0,.72,.192,.083,.047,.017,'sable',.006)
 for s in (-1,1):
  for i in range(3):ball(s*(.07+i*.035),.727,.161-.017*i,.009,.009,.009,'gold',6,3)
  block(s*.18,.677,.091,.077,.119,.096,'leather',.02)
  ball(s*.183,.69,.143,.012,.012,.009,'gold',6,3)
  for j in range(3):
   h=.603-j*.056;lat(s*(.17+.01*j),h,0,[(-.064,.062,.131),(.01,.051,.12),(.033,.05,.111)],'iron',10)
   trim(s*(.17+.01*j),h-.061,0,.063,.134,.012,'brass',10)
def helm(hero,mech,ranger,variant='normal'):
 if variant=='bare':
  lat(0,0,0,[(1.146,.091,.103),(1.245,.144,.144),(1.379,.15,.139),(1.482,.093,.109),(1.516,.035,.03)],'skin',22)
  for i in range(15):
   a=tau*i/15
   ball(.12*sin(a),1.423+.018*cos(a),.121*cos(a),.052,.063+.032*(1-cos(a)),.049,'sable')
  for s in (-1,1):
   line((s*.014,1.324,.144),(s*.104,1.351,.112),.01,'sable')
   ball(s*.057,1.31,.131,.032,.012,.01,'chalk');ball(s*.057,1.31,.14,.011,.012,.01,'black')
  lat(0,1.269,.145,[(-.022,.022,.02),(.009,.023,.024),(.079,.01,.008)],'skin',8)
  trim(0,1.166,.01,.143,.146,.094,'pine')
  return
 if ranger or variant=='hood':
  # pointed hood framing a dark half-mask
  lat(0,0,0,[(1.12,.195,.18,-.011),(1.288,.191,.187,-.028),(1.435,.168,.163,-.025),(1.53,.119,.115,-.051),(1.594,.026,.033,-.103)],'jade',26)
  ball(0,1.297,.108,.145,.16,.082,'black',22,10)
  for s in (-1,1):
   pts=[(0,1.505,.12),(s*.09,1.437,.15),(s*.137,1.37,.142),(s*.145,1.27,.135),(s*.089,1.166,.158),(0,1.132,.154)]
   pipe(pts,.026,'pine');pipe([(x,y,z+.023) for x,y,z in pts],.007,'gold')
   panel([(s*.016,1.317,.194),(s*.098,1.344,.183),(s*.065,1.31,.194)],'hot')
   fan(s*.135,1.284,.108,s,.45)
  for i in range(3):trim(0,1.147+.041*i,.033,.187-.004*i,.18-.005*i,.059,'green' if i==2 else 'jade')
  sigil(0,1.45,.166,.028)
  return
 lat(0,0,0,[(1.11,.113,.127),(1.171,.146,.153),(1.275,.164,.162),(1.367,.166,.165),(1.441,.138,.133),(1.50,.045,.04)],'black',24)
 lat(0,0,0,[(1.32,.17,.17),(1.356,.185,.17),(1.42,.166,.158),(1.479,.126,.132),(1.514,.081,.079),(1.531,.02,.017)],'iron' if not mech else 'leather',28)
 if mech:
  trim(0,1.35,0,.183,.185,.048,'brass')
  for s in (-1,1):
   ball(s*.076,1.319,.151,.076,.076,.052,'gold',16);ball(s*.076,1.319,.178,.061,.061,.05,'coal',16);ball(s*.076,1.319,.192,.053,.054,.045,'aqua',16)
   ball(s*.075-.017,1.34,.234,.015,.009,.005,'hot')
   for i in range(6):pipe([(s*(.03+i*.019),1.238,.167-i*.012),(s*(.058+i*.019),1.176,.202-i*.014),(s*(.014+i*.012),1.05+.011*i,.211-i*.009)],[.025,.036,.005],'umber' if i%2 else 'leather')
  trim(0,1.359,0,.212,.218,.034,'gold');ball(0,1.252,.2,.046,.032,.04,'skin')
  return
 for s in (-1,1):
  # Sculpted cheek guards, eye slit, temple medallion and etched vents
  panel([(0,1.286,.202),(s*.135,1.325,.118),(s*.167,1.30,.035),(s*.142,1.189,.098),(0,1.126,.164)],'silver' if hero else 'iron',.023)
  pipe([(0,1.126,.168),(s*.142,1.189,.102),(s*.167,1.30,.043)],.009,'gold')
  line((0,1.286,.203),(s*.135,1.325,.122),.008,'gold')
  for j in range(4):
   x=.026+.024*j;line((s*x,1.252+.009*j,.202-.014*j),(s*x,1.186+.015*j,.184-.013*j),.006,'black',6)
  line((s*.025,1.31,.174),(s*.104,1.337,.141),.008,'gem')
  ball(s*.166,1.32,.01,.032,.076,.071,'gold');jewel(s*.171,1.322,.058,.025,.044,.031,'jade')
  if hero:fan(s*.155,1.345,.025,s,.84)
  else:
   for i in range(3):line((s*(.035+i*.029),1.359,.164-i*.009),(s*(.027+i*.028),1.485-.013*i,.116-i*.009),.005,'brass')
  pipe([(0,1.323,.209),(s*.107,1.361,.156),(s*.166,1.362,.08),(s*.175,1.35,-.038)],.019,'gold')
 panel([(0,1.43,.191),(-.026,1.345,.196),(0,1.175,.216),(.026,1.345,.196)],'gold')
 sigil(0,1.38,.194,.029)
 if hero:
  for j in range(-3,4):
   a=j*.39
   pipe([(.17*sin(a),1.364,.17*cos(a)),(.17*sin(a),1.457,.174*cos(a)),(.207*sin(a),1.517+(.105 if not j else .035*(j%2)),.17*cos(a))],[.025,.026,.002],'gold')
  jewel(0,1.473,.192,.035,.082,.019,'gem')
 else:
  pipe([(0,1.492,.062),(0,1.575,.034),(0,1.598,-.071),(0,1.476,-.186),(0,1.357,-.191)],[.038,.056,.057,.041,.001],'jade',12)
  trim(0,1.512,.035,.047,.047,.061)
def sword(hero):
 x=.008;z=.197;h=-.192;L=.82 if hero else .61
 line((x,h-.42,z),(x,h+.059,z),.025,'sable')
 for i in range(6):trim(x,h-.34+i*.052,z,.03,.03,.012,'gold',9)
 for s in (-1,1):
  pipe([(x,h,z),(x+s*.095,h+.015,z),(x+s*.141,h+.084,z)],[.028,.02,.004],'gold')
  add([(x,h,z+.022),(x+s*.06,h+.063,z),(x+s*.038,h+L*.77,z),(x,h+L,z),(x,h+L*.72,z+.012)],[(0,1,2,4),(4,2,3)],'silver' if s<0 else 'white',False)
  add([(x,h,z-.02),(x+s*.06,h+.063,z),(x+s*.038,h+L*.77,z),(x,h+L,z)],[(3,2,1,0)],'silver',False)
  line((x+s*.036,h+.086,z+.015),(x+s*.015,h+L*.6,z+.018),.005,'brass')
 sigil(x,h+.019,z+.03,.044);jewel(x,h-.415,z,.043,.062,.043,'gold')
def shield():
 z=.249
 def place(u,v):return (.26*u,-.246+.317*v,z+.09*(1-u*u))
 outline=[(0,1.03),(-.76,.82),(-.91,.55),(-.79,-.27),(-.52,-.68),(0,-1.1),(.52,-.68),(.79,-.27),(.91,.55),(.76,.82)]
 for k,c in enumerate(['brass','gold','iron','jade']):
  f=[1,.958,.866,.793][k]
  for i in range(len(outline)):
   p,q=[place(x*f,y*f) for x,y in [outline[i-1],outline[i]]]
   high=lambda a:(a[0],a[1],a[2]+k*.008)
   panel([high(place(0,0)),high(p),high(q)],c,.023)
   if k==1:ball(*high(q),.011,.011,.012,'light',6,4)
 for s in (-1,1):
  fan(s*.016,-.263,.38,s,.65)
  line((s*.155,-.198,.346),(0,-.482,.377),.009,'gold')
 sigil(0,-.226,.39,.084)
def regular(k,x):
 hero=k=='hero';mech=k=='breaker';ranger=k=='ranger'
 start(k+'.torso');chest(hero,ranger,mech)
 if ranger:
  pipe([(-.11,.654,-.181),(.262,1.279,-.219)],.076,'leather',14)
  for i in range(6):line((.18+i*.014,1.19,-.21),(.291+i*.02,1.41+i%3*.039,-.21),.008,'chalk')
 if mech:
  block(0,.913,-.25,.39,.51,.279,'umber',.05)
  for i in range(3):
   trim(0,.751+i*.138,-.273,.25,.224,.038,'brass')
  for s in [-1,1]:ball(s*.168,1.07,-.288,.117,.124,.119,'coal')
 end((x,0,0))
 for style in ('normal','hood','bare'):
  start(k+'.'+style);helm(hero,mech,ranger if style=='normal' else False,style);end((x,0,0))
 for s in [-1,1]:
  start(k+'.leg'+str(s))
  lat(0,0,0,[(-.418,.072,.068),(-.313,.074,.083),(-.221,.081,.083),(-.146,.069,.07),(.026,.098,.095),(.094,.081,.086)],'sable' if ranger else 'coal',14)
  lat(0,0,0,[(-.436,.074,.079),(-.323,.082,.083),(-.251,.096,.106),(-.224,.082,.095)],'leather' if ranger else 'iron',16)
  for y,r in [(-.385,.087),(-.258,.097)]:trim(0,y,0,r,r+.006,.018)
  ball(0,-.199,.077,.085,.091,.049,'iron');sigil(0,-.2,.135,.035,'jade')
  lat(0,0,0,[(-.51,.091,.149,.061),(-.48,.094,.155,.061),(-.445,.091,.144,.051),(-.388,.072,.07)],'iron',16)
  trim(0,-.506,.067,.094,.155,.016,'brass')
  for i in range(3):line((-.064,-.432-i*.013,.104+i*.036),(.064,-.432-i*.013,.104+i*.036),.008,'silver')
  end((x+s*.108,.51,0))
  start(k+'.arm'+str(s))
  pipe([(0,0,0),(s*.026,-.2,.016),(s*.011,-.358,.149)],[.092,.07,.063],'sable',14)
  for j in range(3):
   y=-.173+j*.063;r=.10+j*.012;trim(s*.02,y,0,r,r*1.08,.063,'leather' if ranger else 'iron',14);trim(s*.02,y+.006,0,r+.003,r*1.08+.004,.011,'gold',14)
  u=1.12 if hero else .88 if ranger else 1
  lat(s*.024,0,0,[(-.057,.137*u,.155*u),(.005,.148*u,.172*u),(.079,.132*u,.137*u),(.128,.073,.102),(.15,.026,.029)],'jade' if ranger else 'iron',20)
  trim(s*.024,-.052,0,.146*u,.166*u,.023,'gold')
  for a in range(-2,3):
   t=.47*a;pipe([(s*.024,.143,0),(s*.024+.111*u*sin(t),.09,.128*u*cos(t)),(s*.024+.143*u*sin(t),.012,.169*u*cos(t))],[.005,.008,.004],'gold')
  sigil(s*.028,.016,.178*u,.037)
  if hero:fan(s*.103,.033,.012,s,.54)
  pipe([(s*.021,-.214,.027),(s*.011,-.309,.129),(0,-.326,.145)],[.089,.072,.074],'iron',12)
  line((s*.016,-.313,.126),(s*.012,-.334,.143),.081,'gold',12)
  ball(0,-.37,.168,.077,.079,.077,'umber')
  for i in range(4):ball(0,-.333-.022*i,.219,.055,.016,.031,'leather',8,4)
  if ranger:
   if s==1:
    path=[(0,y,.229+.084*cos((y+.36)*6.3)) for y in [-.872,-.802,-.680,-.52,-.36,-.20,-.04,.097,.157]]
    pipe(path,[.008,.014,.023,.026,.024,.026,.023,.014,.008],'gold')
    line(path[0],path[-1],.004,'white')
    line((0,-.36,-.09),(0,-.36,.59),.009,'chalk');jewel(0,-.36,.596,.018,.025,.05,'gem')
   else:line((0,-.373,.164),(0,-.37,.432),.022,'silver')
  elif mech:
   if s==1:
    ball(0,-.309,.294,.165,.165,.165,'iron',22,14);trim(0,-.21,.294,.117,.119,.042,'gold')
    pipe([(0,-.175,.293),(.016,-.101,.29),(.066,-.07,.287)],.015,'sable')
    jewel(.07,-.063,.289,.026,.065,.027,'glass')
   else:
    line((0,-.67,.176),(0,.06,.18),.028,'umber');block(0,-.043,.177,.167,.137,.331,'iron')
    for t in (-1,1):block(0,-.043,.177+t*.15,.182,.155,.045,'brass')
  elif s==-1:sword(hero)
  else:shield()
  end((x+s*.273,1.005,0))
for j,k in enumerate(['guard','ranger','breaker','hero']):regular(k,j*1.75)
def stone(x,y,z,w,h,d,i,c):
 rnd=random.Random(i)
 offsets=[rnd.uniform(.86,1.12) for i in range(9)]
 def wobble(p,a,j):
  f=offsets[round(a*9/tau)%9];return (x+(p[0]-x)*f,p[1]+rnd.uniform(-.036,.036)*h,z+(p[2]-z)*f)
 lat(x,y,z,[(-.52*h,w*.63,d*.66),(-.32*h,w*.99,d*.96),(.24*h,w,d),(.43*h,w*.85,d*.88),(.53*h,w*.49,d*.53)],c,9,0,False,wobble)
def giant(x):
 k='giant';r=random.Random(37)
 def rune(a,b,c):pipe([a,b,c],[.004,.013,.005],'gem',5)
 def garden(a,b,c):
  for j in range(19):
   t=r.random()*tau;rr=.165*r.random();q=a+cos(t)*rr;w=c+sin(t)*rr
   stone(q,b,w,.044,.097*r.random(),.042,12+j,'leaf' if j%3 else 'moss')
   if j%5==0:line((q,b,w),(q+.016,b+.107,w),.006,'moss');ball(q+.015,b+.105,w,.014,.014,.013,'glass',6,4)
 start(k+'.torso')
 stone(0,.844,0,.358,.71,.246,3,'dark')
 for j in range(3):
  h=.603+.091*j
  lat(0,h,0,[(0,.303,.205),(.08,.31,.226),(.112,.27,.222)],'gray',14,0,False)
  trim(0,h,0,.31,.233,.018,'brass',16)
 for s in (-1,1):
  stone(.206*s,1.003,.072,.205,.344,.208,4,'gray')
  stone(.229*s,.881,.163,.137,.179,.121,7,'pale')
  rune((s*.063,1.004,.285),(s*.209,1.092,.303),(s*.32,1.103,.232))
  rune((s*.087,.94,.298),(s*.243,.863,.294),(s*.219,.824,.29))
  for j in range(4):
   u=.116+.053*j
   panel([(u*s,.979,.316),((u+.041)*s,.97,.314),((u+.124)*s,1.07,.269),((u+.07)*s,1.063,.273)],'brass')
  stone(s*.15,.678,.154,.11,.18,.101,5,'rock');stone(s*.215,.56,.02,.119,.178,.157,1,'dark')
 sigil(0,.938,.323,.148,'gem')
 for j in range(12):
  a=tau*j/12;ball(.145*cos(a),.94+.184*sin(a),.32,.021,.021,.019,'light',7,4)
 for s in (-1,1):
  stone(s*.132,1.168,-.075,.194,.154,.23,4,'rock')
  pipe([(s*.13,.538,.218),(s*.082,.667,.236),(s*.109,.762,.221)],.008,'aqua')
 end((x,0,0))
 start(k+'.normal')
 stone(0,1.379,.004,.224,.447,.187,3,'rock')
 stone(0,1.334,.156,.191,.202,.087,6,'dark')
 for s in (-1,1):
  stone(s*.178,1.361,.108,.075,.279,.107,9,'gray')
  panel([(s*.026,1.34,.271),(s*.125,1.371,.236),(s*.118,1.341,.245),(s*.047,1.315,.269)],'hot')
  pipe([(s*.009,1.352,.258),(s*.119,1.412,.213),(s*.208,1.411,.178)],[.03,.046,.011],'pale',6)
  stone(s*.146,1.244,.194,.053,.145,.058,6,'gray')
  for i in range(3):
   u=i*.056;stone(s*(u+.023),1.185+i*.012,.201,.035,.178-i*.024,.06,4+i,'pale')
  line((s*.168,1.265,.215),(s*.209,1.3,.194),.009,'gem')
  for i in range(3):
   u=s*(.082+i*.055)
   pipe([(u,1.459,.117),(u*1.15,1.557,.098),(u*1.3,1.641+.114*i,.072)],[.046,.045,.0002],'brass' if i==1 else 'gray',6)
 stone(0,1.293,.223,.042,.139,.065,7,'gray')
 trim(0,1.453,.011,.242,.224,.056,'brass');sigil(0,1.487,.241,.053,'gem')
 garden(0,1.572,-.03)
 end((x,0,0))
 for s in [-1,1]:
  start(k+'.leg'+str(s))
  stone(0,-.193,0,.139,.457,.147,2,'rock')
  trim(0,-.355,0,.162,.175,.082,'brass',12)
  stone(0,-.225,.109,.117,.215,.082,15,'gray');sigil(0,-.232,.193,.062,'gem')
  stone(0,-.421,.038,.166,.205,.188,1,'pale')
  for j in [-1,0,1]:stone(j*.104,-.454,.189,.053,.121,.082,3,'gray')
  end((x+s*.20,.51,0))
  start(k+'.arm'+str(s))
  stone(s*.032,-.121,0,.164,.338,.155,7,'dark')
  stone(s*.051,.013,.016,.229,.321,.23,8,'gray')
  stone(s*.051,.107,-.03,.179,.155,.219,1,'pale')
  trim(s*.05,-.06,0,.229,.249,.043,'brass',12)
  sigil(s*.061,.017,.25,.066,'gem')
  for j in range(3):jewel(s*(.045+j*.067),.186-.025*j,-.123,.078,.146+j*.044,.072,'aqua' if j==1 else 'gray')
  garden(s*.065,.18,.026)
  stone(s*.05,-.296,.043,.174,.255,.159,11,'gray')
  trim(s*.051,-.295,.039,.184,.187,.042,'gold',12)
  trim(s*.05,-.4,.085,.19,.184,.051,'dark',12)
  stone(s*.031,-.501,.102,.193,.279,.178,1,'rock')
  for j in range(4):
   q=s*(-.098+j*.09);stone(q,-.52,.244,.051,.169,.066,j+1,'pale');stone(q,-.589,.222,.053,.111,.057,j,'gray')
  stone(s*-.13,-.486,.186,.078,.144,.11,14,'gray')
  rune((s*.164,-.179,.167),(s*.043,-.223,.214),(s*.098,-.266,.201))
  end((x+s*.41,1.08,0))
giant(7.3)
# The council hall. Each upgrade layer adds an entire structural wing or skyline.
def rose(x,y,z,r):
 for sz,col,d in [(1,'shadow',0),(.92,'gold',.016),(.82,'pine',.033)]:
  line((x,y,z+d),(x,y,z+d+.024),r*sz,col,24)
 for i in range(10):
  a=tau*i/10;u=x+.54*r*cos(a);v=y+.54*r*sin(a)
  line((x,y,z+.061),(x+.79*r*cos(a),y+.79*r*sin(a),z+.061),r*.045,'gold',5)
  ball(u,v,z+.059,r*.106,r*.104,.015,'glass' if i%2 else 'gem',7,4)
 ball(x,y,z+.07,r*.296,r*.296,.038,'gold');sigil(x,y,z+.111,.135*r)
def lancet(x,y,z,w,h,door=False):
 shadow=[(x-w,y,z),(x+w,y,z),(x+w,y+.65*h,z),(x+.7*w,y+.862*h,z),(x,y+h,z),(x-.7*w,y+.862*h,z),(x-w,y+.65*h,z)]
 panel(shadow,'sable' if door else 'coal',.029)
 for j in [-1,0,1]:
  xx=x+j*w*.513;u=w*.178;zz=z+.012
  panel([(xx-u,y+.07*h,zz),(xx+u,y+.07*h,zz),(xx+u,y+.64*h,zz),(xx,y+h*(.862-.071*abs(j)),zz),(xx-u,y+.64*h,zz)],'leather' if door else 'glass',.019)
 pipe([shadow[j] for j in [0,6,5,4,3,2,1]],w*.139,'chalk',7)
 line((x-w*1.16,y,z+.02),(x+w*1.16,y,z+.02),w*.135,'ash',6)
 if door:
  for j in [-1,1]:
   for t in [.19,.51]:
    line((x+j*w,y+t*h,z+.04),(x+j*.113*w,y+t*h,z+.04),.026,'iron',6)
    for b in [.17,.72]:ball(x+j*b*w,y+t*h,z+.068,.017,.017,.015,'gold',6,3)
  sigil(x,y+.738*h,z+.064,w*.23)
def turret(x,z,y,r,h=1.08):
 n=12
 lat(x,0,z,[(.04,r*1.21),(.33,r*1.17),(.51,r), (y-.31,r),(y-.10,r*1.16),(y,r*1.16)],'wall',n)
 for j in range(9):
  a=.52+(y-.78)*j/9
  trim(x,a,z,r*1.019,r*1.019,.02,'pale',n)
 for j in range(8):
  a=tau*j/8;u=x+r*sin(a);v=z+r*cos(a)
  line((u,.48,v),(u,y-.168,v),r*.089,'chalk',6)
  block(x+r*.93*sin(a+.39),y-.52,z+r*.93*cos(a+.39),r*.35,.42,.069,'shadow',.012,a+.39)
  block(x+r*1.01*sin(a+.39),y-.519,z+r*1.01*cos(a+.39),r*.15,.32,.043,'glass',.009,a+.39)
  block(x+r*sin(a),y-.139,z+r*cos(a),r*.27,.236,r*.31,'ash',.02,a)
 trim(x,y-.248,z,r*1.114,r*1.114,.053,'ash',n)
 trim(x,y-.051,z,r*1.231,r*1.231,.072,'gold',n)
 for j in range(8):
  r1=r*1.42*(1-j/8)**1.38+.018;r2=r*1.42*(1-(j+1)/8)**1.38+.018
  lat(x,y+j*h/8,z,[(0,r1),(.033,r1),(.04,r1*.93),(h/8+.045,r2*.91)],['jade','green','jade','pine'][j%4],n,0,False)
  if j in (0,4):trim(x,y+j*h/8,z,r1*1.02,r1*1.02,.027,'gold',n)
 for j in range(6):
  a=tau*j/6
  pipe([(x+sin(a)*u,y+v,z+cos(a)*u) for u,v in [(r*1.53,.01),(r*.77,h*.41),(r*.29,h*.71),(0,h+.07)]],.013,'brass',5)
 jewel(x,y+h+.07,z,.065,.106,.065,'gold')
 line((x,y+h+.08,z),(x,y+h+.345,z),[.025,.002],'gold')
def gable(x,y,z,w,h,d):
 panel([(x-w*.956,y-.022,z+d-.01),(x+w*.956,y-.022,z+d-.01),(x,y+h-.046,z+d-.01)],'wall',d*2-.02)
 for side in [-1,1]:
  for j in range(8):
   a=j/8;b=(j+1)/8
   p=[(x+side*w*(1-a),y+h*a,z-d),(x+side*w*(1-a),y+h*a,z+d),(x+side*w*(1-b),y+h*b,z+d),(x+side*w*(1-b),y+h*b,z-d)]
   add(p,[(0,1,2,3)],['jade','green','jade','pine'][j%4],False)
   line(p[0],p[1],.012,'slate',4)
   n=max(3,int(d*9))
   for j1 in range(n):
    z0=z-d+2*d*(j1+(j%2)*.5)/n
    line((p[0][0],p[0][1]+.004,z0),(p[2][0],p[2][1]+.004,z0),.006,'slate',4)
  for v in [z-d,z+d]:
   line((x+side*w,y,v),(x,y+h,v),.044,'gold')
   line((x+side*w,y-.084,v),(x,y+h-.084,v),.041,'ash')
 line((x,y+h,z-d),(x,y+h,z+d),.044,'brass')
for stage in range(1,5):
 start('Hall.tier'+str(stage))
 if stage==1:
  for a in range(3):block(0,.069+a*.097,0,2.93-a*.22,.134,2.77-a*.146,['ash','wall','pale'][a],.036)
  block(0,1.107,-.123,2.055,1.717,1.86,'wall',.049)
  for i in range(7):block(0,.354+i*.214,-.123,2.078,.025,1.892,'pale',.005)
  for s in (-1,1):
   for z in [-.69,.011,.70]:
    block(s*1.031,1.18,z,.20,1.716,.187,'chalk')
    block(s*1.031,.584,z,.27,.655,.249,'ash')
   for i in range(2):
    block(s*1.031,1.306,-.35+i*.68,.079,.799,.267,'shadow')
    for z in [-.053,.053]:block(s*1.08,1.295,-.35+i*.68+z,.046,.698,.059,'glass')
   turret(s*1.027,-.785,2.036,.32,1.021)
   block(s*.798,1.026,.827,.233,1.604,.25,'chalk');lancet(s*.792,.746,.969,.097,.823)
  for j in range(4):block(0,.28+.074*j,1.296-.115*j,1.08-j*.05,.112,.284,'chalk')
  block(0,1.407,.815,1.193,1.825,.409,'chalk');lancet(0,.54,1.052,.329,1.159,True)
  for s in [-1,1]:
   block(s*.49,1.239,1.049,.129,1.581,.129,'wall')
   for y in [.693,1.737,1.932]:block(s*.49,y,1.044,.205,.084,.21,'brass')
   jewel(s*.49,2.098,1.044,.112,.37,.109,'gold')
   panel([(s*.963,1.676,1.039),(s*.627,1.676,1.039),(s*.627,1.048,1.039),(s*.795,.932,1.048),(s*.963,1.048,1.039)],'jade')
   sigil(s*.794,1.362,1.064,.105,'light')
  gable(0,1.96,-.084,1.258,.979,1.05)
  gable(0,2.23,.822,.709,.667,.321)
  rose(0,2.117,1.164,.303)
 if stage==2:
  for u in [-1,1]:turret(u*1.113,.713,1.922,.246,1.286)
  for i in range(-1,2):jewel(i*.276,2.88-abs(i)*.265,1.126,.055,.271,.062,'gold')
 if stage==3:
  turret(0,-.644,3.14,.439,1.126)
  for u in [-1,1]:
   block(u*.79,2.173,.046,.475,.733,.544,'wall');gable(u*.79,2.397,.047,.326,.581,.345)
   lancet(u*.79,2.14,.404,.105,.475)
 if stage==4:
  for u in [-1,1]:turret(u*.569,-.509,2.986,.189,1.089)
  for j in range(9):
   a=tau*j/9
   line((.368*sin(a),3.24,.368*cos(a)-.644),(.549*sin(a),3.722+.11*(j%2),.549*cos(a)-.644),[.087,.009],'gold',7)
   jewel(.549*sin(a),3.722+.11*(j%2),.549*cos(a)-.644,.057,.135,.068,'gem')
 end((3.15,0,-4.3))
# Architectural motifs assembled in web game around the foundation and functional parts
def ring3(x,y,z,r,angle,c,w,n=36):
 pts=[(x+r*cos(a),y+r*sin(a)*cos(angle),z+r*sin(a)*sin(angle)) for a in [tau*i/n for i in range(n+1)]]
 pipe(pts,w,c,7)
start('Court.crystal')
for i in range(8):
 a=i*pi/4+pi/8;x=.734*sin(a);z=.734*cos(a)
 lat(x,0,z,[(.207,.129),(.398,.097),(.5,.092),(.735,.058),(.805,.065)],'shadow',8)
 trim(x,.69,z,.093,.093,.053,'brass',8)
 jewel(x,.85,z,.069,.135,.068,'gem')
 line((x,.786,z),(x*.83,1.142,z*.83),[.031,.009],'gold')
for i in [-1,1]:
 x=.76*i
 lat(x,0,0,[(.545,.165),(.827,.161),(.96,.113),(1.5,.068),(1.772,.117),(1.953,.074),(2.14,.004)],'gold',8)
 jewel(x,1.909,0,.082,.245,.082,'aqua')
ring3(0,1.852,0,.746,-.47,'gold',.029)
ring3(0,1.852,0,.817,.77,'brass',.027)
for a in [tau*i/12 for i in range(12)]:
 x=.746*cos(a);y=1.852+.746*sin(a)*cos(-.47);z=.746*sin(a)*sin(-.47)
 ball(x,y,z,.047,.047,.047,'light',8,4)
end((0,0,3.9))
start('Court.mine')
for side in [-1,1]:
 for j in range(7):
  block(side*.79,.733,-.787+j*.16,.085,.794,.133,'leather' if j%2 else 'umber',.009)
 for j in range(3):block(side*.827,.487+.285*j,-.281,.097,.073,1.243,'sable')
 line((side*.83,.482,-.832),(side*.83,1.125,.263),.046,'brass')
x=.548
for s in [-1,1]:
 zz=-.32+.17*s
 for a in [-1,1]:
  line((x+a*.316,.32,zz),(x+a*.109,2.391,zz),.079,'umber',8)
 for j in range(5):
  yy=1.276+.266*j
  block(x,yy,zz,.556-.047*j,.074,.125,'leather')
  line((x-.161,yy,zz),(x+.161,yy+.222,zz),.034,'brass')
line((x,2.216,-.621),(x,2.216,.038),.053,'iron')
ring3(x,2.21,-.071,.328,0,'iron',.066,22)
ring3(x,2.21,-.012,.317,0,'gold',.018,22)
for i in range(8):line((x,2.21,-.055),(x+.324*cos(i*pi/4),2.21+.324*sin(i*pi/4),-.055),.027,'leather')
line((x,2.208,-.122),(x,2.208,.045),.085,'brass')
block(x,2.439,.255,.143,.124,1.16,'umber')
line((x,2.015,-.142),(x,2.423,.658),.048,'brass')
line((x,2.42,.773),(x,1.68,.773),.016,'sable')
for side in [-1,1]:line((x,1.71,.773),(x+.127*side,1.432,.773),.014,'sable')
lat(x,1.21,.773,[(0,.133),(.242,.172)],'leather',10)
trim(x,1.226,.773,.143,.143,.042,'iron',10)
trim(x,1.413,.773,.18,.18,.044,'iron',10)
for j in range(8):jewel(x+.087*cos(j*1.31),1.46,.773+.085*sin(j*1.31),.064,.075+j*.004,.054,'gold')
end((2.75,0,3.9))
start('Court.tower')
for i in range(8):
 a=tau*i/8
 x=.351*sin(a);z=.351*cos(a)
 line((x,.437,z),(x*.901,1.878,z),.044,'ash',6)
 line((x*.903,1.651,z*.903),(x*1.26,2.123,z*1.26),.062,'brass',6)
 for j in range(2):block(x*(1+j*.03),.46+.09*j,z*(1+j*.03),.124,.087,.11,'wall',.016,a)
 if i%2==0:
  block(x*1.035,1.315,z*1.035,.217,.504,.031,'jade',.007,a)
  jewel(x*1.089,1.304,z*1.089,.063,.125,.063,'gold')
for h in [.558,1.562]:trim(0,h,0,.381,.381,.048,'brass')
end((5.52,0,3.9))
start('Court.wall')
for side in [-1,1]:
 for a in [-1,1]:
  x=a*.337;z=side*.348
  block(x,.594,z,.126,.773,.127,'ash')
  block(x,.32,z,.197,.273,.151,'wall')
  block(x,.975,z,.179,.12,.194,'brass')
 line((-.311,.546,.403*side),(.311,.546,.403*side),.027,'umber')
 jewel(0,.704,.385*side,.101,.173,.049,'gold')
end((6.98,0,3.9))
start('Court.camp')
# Scalloped canvas pavilion with a sagging radial roof, a timber frame and gold piping
for s in [-1,1]:
 x=.462*s
 block(x,.254,0,.85,.142,1.26,'ash')
 for i in range(16):
  def canopy(i,j):
   a=i*tau/16;f=[1,.79,.495,.259,.086,.012][j];return (x+sin(a)*f*.479,[.81,.86,.992,1.229,1.526,1.701][j],cos(a)*f*.729-.091)
  a=canopy(i,0);b=canopy(i+1,0);u,y,v=a
  if i not in (0,15):
   add([a,b,(b[0],.295,b[2]),(u,.295,v)],[(0,1,2,3)],'chalk' if i%3 else 'pale',False)
  line((u,.271,v),a,.022,'umber')
  for j in range(5):add([canopy(i,j),canopy(i+1,j),canopy(i+1,j+1),canopy(i,j+1)],[(0,1,2,3)],'jade' if i%2 else 'pine',False)
  pipe([canopy(i,j) for j in range(6)],.01,'gold' if i%2 else 'brass',5)
  q=((a[0]+b[0])*.5,.699,(a[2]+b[2])*.5)
  pipe([a,q,b],.014,'gold',5)
  add([a,q,b],[(0,1,2)],'jade',False)
 line((x,1.389,-.091),(x,2.126,-.091),.025,'gold')
 panel([(x,2.126,-.091),(x+.364,2.085,-.11),(x+.251,2.003,-.10),(x+.364,1.916,-.13),(x,1.944,-.091)],'jade')
 block(x,.53,.404,.38,.524,.09,'sable');sigil(x,.93,.612,.074,'gem')
 for a in [-1,1]:
  line((x+.261*a,.108,.865),(x+.168*a,.828,.591),.014,'brass')
for i in range(3):
 x=(i-1)*.258;line((x,.15,.789),(x,1.123,.789),.024,'umber');jewel(x,1.123,.789,.042,.159,.036,'silver')
 line((x,.543,.799),(x,.543,.879),.144,'iron',14)
 ring3(x,.543,.889,.135,0,'gold',.014,14);sigil(x,.543,.906,.061)
end((9.2,0,3.9))

for ob in bpy.data.objects:
 if ob.name.endswith(('.bare','.hood')):ob.hide_set(True);ob.hide_render=True
bpy.context.scene.world=bpy.data.worlds.new('Vale')
bpy.context.scene.world.color=(.32,.38,.49)
bpy.ops.wm.save_as_mainfile(filepath=str(R/'assets/forge/Old-Crown.blend'),compress=True)
(R/'assets/forge/cast.js').write_text('window.Cast='+json.dumps(dict(palette=pal,parts=pieces),separators=(',',':'))+';')
