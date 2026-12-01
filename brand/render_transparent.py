"""
Transparent-background version of the rose gold logo, cropped tight with a small margin.

    blender -b brand/house-of-sahelii-logo-rose-gold.blend -P brand/render_transparent.py

The wine backdrop is hidden from the camera but still reflects in the metal, so the
rose gold keeps its warm look on any background.
"""
import os

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "_transparent_raw.png")
OUT = os.path.join(HERE, "house-of-sahelii-logo-rose-gold-transparent.png")

sc = bpy.context.scene

# GPU (OptiX on this machine), falling back to CUDA / CPU
prefs = bpy.context.preferences.addons["cycles"].preferences
for t in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = t
        prefs.get_devices()
        if any(d.type == t for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == t
            sc.cycles.device = "GPU"
            break
    except Exception:
        pass

sc.cycles.samples = 160
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.02
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.image_settings.color_depth = "8"  # 8-bit keeps pixel values untouched through the crop
sc.render.filepath = RAW

# Straight-on camera reads best as a logo mark
cam = sc.camera
cam.location = (0.0, -18.0, 3.2)
from mathutils import Vector
cam.rotation_euler = (Vector((0, 0, 2.85)) - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.dof.focus_distance = (Vector((0, 0, 2.85)) - cam.location).length

bd = bpy.data.objects.get("Backdrop")
if bd:
    bd.visible_camera = False
    bd.visible_shadow = False  # no floor shadow baked into a cut-out logo

bpy.ops.render.render(write_still=True)

# Crop to the logo with a 6% margin
img = bpy.data.images.load(RAW)
w, h = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
ys, xs = np.nonzero(px[:, :, 3] > 0.01)
pad = int(0.06 * max(xs.max() - xs.min(), ys.max() - ys.min()))
x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, w)
y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, h)
crop = px[y0:y1, x0:x1]
out = bpy.data.images.new("logo_cut", x1 - x0, y1 - y0, alpha=True, float_buffer=False)
out.pixels[:] = crop.ravel()
out.filepath_raw = OUT
out.file_format = "PNG"
out.save()
os.remove(RAW)
print("Saved", OUT, out.size[:])
