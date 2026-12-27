# Through the Lens

Open [the review player](review.html) beside [the MP4](through-the-lens.mp4). The [contact sheet](contact-sheet.jpg) shows both sides of every cut. The [shot list](../SHOT_LIST.md) defines the timing.

This is an HD motion study for the [C++ Motion Guide workflow](https://github.com/cth9191/cpp-motion-guide/blob/main/WORKFLOW.md). The Windows Direct3D render used an NVIDIA GeForce GTX 1050 Ti. The compositor samples the three project captures within the opening and the projected display geometry. FFmpeg encodes the silent output with libx264.

| Edit | Frames | Clip | Outgoing reference |
| --- | --- | --- | --- |
| Camera and separation | 0–131 | [5.5 seconds](assembly.mp4) | [Separated parts](join-1.png) |
| Optical path and iris | 132–251 | [5 seconds](aperture.mp4) | [Open iris](join-2.png) |
| Fly-through and gallery | 252–359 | [4.5 seconds](gallery.mp4) | Hold frames 336–359 |

## Review before finishing

Keep camera moves and timing from the clips. Use the two join frames to check alignment across edits. For the final look, use brushed metal, dark rubber ribs, blue edge lighting and a warm reflection on the front glass. Keep the web screenshots separate from generation so typography stays intact. The review copy uses the student and intern role in the profile. The live page renders titles in HTML.

The MP4 is a standalone guide. The web edition uses a white opening and closing stage, blue highlights, and a dark middle sequence. On the homepage, the three panels open the corresponding project previews. The complete six-project gallery follows immediately. The 4K finishing pass remains separate.

## Rebuild on Windows

Use the x64 Native Tools command prompt with FFmpeg and FFprobe on PATH. From the portfolio root, with cpp-motion-guide revision 59217c675c8528a8ebcd5c2c71b4d9f5f5cad00d in .motion/cpp-motion-guide and the project dependencies installed, run in PowerShell

```powershell
New-Item -ItemType Directory -Force .motion/cpp-motion-guide/films/lens
Copy-Item docs/new-design/motion/film.cpp .motion/cpp-motion-guide/films/lens/film.cpp
Push-Location .motion/cpp-motion-guide
python doctor.py
python guide.py lens
Pop-Location
node docs/new-design/motion/compose.mjs
```

The first render uses green mattes. The compositor runs the compiled film again to read uncompressed pixels and writes the finished guide. The three review excerpts and join frames are exports of the current edit.

## Web edition

The web cut uses AI-generated product imagery. The opening light sweep leads to a side-angle camera shot. The compositor projects the separated equipment onto individual depth layers and uses the Direct3D aperture matte inside the detailed iris housing. Frames 335–359 carry the live preview buttons over the three projected 1.6 m screens. Their centers follow the final 35 mm camera at 5.5 m. The review MP4 includes the title and labels. The site supplies these in HTML.

Run these commands from the portfolio root after preparing the original guide dependencies. The studio script uses a separate copy of the engine and applies the web material shader. The web encode omits text and uses short keyframe intervals for reverse seeks.

```powershell
python docs/new-design/motion/studio.py
Push-Location .motion/studio
python guide.py lens
Pop-Location
node docs/new-design/motion/compose.mjs --web
node docs/new-design/motion/compose.mjs --review
```
