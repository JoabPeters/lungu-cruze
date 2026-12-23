# Lungu Cruze graphics compatibility and asset upgrade plan

## Current repository audit

Repository: JoabPeters/lungu-cruze
Default branch: main
Existing development branch: graphics-compatibility-audit

The current client is in `Lungu Cruze/index.html`. It loads Three.js r128 from a CDN and creates the city, shop rooms, player characters and cars procedurally from primitive geometries. The player character is assembled from boxes, spheres and cylinders. Buildings are boxes. Vehicles are built from box bodies and cylinder wheels. The camera is a PerspectiveCamera with a fixed follow distance; pointer drag changes yaw and pitch, but there is no wheel/pinch zoom implementation.

The server is `Lungu Cruze/server.js`, using Node.js and ws. It handles player movement messages, car ownership/entry, powers, chat and proximity snapshots. `package.json` lists only ws. Service worker is `Lungu Cruze/sw.js`.

## Confirmed development-device graphics report

User's Windows 7 / Chrome 109 report:
- WebGL 1 available.
- Context: WebGL 1.0 / OpenGL ES 2.0.
- ANGLE renderer: Intel HD Graphics through Direct3D9Ex.
- Shader profile: vs_3_0 / ps_3_0.
- No WebGL 2 support is shown in the submitted report.
- DDI 10.1, WDDM 1.1; Intel driver 9.17.10.4229 dated 2015.
- Approximate total graphics memory 1,546 MB (not necessarily dedicated VRAM).

Do not assume WebGL 2 is available on this development machine. Ask for a separate WebGL 2 report only if needed. Keep a WebGL 1-compatible preview/test path for this old machine while targeting modern WebGL 2-capable player devices in a separately validated build. Do not upgrade the current client blindly to Three.js r163+, because current Three.js WebGLRenderer requires WebGL 2 and removed WebGL 1 support in r163.

## Visual asset strategy

Replace placeholder procedural geometry incrementally with real, legally usable 3D models:
- Humanoid characters: rigged GLB/GLTF, realistic anatomy, detailed faces, real clothing and animations.
- Vehicles: complete GLB/GLTF models with wheels, glass, bodywork and interior details where feasible.
- Buildings: modular architectural kits and complete models with doors, windows, balconies, roof detail and real interiors.
- Materials: PBR textures appropriate to each target render path.

Potential asset sources to evaluate, not blindly trust:
- https://ara3dgen.com/
- https://www.mixamo.com/
- https://grab3d.com/
- https://3dassets.dev/
- https://polyhaven.com/
- https://3dvalley.com/library

For each chosen asset, verify download availability, topology, file size, texture references, rig/animation compatibility and exact license/attribution requirements. Do not assume all assets on one marketplace share the same licence. Do not hotlink production assets from a third-party web viewer; store vetted assets in the project or reliable object storage.

## Camera improvement

Implement configurable follow camera zoom:
- Desktop mouse wheel zoom.
- Mobile two-finger pinch zoom, without breaking joystick or one-finger look.
- Min/max distance and smoothing.
- Character inspection zoom in the lobby.
- Prevent camera collision/clipping where practical.
- Keep a first-person option as a later feature.
- Preserve current third-person follow behavior.

## Safe implementation sequence

1. Preserve current main branch and all game functionality.
2. Build a separate visual test scene/route showing one real character, one real building, one real vehicle and camera zoom.
3. Verify model loading, scale, material textures, animations, console errors and performance.
4. Test compatibility on the user's WebGL 1 machine and a modern WebGL 2 browser/device. Do not claim modern quality can run on old hardware until tested.
5. Only then replace assets in the live game in small reviewable commits.

## Non-negotiable constraints

- Zero budget for now. No paid subscriptions or assets without explicit approval.
- Do not use GTA/Free Fire copyrighted models, logos, characters or extracted assets.
- Do not claim features are tested unless actually tested.
- Preserve multiplayer server and existing game systems.
- Provide low/medium/high quality settings for supported devices.


## Confirmed Android test-device graphics report (2026-11-30)
User supplied WebGL Report screenshots from the Itel A200+ running Chrome on Android 15:
- WebGL 1: supported.
- WebGL 2: supported.
- Platform: Linux armv81; browser UA reports Android 10 (the browser-reported UA platform string may not reflect the Settings Android version).
- Renderer: ANGLE (ARM, Mali-G57, OpenGL ES 3.2).
- Antialiasing: available.
- WebGL 2 context reports OpenGL ES 3.0.

This confirms the phone can be used for both WebGL 1 compatibility and WebGL 2 mobile testing. Keep WebGL 1 fallback for the Windows 7 PC; test the phone with the actual renderer selected by the client. WebGL 2 availability does not by itself guarantee high frame rates or sufficient memory for large scenes. Start with the low mobile preset and benchmark real gameplay before raising quality. The foundation test lab reports whether its renderer is WebGL 1 or WebGL 2 in the status line.
