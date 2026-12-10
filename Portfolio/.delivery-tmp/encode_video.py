"""Encode the captured journey frame sequence to H.264 MP4 using Blender's FFmpeg."""
import bpy
import glob
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:]
FRAMES, OUT = argv[0], argv[1]
files = sorted(glob.glob(os.path.join(FRAMES, "frame-*.jpg")))
assert files, f"no frames in {FRAMES}"
print("ENCODING", len(files), "frames ->", OUT)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 12
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.ffmpeg.codec = "H264"
scene.render.ffmpeg.constant_rate_factor = "HIGH"
scene.render.ffmpeg.ffmpeg_preset = "GOOD"
scene.render.ffmpeg.audio_codec = "NONE"
scene.render.filepath = OUT

seq = scene.sequence_editor_create()
strip = seq.sequences.new_image(name="journey", filepath=files[0], channel=1, frame_start=1)
for f in files[1:]:
    strip.elements.append(os.path.basename(f))
scene.frame_start = 1
scene.frame_end = len(files)
scene.render.use_sequencer = True
bpy.ops.render.render(animation=True)
print("DONE filepath:", scene.render.filepath)
