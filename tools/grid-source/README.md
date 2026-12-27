# Outside the Grid  /  Kaustav Dev

Extract the whole ZIP. Open **Review.html** in Chrome to play the three supplied masters and inspect a particular frame. The page reads local MP4s and needs no server. The preview is a clip viewer. Your Antigravity website is separate.

## Video files

| Master | Frames at 24 fps | Use |
|---|---:|---|
| masters/Grid-V7-Fall-Loop.mp4 | 0–71 · 3 s | Silent centred hero |
| masters/Grid-V7-Part-1.mp4 | 0–311 · 13 s | Freefall, ink, wormhole, TOP SECRET folder and blank portfolio paper |
| masters/Grid-V4-Part-2.mp4 | 0–239 · 10 s | Close the folder after the portfolio, parachute, duck and landing |

All masters are 1920 × 1080 H.264. The two story clips contain stereo AAC audio. Use these masters to preserve the delivered appearance. The V7 files were rebuilt from the original raw frames with the original encoding settings and audio. V4 is the original export.

## Render on Windows with WSL, or on Linux

The easiest tested environment is Debian with system Python 3.13, Pycairo 1.27, Pillow 11.1, NumPy 2.2, SciPy 1.15, DejaVu Sans Bold and FFmpeg with libx264. In a Debian or Ubuntu shell, change to the extracted Grid directory. In WSL, Windows drives start under /mnt/c. Install dependencies once.

```sh
sudo apt update
sudo apt install -y python3 python3-cairo python3-numpy python3-scipy python3-pil ffmpeg fonts-dejavu-core
/usr/bin/python3 render.py loop --preview
```

The preview renders to preview/ at 960 × 540. For the full-resolution versions run any of these commands.

```sh
/usr/bin/python3 render.py loop
/usr/bin/python3 render.py part1
/usr/bin/python3 render.py part2
/usr/bin/python3 render.py all
```

The renderer writes to output/ and leaves masters/ intact. Repeating the same command overwrites that output. The program streams frames into FFmpeg, so you do not need the original multi-gigabyte BGRA caches. Rendering takes time. Progress prints every 24 frames.

For native Python environments use requirements.txt with Python 3.11–3.13, a working Cairo installation and ffmpeg on PATH. The renderer accepts Pycairo or cairocffi. The supplied font is in fonts/ with its licence. The render uses the installed font by family name. A different font, Cairo rasterizer or encoder may produce small differences, particularly in labels and edges.

## What to edit

The artwork is drawn in Python with Cairo paths. There is no external rig, AI video model, After Effects project or stock illustration pack required. Art coordinates are based on a 1280 × 720 stage rendered at 1.5×. Pixel offsets in render.py are at 1920 × 1080.

| Location | Controls |
|---|---|
| render.py — draw | Clip selection and the V7 horizontal correction. OFFSET is 430 pixels. EASE_FRAMES is 42. |
| art/opening.py | Loop and Part 1 frames 0–71. Edit phase, ramp, track, poses, trail and scene for motion, paper and the city reveal. |
| art/five.py | Part 1 frames 72–311. See sky, drop, splash, tunnel, orbs, folder, cover, extras and joke. |
| art/four.py | Part 2 frames 0–44. The renderer passes global frames 312–356. |
| art/v2.py | Part 2 frames 45–239. The renderer passes local frame + 168. See chute, impact, hero and offer. |
| art/bits.py | Part 2 comic overlays. fx receives the same internal frame as v2. |
| audio/audio6.py and audio/sound4.py | Sound synthesis and event timing for Parts 1 and 2 respectively. |
| original/ | Historical source snapshots, patch scripts and encoding commands for provenance. These expect old paths and intermediate files. Use render.py for new builds. |

To change the glasses, pen or clothing consistently, edit the drawing functions such as head, hero, limb and hand across the four active scene modules. Palette constants are near the top of each. Search for ef3f2f or TOP SECRET to find the accent and folder lettering. Change track for position, scale and rotation. Change poses for limb motion. Some definitions replace earlier ones, so edit the last active definition.

## Sound

Use audio/mix1.wav and audio/mix2.wav as the full stereo mixes. The folder audio/cues contains 32 individual 48 kHz WAV effects, cues.json, the JavaScript helper and usage notes. The two generator scripts each produce a full score from their own version of the story. This wrapper selects the correct half from each and overwrites the mixes and cue files. Back up manual audio edits first.

```sh
/usr/bin/python3 rebuild_audio.py
/usr/bin/python3 render.py all
```

For scroll playback keep the videos muted and enable the sound helper on a user gesture. For ordinary playback the MP4 already contains the mix. Avoid playing both simultaneously.

## Transparent frames and website handoff

The ZIP includes full-canvas transparent WebP frames under alpha/loop and alpha/part1. Each sequence runs from 000.webp through 071.webp. To regenerate after editing, run the following command. Results go to output/loop and output/part1.

```sh
/usr/bin/python3 render.py alpha
```

Draw at (0, 0) on a shared 1920 × 1080 canvas with a #242424 background. Both sequences already include the V7 centring. Remove old V6 offsets. The opening WebPs contain foreground artwork only. For the city wipe, switch to the opaque Part 1 master at frame 41 before the wipe begins. The transparent images alone omit the city.

Use the same viewport transform for the loop and the first Part 1 frame. Loop frame 0 and Part 1 frame 0 share a pose. Frame 71 naturally leads into 0. Switching at an arbitrary loop phase can still jump. Synchronize to the boundary or match phase in the website. Expand the mask independently. Use a single visible character layer. Let the baked camera movement take over during Part 1. Match the last paper frame with the portfolio section and reserve Part 2 for the end.

SHA256SUMS lists the files in the distribution. From this directory run sha256sum -c SHA256SUMS before editing to check integrity.
