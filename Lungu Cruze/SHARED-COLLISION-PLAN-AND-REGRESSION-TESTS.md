# Lungu Cruze shared collision plan

Status: design gate before collision/stair/lift rewrites. Scope: the two offline Building Lab and Smart Camera experiments only. The multiplayer city in index.html/server.js is out of scope and must remain unchanged.

## Audit review and disagreements

The audit's eight headless-Chromium findings are consistent with the inspected branch source:
- Smart Camera starts at z=10.8 while its old blocked() rejects z>7.55, so the player is trapped at spawn.
- Both pages declare isPhone after orientationCheck is first called; this throws a temporal-dead-zone ReferenceError and prevents the remaining initialization.
- Lift boarding uses proximity/door state without requiring the car to be at the same landing.
- The Building Lab stair support uses a max-style floor selection that prevents descending.
- Floor support is a broad rectangular test and does not subtract the lift shaft.
- Camera arm minima (1.45 / 1.35) can exceed free space and the lift cabin.
- Initial yaw/spawn setup faces the avatar away from the entrance.

Important qualifications:
- The supplied patch only changes smart-camera-experiment.html. It does not fix the same phone initialization defect in building-interaction-test.html. We corrected the declaration order in both pages.
- The patch's new blocked() is still a page-local hard-coded shell test, not the shared collision system required by this plan. It is a temporary spawn-unblocking fix only.
- The report says each window has independent state; code inspection supports that. It does not establish that upper-floor interaction works: nearestWindow() explicitly filters to level 0 in the inspected code, so upper-floor windows remain non-interactable.
- The report lists floor 3 stairs, lift landing doors, interior wall collision, lift call-floor selection, prompt height checks and reset state as code-reading findings, not browser-confirmed behavior. They must be treated as hypotheses until a test reproduces them.
- “The two flights occupy the same footprint” is supported by the inspected stair placement: both flights are built around x=-4.3 and overlap the same x/z region in the source. The actual walkability needs a test.
- The audit's “keep all of index.html and server.js” is a scope recommendation, not proof those files are correct; they were explicitly not tested. We will not modify them.

## Shared collision architecture

Create one module, `collision-world.js`, that owns the collision representation and query API. Both player movement/grounding and camera obstruction must query this exact world. No second ad-hoc blocked() or camera-only blocker list is allowed after migration.

### World representation

- Static solid volumes: axis-aligned boxes (walls, columns, lift shaft walls, closed landing-door panels, cabin walls), with stable IDs, layer tags and optional vertical ranges.
- Walkable surfaces: explicit finite rectangles/polygons with height and surface ID. Floor slabs are split around stair and lift openings; an opening is absence of a surface, not a special-case hole in a giant floor.
- Ramps/stairs: walkable ramp surfaces defined by footprint, start/end heights and direction. Individual stair treads can be represented as stepped surfaces if needed, but the player must move continuously and never be teleported to a floor.
- Dynamic geometry: doors and lift/cabin/landing-door volumes update their transforms and enabled state in the same world. The lift car is a moving platform with a local cabin coordinate frame.
- Collision layers: player capsule, camera sphere, interactable query, and non-blocking visual-only geometry. Visual meshes do not automatically become colliders.

### Shared API

- `world.overlapCapsule(capsule, filter)`: initial penetration and depenetration.
- `world.sweepCapsule(capsule, displacement, filter)`: continuous movement with sliding and stable contact normals; subdivide only where required for ramp transitions.
- `world.findSupport(capsuleFootprint, previousY, maxStepUp, maxDrop)`: nearest valid support surface under the footprint, including ramp height, without snapping through openings or selecting a floor above the player.
- `world.sweepSphere(cameraPivot, desiredCameraPosition, radius, filter)`: camera boom obstruction using the same solids; return a safe point with margin. Camera collision must not use an arbitrary minimum arm longer than available free space.
- `world.queryInteractables(capsule, range, verticalTolerance)`: height-aware door/window/lift/stair prompts.

All coordinates use world space and metres. A single player capsule definition is shared by movement and interaction. Camera collision uses a small sphere swept from the shoulder pivot to the desired camera point. The camera's orbit, easing, shoulder offset and movement-triggered recentre behavior remain owned by Smart Shoulder Camera; only its obstruction query is replaced.

### Movement and lift rules

