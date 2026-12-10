"""Cycles stills of the shipped GLB: front three-quarter and wave pose."""
import bpy
import os
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
GLB = argv[0]
OUT = argv[1]
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)

# Exclude the importer's bone-widget Icosphere: bound only skinned character meshes.
meshes = [
    o for o in bpy.context.scene.objects
    if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)
]
if not meshes:
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
print("FRAME MESHES:", [(o.name, len(o.data.vertices)) for o in meshes])
arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
print("BONE NAMES:", [b.name for b in arm.data.bones])
for a in bpy.data.actions:
    print("ACTION", a.name, "range", tuple(a.frame_range), "fcurves", len(a.fcurves))

pts = []
for o in meshes:
    for c in o.bound_box:
        pts.append(o.matrix_world @ Vector(c))
xs = [p.x for p in pts]; zs = [p.z for p in pts]
center = Vector(((min(xs) + max(xs)) / 2, 0, (min(zs) + max(zs)) / 2))
size = max(zs) - min(zs)
floor = min(zs)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 40
scene.cycles.use_denoising = True
scene.render.resolution_x = 720
scene.render.resolution_y = 900
scene.render.film_transparent = False
scene.view_settings.view_transform = "Filmic"
scene.view_settings.look = "Medium High Contrast"

world = bpy.data.worlds.new("W")
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.85, 0.62, 0.70, 1)
bg.inputs[1].default_value = 0.45
scene.world = world

# Floor
bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, floor))
floor_obj = bpy.context.active_object
mat = bpy.data.materials.new("floor")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.72, 0.55, 0.45, 1)
bsdf.inputs["Roughness"].default_value = 0.9
floor_obj.data.materials.append(mat)

def area(name, loc, energy, size_, color):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = energy
    d.size = size_
    d.color = color
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    direction = center - o.location
    o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return o

h = max(zs)
area("key", Vector((-2.2, -3.0, h + 2.2)), 420, 3.0, (1.0, 0.93, 0.85))
area("fill", Vector((3.0, -2.2, h * 0.7)), 120, 3.0, (0.95, 0.9, 1.0))
area("rim", Vector((1.5, 3.0, h + 1.5)), 260, 2.5, (1.0, 0.85, 0.75))

cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
bpy.context.collection.objects.link(cam)
cam.data.lens = 80
scene.camera = cam

def aim(direction, dist, target_z):
    cam.location = center + direction * dist + Vector((0, 0, target_z))
    look = center + Vector((0, 0, target_z * 0.35))
    cam.rotation_euler = (look - cam.location).to_track_quat("-Z", "Y").to_euler()

dist = size * 3.0

# Pose A: idle, front three-quarter.
aim(Vector((0.3, -1, 0.05)).normalized(), dist, 0)
scene.frame_set(1)
scene.render.filepath = os.path.join(OUT, "glb-render-idle-front.png")
bpy.ops.render.render(write_still=True)
print("WROTE", scene.render.filepath)

# Pose B: wave, straight-on front.
arm.animation_data_create()
wave = next(a for a in bpy.data.actions if a.name.startswith("wave"))
arm.animation_data.action = wave
mid = int(sum(wave.frame_range) / 2)
scene.frame_set(mid)
bpy.context.view_layer.update()
aim(Vector((0, -1, 0.04)).normalized(), dist, 0)
scene.render.filepath = os.path.join(OUT, "glb-render-wave-front.png")
bpy.ops.render.render(write_still=True)
print("WROTE", scene.render.filepath, "frame", mid)
