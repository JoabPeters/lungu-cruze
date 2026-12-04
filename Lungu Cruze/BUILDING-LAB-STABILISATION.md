# Lungu Cruze — Building Lab Stabilisation Specification

Status: implementation pass committed to `graphics-compatibility-audit`  
Scope: isolated mechanics prototype at `Lungu Cruze/building-interaction-test.html`  
Production game: `Lungu Cruze/index.html` is intentionally unchanged.

## Why this pass exists

The previous test build had several structural defects:
- The follow camera was reduced to an excessively short distance.
- Camera collision checks included elevator geometry, so the camera could be pushed into the cabin or blocked by the lift itself.
- The player was re-parented to the moving elevator, but the animation loop then assigned world coordinates to the player's local transform. This caused the avatar to drift or disappear while the lift moved.
- The stair interaction button directly changed the player's floor position. It did not represent physical stair traversal.
- The floor support logic had no stair-ramp support and used a very shallow fall reset threshold.

This pass addresses those causes rather than hiding them with UI changes.

## Coordinate and transform rules

- The building and elevator are children of the Three.js scene/building group.
- The elevator car's `lift.position.y` is its world-level vertical travel value.
- While the avatar is parented to `lift`, its transform is local to the car: approximately `(0, 0.18, 0)`.
- The world-space player tracking position is kept separately in `pos`, updated from the elevator car position while riding.
- On exit, the avatar is re-parented to the scene and assigned the world-space `pos`.
- Never assign world-space `pos.x/pos.y/pos.z` directly to an avatar that is still parented to the elevator.

## Camera specification

- Third-person follow distance defaults to 3.35 world units, with a controlled zoom range of 2.8–5.2.
- The camera target tracks the player's upper body, including vertical movement.
- Free look is available through yaw and pitch; pitch is bounded to avoid flipping the camera upside down.
- When movement resumes, yaw eases back behind the character's facing direction.
- When the player stops, manual look remains available.
- Camera obstruction checks exclude the elevator car and shaft geometry. While riding the elevator, the camera stays outside the cabin and follows the car vertically through the cutaway/rear viewing bay.
- This is a third-person orbit/follow camera, not a first-person camera.
- Future production work should add a proper spring arm, camera collision fade/zoom, and obstacle tests in the full city.

## Elevator specification

- Cabin footprint enlarged to approximately 3.35 × 3.35 world units.
- Cabin side and rear panels are translucent in the test scene so the player and camera remain visible.
- Camera remains in third-person outside the cabin; it should not be parented to the elevator.
- The avatar is parented to the moving car using local coordinates.
- Lift movement changes the car's world Y; player tracking position follows the car.
- Floor selection remains a test mechanic. It is not a production elevator controller yet.
- The shaft rear viewing bay is intentionally open in this cutaway prototype. A finished building should use a real shaft with camera obstruction/fade behaviour and safe cabin visibility.

## Stair traversal specification

- The old "Use stairs" teleport was removed.
- The lab now has visible switchback stair treads and landings between the three floor elevations.
- The player must move onto the stair flight with the movement joystick; the interaction button only explains/activates the stair area, it does not change floors.
- A ramp-height support approximation follows the stair flight so the player rises as they move along it.
- This is a prototype stair collision solution. Production stairs need per-step collision or a dedicated stair/ramp collider, railings, landing transitions, and animation blending.

## Falling and grounding

- Movement is gated by the grounded state; the character should not continue the walk cycle while airborne.
- Gravity is applied when no floor/stair support exists.
- The fall recovery threshold is lower and delayed, so falling is visible rather than instantly snapping to spawn.
- After falling out of the test area, the player is returned to the entrance.
- Fall damage, health, death, spectating, and respawn belong to the later survival/combat package and are deliberately not faked here.
- Jumping is not implemented in this lab. Do not advertise jump/fall damage as complete.

## Mobile controls

- Left thumb: analogue movement joystick.
- Right side: drag to rotate the camera.
- Two-finger pinch: controlled zoom.
- Sprint: hold the sprint control.
- Movement uses acceleration/deceleration and smooth character turning.
- On movement, camera yaw eases behind the character. On idle, manual camera orbit remains where the player left it.

## Known limitations — do not misrepresent

- The character is still a procedural placeholder, not a realistic rigged GLB character.
- Walk/fall poses are procedural; there is no complete animation state machine.
- Building geometry remains a simple cutaway test shell.
- Stairs use a ramp-height approximation, not production-grade step collision.
- The lift is a prototype with a transparent cutaway, not a finished enclosed lift system.
- There is no actual jump, fall damage, death, or respawn system yet.
- No automated browser/device gameplay test has been run. JavaScript syntax validation alone is not proof of correct physics or camera behaviour.

## Acceptance test checklist

Test on the Itel A200+ in landscape and on desktop:
1. Start at ground-floor spawn; camera is behind the character at a moderate third-person distance.
2. Drag to orbit around the character through a full 360 degrees without camera flipping.
3. Stop dragging; camera remains at the chosen view.
4. Move with joystick; character turns toward travel direction and camera eases behind the character.
5. Stop moving; character stops and camera does not jitter.
6. Enter the elevator; avatar remains centred inside the cabin using local coordinates.
7. Select floor 2 and floor 3; elevator, avatar and camera move vertically together.
8. Orbit camera while riding; camera stays outside the cabin and does not get trapped by cabin panels.
9. Exit on the selected floor; avatar remains at the correct world height and does not fall through the floor.
10. Approach the stairs and physically move up the visible treads; no instant floor teleport.
11. Walk off a platform; walk animation stops, falling pose appears, and recovery occurs only after leaving the playable area.
12. Check console for runtime errors and watch for flicker, clipping, frame drops and joystick capture loss.

## Branch safety

All changes in this pass are isolated to `graphics-compatibility-audit`. Do not merge into `main` until the acceptance checklist has been tested and reviewed. Keep the existing multiplayer/server code untouched during this mechanics stabilisation pass.
