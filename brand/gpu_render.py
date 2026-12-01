import bpy
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "OPTIX"
p.get_devices()
for d in p.devices: d.use = (d.type == "OPTIX")
sc = bpy.context.scene
sc.cycles.device = "GPU"
sc.cycles.samples = 160
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.02
print("DEVICES:", [(d.name, d.type, d.use) for d in p.devices])
