# Night Visits: the observer’s desk

**Recommendation:** keep two materials in deliberate contrast: the cold light of the sky and warm things you could pick up at the desk. A visitor travels to places, reads objects in place, and operates tools directly. Don’t give these three actions the same animation. The part worth remembering is the moth responding to your hand, not the panel appearing.

[Playable material study](mockups/night-visits-paper-study.html) · [Previous audit](night-visits-audit/report.md) · [Project brief and planned roster](galaxy-portfolio-brief.md). This is a proposal for `/explore/`, not a revision to the classic site. The study uses the existing illustrated backdrops; it does not replace the live 3D scenes. Follow the more recent paper-note decision over the brief’s older object-zoom language.

## References worth looking at

- Harvard’s Plate Stacks preserve night-sky glass negatives alongside their jackets and the handwritten notebooks of the people who studied them.[1] The useful distinction is between the thing observed and the record of it. Leave the luminous subject in the scene. Bring its human-scale record close instead. Don’t paste antique diagrams or decorative coordinates on every surface.
- At Kew the physical specimen is arranged so relevant parts can be seen; labels and a capsule sit toward one corner of the sheet.[2] Borrow that hierarchy for the garden: the moth is the subject, the tempo label is subordinate. Don’t literally pin a second moth to a card over the one the visitor is trying to watch.
- Emil Kowalski asks what an animation explains and how frequently someone will see it; Carbon separates everyday feedback from expressive motion for occasional, significant events.[3][5] That argues for a distinctive trip to a world but a quiet exit from a note. Neither source dictates our millisecond values. W3C’s guidance on nonessential interaction-triggered animation supports providing the same result without the movement.[4]
- Skill judgment: use `claude-design` for composition and the project-specific fixed-camera constraint; use the Impeccable critique questions already recorded in the [local design review](night-visits-audit/design-review.md) to ask whether a visitor knows where a label leads. I would not import a commercial landing-page template. These are project decisions, not an award prediction.

## Section direction — current experience

Two useful details for a future project note: Annie Jump Cannon’s 1922 notebook names an observation, “New Objects of Peculiar Spectrum,” and the Fleming Collection shows an Orion Nebula plate annotated directly on the glass.[9][10] When there is a real project image to discuss, mark one telling detail and match that mark beside the note. Keep **Project notes** as the navigation cue, but title the opened slip after what Jason actually noticed or changed. Don’t invent a discovery or cover the work in callouts.

| Section | Composition and material | What moves, and what does not |
|---|---|---|
| Attic / home | Compose one pool of lamplight on the desk against a cool open window. The journal, résumé and radio should read as three different silhouettes before their labels are read. The window stays the brightest *distant* point; the résumé is the lightest *near* object. | At rest, nothing needs to pulse. Changing Lighting changes the room, not the brightness of its labels. Selecting an object leaves the visitor standing where they were. |
| Journal / About | A bound cream leaf, a little shadow at its spine, a generous outer margin and Jason’s own paragraph. A single puzzle mark in the margin would say more about him than stock travel photography. Use a real personal sketch if available; omit it otherwise. | One shallow opening around the spine (~340 ms in the study). Let the whole printed page arrive together. No handwriting reveal or flipped stack to reach the bio. |
| Résumé | A crisp, square sheet with a dark top rule and the edge of a second page beneath. Name first, then **Open résumé (PDF)** and **Download**. No fake miniature CV. | A straight 9 px draw (~220 ms), no rotation. The PDF actions should work even if the motion is interrupted. Keep the existing no-JS PDF route. |
| Contact | A small radio message slip with `TO` / `VIA`, a ruled address, and plain **Email** / **Copy address** actions. No invented frequency or call sign. | A sideways slip (~260 ms); only a real successful copy changes the status to **Copied**. No typewriter effect, waveform loop or sound. |
| Telescope / Projects | Keep the realistic galaxy in the distance, mostly empty sky, pinprick stars, stable names and small outcome captions. The explorable Doodle-do planet gets a distinctive pixel-edged shoreline; revisiting the map should feel like returning to the same instrument. | Camera motion means **change of place**. Favor the existing cancellable flight to Doodle-do; try letting its coastline resolve into pixels before landing. Compare against a cut with the exact same landing art rather than assuming a longer flight is better. |
| Revis & Chain Reaction / external sites | Keep the two bodies distinguishable in silhouette; the shared visual identifier is the readable **Visit site ↗** caption, not a glowing portal. | Follow the link directly. No departure animation for a tab the portfolio doesn’t control. |
| MovieFlix / archive | A film-catalogue index card: title, one factual sentence, original portfolio note. An edge notch is enough to distinguish it from the résumé. No fictional poster or demo. | One small card lift; the chart and the selected planet stay put. |
| Doodle-do / garden & editor | The workshop window is a warm rectangle; the moth and flower are the small living counterpoint. Put the tempo label over empty sky on narrow phones. Production should change the **actual moth**, not add a second animation on the label. | Let the wings show a change of tempo immediately. Everything around them stays quiet. The door opens the real editor directly. Returning restores the same garden; never imply the remix speed transfers to the editor. |
| Skills / belt | A long, irregular mineral collection in profile: vary rock sizes and facets, not label sizes. Each tool name is the exhibit. No badges, proficiency percentages, click rings or popovers. | Drag or arrow through the belt; motion follows input and comes to rest. No idle camera drift, automatic carousel, or animation on each label. Reduced motion retains manual browsing. |

