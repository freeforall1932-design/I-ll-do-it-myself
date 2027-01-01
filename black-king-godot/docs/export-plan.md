# Export plan: browser build and desktop apps

Status: planning. The export presets and helper script are in place. Builds are not
produced yet, because the Godot 4.8 export templates cannot be downloaded from the
build sandbox. They must be installed on a PC with the Godot editor.

## Goals (in order)
1. **Browser build** that anyone can open from a link, playable with keyboard and touch.
2. **Windows `.exe`**, one file with the game data inside.
3. **Linux binary**, same code, cheap to add once the first two work.

Licensing and store listings are out of scope here (deferred until after the demo).

## What the sandbox can and cannot do
| Step | Here (sandbox) | On a PC with Godot 4.8 |
|---|---|---|
| Project imports, tests, smoke sim | yes | yes |
| Export presets recognised | yes (checked: each preset reaches the template step) | yes |
| Export templates (web, Windows, Linux) | no: download host blocked | yes, one click in the editor |
| Build the `.wasm` / `.exe` | no | yes |
| Preview in browser | serve a folder, only after a build exists | yes |

## Steps
### A. Install templates (once, on the PC)
1. Open the project in the Godot 4.8 editor.
2. Editor > Manage Export Templates > Download and Install (4.8-stable).

### B. Browser build
1. Run `tools/export_builds.sh web` (or Project > Export > Web > Export Project).
   Output: `builds/web/index.html` plus `.wasm`, `.pck`, `.js`.
2. Test locally: `tools/export_builds.sh serve`, then open `http://localhost:8080`.
   Phone on the same Wi-Fi: use the PC's LAN address and port 8080.
3. Share: upload the `builds/web/` folder to a static host (itch.io HTML upload works, or
   GitHub Pages from a separate branch). Keep the folder out of `main`.

Settings already in `export_presets.cfg`:
- Threads **off**, so the page needs no special cross-origin headers and works on any static host.
- Canvas resize: adapts to the window.
- Export size: expect about 20–40 MB. Check the first load on a phone over mobile data.

### C. Windows `.exe`
1. Run `tools/export_builds.sh windows`. Output: `builds/windows/BlackKingSequel.exe`.
2. Pack is embedded (`binary_format/embed_pck=true`), so the single `.exe` runs alone.
3. Test on a clean Windows user account (no Godot installed).
4. Expect a SmartScreen or antivirus warning for an unsigned app. Options: sign it later
   (paid certificate), or ship a zip with a short note.

### D. Linux (optional)
`tools/export_builds.sh linux` → `builds/linux/BlackKingSequel.x86_64`. Mark executable.

## Risks and open questions
- **Web performance on low-end phones:** not measured. Mitigation: smaller textures, lower
  draw counts, or a "lite" setting. Needs a real phone test.
- **Touch layout:** verified by geometry tests only (no overlaps, on screen). A real touch
  test is still needed.
- **Audio:** the game has no audio yet. Browsers block sound until the first tap, so add a
  "tap to start" step once audio exists.
- **Save data:** the browser build stores saves in browser storage, not in a file. Clearing
  site data erases best scores. The desktop build writes under the Godot user folder.
- **Signing and distribution:** unsigned Windows app; no installer yet (a zip is enough for
  the demo).
- **Engine size:** each export carries the Godot engine. This is normal for Godot.

## Decisions needed from you
1. Do you have Godot 4.8 installed on your PC? (Needed for steps A–D.)
2. Where should the browser build be hosted: itch.io, GitHub Pages, or only the LAN for now?
3. Windows: zip of the `.exe`, or an installer later?

## Files
- `black-king-godot/export_presets.cfg`: Web, Windows Desktop and Linux presets.
- `black-king-godot/tools/export_builds.sh`: export and serve helper (`web`, `windows`, `linux`, `all`, `serve`).
- `builds/` (repo root): output folder, git-ignored.
