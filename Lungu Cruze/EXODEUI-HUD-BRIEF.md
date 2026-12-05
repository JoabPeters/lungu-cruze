# ExodeUI brief — Lungu Cruze mobile HUD

Use ExodeUI for the game's 2D interface layer only. Do not replace the Three.js 3D world, character controller, physics, camera, collision, vehicle or elevator simulation.

## Goal
Design a polished, mobile-first third-person open-world HUD for Lungu Cruze, inspired by familiar mobile action-game ergonomics but with original Lungu Cruze visual identity. Keep touch targets comfortable on a 4 GB Android phone and responsive on desktop.

## Screens and states
1. Gameplay HUD: left floating analogue joystick; right half reserved for camera drag; compact top status strip; contextual action prompt that appears only near an interactable.
2. Door interaction: one contextual OPEN DOOR / CLOSE DOOR action.
3. Window interaction: one contextual OPEN WINDOW / CLOSE WINDOW action for the specific nearest window only.
4. Elevator lobby: CALL LIFT and then BOARD LIFT when the cabin is present and its doors are open.
5. Inside elevator: a clean, uncluttered cabin view with floor buttons G, 2, 3, plus EXIT LIFT. Keep the character visible; do not cover the character with UI.
6. Vehicle interaction: contextual ENTER VEHICLE / EXIT VEHICLE prompt.
7. Pause/settings: graphics presets, sensitivity sliders, camera distance, audio and control layout.

## Interaction and motion
- Use spring-based transitions for prompts and panels, but keep motion subtle and disable/reduce motion when requested.
- Buttons need clear idle, pressed, disabled and selected states.
- Joystick should respond continuously to pointer/touch position and return smoothly to centre on release.
- The right-side camera area must remain unobstructed by HUD buttons.
- Context prompts must be driven by actual game state supplied by the Three.js app, not simulated UI-only state.
- Add accessibility: readable contrast, labels, large touch areas, no tiny text.

## Visual direction
Premium open-world game interface, dark translucent panels, warm gold accent, restrained borders, crisp readable typography, minimal clutter. Avoid copying any game's logos, artwork, exact screen layout or proprietary assets.

## Technical handoff
Export the ExodeUI .exode file and web runtime output. Integrate only the UI component/runtime into the existing web client. The existing game code remains authoritative for movement, camera, object proximity, door/window state, lift position and floor state. ExodeUI events call the existing game callbacks; they must not create a second movement or physics system.

## Acceptance checks
- Test on the Itel A200+ at portrait and landscape sizes.
- Test desktop mouse and keyboard.
- Ensure the joystick works with multitouch while the other finger drags the camera.
- Ensure one window action changes only the targeted window.
- Ensure elevator floor buttons only work while the player is inside the lift.
- Verify no UI element blocks the camera drag region or essential scene view.
