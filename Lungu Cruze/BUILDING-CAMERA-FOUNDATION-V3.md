# Lungu Cruze — Building and Camera Foundation v3

Branch: `graphics-compatibility-audit`  
Target: `Lungu Cruze/smart-camera-experiment.html`  
Production/main branch: unchanged.

## Scope of this implementation

This revision responds to the 126-second Itel A200+ gameplay recording. The sampled frames showed the camera intersecting the stair underside and upper-floor geometry, the player getting visually obscured near stairs, and the elevator interaction remaining in a "board lift" state without a clearly verified ride.

The following changes are committed to the isolated experiment.

## Larger building footprint

- Building side boundaries expanded from approximately ±6.8 to ±10 world units.
- Front and rear boundaries expanded from approximately ±5 to ±8.
- Ground-floor slab expanded to 19.4 × 15.5 units.
- Upper-floor slab segments expanded while retaining the stairwell and elevator openings.
- Entrance, upper front wall, front windows, trim, collision boundaries, spawn and floor support footprint updated to match the expanded footprint.
- Rear shell gap closed with a wall segment.
- Elevator and stair coordinates remain at their established positions to avoid breaking the existing interaction layout.

## Spring-arm camera obstruction handling

- Added a Three.js raycaster from the player camera target to the desired camera position.
- Static building geometry is used as the obstruction set; moving lift and the transparent shaft placeholder are excluded.
- If a wall, stair or floor intersects the camera arm, the desired camera position is shortened before the obstruction.
- Camera arm shortening is faster than restoration, so the camera reacts promptly when blocked and eases back out after the obstruction clears.
- Existing camera yaw/pitch smoothing, free orbit and zoom are retained.
- This is a lightweight prototype spring arm, not a complete commercial third-person camera collision system. It needs runtime checks for false positives from windows, trim, floor edges and stair meshes.

## Elevator state machine

The elevator now has explicit states:
- `idle`: doors open at the current floor.
- `closing`: doors animate inward.
- `moving`: car moves toward the selected floor after doors close.
- `opening`: doors animate outward after arrival.

Additional behaviour:
- Door panels interpolate smoothly rather than snapping between open and closed positions.
- Floor selection and call controls request state transitions rather than directly moving the lift.
- Boarding is only accepted when the lift doors are fully open.
- Boarding follows a two-stage eased path through the doorway and into the cabin instead of instantly parenting the character at the cabin centre.
- The character is parented to the moving lift only after the boarding path completes.
- Exit is blocked until the lift is idle at a floor and its doors are fully open.
- During travel, the character's local position remains fixed inside the cabin while world tracking follows the lift.

## Known limitations and next acceptance checks

The source passes JavaScript syntax validation. That does not prove that the new collision, boarding, elevator travel, or camera behaviour works in a live browser. The following still require actual device testing:

1. Walk around the expanded building and confirm the entrance/windows/stairs/lift remain reachable.
2. Walk to the elevator from its lobby, wait for the doors to open, and board. Confirm the character visibly crosses the threshold.
3. Select floor 2; confirm doors close, lift travels, doors open, and character remains inside.
4. Exit only after the doors open. Confirm the character stands on the correct floor.
5. Repeat for floor 3 and return to ground.
6. Orbit the camera around the stairwell and lift; confirm it shortens before geometry instead of passing through floors or stairs.
7. Check camera restoration after leaving an obstruction; it should ease outward without snapping.
8. Watch for collision false positives and frame-rate drops on the Itel A200+.

Do not merge this branch into `main` until these checks pass. The experiment remains a prototype: procedural character, approximate stair support, no production-grade rigidbody physics, and no finished game world.
