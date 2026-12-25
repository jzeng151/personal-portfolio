# Night Visits: does each world need its own engine?

**Recommendation, 15 December 2026.** Keep Three.js. Give each project its own rules for how things are drawn, how the camera moves and what changes when a visitor acts. Keep the telescope, the way back, keyboard controls and recovery when 3D fails consistent. Start with Betwixt and Between: two different treatments of the same square make both artistic contrast and unnecessary redraws easy to see.

**Follow-up:** [Open the local comparison](../explore/studio.html) or [read the measurements](night-visits-studio.md). The observations about the working copy below describe the original edition, before the Studio experiments.

The distinction matters. A custom *lighting system* can decide how light bounces through a room while Three.js still draws it. A custom *renderer* can also bypass Three.js entirely, controlling the graphics hardware directly. Both approaches have produced working browser projects. The second makes sense when the experience depends on a particular technical capability, not simply because the artist wants a different look.[1][8][15]

## Two browser scenes to compare first

I opened both demos in Chromium and inspected their rendered opening views. The technical explanations below come from the creators and source code. These are not speed measurements.

**[Afterlight — walk into the drained pool](https://afterlight-piscine-des-ormes.openai.chatgpt.site/).** Thomas Ricouard’s Astra experiment kept Three.js for the geometry, cameras and WebGL drawing. A custom C++ program calculated bounced daylight ahead of time. The browser handles changing reflections and the flashlight. Press **G** in the pool to compare bounced light on and off: look at the tiles in shadow, not the sunlit patches.[1][2]

What I'd borrow is *where the detail goes*. Water stains follow the windows; rust appears under fittings. The artist asked for a ceramic texture without shine so the highlights could move as you walked. The first playable workshop reportedly took 28 minutes; a later lighting calculation alone took about 41 minutes. The opening image was a target for repeated review, not the finished result of a single request.[1]

**[Noxe Pixel Engine — try Streetcar](https://pixel.noxestudio.com/?scene=Streetcar).** Daniel Jankulovski uses Three.js too. The scene is drawn on a small grid with stepped light and hard shadows. The renderer outlines breaks in depth, highlights certain edges, limits colors and enlarges the result without smoothing. It aligns an orthographic camera to the grid; that camera keeps objects the same apparent size as they move farther away.[3][4][12]

The Streetcar’s lit windows, roof edges and dark pavement stay readable as clusters of pixels. The closest equivalent in our garden would be the amber window, chicken, roof and path. We should not assume the same camera trick will survive our forward movement: our perspective camera deliberately makes the workshop grow as you approach it. Test the trip, not just the postcard.

## What the other experiments tell us

| Experiment | What the creator documented | What I’d take from it |
| --- | --- | --- |
| **Atlantis** · a genuine from-scratch browser renderer | Claude Code produced a procedural city on WebGPU without a 3D library. The creator supplied a visual specification, eight concept images, an earlier project to learn from, six review shots and a separate visual critique. The creator reports about 28 fps on Low at 660 × 378 on a Galaxy A16.[15][16] | Borrow the art brief and repeatable views. A small download does not guarantee a cheap frame. Those figures are for one device, not a prediction for this portfolio. |
| **web-planet** · orbit to mountains | The Claude Code project uses custom WebGPU to keep terrain stable over a huge change in scale. The creator limits free flight to 30 m above ground because close terrain lacks rocks, plants and textures. Tests and fixed comparison shots are part of the workflow.[8] | A reason to go custom would be a continuous orbit-to-soil descent. SoilSense needs a legible field comparison; a deliberate transition to a survey can serve that better. |
| **Hyperion atlas** · many destinations | The creator reports that a Blender trailer looked better than the playable version. The mobile build loads one location at a time and performance mode drops the reflection camera. The creator still called out weak water, fire and distant scenery after repeated reviews.[6][7][14] | Ask for a browser link and walk to the weakest angle before accepting a clip as evidence. Load only the destination in use. |
| **LXSTNGHT** · seven fly-throughs | Filip Zrnzevic kept the camera, controls, effects and audio wiring, using material names to tell a shared engine how to treat different objects. The pieces vary in polish and performance.[5] | Share the trip. Leave the treatment of surfaces to the world. These fly-throughs demonstrate reuse, not proof that one art style fits every project. |
| **Brice Deguigne’s portfolio** · a room with a wet floor | Light was computed in Blender and saved on surfaces. A static floor reflection failed when the camera moved, so the desktop version updates it at lower resolution; on phones the reflection is frozen. His camera barely moves.[10] | Precompute light for fixed sets. Do not freeze a pond reflection across a large camera move just because it worked in a nearly stationary room. |
| **Paint / Lab** and **Sketching the Impossible** | One attaches brushstrokes to surfaces and preserves lettering as you orbit. The other pairs sketch and painted textures on simple geometry, revealing color on interaction.[9][13] | Illustration can be part of the objects themselves. Keep marks attached to the world, and let a visitor’s choice change them. |
| **Kōenji Station** · Tokyo in two eras | Norio lets the visitor switch years in the same station. The repository credits real sky, metal and ground assets; the creator cautioned that the browser version was not well optimized.[17][18][19] | For Betwixt, keep one landmark aligned across histories. For renshuu, recognizable local materials and signs matter more than an enormous city. |

## What I verified in this working copy

I opened the local `explore/` version, not the classic desktop homepage or a deployment. I rendered all five projects in Chromium at 1200 × 750, Balanced quality, reduced motion, using SwiftShader software WebGL. I inspected the market for Betwixt, the shop street for renshuu, Earthrise for SoilSense, the drawing table for PopEngine and the garden route for Doodle-Do. These checks establish composition and behavior at those views, **not** animation smoothness or performance on a physical phone.

**The difference between setting and style.** Earthrise already looks like an observation through an instrument. The shopping street and Twin Peaks market have very different stories, yet both arrivals lead the eye between warm, glowing stalls toward a bright central landmark. The garden has a pixel chicken and blocky flowers, but many surfaces still share the soft glow and gradients of the other worlds. I would keep the places and change what their materials, edges and movement communicate.

**Resolution-only control.** I replayed all four Doodle-Do stops at the original canvas size and at 400 × 250 enlarged without smoothing, with the same camera, layout and HTML controls. Both opened the remix editor and returned to the workshop. Coarser pixels helped the distant roof and mountains read as steps, but swallowed thin trim and broke the pond highlights into flecks. Up close, the chicken already had a strong pixel silhouette. This was a disposable browser override, not an implementation of Noxe’s method or a change to the app.

**The most useful discovery was behind the door.** I drew a red stroke on frame one, saved the local `.doodledo` file and verified that the drawing changed. After closing the editor the same crop of the workshop sign was pixel-identical. Choosing Mint changed the sign. The reason: the editor holds actual frame data and timing (`worlds/remix.js:12–29`), while `worlds/visit.js:275–291` passes a color and `worlds/scenes/lagoon.js:339–370` draws a separate chicken on its own clock. This need not be a bug in the existing brief. It is a stronger opportunity than adding more scenery.

## Art direction to test, not an approved redesign

| Project | Rules for the image | What the visitor should see happen |
| --- | --- | --- |
| **Doodle-Do** | A pixel-animated garden, with chunky wisteria clusters, limited violet and amber shades, stepped water glints and a crisp sprite. Keep the path through depth. | Draw a stripe on one frame, change the speed, close the editor. The **actual edited frame** flashes at the right point on the workshop sign. When motion is off, show the selected frame. Keep the true palette on the sprite even if the garden is color-graded. |
| **SoilSense** | Photographic Earth, layered clouds and a dark, tactile window frame. On approach, switch deliberately to a clearly illustrated survey. | Hold the same field boundary and scale while switching crop rotations. No photorealistic invented evidence of crop performance. |
| **PopEngine** | A planner’s physical scale model. Expose cut card edges, taped street lines, removable stage and pool of desk light. | Move the event inside. The street footprint clears and the visible permit requirement changes. |
| **Betwixt and Between** | A painted storybook. Keep the fountain and paving aligned; change pigment, missing objects and wear rather than just tinting the same shot. | Wipe from market to ruins. Follow one object into its story and return at the same viewpoint. |
| **renshuu** | A rain-soaked street drawn like an animation background. Soft distant buildings, crisp shop lettering, restrained reflections and a human-height view over the counter. | Read the sign, try the phrase and see the order take shape. The scene should help someone find the words, not make them hunt for the shop. |

## How to judge the experiment

1. **Agree on two frames per world before writing more rendering code:** the first impression and the result of acting. Add a midpoint and a phone crop for the first two worlds. Ricouard used different references for orbit, entry and landing; Atlantis reviewed fixed viewpoints and moving frames.[11][16] Compare the real browser against those targets, with one review for the look and another for the visitor task.
2. **Test the split in Betwixt.** Compare the full market and ruins with a half-wipe at exactly the same pose. Keep the subject and story intact. Time the same two art treatments with and without caching, both at rest and in motion.
3. **Choose different constraints elsewhere.** In Doodle-Do compare the current garden with a pixel-authored version, not just a smaller canvas. Use the same editable animation for preview, sign and save. In SoilSense, keep Earthrise and concentrate on the satellite interior. Leave crop comparison graphic. Do not build a planet-scale terrain engine merely to connect two shots.
4. **Decide on the renderer only after the comparison.** Can a new visitor tell the projects apart without their titles, find the action, see what changed and return? Check phone and desktop, motion on and off, keyboard, illustrated fallback, time to first action and long frame stalls during travel. Compare at the same quality and drawing size on actual hardware. If a specific effect still fails, isolate that one effect and measure a custom alternative against it.

### Where the implementation would fit

The existing local viewer is already a small custom engine on top of Three.js. `worlds/projects.js:3–58` chooses different scene builders; `worlds/worlds.js:602–635` loads them on demand. `worlds/observatory.js:11–72` owns a shared camera and renderer for the main viewer. Betwixt uses its own viewer but shares travel and quality code (`worlds/scenes/twin-peaks.js:512–534`). The active garden is **`lagoon.js`**, not the older `garden.js`; it already draws the pond from a reflected camera (`worlds/scenes/lagoon.js:576–636`).

Let a world supply an optional final drawing step where the main viewer draws directly. Keep the normal path for other worlds. In the garden, keep labels and input coordinates at display resolution. Don’t let adaptive quality silently change the art’s pixel size: reduce secondary effects first. Keep the existing fallback and release temporary graphics resources when leaving. Only generalize what a second project actually needs.

**Decision rule:** fund a custom renderer if a named, essential interaction cannot meet the agreed visual and phone targets with the current viewer, and a small alternative proves it can. Until then, the best return is a distinctive art direction tied to a real product action.

## Sources

[1] https://developers.openai.com/blog/building-afterlight-with-astra — Thomas Ricouard · Building Afterlight with GPT-6.3 Astra
[2] https://afterlight-piscine-des-ormes.openai.chatgpt.site — Afterlight · live pool
[3] https://github.com/danieljan-design/noxe-pixel-engine — Daniel Jankulovski · Noxe Pixel Engine
[4] https://pixel.noxestudio.com/?scene=Streetcar — Noxe · Streetcar demo
[5] https://tympanus.net/codrops/2026/08/22/sixty-frames-for-the-record-a-three-js-game-seven-fly-throughs-and-a-wall-of-crts — Filip Zrnzevic · One engine, seven worlds
[6] https://x.com/nicky_sap/status/2132124118585921984 — Hyperion atlas · trailer vs real time
[7] https://x.com/nicky_sap/status/2132124126131454435 — Hyperion atlas · mobile compromises
[8] https://github.com/theanandprasad/web-planet — web-planet · a purpose-built WebGPU renderer
[9] https://github.com/SeloSlav/threejs-stylized-paint-shader — Paint / Lab · The Atelier Collection
[10] https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio — Brice Deguigne · Building a portfolio around one room
[11] https://developers.openai.com/blog/how-to-build-games-with-astra — Thomas Ricouard · Building games with Astra
[12] https://raw.githubusercontent.com/danieljan-design/noxe-pixel-engine/main/engine/shaders.js — Noxe · low-resolution compositing shader
[13] https://tympanus.net/codrops/2026/06/11/sketching-the-impossible-a-3d-portfolio-built-without-a-single-3d-model — Tomasz Szmajda · Sketching the Impossible
[14] https://x.com/nicky_sap/status/2132124130279653785 — Hyperion atlas · what still needed work
[15] https://github.com/Noniv/atlantis — Noniv · Atlantis, technique and phone results
[16] https://github.com/Noniv/atlantis/blob/main/prompt.txt — Atlantis · original art and review instructions
[17] https://github.com/norio/tokyo-platform — norio · Kōenji Station, two eras
[18] https://raw.githubusercontent.com/norio/tokyo-platform/main/CREDITS.md — Kōenji Station · asset credits
[19] https://x.com/norio/status/2131837319884013804 — norio · performance caveat on X
