"""Prepare a non-destructive studio view of the same five editable character models."""
import bpy,math,os
from mathutils import Vector
from pathlib import Path
R=Path(__file__).resolve().parent.parent
bpy.ops.wm.open_mainfile(filepath=str(R/'assets/forge/Old-Crown.blend'))
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=int(os.getenv('SAMPLES','22'));sc.cycles.max_bounces=5;sc.cycles.use_denoising=False
sc.render.resolution_x=1800;sc.render.resolution_y=875;sc.render.resolution_percentage=int(os.getenv('SCALE','100'));sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.045,.088,.109,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.53
sc.render.filepath='//royal-guard.png'
for cc in ('Court','Hall'):
 bpy.data.collections[cc].hide_render=True
 bpy.data.collections[cc].hide_viewport=True
for ob in list(bpy.data.objects):
 if ob.name.endswith(('.hood','.bare')):ob.hide_render=True;ob.hide_set(True)
def material(name,color,rough,met=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=met;return m
slate=material('Display stone',(.021,.039,.051),.38,.34)
bronze=material('Display ornament',(.47,.241,.071),.29,.67)
back=material('Deep teal',(.011,.042,.05),.92)
jade=material('Livery',(.007,.093,.096),.6)
def cylinder(x,y,z,r,h,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=80,radius=r,depth=h,location=(x,y,z))
 o=bpy.context.object;o.data.materials.append(m);b=o.modifiers.new('Turned edge','BEVEL');b.width=min(.015,h*.2);b.segments=3
def square(x,y,z,w,d,h,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.scale=(w,d,h);o.data.materials.append(m)
def lamp(loc,target,col,power,sz):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.shape='DISK';o.data.size=sz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for name,oldx,x,y,h,scale,rot in [('ranger',1.75,-2.75,.23,.07,1.08,17),('hero',5.25,-1.48,.06,.146,1.1,12),('giant',7.3,0,.43,.206,1.38,-4),('guard',0,1.49,.05,.116,1.14,-13),('breaker',3.5,2.805,.16,.059,1.055,-15)]:
 parent=bpy.data.objects.new(name+'  ·  pose',None);bpy.data.collections[name].objects.link(parent)
 for ob in list(bpy.data.collections[name].objects):
  if ob==parent:continue
  ob.parent=parent;ob.location.x-=oldx
  if ob.name.endswith('arm-1'):ob.rotation_euler.x=.19;ob.rotation_euler.y=.088
  if ob.name.endswith('arm1'):ob.rotation_euler.x=.06;ob.rotation_euler.y=-.083
 parent.scale=(scale,)*3;parent.rotation_euler.z=math.radians(rot);parent.location=(x,y,h)
 r=.825 if name=='giant' else .58
 cylinder(x,y,h*.5-.011,r,h+.019,slate);cylinder(x,y,h-.031,r+.005,.016,bronze)
 cylinder(x,y,h-.005,r-.045,.01,bronze);cylinder(x,y,h+.001,r-.059,.012,slate)
square(0,0,-.206,22,22,.4,slate);square(0,4,4,24,.32,13,back)
for i in range(-3,4):
 x=1.48*i;square(x,3.74,3.28,1.157,.055,6,jade)
 for s in (-1,1):square(x+.536*s,3.652,3.33,.008,.03,6.3,bronze)
 for j in range(9):
  a=j*math.pi/4.5;o=None
  square(x+.186*math.sin(a),3.68,2.094+.186*math.cos(a),.013,.03,.183,bronze)
  bpy.context.object.rotation_euler.y=a
 for h in [.067,2.412,2.457]:square(x,3.67,h,1.05,.03,.013,bronze)
 cylinder(x+.75,3.72,2.0,.144,5.8,slate)
 for h in [.5,2.746,2.79]:cylinder(x+.75,3.72,h,.16,.018,bronze)
lamp((-3,-3.7,5.7),(0,0,.96),(1,.805,.601),710,3.9)
lamp((3.7,-2.8,3.3),(1,0,.9),(.6,.79,1),385,3.05)
lamp((.6,2.1,4.1),(0,0,1.41),(.45,.78,1),950,2.25)
lamp((-4,1.9,2.8),(-1,0,1.2),(1,.59,.27),320,1.5)
lamp((0,-5,.96),(0,0,1.03),(.89,.98,1),103,3.1)
bpy.ops.object.camera_add(location=(0,-10.6,3.54));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.38))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=7.52;sc.camera=cam
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   a.spaces.active.region_3d.view_perspective='CAMERA'
   a.spaces.active.shading.color_type='MATERIAL';a.spaces.active.overlay.show_overlays=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(R/'assets/forge/Old-Crown.blend'),compress=True)
sc.render.filepath=os.getenv('RENDER','/tmp/royal-guard.png')
bpy.ops.render.render(write_still=True)
