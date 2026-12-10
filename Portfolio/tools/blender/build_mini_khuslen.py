"""Build Mini KHUSLEN as a skinned, animated GLB.

Run headless:
  /Users/athena/Applications/Blender.app/Contents/MacOS/Blender \
    --background --python tools/blender/build_mini_khuslen.py

Outputs:
  public/models/mini-khuslen.glb   (mesh + armature + idle/walk/wave/lookback)
  /tmp/char-blender/front.png
  /tmp/char-blender/back.png
  /tmp/char-blender/threequarter.png

No external images or paid assets. Materials are flat Principled colours, so
the GLB is self-contained. The mesh is a stylised chibi likeness of the
authoritative reference: centre-parted voluminous brown hair, big brown eyes,
pink knit cardigan over cream blouse, ribbon, pleated pink skirt, socks,
brown loafers, gold hoops and hair bows.

Blender coordinates: Z up, character faces -Y (exporter turns this into +Z
forward in glTF/three.js).
"""

import math
import os
import struct
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

PROJECT = "/Users/athena/Desktop/athena_fall_2026/Portfolio"
OUT_GLB = os.path.join(PROJECT, "public/models/mini-khuslen.glb")
RENDER_DIR = "/tmp/char-blender"
os.makedirs(RENDER_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)

TAU = math.pi * 2


# --------------------------------------------------------------------------
# scene reset
# --------------------------------------------------------------------------
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures,
                  bpy.data.actions, bpy.data.cameras, bpy.data.lights):
        for item in list(block):
            block.remove(item)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.fps = 24
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"


# --------------------------------------------------------------------------
# colour / materials
# --------------------------------------------------------------------------
def srgb_to_linear(value):
    value = value / 255.0
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def linear_rgba(hex_value, alpha=1.0):
    value = hex_value.lstrip("#")
    return (
        srgb_to_linear(int(value[0:2], 16)),
        srgb_to_linear(int(value[2:4], 16)),
        srgb_to_linear(int(value[4:6], 16)),
        alpha,
    )


MATERIALS = {}