1. Resolve player motion against solids with capsule sweep and wall sliding.
2. Resolve support using explicit surfaces. A floor opening provides no support. Ramps produce continuous height. Descending chooses the closest support below the previous foot position within maxDrop.
3. Stairs are physical ramps/treads; no floor-index teleport.
4. Lift boarding requires: player at a landing, matching car floor within tolerance, matching landing door and car door open, and clear doorway. Boarding is a short collision-aware transition into the cabin, not a floor change.
5. During travel, player is parented to the moving car platform; cabin collision is active for the player. On arrival, the correct landing door opens; player exits through a clear doorway and returns to world space.
6. Camera uses the same collision world in and outside the lift. Cabin camera mode may shorten the boom naturally, but never disables obstruction checks.
7. Door/window state remains per object. Door panels are dynamic colliders; window interaction and prompt selection use vertical tolerance.

## Browser regression test matrix

Use Playwright + Chromium against a local static server. Each test must use the actual page and actual input/events; only test setup may position the player at a named fixture. Add a visible test report and assert numeric positions/state, not merely that the page rendered. Run desktop Chromium tests and a touch-emulation viewport; actual Android touch/multitouch still requires device validation.

| ID | Audit bug / risk | Browser assertion |
|---|---|---|
| C01 | Spawn trapped by shell bounds | Load Smart Camera; press W and joystick-equivalent input; player position changes and player can reach entrance approach. |
| C02 | Phone HUD script stops at isPhone TDZ | Emulate Android phone in portrait and landscape; no page errors; joystick and sprint exist/visible; portrait guidance appears only in portrait. |
| C03 | Board from wrong floor | Place player at ground landing while car is on floor 2; attempt board; player remains at ground and boarding is rejected. |
| C04 | Stairs cannot be walked down | Walk up first flight then reverse; foot height decreases continuously to lower landing; no snap or stuck upper support. |
| C05 | Support over lift shaft | Place player footprint wholly over shaft opening; findSupport returns no floor; player falls to the next real support or is contained by shaft walls. |
| C06 | Camera through rear wall | Orbit so desired camera is behind rear wall; camera sphere sweep keeps camera on player side with a positive clearance. |
| C07 | Camera outside lift cabin | Board lift and rotate through 360 degrees; camera remains inside cabin free volume and does not cross cabin walls. |
| C08 | Wrong initial facing | Reset; avatar faces entrance and camera starts behind avatar, not between avatar and entrance. |
| C09 | Floor 3 stairs unreachable (code-reading finding) | Walk both switchback flights from ground to floor 3 without teleport; assert continuous Y and correct landing. |
| C10 | Stairs overlap footprint (code-reading finding) | Traverse both flights; assert the second flight has a distinct footprint and no unintended shortcut/fall. |
| C11 | Interior/shaft/lift walls lack player collision | Sweep player into each wall type; capsule never penetrates beyond collision tolerance. |
| C12 | Call Lift always goes to ground | Call from floor 2 and floor 3; car arrives at caller's landing and matching landing door opens. |
| C13 | Prompts ignore height / upper windows unavailable | Stand on upper floors near upper windows/lift; correct prompt appears; ground-floor objects do not steal prompt. |
| C14 | Reset leaves lift car upstairs | Move car to upper floor, reset; player, car and doors return to documented initial state. |
| C15 | Camera recentres to walking direction rather than camera-relative travel | Orbit camera, hold sideways/back relative to camera; avatar follows camera-relative vector and recentres smoothly behind actual travel direction without orbiting. |
| C16 | Per-window state regression | Open one window; adjacent windows remain closed; close/reopen independently. |

## Delivery gates

- Gate A: apply safe spawn/HUD initialization fixes only. No collision rewrite.
- Gate B: implement collision-world module and its unit-level geometry tests; verify identical world data is consumed by player and camera.
- Gate C: migrate support, movement, stairs, doors and lift; add/enable C03–C16.
- Gate D: run the full Playwright suite on desktop Chromium and touch emulation. Report pass/fail/blocked separately.
- Gate E: test on the Itel A200+ in portrait and landscape. Report real-device results separately from emulation.

Do not delete either prototype, merge into the multiplayer game, or touch main until all gates pass. Preserve the Smart Shoulder Camera orbit/recentre constants and feel; tune only after regression tests capture its current behavior.
