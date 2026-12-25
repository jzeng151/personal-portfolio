# Night Visits · Studio

**Verdict — 15 December 2026.** Keep the shared viewer. Use a custom renderer for effects that earn it, starting with the Betwixt history split. The largest win came from *not redrawing the town*, not replacing Three.js. In the garden, I also built a renderer that issues its own WebGL 2 commands. It reduced CPU work, but against a similarly optimized Three.js version it saved only 0.16 ms per moving frame on this computer. I would not rewrite the portfolio around it.

[Open the comparison](../explore/studio.html) · [Living square benchmark](night-visits-living-benchmarks.json) · [Earlier square and garden benchmarks](night-visits-studio-benchmarks.json) · [Research and sources](night-visits-world-rendering.md)

## What to try

Double-click `explore/studio.html`. No build or server required. The viewer opens on the two histories in motion unless you prefer reduced motion or use `?motion=off`. Pause in the upper right; the destination menu carries your choice into the next world. Drag the round handle to change history, or drag elsewhere to turn. Scroll or use **W / S** to move, **R** to reset a walk and **H** to hide the project controls. **B** or **Original / Studio** changes the treatment in place. The destination menu starts a new visit, so save your drawing first. The original portfolio entry points still open the existing art.

- **Betwixt and Between:** the telescope takes you straight to a split view of the square. Drag the divider left to reveal the ruins. The tabby, shoppers and swifts stay in the market. Press **W** twice for **Fountain steps**, then pick Moss. He lies on his back on the fallen stones inside the dry fountain, his missing ear beside him. Cotton and scraps of brown fur lead back toward the stall. The red scarf identifies him in both histories. **Story wiki** replaces the jug shortcut in Studio: open the sisters’ entries in the market or try the rename example in the ruins.
- **Doodle-Do:** look for two speeds of pixel clouds and a falling star above the wisteria. Approach the cottage and paint a stripe across a frame. Close the editor. The sign reads the actual indexed pixels, palette and frame timing the local editor saves. When motion is off it shows the selected frame.
- **SoilSense:** the Milky Way stays still as individual stars twinkle. Watch the satellite cross above Earth and look for a brief shooting star. Switch to First light, then move up to the glass. The field survey is illustrative; the panel graphics are scenery, not measurements.
- **PopEngine:** turn left for the planning board or right for the festival posters. Only the front wall has windows. From the drawing table, press **R**, then **W** four times to reach **Park panorama**. Watch for birds, cloud reflections and patches of light moving across the lawn. Choose **Move the show → Private venue** to move the paper performers inside and change the permit requirement.
- **renshuu:** cloud banks move in front of the moon, not with it. Check the reflected sky from the sea wall and watch shifting light on the arcade roof. The croquette counter and fruit stand offer different prompts.
- **Observatory and telescope:** try Moonlight. Look below the telescope for a ferry crossing the moon’s reflection. On the chart, dust, stars and the spiral galaxy move independently of the fixed project labels.

## The view from PopEngine

