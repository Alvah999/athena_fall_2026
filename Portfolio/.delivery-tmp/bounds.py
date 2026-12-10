import bpy, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
for o in bpy.context.scene.objects:
    if o.type == "MESH":
        pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
        zs = [p.z for p in pts]
        xs = [p.x for p in pts]
        print(f"MESH {o.name:40s} z {min(zs):8.3f}..{max(zs):8.3f} x {min(xs):8.3f}..{max(xs):8.3f}")
allpts = [o.matrix_world @ Vector(c) for o in bpy.context.scene.objects if o.type == "MESH" for c in o.bound_box]
zs = [p.z for p in allpts]
print("TOTAL z", min(zs), max(zs))