**Shared rules:** readable serif headings, ordinary text for actions, compact mono only for genuine metadata. Save brass for instrument hardware, cream for reading, and ink for type; not every surface needs a border, grain or corner fold. Keep a real, consistently placed **×** on every note, with a generous target, Escape, and focus return. Let visitors interrupt immediately. Respect reduced motion and the site motion switch; no spatial entrance is needed in the alternative. Keep the room legible behind a note, but if full-body text or art competes on phone, reserve a solid paper area for the text rather than adding blur to the whole viewport.

## Future showcase — not live sections

The current roster is not the final showcase. For the other named worlds, begin with what the visitor should learn; don’t make four more rooms full of paper.

- **SoilSense:** the product compares crop rotations and explains trade-offs.[6] Try a field boundary viewed obliquely, with two adjacent strips for the same field under different rotations. Change one rotation; only the affected crop bands and explanation change. Keep the weather and baseline fixed. No growing-crop time-lapse pretending to be a forecast.
- **Betwixt and Between:** the product links characters, places and story events across views.[7] Stage a writer’s map and annotated scene together. Select a character’s name: illuminate one connection to a place, then expose the linked passage. The reader follows a story relationship, not a physics simulation.
- **renshuu:** its README describes spoken conversations, corrections and personalized Japanese lessons.[8] Start with a short exchange and let the visitor reveal one correction alongside the original. Keep both lines in place so the change can be seen. Audio only on request; use a real, reviewed example instead of decorative Japanese text.
- **PopEngine:** the brief confirms the project name but I didn’t verify a matching product description. I would not assign a visual metaphor from the word “engine.” Pick one real input → visible result first; let that supply the hero object and the motion. **Lyre** remains deferred.

## What to try first

Compare **Journal → Résumé → Contact → Luna moth** in the study, then check **Compare without motion** and repeat. These four timings are prototypes, not rules. Judge three things: can you tell what you opened from the material alone; does the sheet feel like it belongs to its object; after the second opening, is there any motion you wish would get out of the way? Keep the material even when the animation loses. Then test the actual visitor tasks on phone: open/download the résumé, copy the address, change the moth and see it respond, close and return to the same object. The study tests form and timing, not the finished route or an award score.

## Sources

[1] https://platestacks.cfa.harvard.edu/our-collection
[2] https://www.kew.org/read-and-watch/preserving-plants-for-the-future
[3] https://emilkowal.ski/ui/you-dont-need-animations
[4] https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
[5] https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview
[6] https://github.com/jzeng151/soilsense
[7] https://github.com/jzeng151/betwixt-and-between
[8] https://github.com/jzeng151/renshuu
[9] https://airandspace.si.edu/stories/editorial/project-phaedra-and-harvard
[10] https://platestacks.cfa.harvard.edu/plate-stacks/williamina-fleming-collection
