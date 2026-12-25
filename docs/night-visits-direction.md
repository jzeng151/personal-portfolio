# Night Visits · art direction and interaction vocabulary

**The brief in one sentence:** Frame a working observatory where a visitor can pick up a project, try one meaningful thing, see what they changed, then find their way back without hunting for a menu.

## Words to use in a design review

- **Diegetic interface** means the action belongs to an object in the fiction. A telescope that opens a star chart qualifies. A row of wooden buttons at the bottom is still a toolbar. **World-locked** describes placement: the object stays with the room when you turn. A label can track an object without being part of it. Microsoft's design account makes a useful distinction between spatial positioning and diegetic actions and points out the discoverability trade-off.[5]
- **Blocking and sightlines** mean deciding where the camera, furnishings and visitor actions go. Ask for the silhouette of the telescope against the lake, the spines on the shelf, and visible floor around the trapdoor in both crops.
- **Contact shadows** darken the patch where two things meet. A dark patch under the toy's feet should stay on the shelf when the camera moves. Three.js describes using a small textured plane to approximate a shadow without a second expensive lighting pass.[7]
- **Parallax and occlusion** are the movement and hiding that let the eye read depth. From the same seat, the near book should traverse the window faster than the far mountains. Farther down the path, the table can hide it. Projecting an HTML button onto a mesh solves positioning, not visibility; the Three.js manual also describes checking which object a ray meets first.[6]
- **Signifiers** show what can be used before the first tap. Use a folded corner, a brass catch, a worn path or a light under a seam. Give the whole thing a reliable hit area. Keyboard focus may be more explicit. Preserve a way out if the landmark is out of view.
- **Visual continuity** means a visitor should recognize the same place on either side of a transition. Match the crop, lens, time of day and main landmark. During a slow load, use a captured first view. A jump from a daylight office drawing to an unrelated loading sky to a sunset office breaks the illusion.
- **Interaction feedback** answers “what did that just do?” Changing a seed packet should change one season's photograph. Moving a stage should change the advice, not just the drawing. On a phone, show the result without asking the visitor to know which panel to scroll.

## What to borrow from winners

Awwwards lists design at 40%, usability at 30%, creativity at 20% and content at 10%.[1] I would spend the next hour on a wrong tap before adding an hour of decorative motion. These are judging criteria, not a score for this site.

Bruno Simon’s portfolio won Site of the Day on January 21, 2026.[2] He describes building actual models for UI and supporting keyboard, touch and other inputs.[3] The useful precedent here is that *using* the world shows what the author can do. Keep the portfolio's own telescope, small books and hands-on experiments. Preserve native button semantics instead of imitating his input system.

For *Persepolis Reimagined*, the team describes matching color, camera movement and timing across real-time 3D and rendered video.[4] In this portfolio the cheaper equivalent is a still taken from the working route. Check a slow arrival and a warm repeat in both orientations. A static capture is not a live representation of the visitor's saved timeline.

OFF+BRAND’s *David Lee, Artist* received Site of the Day.[8] The studio adjusted the scale of objects to suit the camera rather than reproducing the real room literally.[9] The same judgment applies in the attic: use the big bookcase in the wide view, then give those five books their own low stand in the portrait composition. A person should be able to find them without panning first.

## How to tell whether it worked

1. At the plain entry, ask someone who has never seen the site to get a résumé and open a project. Do not name the telescope or shelf in advance. Record their first tap, not whether they succeeded after coaching.
2. From the same arrival pose, turn the camera, approach one stop and return. Check the actual attachment, depth and silhouette, not just whether the label is on screen. Inspect phone, landscape and illustrated views separately.
3. Check the center and edges of each touch target. Move the comparison divider through its range. A visible control that triggers its neighbor is a failure even if the keyboard path passes.
4. Ask the visitor to explain what they changed and what the project does. Let them leave without resetting or discarding their draft. Repeat with motion off and WebGL blocked.
5. Keep the portfolio address, accessible fallback and project evidence independent of the optional station puzzle. Treat all of the above as acceptance criteria, not a claim about how unobserved users behave.

## Sources

[1] https://www.awwwards.com/about-evaluation
[2] https://www.awwwards.com/sites/brunos-portfolio
[3] https://www.awwwards.com/brunos-portfolio-case-study.html
[4] https://www.awwwards.com/case-study-getty-persepolis-reimagined.html
[5] https://learn.microsoft.com/en-us/windows/mixed-reality/out-of-scope/case-study-my-first-year-on-the-hololens-design-team
[6] https://threejs.org/manual/pages/align-html-elements-to-3d.html
[7] https://threejs.org/manual/pages/shadows.html
[8] https://www.awwwards.com/sites/david-lee-artist
[9] https://www.awwwards.com/david-lee-case-study.html
