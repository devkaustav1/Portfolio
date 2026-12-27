"""Render the hero loop and Part 1 at 48 fps from the original vectors, per screen shape.

The original scenes are drawn on a 1280x720 stage. Instead of cropping the
landscape master, this redraws every frame through a virtual camera that keeps
the character (and later the folder) inside a phone or tablet shaped frame.

    python tools/render_responsive.py phone            # both clips
    python tools/render_responsive.py wide             # original landscape framing
    python tools/render_responsive.py tablet --stills 0,60,110,200,288 --output DIR

Needs the dependencies described in tools/README.md.
"""
from __future__ import annotations

import argparse
import functools
import inspect
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "grid-source"))
import render  # noqa: E402

ca = render.opening.ca
FPS, FRAMES, LOOP = 24, 312, 72
SAMPLES = 2  # drawings per original frame: 48 real frames per second
# size: output pixels. idle: stage units visible across the idle loop.
# limits: narrowest and widest the camera may go. fill: subject share of frame.
VARIANTS = {
    "wide": {"size": (1920, 1080), "crf": 22},
    "compact": {"size": (1280, 720), "crf": 23},
    "phone": {"size": (720, 1440), "idle": 700, "limits": (560, 840), "fill": 0.94, "folder": 600, "end": 420},
    "tablet": {"size": (1080, 1440), "idle": 900, "limits": (760, 1000), "fill": 0.84, "folder": 760, "end": 560},
}
IDLE_CENTRE = (901.0, 353.0)  # character position in the uncentred V7 loop
FULL = (0, 0, 1280, 720)


def widen(art):
    """Let full-stage fills and the city wipe cover areas outside 1280x720."""
    if getattr(art, "_responsive", False):
        return
    rect, trail = art.rect, getattr(art, "trail", None)
    art.rect = lambda x, y, w, h, *a, **k: rect(*((-2500, -2500, 6280, 5720) if (x, y, w, h) == FULL else (x, y, w, h)), *a, **k)
    if trail:
        def tall_trail():
            for dy in (-1080, 0, 1080):  # streaks repeat every 1080 units
                art.c.save()
                art.c.translate(0, dy)
                trail()
                art.c.restore()
        art.trail = tall_trail
    if art is render.opening:
        source = inspect.getsource(art.scene)
        wipe = "[(0,0),(edge+390,0),(edge+180,216),(edge+280,168),(edge-9,720),(0,720)]"
        assert wipe in source
        exec(source.replace(wipe, "[(-2500,-900),(edge+390+487,-900),(edge+390,0),(edge+180,216),(edge+280,168),"
                                  "(edge-9,720),(edge-9-471,1620),(-2500,1620)]"), art.__dict__)
    art._responsive = True


def setup(clip, frame):
    art = render.opening if frame < LOOP else render.five
    widen(art)
    art.looping, art.clear = clip == "loop", False
    art.J = frame
    art.F = float(art.fmap(frame))
    if frame >= LOOP:
        art.t = float(art.timing(max(0, art.F)))
    else:
        p = art.phase()
        art.t = art.mix(.89 + .085 * art.sin(p * 3) + .052 * art.sin(p * 7), .54, art.ramp())
    art.half, art.fine = art.dots("747477", 8, 1.55), art.dots("89878b", 5, .7)
    return art


def bounds(frame):
    """Character bounding box and head position in stage units."""
    art = setup("part1", frame)
    surface = ca.RecordingSurface(ca.CONTENT_COLOR_ALPHA, None)
    art.c = ca.Context(surface)
    art.hero()
    x, y, w, h = surface.ink_extents()
    return x, y, x + w, y + h, *art.local(-2, -91), art.track()[2]


@functools.lru_cache(None)
def camera_path(name):
    v = VARIANTS[name]
    aspect = v["size"][0] / v["size"][1]
    smooth = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
    boxes = np.array([bounds(i) for i in range(FRAMES)])
    cx, cy = (boxes[:, 0] + boxes[:, 2]) / 2, (boxes[:, 1] + boxes[:, 3]) / 2
    width = np.maximum(boxes[:, 2] - boxes[:, 0], (boxes[:, 3] - boxes[:, 1]) * aspect) / v["fill"]
    width = np.clip(width, *v["limits"])
    # In close-ups that cannot fit the whole body, keep the face in frame.
    head_x, head_y, scale = boxes[:, 4], boxes[:, 5], boxes[:, 6]
    margin = 62 * scale
    cx = np.minimum(cx, head_x - margin + width / 2)
    cy = np.minimum(cy, head_y - margin + width / aspect / 2)
    path = np.stack([cx, cy, width], 1)
    pad = 24
    kernel = np.exp(-.5 * (np.arange(-pad, pad + 1) / 8) ** 2)
    kernel /= kernel.sum()
    path = np.stack([np.convolve(np.pad(path[:, k], pad, mode="edge"), kernel, "valid") for k in range(3)], 1)
    frames = np.arange(FRAMES)
    story = np.array([setup("part1", i).F for i in frames])
    to_folder = smooth(124, 145, story)[:, None]
    zoom = v["folder"] + (v["end"] - v["folder"]) * smooth(150, 159, story)
    path = path * (1 - to_folder) + np.stack([np.full(FRAMES, 640.), np.full(FRAMES, 364.), zoom], 1) * to_folder
    start = smooth(0, 40, frames)[:, None]  # leave the idle framing gradually
    return np.array([*IDLE_CENTRE, v["idle"]]) * (1 - start) + path * start


