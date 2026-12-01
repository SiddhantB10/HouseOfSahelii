"""
House of Sahelii logo, 3D in rose gold.

Rebuilds the whole scene from nothing: the arch ("house") and the serif S, a rose gold
material, a wine studio backdrop, softbox lights and a camera. Run inside Blender
(Scripting tab > Open > Run) or headless:

    blender -b -P brand/logo_build.py -- --render

The arch is the exact outline of the logo in src/components/Nav.tsx (SVG viewBox
-10 -24 420 640, stroke 26). 100 SVG units = 1 Blender metre.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
OUT_DIR = HERE
BLEND_PATH = os.path.join(OUT_DIR, "house-of-sahelii-logo-rose-gold.blend")
PNG_PATH = os.path.join(OUT_DIR, "house-of-sahelii-logo-rose-gold.png")
FONT = r"C:\Windows\Fonts\timesbd.ttf"  # closest installed face to Cormorant Garamond SemiBold

S = 0.01


def P(x, y):
    """SVG point -> Blender point: centred on x, standing in the XZ plane, base on the floor."""
    return Vector(((x - 200) * S, 0.0, (590 - y) * S))


def clear_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for b in list(coll):
            if b.users == 0:
                coll.remove(b)


def build_arch():
    # anchor, left handle, right handle (None = straight line to the neighbour)
    pts = [
        ((20, 590), None, None),
        ((20, 260), None, (20, 160)),
        ((170, 70), (120, 110), (185, 58)),
        ((200, 20), (195, 45), (205, 45)),
        ((230, 70), (215, 58), (280, 110)),
        ((380, 260), (380, 160), None),
        ((380, 590), None, None),
    ]
    n = len(pts)
    cu = bpy.data.curves.new("ArchCurve", "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(n - 1)
    sp.use_cyclic_u = True
    for i, (a, hl, hr) in enumerate(pts):
        bp = sp.bezier_points[i]
        A = P(*a)
        prev, nxt = P(*pts[i - 1][0]), P(*pts[(i + 1) % n][0])
        bp.co = A
        bp.handle_left_type = bp.handle_right_type = "FREE"
        bp.handle_left = P(*hl) if hl else A + (prev - A) / 3
        bp.handle_right = P(*hr) if hr else A + (nxt - A) / 3
    cu.resolution_u = 48
    cu.bevel_depth = 0.145
    cu.bevel_resolution = 10
    cu.use_fill_caps = True
    ob = bpy.data.objects.new("Logo_Arch", cu)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def build_s():
    td = bpy.data.curves.new("S_Text", "FONT")
    td.body = "S"
    td.font = bpy.data.fonts.load(FONT, check_existing=True)
    td.size = 3.3 * 2.12 / 1.72  # S cap height matches the logo (about 2.1 m)
    td.align_x = "CENTER"
    td.extrude = 0.12
    td.bevel_depth = 0.04
    td.bevel_resolution = 6
    td.resolution_u = 24
    ob = bpy.data.objects.new("Logo_S", td)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.radians(90), 0, 0)
    ob.location = (0, 0, 1.235)
    return ob


def rose_gold():
    m = bpy.data.materials.new("RoseGold")
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.90, 0.46, 0.36, 1)  # rich, pink rose gold
    b.inputs["Metallic"].default_value = 1.0
    if "Specular Tint" in b.inputs:
        b.inputs["Specular Tint"].default_value = (1.0, 0.70, 0.62, 1)
    # Very faint polishing variation so highlights look like real metal
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.0
    noise.inputs["Detail"].default_value = 8.0
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = 0.14
    mr.inputs["To Max"].default_value = 0.17
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], b.inputs["Roughness"])
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"])
    return m


def backdrop():
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    bd = bpy.context.active_object
    bd.name = "Backdrop"
    bd.scale = (30, 30, 1)
    bd.location = (0, 4, -0.15)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.subdivide(number_cuts=40)
    bpy.ops.object.mode_set(mode="OBJECT")
    inv = bd.matrix_world.inverted()
    for v in bd.data.vertices:  # bend the back half up into a seamless studio sweep
        w = bd.matrix_world @ v.co
        if w.y > 1.0:
            t, r = w.y - 1.0, 4.0
            ang = min(t / r, math.pi / 2)
            extra = max(t - r * math.pi / 2, 0)
            v.co = inv @ Vector((w.x, 1.0 + r * math.sin(ang), r * (1 - math.cos(ang)) + extra - 0.15))
    bpy.ops.object.shade_smooth()
    wine = bpy.data.materials.new("Wine")
    p = wine.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.018, 0.002, 0.007, 1)  # brand wine, deep
    p.inputs["Roughness"].default_value = 0.7
    bd.data.materials.append(wine)


def world():
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("World")
    sc.world = w
    wn = w.node_tree
    wn.nodes.clear()
    wo = wn.nodes.new("ShaderNodeOutputWorld")
    bg = wn.nodes.new("ShaderNodeBackground")
    grad = wn.nodes.new("ShaderNodeTexGradient")
    mp = wn.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, math.radians(-90), 0)
    tco = wn.nodes.new("ShaderNodeTexCoord")
    cr = wn.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.45
    cr.color_ramp.elements[0].color = (0.02, 0.005, 0.01, 1)
    cr.color_ramp.elements[1].position = 0.75
    cr.color_ramp.elements[1].color = (1.0, 0.86, 0.78, 1)
    wn.links.new(tco.outputs["Generated"], mp.inputs["Vector"])
    wn.links.new(mp.outputs["Vector"], grad.inputs["Vector"])
    wn.links.new(grad.outputs["Fac"], cr.inputs["Fac"])
    wn.links.new(cr.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.45
    wn.links.new(bg.outputs["Background"], wo.inputs["Surface"])


def lights():
    sc = bpy.context.scene

    # Lights stay out of the shot; they still show up as reflections in the metal.
    def area(name, loc, w, h, energy, color=(1, 0.93, 0.88), aim=(0, 0, 2.8), camera_visible=False):
        L = bpy.data.lights.new(name, "AREA")
        L.shape = "RECTANGLE"
        L.size, L.size_y = w, h
        L.energy, L.color = energy, color
        o = bpy.data.objects.new(name, L)
        sc.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (Vector(aim) - o.location).to_track_quat("-Z", "Y").to_euler()
        o.visible_camera = camera_visible
        return o

    area("Key_Softbox", (-5.5, -6.5, 6.0), 4.0, 6.0, 2000)
    area("Fill_Softbox", (6.5, -5.0, 3.0), 3.0, 5.0, 700, (1, 0.88, 0.85))
    area("Top_Strip", (0, -1.5, 10.0), 1.2, 8.0, 1100)
    area("Rim_Left", (-4.5, 3.0, 4.5), 1.0, 6.0, 650, (1, 0.75, 0.7))
    area("Rim_Right", (4.5, 3.0, 4.5), 1.0, 6.0, 650, (1, 0.75, 0.7))
    area("Front_Card", (1.2, -23, 6.5), 9.0, 5.0, 3200, (1, 0.9, 0.84), aim=(0, 0, 2.6), camera_visible=False)


def camera():
    sc = bpy.context.scene
    cd = bpy.data.cameras.new("Cam")
    cd.lens = 85
    cam = bpy.data.objects.new("Camera", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = (2.6, -17.5, 4.0)
    d = Vector((0, 0, 2.85)) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cd.dof.use_dof = True
    cd.dof.focus_distance = d.length
    cd.dof.aperture_fstop = 5.6


def render_settings(samples=384):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    # Clean viewport preview: denoise from the first sample instead of showing raw grain
    sc.cycles.use_preview_denoising = True
    sc.cycles.preview_denoising_start_sample = 1
    sc.cycles.preview_samples = 64
    sc.render.resolution_x, sc.render.resolution_y = 1600, 2000
    sc.render.filepath = PNG_PATH
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Punchy"  # keeps the metal's colour from washing out
    except Exception:
        pass
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.get_devices()
        for t in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
            try:
                prefs.compute_device_type = t
            except Exception:
                continue
            if any(dv.type == t for dv in prefs.devices):
                for dv in prefs.devices:
                    dv.use = True
                sc.cycles.device = "GPU"
                break
    except Exception:
        pass


def build():
    clear_scene()
    arch, s = build_arch(), build_s()
    m = rose_gold()
    for o in (arch, s):
        o.data.materials.clear()
        o.data.materials.append(m)
    backdrop()
    world()
    lights()
    camera()
    render_settings()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print("Saved", BLEND_PATH)


if __name__ == "__main__":
    build()
    if "--render" in sys.argv:
        bpy.ops.render.render(write_still=True)
        print("Rendered", PNG_PATH)
