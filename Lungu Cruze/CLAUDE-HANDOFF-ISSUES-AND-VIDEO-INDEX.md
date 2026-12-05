# Lungu Cruze — Consolidated Gameplay Issue Brief for Claude

Repository: https://github.com/JoabPeters/lungu-cruze  
Active experiment branch: `graphics-compatibility-audit`  
Important: the production `main` branch has intentionally been left untouched during these experiments.

## Project goal

Build a polished, responsive third-person 3D open-world game called Lungu Cruze. Current testing is on an Itel A200+ Android 15 phone with 4 GB RAM and Chrome. The phone reports WebGL 1 and WebGL 2 support, with ANGLE / Mali-G57 / OpenGL ES 3.2. The older Windows 7 PC reports WebGL 1 but WebGL 2 unavailable. Keep the mobile device as the primary graphics/gameplay test target and preserve a WebGL1-compatible fallback where practical.

The user prefers free tools and browser-based development, with work split between PC and phone.

## Main issues reported throughout testing

### 1. Character and movement
- Early character was a primitive capsule/box-like figure, not the desired believable human character.
- Character movement felt heavy, short or unnatural; the user wants responsive mobile-game movement with a familiar universal left joystick.
- Character rotation should follow movement direction naturally, with smooth acceleration and deceleration.
- Character sometimes appeared to walk in mid-air after leaving a roof. Falling, landing, jumping and death/respawn must be coherent gameplay mechanics, not accidental floating.
- Character disappeared or fell out of view on upper floors. Floor support, stair traversal, collision and vertical positioning need to be reliable.

### 2. Third-person camera
- User liked the Smart Shoulder Camera experiment: third-person camera behind the character, free orbit, gentle recentering behind the character when movement resumes, and zoom.
- Earlier camera was too far away, then too close; user prefers a close over-the-shoulder view, not first-person and not a camera inside the character.
- Camera rotation felt too strong/heavy/glitchy. Reduce sensitivity and smooth rotation without input lag.
- Camera must follow player position vertically as well as horizontally, including stairs, jumps and elevators.
- Camera must not start in front of the character.
- Camera should not clip through floors, stairs, walls or ceilings; it should shorten its spring arm smoothly when obstructed and ease back out.
- During free-look, player can orbit 360 degrees. When movement resumes, gently return behind the character after a short delay; provide a recenter control.
- Camera inside an elevator must show enough of the cabin and character, not just a wall or the outside of the building.

### 3. Mobile controls and layout
- Landscape is the intended phone gameplay orientation. The previous portrait overlay was confusing and landscape layout did not consistently reflow.
- Android landscape should lay out the entire HUD and controls correctly; tablets/desktops should remain responsive and not be forcibly rotated.
- Universal left joystick must remain visible in landscape. Right-side drag area controls camera orbit. Pinch zoom should be restrained and configurable.
- Controls should not overlap the status panel, instructions, sensitivity slider, or interaction prompts.
- Touch controls should use pointer/touch capture robustly, with dead zones and sensible sensitivity.

### 4. Doors and windows
- Initially, all windows opened together rather than only the targeted window.
- Each door/window must have its own independent state, pivot, animation and interaction target.
- Interact prompts should appear only when the character is close enough and facing/reaching the object.
- Door should swing sufficiently wide and not simply rotate around the wrong point.
- Windows should slide/hinge realistically and independently.
- Doors/windows should not open through walls or when player is far away.

### 5. Building and floors
- Initial building was too small and visually primitive. The camera had insufficient space to orbit.
- Upper floors must have continuous walkable floors, valid openings at stairwells/elevator shaft, guardrails where needed, and no accidental gaps.
- No doors should appear floating on roof/upper walls without a sensible access point.
- Stairs should be physically traversed with continuous elevation, not teleport the player to another floor.
- Player should remain visible and supported on every floor.
- Interiors should be spacious enough to rotate the camera and inspect the environment.
- Building geometry and collision must agree; no invisible walls, missing slabs or false camera collision.

### 6. Elevator — highest-priority unresolved interaction
The user repeatedly reported that the lift did not work naturally:
- Character previously teleported or passed into the lift rather than visibly walking through the doorway.
- Elevator cabin and room were too small for camera movement.
- Camera did not follow vertically with the lift or showed only walls.
- Lift buttons sometimes only displayed a message and did not complete a full journey.
- The character could disappear or fall when changing floors.
Required full flow:
1. Call elevator to the player's floor.
2. Wait for car arrival.
3. Doors open fully.
4. Character visibly walks through the open doorway into the cabin.
5. Doors close.
6. Lift travels smoothly to selected floor.
7. Doors open after arrival.
8. Character exits onto the correct floor.
9. Player and camera remain correctly positioned throughout.
No teleporting through closed doors; no exit before doors open; no character falling through the floor.

## Recent implementation state — do not assume verified

A separate file exists:
`Lungu Cruze/smart-camera-experiment.html`

On branch `graphics-compatibility-audit`, recent commits added:
- expanded building shell/floor footprint and adjusted entrance/windows/upper-floor support;
- a basic raycast spring-arm camera obstruction check;
- explicit elevator states (`idle`, `closing`, `moving`, `opening`);
- animated door panels;
- eased two-stage boarding path;
- exit gating until elevator is at a floor and doors are open;
- aligned upper floor opening with lift shaft.

The file passed a JavaScript syntax check only. **This does not mean runtime behaviour is verified.** There are likely geometry/collision edge cases to inspect. The latest gameplay recording has not been conclusively confirmed to be from this exact latest commit. Do not merge to `main` until tests pass.

Latest code file:
https://github.com/JoabPeters/lungu-cruze/blob/graphics-compatibility-audit/Lungu%20Cruze/smart-camera-experiment.html

Latest foundation notes:
https://github.com/JoabPeters/lungu-cruze/blob/graphics-compatibility-audit/Lungu%20Cruze/BUILDING-CAMERA-FOUNDATION-V3.md

## Requested engineering approach

1. Start by reading the current experiment and original project files. Do not blindly rewrite the entire project.
2. Reproduce the current bugs from the recordings and inspect the exact code paths.
3. Establish a small test scene with explicit player physics, floor support, stairs, elevator, and camera.
4. Separate player physics/movement, camera, interaction targeting, building geometry, and elevator state into clear modules/functions.
5. Add debug overlays for player coordinates, floor index, grounded state, elevator state, camera obstruction hit, and current camera distance.
6. Add automated checks where feasible, then manually test on the Itel A200+ in landscape.
7. Keep all new work on the development branch. Preserve working code and do not touch `main` until the user approves.
8. Avoid adding external paid services or paid assets. Check asset licenses.
9. Do not claim a fix works merely because the file parses. Report what was changed, what was actually tested, and what remains unverified.

## Video evidence

The user has six gameplay recordings available in this conversation:
- `59182.mp4` — 82 seconds
- `59202.mp4` — 102 seconds
- `59213.mp4` — 111 seconds
- `59234.mp4` — 127 seconds
- `59263.mp4` — 72 seconds (most recent recording discussed)
- `Screen_Recording_20261204_183415.mp4` — 115 seconds

These videos are not currently hosted in this GitHub repository. The user should download the files from the ChatGPT conversation and attach them directly in Claude, or upload them to a file-sharing location and share those URLs. Do not pretend the filenames are public links.

## Claude's immediate task

Review this brief and current branch, then propose a safe test-first repair plan. Prioritise camera collision/vertical follow, player movement/floor support, and a fully working elevator flow. Before editing, identify the exact code sections and explain the minimal changes. Preserve the user's preferred Smart Shoulder Camera feel.