def draw(name, clip, frame):
    v = VARIANTS[name]
    w, h = v["size"]
    if clip != "loop":
        frame = min(frame, FRAMES - 1)
    if name in ("wide", "compact"):
        return render.draw("loop" if clip == "loop" else "part1", frame).tobytes()
    if clip == "loop":
        cx, cy, units = *IDLE_CENTRE, v["idle"]
    else:  # frame may fall between two original frames
        path = camera_path(name)
        cx, cy, units = (np.interp(frame, np.arange(FRAMES), path[:, k]) for k in range(3))
    art = setup(clip, frame)
    surface = ca.ImageSurface(ca.FORMAT_ARGB32, w, h)
    ctx = ca.Context(surface)
    ctx.translate(w / 2, h / 2)
    ctx.scale(w / units, w / units)
    ctx.translate(-cx, -cy)
    ctx.set_line_join(1)
    ctx.set_line_cap(1)
    art.c = ctx
    art.scene()
    surface.flush()
    return bytes(surface.get_data())


def page_corners(name, frame):
    """Where the blank sheet's corners land, as fractions of the video frame."""
    v = VARIANTS[name]
    w, h = v["size"]
    cx, cy, units = camera_path(name)[frame]
    art = setup("part1", frame)
    F, mix, span = art.F, art.mix, art.span
    a = span(127, 147)
    lx, ly = art.local(-41, 20)
    angle = mix(mix(art.track()[3] - 87, -6, a), 0, span(142, 159))
    z = mix(.484 * art.track()[2], 2.35, a) + span(151, 161) * 4.9
    ox = mix(lx, 640, a) - 188 * np.sin(a * np.pi)
    oy = mix(ly, 364, a) + 91 * np.sin(a * np.pi)
    s, c = np.sin(np.radians(angle)), np.cos(np.radians(angle))
    out = []
    for x, y in ((-97, -64), (97, -64), (97, 65), (-97, 65)):
        px, py = ox + z * (x * c - y * s), oy + z * (x * s + y * c)
        out.append([round(float((px - cx) / units + .5), 4), round(float((py - cy) / (units * h / w) + .5), 4)])
    return out


def encode(name, clip, output, workers):
    import imageio_ffmpeg
    w, h = VARIANTS[name]["size"]
    sw, sh = (1920, 1080) if name == "compact" else (w, h)  # scaled down from the full drawing
    target = output / f"Grid-V7-{'Fall-Loop' if clip == 'loop' else 'Part-1'}-{name}.mp4"
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgra",
           "-s", f"{sw}x{sh}", "-framerate", str(FPS * SAMPLES), "-i", "-", "-an",
           "-vf", f"scale={w}:{h}:flags=lanczos:out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709",
           "-color_trc", "bt709", "-color_primaries", "bt709", "-c:v", "libx264", "-preset", "slow",
           "-crf", str(VARIANTS[name].get("crf", 23)), "-g", "8", "-bf", "0", "-movflags", "+faststart", str(target)]
    count = (LOOP if clip == "loop" else FRAMES) * SAMPLES
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder, ProcessPoolExecutor(workers) as pool:
        for data in pool.map(functools.partial(draw, name, clip), (i / SAMPLES for i in range(count)), chunksize=6):
            encoder.stdin.write(data)
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("FFmpeg failed")
    print(f"{target.name}: {count} frames, {target.stat().st_size / 1e6:.1f} MB", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("variant", choices=VARIANTS)
    parser.add_argument("--output", type=Path, default=ROOT.parent / "public/assets/videos")
    parser.add_argument("--stills", help="comma separated Part 1 frames to save as PNG instead of encoding")
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if args.variant not in ("wide", "compact"):
        print(args.variant, "page corners", json.dumps({f: page_corners(args.variant, f) for f in (288, 293)}))
    if args.stills:
        from PIL import Image
        for frame in map(int, args.stills.split(",")):
            data = draw(args.variant, "part1", frame)
            Image.frombytes("RGBA", VARIANTS[args.variant]["size"], data, "raw", "BGRa").convert("RGB").save(args.output / f"{args.variant}-{frame:03}.png")
        return
    for clip in ("loop", "part1"):
        encode(args.variant, clip, args.output, args.workers)


if __name__ == "__main__":
    main()
