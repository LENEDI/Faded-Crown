"""Run with blender --background --factory-startup --python-exit-code 1 --python tests/glb-check.py"""
import bpy
import math
import pathlib
import json
import struct
from array import array
models=sorted((pathlib.Path(__file__).resolve().parent.parent/'assets'/'models').glob('*.glb'))
assert len(models)==43
for model in models:
    raw=model.read_bytes()
    assert struct.unpack('<4sII',raw[:12])==(b'glTF',2,len(raw))
    header=json.loads(raw[20:20+struct.unpack('<I',raw[12:16])[0]])
    assert header['asset']['version']=='2.0'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(model))=={'FINISHED'}
    meshes=[o.data for o in bpy.context.scene.objects if o.type=='MESH']
    assert meshes and all(m.polygons and m.color_attributes for m in meshes)
    for mesh in meshes:
        coords=array('f',[0])*(len(mesh.vertices)*3)
        mesh.vertices.foreach_get('co',coords)
        assert all(math.isfinite(v) for v in coords)
    print('PASS',model.name,sum(len(m.polygons) for m in meshes))
print('PASS all',len(models),'Blender',bpy.app.version_string)