The playable planning desk and the Studio comparison share one 3D district. Their front windows look southeast from the West Side, over apartment roofs toward Central Park and Midtown. The park is drawn at roughly two-thirds scale, with extra city blocks along its edges. It uses 2,151 selected building records from the City of New York’s [BUILDING dataset](https://data.cityofnewyork.us/d/5zhs-2jue) (December 13, 2026 snapshot). This is an illustration, not an official rendering or a reconstruction from a specific address.

`worlds/scenes/manhattan.js` stores rounded metres, not a live API call. The primary query selected roofs above 108 feet in (40.786, −74.007) to (40.738, −73.946). The broader street grid also uses roofs above 80 feet in (40.806, −73.995) to (40.756, −73.934). I projected the footprint outlines about 40.76545, −73.97656, rotated 28.9° to the street grid, took bounding rectangles, converted roof heights from feet, and filtered by view and apparent height. The construction year selects a facade family. The lower infill, distant riverbanks, setbacks, crowns, glass, rooftop details, light and park are art-directed in `worlds/scenes/midtown.js`. The towers use a single instanced draw. The tabletop keeps contact shadows but no longer blurs the view beyond it.

The illustrated fallback uses separate captures of the Studio square and the daylight office. The Original comparison keeps its earlier artwork. Neither renderer downloads data from NYC.

## What actually got faster

The timings below are historical comparisons, before the dry fountain and daylight skyline. They do not benchmark this revision.

Edge 159.0.4402.55 on Windows, ANGLE/D3D11, NVIDIA GeForce RTX 4090, 1280 × 800, DPR 1, High quality. Same canvas dimensions in every mode. Warmed frames; test order rotated by round. CPU time measures JavaScript and graphics submission, GPU time comes from `EXT_disjoint_timer_query_webgl2`. These times can overlap. They are **not** displayed frame rates, load times, battery measurements or phone results.

### Betwixt: inhabited square, 180 samples per cell

**Moving backgrounds.** In the [moving-background run](night-visits-horizons-benchmarks.json), the live sky and peaks render separately from the cached buildings. Dragging the divider with motion on took **155 → 60 draws** and **1.5 → 1.1 ms** median CPU submission (same art, cache off → on). Paused dragging still took two draws. Median GPU time during the live drag fell from 1.33 to 0.90 ms, but the 95th percentile barely changed (3.64 → 3.65 ms). At the toymaker the 95th percentile got worse (3.07 → 4.92 ms). These are cache comparisons, not evidence that animation is free or that an entire new engine would be faster.

The table and two paragraphs below it record the earlier living square, before the new cast and animated backgrounds.

Median GPU milliseconds (95th percentile in parentheses). The last two columns use the same art, shaders and hidden-water test. Compare those to isolate the cache. The original column is context, not a controlled art comparison: its geometry goes straight to the multisampled canvas. Studio shades single-sample offscreen images before compositing.

| View or action | Original | Studio, cache off | Studio, cache on |
|---|---:|---:|---:|
| Square, live half-split | 1.4633 (2.3572) | 0.9411 (2.7679) | 0.3645 (4.1359) |
| Toymaker, live half-split | 1.1756 (4.1564) | 1.1848 (1.8401) | 0.6810 (2.0142) |
| Turning, live half-split | 1.2913 (2.1422) | 1.1151 (1.9395) | 0.9871 (2.1494) |
| Dragging, ambient motion paused | 0.8796 (1.5647) | 0.8008 (3.1590) | 0.0358 (0.0461) |
| Dragging, ambient motion running | 1.4612 (2.4228) | 1.0168 (1.8647) | 0.4106 (3.1375) |

When dragging the divider with motion running, the cache reduced median draws from **160 to 61** and median CPU submission time from **1.7 to 1.2 ms**. With animation paused the same gesture needed only **2 draws** after warmup. Turning still required 158 draws either way: the camera changed, so the buildings had to be rendered again.

GPU timing varied considerably. The three cached runs had live drag medians of 0.370, 0.349 and 0.857 ms. In the combined sample, the median improved but the slow end got worse (95th percentile 1.86 → 3.14 ms). Use the reduction in work as evidence for reusing static scenery, not a promise of smoother scrolling or higher FPS.

`worlds/studio/square.js` draws the market people, cat and contact shadows in three batches. No cast is built in the ruins. `tailor.js` bends the contours with the joints. `folk.js` ties the stride to the path length. `tabby.js` builds both the walking cat in the square and the seated one in renshuu. A divider drag reveals history rather than changing the animal’s route.

`worlds/studio/wellspring.js` saves color and depth for stationary buildings, restores them and draws moving subjects in the correct depth order. Studio never renders the old pool or its reflection camera. Switching editions rebuilds the shadow maps so the old props leave no shadows. During a scroll, the camera follows the display refresh instead of the slower ambient clock. When the lens moves, only the visible part of each world plus a sampling margin is rendered. When just the seam moves over a frozen scene, the renderer reuses the completed images. Changing the camera invalidates the cached images. The damaged stonework is a separate static mesh in `worlds/studio/fountain.js`. The fallen slab locates both Moss and the paw shadow. The missing ear, frayed cloth and cotton use the toy’s material and share a single draw in the ruins.

Cost: two extra color/depth pairs on top of the two working images. At 1280 × 800 that is about **15.6 MiB extra**, assuming 4 bytes per color pixel and 4 for depth, excluding driver overhead, shadows and other textures. Low quality at startup and WebGL 1 skip the extra depth cache and contact shading. I compared 72 direct versus settled timeline images and 180 split buffers at four stops, three look angles and three size/quality profiles. No mismatched pixels in those frozen checks.

### Doodle-Do: does bypassing Three.js help?

These measurements predate the pond and camera fix below. All three renderers drew the same Studio garden, not the original 3D garden. Each walk sample advances the camera path and the animation tick. Three rounds of 90 frames per path. Draw counts were collected in a separate replay so the raw WebGL calls were counted too.

| Walking through the garden | Median draws | Mean CPU ms | GPU median / p95 ms |
|---|---:|---:|---:|
| Three.js, separate groups of artwork | 90 | 0.664 | 0.177 / 0.453 |
| Three.js, shared sprite sheet **(Studio default)** | 16 | 0.463 | 0.173 / 0.239 |
| Direct WebGL 2, same sheet | 16 | 0.305 | 0.171 / 0.303 |

Packing the artwork into one sheet got the draw count down to 16 **without replacing the renderer**. Bypassing Three.js for the draw loop reduced mean CPU time another 34%, or 0.158 ms. GPU medians were nearly identical and the direct path had a worse 95th percentile than the packed Three.js path. Between animation ticks all three paths needed two draws. The paused app does not continuously draw those frames.

`worlds/studio/cel-sheet.js` packs the art for both optimized paths. `worlds/studio/cels.js` implements the shader programs, textures, framebuffers, reflection, blending and draws directly with WebGL 2. It still uses the same Three.js scene data, camera math and picking. This tests the drawing layer, not a wholly library-free app. Across 36 frozen poses per path the worst comparison to the reference differed at less than 0.015% of pixels; sparse edge differences remain. No artwork was removed to reduce draw calls.

### Doodle-Do: slow camera turns

The old pond generated bright bands from screen coordinates. With motion paused, 3,895 of 7,147 blue highlight pixels in the test crop stayed fixed over three camera angles. The current shader generates the waves on the pond itself and uses screen coordinates only to read the reflection. Repeating the drag left 36 of 3,849 highlight pixels in all three shots. These are overlap counts for one view, not a measure of dropped frames.

The scenery also jumped even when the water was hidden. A 1280 × 800 view had been drawn at 427 × 267 and enlarged, while the editable sprite moved at display resolution. Now the pixel art and sprite use the same canvas resolution, subject to the viewer’s quality cap. Only the mirror runs at half width and height with filtered sampling. This costs more GPU work. In an isolated Edge replay on the RTX 4090, both versions had a median 16.7 ms between draw callbacks during real wheel and drag input. This checks desktop pacing, not physical phone performance. The two `studio.cjs` drag tests check the highlights and the workshop window separately.

## Verification

For the glass effect, I froze time and compared the same 1280 × 800 canvas region at two different yaw angles (−0.31 and +0.43 radians). I measured fine detail by subtracting the four neighboring brightness values from four times the center pixel, clipping to ±11 and correlating the two images. If a fine pattern stays in the same screen position even as the camera turns, this number stays positive. In the ruins it dropped from **0.778 to 0.002**; in the market, from **0.545 to −0.003**. This is a diagnostic for these views, not a general measure of visual quality.

I also checked real wheel travel with animation running, pause and resume, and a round trip between editions while paused. At the four stops, the Original comparison matched the non-Studio WebGL buffers for the market, ruins and midpoint with antialiasing disabled. On simulated touch displays, a drag on the handle moved the split while a drag elsewhere changed the view without moving the split (WebGL 1 and 2). The seven destinations changed while running and stayed still after pausing.

The combined Node run includes checks of the tabby’s ground contact, absence from the ruins, moving sky and repeatable frozen frames. The separate layout suite covers 17 cases. Earlier automated axe checks reported no violations in 96 original-route scans and 21 Studio scans. Contrast and visible-label checks included inconclusive results; this is not a conformance claim.

The portable HTML completed all seven destinations offline at 1360 × 850, 390 × 844 and 832 × 390 with no HTTP requests or page errors. I also tested unavailable WebGL and loss of an active context: the illustrated split, story album, local drawing export and video remained usable. Two earlier runs of the unpacked files exceeded a 9.5-second wait while switching worlds from disk. The complete rerun and a separate animated trip passed; these are not cold-start guarantees.

## Reproduce

- Open `explore/studio.html?view=doodle-do&garden=direct` for direct WebGL, `garden=three` for the reference, or `garden=batched` for the default. Inspect `#world-view` → `data-garden` for the actual backend. Use `explore/studio.html?cache=off` for the uncached square or `?motion=off` to start paused. The single-file download accepts the same query options.
- For tests, serve the repository root with `python -m http.server 8908 --bind 127.0.0.1`. With Playwright available to Node, set `BROWSER_CHANNEL=msedge` if using Edge. Run `node --test tests/night-visits/studio.cjs`, then separately `node tests/night-visits/bench/wellspring.cjs` and `node tests/night-visits/bench/garden.cjs`. Do not run timings alongside screenshots or other GPU workloads. The scripts print adapter, drawing size, per-round results and summary statistics. If the hardware timer is missing, do not interpret CPU values as GPU times.
- The normal `/explore/` router loads Studio modules only with `studio=1`. The optional art lives in `worlds/studio/`. The comparison wrapper is a review tool, not a proposed public header. External project links and the full Doodle-Do app still need internet access. The local sample, stories and renderer do not.

**Release gate:** try a cold visit and a complete round trip on a representative older phone before adopting these paths. Check first interaction, prolonged motion, memory after repeated navigation, sunlight readability, and the illustration fallback. Desktop phone-sized viewports verify framing, not phone performance. The other art studies were exercised, not benchmarked against equivalent art; no portfolio-wide speedup is claimed.
