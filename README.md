# demo disappointment

## Goal

Watch a CS2 demo in the browser, on the machine's CPU and RAM, without launching the CS2 client. The picture should look 1:1 with CS2.

That goal is not met yet. The current browser picture is a reconstruction.

Public copy of a CS2 Cache demo viewer experiment. Local demos, Steam IDs, recordings, and extracted game files are not included. Copy `clip.example.json` to `clip.json` and point it at your own demo and Steam ID. Set `CS2_CONTENT` to your local `game/csgo` folder.

## donk POV using CS Stats & Demos

Open donk POV.bat launches a separate Chrome session with local CS2 archives and the FACEIT Cache demo from Downloads. Allow about a minute for the map to load. The clip comes from clip.json: currently ticks 73330–73852 of round 12, Steam ID STEAM_ID. Space pauses playback, M toggles game sound and K toggles the optional input overlay. Closing the window ends the session. Playback uses the experimental sub-tick camera described below. Cache’s A door is cut out of the static map and swung from the demo’s door keys, so it is closed at the start of this clip and open after tick 73653.

To move to another clip, run python clips.py to list that player’s kills, write the chosen demo, map, Steam ID, round, tick range, label and reserve into clip.json, then python prepare_clip.py. That rebuilds perspective, HUD, command and door files. The HUD reads inventory, kit, team and weapon from that perspective file. Reserve ammo stays in clip.json because this demo parser reports reserve as 0. The export name is `{label}-{map}-Prediction.mp4`, with de_cache written as Cache.

donk-Cache-Prediction.mp4 is the 1920×1080 60 fps export with stereo game audio at 48 kHz. The renderer stretches the 4:3 world and first-person weapon cameras to fill the widescreen frame. The HUD stays at its original screen coordinates. To render again run python omar/web/launch.py --render --predict from this folder. This replaces that MP4. The previous tick-sampled camera is kept as donk-Cache-PlayerPOV.mp4. Browser playback is a reconstruction. The radar adds living opponents only on ticks where the demo records a spot by the selected team. Grenades and the bomb are omitted. The magazine and controls use local/input.json from hud_data.py. Reserve ammo is the clip.json value, three for this donk recording. The scoreboard has no profile pictures or initials. The launcher loads Stratum 2 Bold and Black from the public Steam CDN into browser memory on each run. Internet access is needed for those fonts. Demo and match data stay local. Earlier renders including donk-Cache-Stereo.mp4 are preserved. A new clip needs python prepare_clip.py before the HUD matches that player.

The current POV uses the recorded white dot crosshair, donk’s viewmodel offsets 68 / 2.5 / 2 / -1.5, and the right-side inventory from this clip. The scene shader approximates a 70% digital vibrance setting. The camera translation is corrected with the fire_bullets origins and smooth residuals between shots. Sub-tick view angles from the demo reconstruct aim between server updates, and recorded punch is used for shot kick. Compared with the original CS Demo Manager recording, median camera error on world features fell from 2.41 px to 0.93 px. That recording was made with TrueView off (`cl_demo_predict 0`). CS Demo Manager’s Video setting and the CSdmPOV watcher now force TrueView on (`cl_demo_predict 1`) for later recordings. No public GitHub project reimplements Valve TrueView. The experimental camera is not Valve TrueView and does not rerun client-side movement prediction. Drawing other players 3.67 ticks behind the local clock did not improve the camera match. Enemy models still sit smaller and darker than in the CS2 recording, and their screen position still differs. donk-comparison.mp4 places the original recording, the baseline browser camera and the prediction camera side by side. Run python perspective.py from this directory to regenerate the POV metadata. For changes to minimap or scene source, run bun build-local.mjs from omar/web.

Sound is reconstructed from game events using the local CS2 archives. It does not include player voice chat. The export mixes sound independently of rendering speed using omar/web/pov-audio.js. To rebuild that module from omar/web run bun build pov-audio.js --target browser --outfile local/pov-audio.js. Run python check_sound.py there to compare audio levels with the recorded firing ticks. The previous silent export is kept as donk-Cache-Stratum2.mp4.

The separate omar folder is based on https://github.com/Kieren-Foenander/cs-stats-and-demos at 87d13d9, with its license in omar/LICENSE. Local changes adapt particle shaders for Direct3D, skip complex skin paint on 16-sampler devices, and limit three-layer detail normals. The viewer uses its upstream public WebAssembly build and configuration, local JS built with Bun, and local CS2 VPKs. No Steam sign-in or demo upload is required. The server on 127.0.0.1 port 8139 only serves the local viewer. Use the launcher to supply the files and POV automatically.

## Earlier prototype

Double-click Open Cache Replay.bat to start or reopen http://127.0.0.1:8138/. Use a WebGL2 browser. Space pauses playback, the timeline scrubs and X-ray shows living players through walls. This standalone viewer does not launch CS2 or use the recording pipeline.

Cache-Textured.mp4 is the 1080p30 silent export. Cache-3K.mp4 preserves the original 720p geometry preview. Both use the same FACEIT Cache demo from Downloads, ticks 73330–73852, at 64 ticks/s. Only the area around this camera path is prepared for the textured viewer.

The local server reads installed CS2 resources on startup. Set CS2_CONTENT to the local game/csgo directory if Steam moves. The map and pak01 files must match the prepared geometry. No remote services are used. Keep this local project private. Three.js 0.180.0 license is in package/LICENSE.

## Rebuilding

- python prepare.py reads world/maps/de_cache.glb, matches materials with Source2Viewer-CLI and rebuilds public/surfaces.bin and bindings.json. Restart the server after rebuilding. The existing glTF was made with the CLI from de_cache.vpk using -e vmap_c -o world --gltf_export_format glb.
- python demo.py rebuilds this fixed clip with project-local demoparser2 and system pandas.
- python test.py saves four inspection frames. python controls.py tests interactive playback. python render.py overwrites Cache-Textured.mp4. All three require the server and Playwright with Chrome. Export also needs FFmpeg.
- The previous geometry-only source is preserved in geometry.js and geometry.html. bake.py and group.py are for that version only.

## Rendering limits

The viewer samples local albedo textures at 512 square per layer and the irradiance and direct-shadow maps at 4096 square. It uses the original sky cubemap, fragment tints and selected decals. Layer blending, lighting response and exposure approximate Source 2. Some props lack lightmap coordinates or a matching material. Distant scenery, foliage, glass, normal maps, reflections, native weapon and character animations, prediction, effects and audio are incomplete or absent. The second opponent is obscured near the kill. X-ray can help inspect positioning.