def material(name, hex_value, roughness=0.6, metallic=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = linear_rgba(hex_value, alpha)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = linear_rgba(hex_value)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
        mat.use_backface_culling = False
    MATERIALS[name] = mat
    return mat


def build_materials():
    material("Skin", "#f6d4c4", roughness=0.62)
    material("SkinShade", "#e8bfae", roughness=0.62)
    material("Hair", "#684433", roughness=0.62)
    material("HairDeep", "#4a2e21", roughness=0.66)
    material("HairLight", "#8f6145", roughness=0.6)
    material("Cardigan", "#eaa6bd", roughness=0.78)
    material("CardiganDark", "#cf7fa1", roughness=0.8)
    material("Skirt", "#d46b8d", roughness=0.72)
    material("Cream", "#fbf2e6", roughness=0.7)
    material("Ribbon", "#e792b2", roughness=0.55)
    material("Sock", "#f4ead9", roughness=0.85)
    material("SockShade", "#e4d6c0", roughness=0.85)
    material("Shoe", "#5c3928", roughness=0.38)
    material("Gold", "#dda94f", roughness=0.28, metallic=0.85)
    material("EyeWhite", "#fdf8f3", roughness=0.35)
    material("Iris", "#8a4631", roughness=0.3)
    material("Dark", "#241310", roughness=0.45)
    material("Brow", "#4a2b1a", roughness=0.55)
    material("Rose", "#b25d68", roughness=0.6)
    material("Blush", "#ee9aac", roughness=0.75)


# --------------------------------------------------------------------------
# geometry helpers
# --------------------------------------------------------------------------
PARTS = []


def _finish(obj, bone, mat, smooth=True):
    obj.data.materials.append(mat)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    PARTS.append(obj)
    return obj


def sphere(name, loc, scale, mat, bone, segments=24, rings=16,
           rotation=(0, 0, 0), smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings,
                                         radius=1.0, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rotation
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return _finish(obj, bone, mat, smooth)


def box(name, loc, scale, mat, bone, rotation=(0, 0, 0), bevel=0.0,
        smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=2.0, location=loc, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return _finish(obj, bone, mat, smooth)


def cylinder(name, p1, p2, radius1, radius2, mat, bone, segments=20,
             smooth=True, cap=True):
    p1v, p2v = Vector(p1), Vector(p2)
    axis = p2v - p1v
    length = axis.length
    if length < 1e-6:
        raise ValueError("zero-length cylinder: " + name)
    midpoint = (p1v + p2v) * 0.5
    bpy.ops.mesh.primitive_cone_add(vertices=segments, radius1=radius1,
                                    radius2=radius2, depth=length,
                                    end_fill_type="NGON" if cap else "NOTHING",
                                    location=midpoint)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(axis.normalized())
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return _finish(obj, bone, mat, smooth)


def torus(name, loc, major, minor, mat, bone, rotation=(0, 0, 0),
          major_segments=24, minor_segments=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
                                     major_segments=major_segments,
                                     minor_segments=minor_segments,
                                     location=loc, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return _finish(obj, bone, mat, True)


def catmull_rom(points, samples_per_segment=6):
    pts = [Vector(p) for p in points]
    if len(pts) < 2:
        return pts
    extended = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = extended[i], extended[i + 1], extended[i + 2], extended[i + 3]
        for s in range(samples_per_segment):
            t = s / samples_per_segment
            t2, t3 = t * t, t * t * t
            out.append(0.5 * (
                2 * p1
                + (-p0 + p2) * t
                + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
            ))
    out.append(pts[-1])
    return out


def tube(name, control_points, radii, mat, bone, sides=10, samples=6):
    pts = catmull_rom(control_points, samples)
    if len(radii) == 2:
        radii = [radii[0] + (radii[1] - radii[0]) * (i / (len(pts) - 1))
                 for i in range(len(pts))]
    # resample radii along the smoothed point count
    if len(radii) != len(pts):
        src = radii
        radii = []
        for i in range(len(pts)):
            f = i / (len(pts) - 1) * (len(src) - 1)
            lo = min(int(f), len(src) - 2)
            t = f - lo
            radii.append(src[lo] * (1 - t) + src[lo + 1] * t)

    bm = bmesh.new()
    rings = []
    prev_u = None
    for i, center in enumerate(pts):
        if i == 0:
            tangent = (pts[1] - pts[0]).normalized()
        elif i == len(pts) - 1:
            tangent = (pts[-1] - pts[-2]).normalized()
        else:
            tangent = (pts[i + 1] - pts[i - 1]).normalized()
        if prev_u is None:
            ref = Vector((0, 0, 1))
            if abs(tangent.dot(ref)) > 0.9:
                ref = Vector((0, 1, 0))
            u = (ref - tangent * tangent.dot(ref)).normalized()
        else:
            u = (prev_u - tangent * tangent.dot(prev_u)).normalized()
        v = tangent.cross(u).normalized()
        prev_u = u
        ring = []
        for s in range(sides):
            angle = TAU * s / sides
            offset = u * (math.cos(angle) * radii[i]) + v * (math.sin(angle) * radii[i])
            ring.append(bm.verts.new(center + offset))
        rings.append(ring)
    bm.verts.ensure_lookup_table()
    for i in range(len(rings) - 1):
        for s in range(sides):
            a = rings[i][s]
            b = rings[i][(s + 1) % sides]
            c = rings[i + 1][(s + 1) % sides]
            d = rings[i + 1][s]
            bm.faces.new((a, b, c, d))
    # caps
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return _finish(obj, bone, mat, True)


def pleated_skirt():
    rows, segments = 7, 72
    top_z, bottom_z = 0.792, 0.535
    top_r, bottom_r = 0.175, 0.315
    pleats = 14
    bm = bmesh.new()
    grid = []
    for r in range(rows + 1):
        t = r / rows
        z = top_z + (bottom_z - top_z) * t
        base = top_r + (bottom_r - top_r) * t
        row = []
        for s in range(segments):
            angle = TAU * s / segments
            ripple = math.cos(angle * pleats) * (0.007 + 0.03 * t)
            radius = base + ripple
            row.append(bm.verts.new((math.cos(angle) * radius,
                                     math.sin(angle) * radius, z)))
        grid.append(row)
    for r in range(rows):
        for s in range(segments):
            a = grid[r][s]
            b = grid[r][(s + 1) % segments]
            c = grid[r + 1][(s + 1) % segments]
            d = grid[r + 1][s]
            bm.faces.new((a, b, c, d))
    mesh = bpy.data.meshes.new("Skirt")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("Skirt", mesh)
    bpy.context.collection.objects.link(obj)
    return _finish(obj, "hips", MATERIALS["Skirt"], True)


def skirt_stripe(t, half_height):
    rows, segments = 2, 72
    top_z, bottom_z = 0.792, 0.535
    top_r, bottom_r = 0.175, 0.315
    pleats = 14
    z_center = top_z + (bottom_z - top_z) * t
    base = top_r + (bottom_r - top_r) * t
    bm = bmesh.new()
    grid = []
    for r in range(rows):
        z = z_center + half_height * (1 - 2 * r)
        row = []
        for s in range(segments):
            angle = TAU * s / segments
            ripple = math.cos(angle * pleats) * (0.007 + 0.03 * t) + 0.0025
            radius = base + ripple
            row.append(bm.verts.new((math.cos(angle) * radius,
                                     math.sin(angle) * radius, z)))
        grid.append(row)
    for s in range(segments):
        a = grid[0][s]
        b = grid[0][(s + 1) % segments]
        c = grid[1][(s + 1) % segments]
        d = grid[1][s]
        bm.faces.new((a, b, c, d))
    mesh = bpy.data.meshes.new("SkirtStripe")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("SkirtStripe", mesh)
    bpy.context.collection.objects.link(obj)
    return _finish(obj, "hips", MATERIALS["Cream"], True)


def hair_cap():
    # A full shell shifted back: the face sits proud of it, so there is no cut
    # edge to expose a notch at the hairline.
    obj = sphere("HairCap", (0, 0.050, 1.272), (0.340, 0.300, 0.350),
                 MATERIALS["Hair"], "head", segments=44, rings=30)
    return obj


def bow(name, loc, scale, mat, bone, rotation=(0, 0, 0)):
    """Two flattened ribbon loops, a knot and two short tails."""
    x, y, z = loc
    spread = scale[0] * 0.62
    for sign in (-1, 1):
        sphere(name + ".loop", (x + sign * spread, y, z),
               (scale[0] * 0.58, scale[1] * 0.66, scale[2] * 0.58),
               mat, bone, segments=24, rings=12,
               rotation=(rotation[0], rotation[1] + sign * 0.26,
                         rotation[2] + sign * 0.14))
    sphere(name + ".knot", (x, y - 0.008, z),
           (scale[0] * 0.22, scale[1], scale[2] * 0.68),
           mat, bone, segments=16, rings=10, rotation=rotation)
    for sign in (-1, 1):
        box(name + ".tail", (x + sign * scale[0] * 0.30, y + 0.004,
                             z - scale[2] * 0.84),
            (scale[0] * 0.19, scale[1] * 0.55, scale[2] * 0.76),
            mat, bone,
            rotation=(0.10, sign * 0.18, sign * 0.26), bevel=0.004)


# --------------------------------------------------------------------------
# character geometry
# --------------------------------------------------------------------------
def build_head():
    sphere("Head", (0, 0, 1.262), (0.300, 0.288, 0.302),
           MATERIALS["Skin"], "head", segments=40, rings=26)
    sphere("Ear.L", (0.292, 0.005, 1.244), (0.038, 0.033, 0.058),
           MATERIALS["Skin"], "head", segments=16, rings=12)
    sphere("Ear.R", (-0.292, 0.005, 1.244), (0.038, 0.033, 0.058),
           MATERIALS["Skin"], "head", segments=16, rings=12)
    cylinder("Neck", (0, 0.006, 0.995), (0, 0.006, 1.10), 0.068, 0.074,
             MATERIALS["Skin"], "neck", segments=20)

    # gold hoops
    for side, name in ((1, "L"), (-1, "R")):
        torus("Hoop." + name, (side * 0.306, -0.052, 1.126),
              0.047, 0.0072, MATERIALS["Gold"], "head",
              rotation=(math.pi / 2, 0, 0))

    # eyes, front is -Y
    for side, name in ((1, "L"), (-1, "R")):
        x = side * 0.108
        sphere("Sclera." + name, (x, -0.247, 1.302),
               (0.073, 0.030, 0.088), MATERIALS["EyeWhite"], "head",
               segments=28, rings=18)
        sphere("Iris." + name, (x, -0.274, 1.297),
               (0.056, 0.013, 0.066), MATERIALS["Iris"], "head",
               segments=24, rings=16)
        sphere("Pupil." + name, (x, -0.283, 1.295),
               (0.030, 0.008, 0.040), MATERIALS["Dark"], "head",
               segments=20, rings=12)
        sphere("Glint." + name, (x - 0.018, -0.291, 1.323),
               (0.016, 0.005, 0.020), MATERIALS["EyeWhite"], "head",
               segments=14, rings=10)
        sphere("Glint2." + name, (x + 0.020, -0.289, 1.278),
               (0.008, 0.004, 0.010), MATERIALS["EyeWhite"], "head",
               segments=12, rings=8)
        # heavy upper lash, tilted down toward the nose
        box("Lash." + name, (x, -0.272, 1.358), (0.082, 0.016, 0.010),
            MATERIALS["Dark"], "head",
            rotation=(0, side * -0.17, 0), bevel=0.004)
        box("LashWing." + name, (x + side * 0.083, -0.264, 1.372),
            (0.027, 0.012, 0.009), MATERIALS["Dark"], "head",
            rotation=(0, side * -0.45, 0), bevel=0.004)
        # brows, soft angle toward the centre
        box("Brow." + name, (side * 0.110, -0.254, 1.436),
            (0.045, 0.0065, 0.005), MATERIALS["Brow"], "head",
            rotation=(0, side * -0.20, side * 0.05), bevel=0.0025)
        # blush
        sphere("Blush." + name, (side * 0.174, -0.256, 1.190),
               (0.032, 0.010, 0.016), MATERIALS["Blush"], "head",
               segments=18, rings=12)

    sphere("Nose", (0, -0.288, 1.210), (0.010, 0.007, 0.007),
           MATERIALS["SkinShade"], "head", segments=12, rings=8)
    tube("Mouth", [
        (-0.020, -0.279, 1.158),
        (0.000, -0.284, 1.152),
        (0.020, -0.279, 1.158),
    ], [0.0035, 0.0045, 0.0035], MATERIALS["Rose"], "head",
        sides=6, samples=4)
    # chin/jaw shading is implied by the sphere; no extra face paint.


def build_hair():
    hair_cap()

    # soft volume behind the neck, mostly covered by the strands below
    sphere("HairMass", (0, 0.200, 1.010), (0.265, 0.145, 0.250),
           MATERIALS["Hair"], "head", segments=28, rings=18)
    sphere("HairMass.L", (0.235, 0.150, 1.000), (0.095, 0.115, 0.230),
           MATERIALS["Hair"], "head", segments=22, rings=14)
    sphere("HairMass.R", (-0.235, 0.150, 1.000), (0.095, 0.115, 0.230),
           MATERIALS["Hair"], "head", segments=22, rings=14)

    # centre-parted, face-framing sweeps; they start on the crown and leave
    # the forehead clear, hugging the temples down past the cheeks
    for side in (1, -1):
        tube("FrontSweep", [
            (side * 0.018, -0.045, 1.582),
            (side * 0.095, -0.190, 1.526),
            (side * 0.190, -0.242, 1.442),
            (side * 0.258, -0.212, 1.314),
            (side * 0.286, -0.132, 1.166),
            (side * 0.284, -0.048, 1.020),
        ], [0.026, 0.043, 0.048, 0.045, 0.034, 0.010],
            MATERIALS["Hair"], "head", sides=12)
        tube("FrontSweepLight", [
            (side * 0.040, -0.110, 1.570),
            (side * 0.130, -0.238, 1.480),
            (side * 0.212, -0.244, 1.374),
            (side * 0.260, -0.188, 1.256),
            (side * 0.272, -0.104, 1.104),
        ], [0.013, 0.023, 0.022, 0.016, 0.006],
            MATERIALS["HairLight"], "head", sides=8)

    # long wavy cascade, rooted at the centre part and fanning over the back
    # and around the shoulders, so the silhouette is a hair curtain
    for side in (1, -1):
        for i in range(8):
            s = i / 7.0
            controls = [
                (side * (0.015 + 0.100 * s), 0.070, 1.575),
                (side * (0.050 + 0.130 * s), 0.200 + 0.020 * s, 1.490),
                (side * (0.100 + 0.155 * s), 0.285, 1.370),
                (side * (0.160 + 0.130 * s), 0.300, 1.220),
                (side * (0.215 + 0.070 * s), 0.270, 1.060),
                (side * (0.240 + 0.035 * s), 0.230, 0.880),
                (side * 0.235, 0.210, 0.700 - 0.015 * (i % 3)),
            ]
            tone = MATERIALS["HairLight"] if i in (0, 3, 6) else (
                MATERIALS["HairDeep"] if i in (1, 7) else MATERIALS["Hair"])
            tube("BackLock", controls,
                 [0.020, 0.042, 0.048, 0.046, 0.040, 0.028, 0.007],
                 tone, "head", sides=8, samples=5)

    # crown strands sitting on top of the cap, breaking up the smooth dome
    for side in (1, -1):
        tube("CrownLockLight", [
            (side * 0.010, -0.015, 1.605),
            (side * 0.085, 0.035, 1.590),
            (side * 0.165, 0.115, 1.530),
            (side * 0.235, 0.195, 1.435),
            (side * 0.268, 0.265, 1.320),
        ], [0.008, 0.024, 0.028, 0.022, 0.005],
            MATERIALS["HairLight"], "head", sides=6, samples=5)
        tube("CrownLock", [
            (side * 0.030, -0.010, 1.595),
            (side * 0.115, 0.060, 1.575),
            (side * 0.195, 0.145, 1.505),
            (side * 0.250, 0.220, 1.400),
            (side * 0.272, 0.280, 1.300),
        ], [0.010, 0.026, 0.030, 0.024, 0.006],
            MATERIALS["Hair"], "head", sides=6, samples=5)

    # seven overlapping surface layers straight down the back form a continuous
    # curtain over the cap instead of leaving a bare dark bulb
    back_tones = ("Hair", "HairLight", "Hair", "HairDeep", "Hair", "HairLight",
                  "Hair")
    for i, x in enumerate((-0.20, -0.135, -0.07, 0.0, 0.07, 0.135, 0.20)):
        wave = 0.020 * math.sin(i * 1.7)
        tube("BackLayer", [
            (x * 0.45 + wave * 0.2, 0.100, 1.578),
            (x * 0.85 + wave * 0.5, 0.245, 1.480),
            (x * 1.0 + wave, 0.335, 1.330),
            (x * 1.05 - wave, 0.335, 1.140),
            (x * 1.0 + wave * 0.8, 0.300, 0.940),
            (x * 0.95 - wave * 0.5, 0.255, 0.700 - 0.020 * (i % 3)),
        ], [0.014, 0.046, 0.052, 0.050, 0.042, 0.010],
            MATERIALS[back_tones[i]], "head", sides=8, samples=5)

    # large ribbon bows high on the hair, matching the reference placement
    for side, name in ((1, "L"), (-1, "R")):
        bow("HairBow." + name, (side * 0.300, 0.020, 1.500),
            (0.122, 0.022, 0.080), MATERIALS["Ribbon"], "head",
            rotation=(0.10, side * 0.30, 0))


def build_body():
    # blouse and cardigan
    cylinder("Blouse", (0, 0.004, 0.700), (0, 0.004, 0.998), 0.150, 0.182,
             MATERIALS["Cream"], "chest", segments=32)
    cylinder("Cardigan", (0, 0.006, 0.694), (0, 0.006, 0.996), 0.207, 0.198,
             MATERIALS["Cardigan"], "chest", segments=32)
    # open front: cream blouse strip sits proud of the pink shell
    box("BlousePlacket", (0, -0.198, 0.858), (0.044, 0.018, 0.134),
        MATERIALS["Cream"], "chest", bevel=0.010)
    cylinder("CardiganHem", (0, 0.006, 0.700), (0, 0.006, 0.734), 0.212, 0.212,
             MATERIALS["CardiganDark"], "chest", segments=32)
    # pockets
    for side in (1, -1):
        box("Pocket", (side * 0.138, -0.166, 0.764), (0.062, 0.024, 0.044),
            MATERIALS["Cardigan"], "chest", rotation=(0, 0, side * 0.05),
            bevel=0.012)
        box("PocketRib", (side * 0.138, -0.192, 0.788), (0.062, 0.010, 0.010),
            MATERIALS["CardiganDark"], "chest", bevel=0.004)
    # gold buttons on the wearer's left front
    for i, z in enumerate((0.918, 0.852, 0.786)):
        cylinder("Button.%d" % i, (0.055, -0.196, z), (0.055, -0.208, z),
                 0.0155, 0.0155, MATERIALS["Gold"], "chest", segments=16)
    # waistband of skirt
    cylinder("Waistband", (0, 0.002, 0.772), (0, 0.002, 0.800), 0.186, 0.182,
             MATERIALS["Skirt"], "hips", segments=40)

    # collar and ribbon
    cylinder("CollarBand", (0, 0.004, 0.985), (0, 0.004, 1.018), 0.098, 0.088,
             MATERIALS["Cream"], "chest", segments=24)
    for side in (1, -1):
        box("CollarWing", (side * 0.060, -0.160, 0.986),
            (0.058, 0.018, 0.040), MATERIALS["Cream"], "chest",
            rotation=(0.34, side * 0.38, side * 0.10), bevel=0.008)
    bow("CollarBow", (0, -0.230, 0.955), (0.050, 0.018, 0.032),
        MATERIALS["Ribbon"], "chest", rotation=(0, 0, 0))
    for side in (1, -1):
        box("RibbonTail", (side * 0.024, -0.231, 0.920),
            (0.014, 0.009, 0.030), MATERIALS["Ribbon"], "chest",
            rotation=(0.15, side * 0.16, side * 0.22), bevel=0.004)

    # skirt
    pleated_skirt()
    skirt_stripe(0.78, 0.009)
    skirt_stripe(0.89, 0.008)

    # arms: A-pose, matching the armature joints
    for side, name in ((1, "L"), (-1, "R")):
        shoulder = (side * 0.195, 0.004, 0.952)
        elbow = (side * 0.285, 0.010, 0.742)
        wrist = (side * 0.345, -0.006, 0.548)
        cylinder("UpperSleeve." + name, shoulder, elbow, 0.083, 0.072,
                 MATERIALS["Cardigan"], "upper_arm." + name, segments=20)
        sphere("Elbow." + name, elbow, (0.070, 0.070, 0.070),
               MATERIALS["Cardigan"], "forearm." + name, segments=20, rings=14)
        cylinder("ForeSleeve." + name, elbow, wrist, 0.071, 0.055,
                 MATERIALS["Cardigan"], "forearm." + name, segments=20)
        cylinder("Cuff." + name, (side * 0.334, -0.004, 0.578),
                 (side * 0.350, -0.007, 0.538), 0.060, 0.057,
                 MATERIALS["CardiganDark"], "forearm." + name, segments=20)
        sphere("Hand." + name, (side * 0.360, -0.014, 0.500),
               (0.050, 0.044, 0.064), MATERIALS["Skin"], "hand." + name,
               segments=18, rings=14,
               rotation=(0, side * -0.35, 0))
        # shoulder cap blends the sleeve into the cardigan; kept small so it
        # does not catch the key light as a pale band over the knit sleeve
        sphere("Shoulder." + name, (side * 0.198, 0.004, 0.942),
               (0.070, 0.072, 0.064), MATERIALS["Cardigan"], "chest",
               segments=20, rings=14)

    # legs
    for side, name in ((1, "L"), (-1, "R")):
        x = side * 0.105
        cylinder("Thigh." + name, (x, 0.004, 0.735), (x, 0.004, 0.455),
                 0.055, 0.050, MATERIALS["Skin"], "thigh." + name, segments=18)
        cylinder("Sock." + name, (x, 0.004, 0.470), (x, 0.004, 0.092),
                 0.060, 0.056, MATERIALS["Sock"], "shin." + name, segments=18)
        for i, z in enumerate((0.442, 0.466, 0.488)):
            torus("SockRib.%s.%d" % (name, i), (x, 0.004, z),
                  0.060, 0.0055, MATERIALS["SockShade"], "shin." + name,
                  major_segments=20, minor_segments=8)
        # loafer
        box("ShoeSole." + name, (x, -0.030, 0.030), (0.073, 0.128, 0.030),
            MATERIALS["Shoe"], "foot." + name, bevel=0.020, smooth=True)
        box("ShoeUpper." + name, (x, -0.036, 0.074), (0.069, 0.112, 0.043),
            MATERIALS["Shoe"], "foot." + name, bevel=0.025, smooth=True)
        sphere("ShoeToe." + name, (x, -0.132, 0.066),
               (0.060, 0.062, 0.048), MATERIALS["Shoe"], "foot." + name,
               segments=20, rings=14)
        box("ShoeStrap." + name, (x, -0.075, 0.108), (0.070, 0.026, 0.011),
            MATERIALS["Shoe"], "foot." + name, bevel=0.008, smooth=True)
        box("Buckle." + name, (x, -0.103, 0.113), (0.024, 0.006, 0.010),
            MATERIALS["Gold"], "foot." + name, bevel=0.003, smooth=True)


# --------------------------------------------------------------------------
# armature + skinning
# --------------------------------------------------------------------------
BONE_NAMES = [
    "root", "hips", "spine", "chest", "neck", "head",
    "shoulder.L", "upper_arm.L", "forearm.L", "hand.L",
    "shoulder.R", "upper_arm.R", "forearm.R", "hand.R",
    "thigh.L", "shin.L", "foot.L",
    "thigh.R", "shin.R", "foot.R",
]


def build_armature():
    arm_data = bpy.data.armatures.new("MiniKhuslenRig")
    arm = bpy.data.objects.new("MiniKhuslenRig", arm_data)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    ebones = arm_data.edit_bones

    def bone(name, head, tail, parent=None, deform=True):
        b = ebones.new(name)
        b.head = head
        b.tail = tail
        b.use_deform = deform
        if parent:
            b.parent = ebones[parent]
        direction = (Vector(tail) - Vector(head)).normalized()
        # keep local X horizontal where possible so walk/wave Euler axes are stable
        target = Vector((0, 0, 1)) if abs(direction.dot(Vector((0, 1, 0)))) > 0.95 else Vector((0, 1, 0))
        b.align_roll(target)
        return b

    bone("root", (0, 0, 0), (0, 0, 0.18), deform=False)
    bone("hips", (0, 0, 0.690), (0, 0, 0.800), "root")
    bone("spine", (0, 0, 0.800), (0, 0, 0.900), "hips")
    bone("chest", (0, 0, 0.900), (0, 0, 1.000), "spine")
    bone("neck", (0, 0, 1.000), (0, 0, 1.070), "chest")
    bone("head", (0, 0, 1.070), (0, 0, 1.470), "neck")

    for side, name in ((1, "L"), (-1, "R")):
        bone("shoulder." + name, (side * 0.030, 0, 0.965),
             (side * 0.195, 0.004, 0.952), "chest")
        bone("upper_arm." + name, (side * 0.195, 0.004, 0.952),
             (side * 0.285, 0.010, 0.742), "shoulder." + name)
        bone("forearm." + name, (side * 0.285, 0.010, 0.742),
             (side * 0.345, -0.006, 0.548), "upper_arm." + name)
        bone("hand." + name, (side * 0.345, -0.006, 0.548),
             (side * 0.365, -0.014, 0.480), "forearm." + name)
        bone("thigh." + name, (side * 0.105, 0.004, 0.700),
             (side * 0.105, 0.004, 0.455), "hips")
        bone("shin." + name, (side * 0.105, 0.004, 0.455),
             (side * 0.105, 0.004, 0.095), "thigh." + name)
        bone("foot." + name, (side * 0.105, 0.004, 0.095),
             (side * 0.105, -0.150, 0.045), "shin." + name)

    bpy.ops.object.mode_set(mode="OBJECT")
    arm.show_in_front = True
    return arm


def join_character(arm):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in PARTS:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0]
    bpy.ops.object.join()
    mesh = bpy.context.object
    mesh.name = "MiniKhuslen"
    mesh.data.name = "MiniKhuslenMesh"
    # clean and weld close seams without changing the silhouette
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0002)
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh.parent = arm
    mod = mesh.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    mod.use_vertex_groups = True
    return mesh


# --------------------------------------------------------------------------
# animation
# --------------------------------------------------------------------------
def reset_pose(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)


def key_all(arm, frame, extra_location_bones=("hips",)):
    for pb in arm.pose.bones:
        pb.keyframe_insert("rotation_euler", frame=frame)
    for name in extra_location_bones:
        arm.pose.bones[name].keyframe_insert("location", frame=frame)


def make_actions(arm):
    bpy.context.view_layer.objects.active = arm
    arm.animation_data_create()
    actions = {}

    def new_action(name):
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        arm.animation_data.action = action
        actions[name] = action
        return action

    # idle: breathing, small head sway, hands settle
    new_action("idle")
    for frame in range(1, 50, 4):
        reset_pose(arm)
        t = (frame - 1) / 48.0 * TAU
        arm.pose.bones["spine"].rotation_euler.x = 0.014 * math.sin(t)
        arm.pose.bones["chest"].rotation_euler.x = -0.018 * math.sin(t)
        arm.pose.bones["chest"].rotation_euler.y = 0.020 * math.sin(t * 0.5)
        arm.pose.bones["head"].rotation_euler.x = 0.026 * math.sin(t + 0.6)
        arm.pose.bones["head"].rotation_euler.z = 0.018 * math.sin(t * 0.7)
        arm.pose.bones["upper_arm.L"].rotation_euler.x = 0.020 * math.sin(t + 0.3)
        arm.pose.bones["upper_arm.R"].rotation_euler.x = 0.020 * math.sin(t + 0.3)
        arm.pose.bones["hips"].location.y = 0.0015 * math.sin(t)
        key_all(arm, frame)

    # walk: 24-frame cycle, opposite arm/leg swing, knee bend, bob
    new_action("walk")
    for frame in range(1, 26, 2):
        reset_pose(arm)
        phase = (frame - 1) / 24.0 * TAU
        swing = 0.52 * math.sin(phase)
        arm.pose.bones["thigh.L"].rotation_euler.x = -swing
        arm.pose.bones["thigh.R"].rotation_euler.x = swing
        arm.pose.bones["shin.L"].rotation_euler.x = 0.52 * max(0.0, math.sin(phase - 0.9))
        arm.pose.bones["shin.R"].rotation_euler.x = 0.52 * max(0.0, math.sin(phase + math.pi - 0.9))
        arm.pose.bones["foot.L"].rotation_euler.x = 0.12 * math.sin(phase + 0.4)
        arm.pose.bones["foot.R"].rotation_euler.x = 0.12 * math.sin(phase + math.pi + 0.4)
        arm.pose.bones["upper_arm.L"].rotation_euler.x = 0.34 * math.sin(phase)
        arm.pose.bones["upper_arm.R"].rotation_euler.x = -0.34 * math.sin(phase)
        arm.pose.bones["forearm.L"].rotation_euler.x = -0.16 - 0.12 * math.sin(phase)
        arm.pose.bones["forearm.R"].rotation_euler.x = -0.16 + 0.12 * math.sin(phase)
        arm.pose.bones["hips"].location.y = 0.012 * abs(math.sin(phase * 2)) - 0.006
        arm.pose.bones["hips"].rotation_euler.z = -0.035 * math.sin(phase)
        arm.pose.bones["chest"].rotation_euler.z = 0.055 * math.sin(phase)
        arm.pose.bones["chest"].rotation_euler.x = 0.035
        arm.pose.bones["head"].rotation_euler.z = -0.04 * math.sin(phase)
        arm.pose.bones["head"].rotation_euler.x = -0.02
        key_all(arm, frame)

    # wave: right arm swings outward and slightly toward the trailing camera.
    # A forward sweep (tried first) put the hand on the far side of the hair
    # curtain and reduced its lateral reach, so captures showed only the
    # fingertips beyond the silhouette. Sweeping the upper arm a little toward
    # the camera and keeping the elbow open maximizes the visible arm length
    # outside the hair while still reading as a wave rather than a T-pose. The
    # app freezes this clip at 0.78 s for captures; the oscillation phases are
    # chosen so the forearm is open and the wrist flicked at that instant.
    new_action("wave")
    for frame in range(1, 50, 3):
        reset_pose(arm)
        t = (frame - 1) / 48.0
        lift = min(1.0, t * 5.0) * min(1.0, (1.0 - t) * 5.0)
        arm.pose.bones["upper_arm.R"].rotation_euler.z = 1.60 * lift
        arm.pose.bones["upper_arm.R"].rotation_euler.x = 0.18 * lift
        arm.pose.bones["forearm.R"].rotation_euler.z = (
            0.42 + 0.20 * math.sin(t * TAU * 2.0 + 1.383)
        ) * lift
        arm.pose.bones["hand.R"].rotation_euler.z = (
            0.28 * math.sin(t * TAU * 2.0 + 1.9) * lift
        )
        arm.pose.bones["chest"].rotation_euler.y = -0.10 * lift
        arm.pose.bones["chest"].rotation_euler.z = -0.06 * lift
        arm.pose.bones["head"].rotation_euler.z = 0.10 * lift
        arm.pose.bones["head"].rotation_euler.x = -0.03 * lift
        key_all(arm, frame)

    # lookback: additive upper-body/head turn for the emergence beat. First and
    # last keys are neutral so the app can convert this clip with
    # AnimationUtils.makeClipAdditive() and drive its weight from progress; the
    # middle holds an over-the-shoulder glance toward the visitor. Local Y is
    # the vertical bone axis, so rotation_euler.y is yaw (not roll).
    new_action("lookback")
    for frame in range(1, 50, 3):
        reset_pose(arm)
        t = (frame - 1) / 48.0
        amt = min(1.0, t * 8.0) * min(1.0, (1.0 - t) * 8.0)
        arm.pose.bones["spine"].rotation_euler.y = 0.10 * amt
        arm.pose.bones["chest"].rotation_euler.y = 0.18 * amt
        arm.pose.bones["neck"].rotation_euler.y = 0.20 * amt
        arm.pose.bones["head"].rotation_euler.y = 0.92 * amt
        arm.pose.bones["head"].rotation_euler.x = -0.04 * amt
        arm.pose.bones["head"].rotation_euler.z = 0.04 * amt
        key_all(arm, frame)

    reset_pose(arm)
    arm.animation_data.action = actions["idle"]
    bpy.context.scene.frame_set(1)
    return actions


def print_animation_evidence(arm, actions):
    """Blender-side numbers for the wave clearance and the look-back beat."""
    scene = bpy.context.scene
    arm.animation_data.action = actions["wave"]
    # The app freezes the wave at WAVE_STILL_TIME = 0.78 s of its 2.0 s clip,
    # which is frame 19.72 at 24 fps.
    scene.frame_set(19, subframe=0.72)
    bpy.context.view_layer.update()
    hand_r = arm.matrix_world @ arm.pose.bones["hand.R"].tail
    hand_l = arm.matrix_world @ arm.pose.bones["hand.L"].tail
    print(
        "EVIDENCE wave t=0.78s "
        "right_hand_blender=(%.4f,%.4f,%.4f) "
        "left_hand_blender=(%.4f,%.4f,%.4f) "
        "gltf_up_Y_delta=%.4f outward_X_delta=%.4f"
        % (
            hand_r.x, hand_r.y, hand_r.z,
            hand_l.x, hand_l.y, hand_l.z,
            hand_r.z - hand_l.z,
            hand_r.x - hand_l.x,
        )
    )

    arm.animation_data.action = actions["lookback"]
    rest_head = arm.data.bones["head"].matrix_local
    rest_chest = arm.data.bones["chest"].matrix_local
    for label, frame in (("neutral", 1), ("peak", 19)):
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        head_pb = arm.pose.bones["head"]
        chest_pb = arm.pose.bones["chest"]
        head_face = (head_pb.matrix.to_3x3() @ Vector((0.0, 0.0, -1.0))).normalized()
        chest_face = (chest_pb.matrix.to_3x3() @ Vector((0.0, 0.0, -1.0))).normalized()
        nose = arm.matrix_world @ (
            head_pb.matrix @ rest_head.inverted() @ Vector((0.0, -0.16, 1.30))
        )
        chest_front = arm.matrix_world @ (
            chest_pb.matrix @ rest_chest.inverted() @ Vector((0.0, -0.14, 0.95))
        )
        head_tip = arm.matrix_world @ head_pb.tail
        print(
            "EVIDENCE lookback %s frame=%d "
            "head_local_y_deg=%.2f chest_local_y_deg=%.2f "
            "head_face_world=(%.4f,%.4f,%.4f) "
            "chest_face_world=(%.4f,%.4f,%.4f) "
            "nose_world=(%.4f,%.4f,%.4f) "
            "chest_front_world=(%.4f,%.4f,%.4f) "
            "head_tip_world=(%.4f,%.4f,%.4f)"
            % (
                label, frame,
                math.degrees(head_pb.rotation_euler.y),
                math.degrees(chest_pb.rotation_euler.y),
                head_face.x, head_face.y, head_face.z,
                chest_face.x, chest_face.y, chest_face.z,
                nose.x, nose.y, nose.z,
                chest_front.x, chest_front.y, chest_front.z,
                head_tip.x, head_tip.y, head_tip.z,
            )
        )

    arm.animation_data.action = actions["idle"]
    scene.frame_set(1)


# --------------------------------------------------------------------------
# render + export
# --------------------------------------------------------------------------
def add_render_set():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples = 24
    scene.render.resolution_x = 720
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("PinkWorld")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = linear_rgba("#e79ab9")
    background.inputs["Strength"].default_value = 1.1
    scene.world = world

    floor_mat = material("Floor", "#eab0c7", roughness=0.85)
    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -0.002))
    floor = bpy.context.object
    floor.name = "PreviewFloor"
    floor.data.materials.append(floor_mat)

    def area(name, loc, energy, size, color):
        light_data = bpy.data.lights.new(name, "AREA")
        light_data.energy = energy
        light_data.shape = "DISK"
        light_data.size = size
        light_data.color = color
        light = bpy.data.objects.new(name, light_data)
        bpy.context.collection.objects.link(light)
        light.location = loc
        direction = Vector((0, 0, 0.95)) - light.location
        light.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return light

    area("Key", (-2.6, -3.2, 3.4), 340, 4.0, (1.0, 0.87, 0.76))
    area("Fill", (2.8, -2.4, 1.9), 150, 3.5, (0.82, 0.88, 1.0))
    area("Rim", (0.3, 3.4, 3.0), 260, 3.0, (1.0, 0.78, 0.86))

    cameras = {}
    cam_data = bpy.data.cameras.new("PreviewCamera")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 1.82
    cam_data.lens = 60
    cam = bpy.data.objects.new("PreviewCamera", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cameras["front"] = ((-0.0, -5.0, 0.84), (0.0, 0.0, 0.84))
    cameras["back"] = ((0.0, 5.0, 0.84), (0.0, 0.0, 0.84))
    cameras["threequarter"] = ((2.35, -3.15, 1.55), (0.0, 0.0, 0.82))
    return cam, cameras, floor


def render_views(cam, cameras):
    scene = bpy.context.scene
    cam_data = cam.data
    for name, (loc, target) in cameras.items():
        cam.location = loc
        direction = Vector(target) - Vector(loc)
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        if name == "threequarter":
            cam_data.type = "PERSP"
            cam_data.lens = 75
        else:
            cam_data.type = "ORTHO"
            cam_data.ortho_scale = 1.78
        scene.render.filepath = os.path.join(RENDER_DIR, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("RENDER", name, scene.render.filepath)


def hide_preview_objects():
    for obj in bpy.context.scene.objects:
        if obj.type in {"LIGHT", "CAMERA"} or obj.name == "PreviewFloor":
            obj.hide_render = True
            obj.hide_viewport = True
            obj.hide_set(True)


def export_glb(arm, mesh):
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_anim_single_armature=True,
        export_force_sampling=True,
        export_frame_range=False,
        export_optimize_animation_size=False,
        export_skins=True,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
    )
    print("EXPORT", OUT_GLB)


def print_stats(mesh, arm, actions):
    mesh.data.calc_loop_triangles()
    tris = len(mesh.data.loop_triangles)
    verts = len(mesh.data.vertices)
    print("STATS",
          "verts=%d" % verts,
          "tris=%d" % tris,
          "materials=%d" % len(mesh.data.materials),
          "bones=%d" % len(arm.data.bones),
          "actions=%s" % ",".join(sorted(actions.keys())),
          "glb_bytes=%d" % (os.path.getsize(OUT_GLB) if os.path.exists(OUT_GLB) else 0))
    try:
        with open(OUT_GLB, "rb") as handle:
            magic, version, length = struct.unpack("<III", handle.read(12))
            chunk_length, chunk_type = struct.unpack("<II", handle.read(8))
            payload = handle.read(chunk_length).decode("utf-8").rstrip("\x00 ")
        import json
        data = json.loads(payload)
        print("GLB",
              "magic=0x%x" % magic,
              "version=%d" % version,
              "bytes=%d" % length,
              "animations=%s" % [a.get("name") for a in data.get("animations", [])],
              "meshes=%d" % len(data.get("meshes", [])),
              "materials=%d" % len(data.get("materials", [])),
              "images=%d" % len(data.get("images", [])),
              "textures=%d" % len(data.get("textures", [])),
              "skins=%d" % len(data.get("skins", [])),
              "nodes=%d" % len(data.get("nodes", [])))
    except Exception as exc:  # evidence must be honest even if parsing fails
        print("GLB_PARSE_ERROR", repr(exc))


def main():
    reset_scene()
    build_materials()
    build_body()
    build_head()
    build_hair()
    arm = build_armature()
    mesh = join_character(arm)
    actions = make_actions(arm)
    print_animation_evidence(arm, actions)
    cam, cameras, floor = add_render_set()
    render_views(cam, cameras)
    hide_preview_objects()
    export_glb(arm, mesh)
    print_stats(mesh, arm, actions)
    print("DONE")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback
        traceback.print_exc()
        sys.exit(1)
