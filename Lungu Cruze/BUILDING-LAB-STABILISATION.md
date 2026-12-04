# Lungu Cruze — Building Lab Stabilisation and Camera Specification

**Scope:** isolated test scene `Lungu Cruze/building-interaction-test.html`  
**Branch:** `graphics-compatibility-audit`  
**Production safety:** `Lungu Cruze/index.html`, multiplayer server and main branch are not changed by this test-scene work.

## 1. Reference reviewed: Garena Free Fire Craftland camera documentation

Official source: https://ffcraftland.garena.com/en/tutorial/fe/1-29/

The documentation distinguishes camera modes that must not be mixed together:

- **Third Person Camera:** the player can rotate the camera freely. Forward movement is camera-relative, and the character turns toward the movement direction before moving.
- **Chasing Back:** the camera stays behind the character; horizontal camera direction and character direction are coupled. Rotating the camera also turns the character.
- **Occlusion:** the documented zoomed-in option brings the camera closer when geometry blocks the view. Fixed mode does not resolve the obstruction; perspective mode uses a character outline.
- **Field of view, rotation limits and camera offset** are separate settings, not substitutes for a correct follow rig.

Lungu Cruze should implement a clean third-person follow camera as its default, with free orbit and camera-relative movement. A separate back-chasing option can be added later as an explicit camera mode. Do not force camera yaw to snap to the character every time the joystick is touched; that destroys free-look control and causes the jerky behaviour reported during testing.

This is a reference for interaction principles only. Do not copy Free Fire source code, models, animations, textures, branding or other proprietary assets.

## 2. Recent regressions and their causes

- A previous floor replacement used full-width solid slabs across the stairwell and elevator shaft. Upper floors visually and physically covered openings that must remain open.
- A code comment was placed mid-line during a replacement and commented out the remaining geometry statements on that line. This omitted parts of the building shell and stair geometry. The comment formatting regression has been corrected.
- The previous camera movement forced yaw toward the character on joystick input. This fought against the user's finger movement and felt like snapping rather than a stable camera rig.
- The lift avatar is a child of the lift car while riding. Its local transform must remain local to the car; the world-space tracking position must be kept separately.

## 3. Current corrective implementation

### Building floors and openings
- Ground floor remains a continuous base.
- Upper floor slabs are split into rectangular segments.
- The stairwell opening is left clear on floors 2 and 3.
- The elevator shaft opening is left clear on floors 2 and 3.
- The shell and stair statements are now on separate lines so comments cannot swallow geometry.

### Camera
- Camera yaw and pitch use target values; touch input changes targets rather than instantly changing the rendered camera angle.
- Camera yaw and pitch are damped each frame.
- Camera position is also smoothed toward its desired follow position.
- Pitch is clamped to prevent flipping.
- Free orbit remains available while idle.
- Movement direction is calculated relative to the current camera yaw; the character rotates smoothly toward the resulting travel direction.
- Camera yaw is not forcibly snapped behind the character at every movement input.
- Default third-person distance is 3.35 world units with a bounded zoom range of 2.8–5.2.
- The camera target uses the player's vertical position so it can track upper floors and lift travel.
- Current occlusion handling remains prototype-level. A production spring arm should use tagged wall colliders, avoid floor/door/window false positives, and smoothly shorten/restore camera distance.

### Elevator
- Cabin is larger and uses a cutaway/transparent presentation for this test scene.
- Avatar is parented to the elevator car at local coordinates while riding.
- World-space player position is updated from the lift's vertical position.
- Camera follows the world-space player position from outside the cabin.
- On exit, avatar must be re-parented to the scene and assigned its world-space position.
- This is not yet a production enclosed elevator or full collision system.

### Stairs and grounding
- Upper-floor stairwell openings are retained.
- Visible switchback treads and landings are present.
- The old floor teleport button is removed. The player must physically move across the stairs.
- The current stair support is a ramp-height approximation, not full per-step collision.
- Gravity and fall recovery exist only as test-scene behaviour.
- Jumping, fall damage, health, death, spectating and respawn are not implemented in this lab; they belong to the later survival/skills package.

## 4. Mobile input contract

- Left thumb: analogue movement joystick.
- Right thumb: drag to orbit camera.
- Two-finger pinch: adjust follow distance.
- Sprint: hold sprint button.
- Joystick movement is camera-relative.
- Character facing changes smoothly toward travel direction.
- Camera orbit must not be captured by the joystick pointer; the two controls use separate pointer regions and pointer capture.

## 5. Acceptance tests before merging

Run on the Itel A200+ in landscape and on a desktop browser:

1. Building shell is complete and visible; upper floor slabs do not cover the stairwell or lift shaft.
2. Camera begins behind the character at a comfortable third-person distance.
3. Slow short swipes produce small, smooth camera changes; long swipes orbit around the character without sudden jumps.
4. Camera pitch can move up and down without flipping.
5. Joystick forward moves relative to camera heading; character smoothly turns toward travel direction.
6. Moving does not forcibly snap camera yaw; camera follows player position smoothly.
7. Camera does not jitter against walls, floors, windows or elevator geometry.
8. Lift carries the avatar on its local transform; camera follows vertically from outside.
9. Exit from floors 2 and 3 leaves avatar standing at the correct world height.
10. Player physically walks up and down the stair flights; no teleport.
11. Falling stops the walk pose and applies gravity; recovery only occurs after leaving the playable area.
12. Browser console has no runtime errors and no touch pointer is lost during simultaneous control use.

## 6. Current limitations and honesty rules

- This is still a mechanics lab, not the completed Lungu Cruze world.
- The character is procedural placeholder geometry, not a production rigged human model.
- Stair support is approximate and needs a dedicated collider/controller.
- Lift walls are transparent/cutaway for visibility; production needs proper cabin visibility and camera obstruction/fade behaviour.
- The camera occlusion implementation is not production-ready.
- Syntax validation is not a substitute for actual browser/device playtesting.
- Do not merge this branch into `main` until the acceptance tests pass.
- Keep the multiplayer server and current production client untouched during the stabilisation phase.
