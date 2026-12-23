# Night Visits — design and interaction audit

**Keep the observatory. Fix the journey before adding spectacle.** The workshop door and the moth communicate what an animation tool does; the chart, controls and launch sequence make discovering it harder than it needs to be. A visitor should know what a planet opens, be able to act on arrival, and have a reliable way back.

**Scope:** the local working-tree `/explore/` experience, not the classic portfolio at `/`. Telescope, attic and lighting, personal information, résumé, project destinations, workshop/editor, moth remix and Skills belt. Independent visual critique and deterministic Impeccable scan, plus separate accessibility and motion/renderer assessments. Used desktop, narrow portrait, tablet and landscape layouts, WebGL and illustrated paths, reduced motion, keyboard and emulated touch. Audit only: no app changes. These scores are reviewer judgments against Impeccable's rubrics, not Awwwards scores or a compliance certification.

## Implementation and retest

The scorecard below is the **before** assessment. The local `/explore/` build now distinguishes project destinations on the chart, restores the attic/garden/Skills from shared URLs, and opens the pixel editor directly from the door. The illustrated path remains usable without Three.js. MovieFlix links to its original portfolio note, not a demo. The planned showcase roster is unchanged.

| Local regression check | Result |
| --- | --- |
| Entry, navigation and motion | 26 tests passed together; the navigation suite also passed all 10 tests in live 3D. Includes failed startup, legacy bookmarks, actual context loss, `file://`, and rotating an open editor without replacing its document. |
| Phone layout | All 32 cases passed at 320px and 390px, in both renderers and both motion settings. All 160 center/edge taps on attic plaques opened the correct destination. |
| Timing and resources | Pointer inspection opened in 227 ms and reversed in 217 ms; keyboard inspection was immediate. The covered garden drew zero parent frames over 1.1 seconds. The cold illustrated chart transferred about 95 KB with no 3D scripts. Local measurements, not mobile network benchmarks. |
| Accessibility | [54 post-change axe scans](after/axe.json): zero reported violations under the selected tags. All scans still had incomplete checks (384 node occurrences). Not a conformance claim. |
| Real editor journey | On the local origin at 390px and 1440px, opened the garden, changed the moth tempo, opened the remote editor (four canvases rendered), returned to the telescope and found the résumé. [Phone garden](after/390-garden.jpg) · [moth controls](after/390-remix.jpg) · [attic](after/390-attic.jpg). |

Still needed before submission: a physical phone, iOS Safari, deployed-origin editor check, screen-reader listening, and an unaided first-time visitor. No post-change design score was assigned.

## Scorecard

**Design: 26/40.** Strongest: visual identity, tangible navigation, the interactive moth. Weakest: control and freedom, consistency, recognition and efficient repeat visits. [All ten scores, cognitive load, persona walkthroughs and eight design findings](design-review.md).

| Technical dimension | Review score | Evidence |
| --- | ---: | --- |
| Accessibility | 2/4 | Semantic controls and focus restoration work, but the workshop dialog is unnamed; the lighting selector loses arrow keys to scene navigation; the no-JS résumé fallback is outside the viewport. |
| Performance | 2/4 | The chart rests without drawing frames, but the garden draws behind a modal and WebGL-disabled visitors still fetch the entire engine. |
| Theming and type | 2/4 | Strong art direction across different scenes. Shared UI repeats hard-coded colors and gives useful status text only 9 CSS px. An intentional night setting is not a missing light theme. |
| Responsive behavior | 2/4 | The sky chart adapts and touch pan works in Skills. In the 320px attic labels intercept each other; in the garden the rightmost control clips; illustrated garden drags were cancelled. |
| Implementation integrity | 2/4 | Real project, live embed, graceful WebGL loss. A named navigation action goes somewhere else; an editor launch goes to a homepage first; project URLs do not preserve the destination. |
| **Technical total** | **10/20** | **Acceptable on the rubric; significant work before release.** |

## Prioritized work

This is one deduplicated **release backlog**, not the number of detector occurrences. P1 = fix before release; P2 = next pass; P3 = polish. No site-wide P0 was observed. Branch-specific failures remain important even with workarounds.

| ID | Priority | Finding and evidence | Smallest useful change / retest |
| --- | --- | --- | --- |
| 1 | P1 | At 320×568, tapping the center of **Explore** in the live attic opens **Journal**. In the illustrated version part of Journal opens Résumé at both tested phone widths. [Touch results](accessibility/report.md) | Reposition plaques and hit areas together. Tap centers and four edges in each renderer, not just the text. |
| 2 | P1 | Four similar planets have three outcomes: local world, external tab, or text with no artifact. MovieFlix offers no demo or evidence beyond a sentence. [Design F1/F5](design-review.md) | Distinguish *explore world*, *visit site ↗* and *project notes* before activation. Give every featured project one real artifact. Reconcile the live roster with the brief rather than silently replacing it. |
| 3 | P1 | **Back to telescope** on the moth sheet returns only to the garden. Reloading the garden loses the project; the historic house bookmark resolves to the telescope. [Walkthrough](walkthrough.md) · [Design F2/F3](design-review.md) | Distinguish Close detail, Attic and Back to telescope. Give project worlds stable URLs without persisting every camera angle; test direct load, refresh and browser Back. |
| 4 | P1 | The no-JavaScript state shows an empty stage and “Opening room.” The promised résumé link begins at y=845 in an 844px viewport and wheel scrolling doesn't reveal it. [Screenshot](screens/17-no-js-phone.png) | Show a static explanation and résumé link inside the visible shell until initialization succeeds. Retest JS disabled and failed startup separately. |
| 5 | P1 | The workshop dialog has an empty computed accessible name in all six tested combinations. [AX evidence](accessibility/report.md) | Associate the visible title with the dialog. Recheck computed name, Focus/Tab/Escape and focus return. |
| 6 | P2 | The workshop sequence is **Open Doodle-do → Launch editor → Doodle-do landing page → Start Drawing**. The editor then really works at `/canvas`. [Rendered homepage](screens/05-workshop-open.png) · [editor probe](motion/report.md) | Make the door take visitors directly to the editor; use a clearly named direct link as fallback. If a homepage is intended, label it as a visit, not an editor launch. Verify on the deployed origin. |
| 7 | P2 | Live MovieFlix takes 992 ms to show one sentence and another 998 ms before another planet is selectable. Escape reverses an inspection but snaps a planet flight home; touch has no visible cancellation during approach. [Timings and trace](motion/report.md) | Show routine content immediately on keyboard; compare a short pointer inspection with a cut. Reserve the long ride for changing worlds. Offer a visible cancel from the first frame. |
| 8 | P2 | The parent garden drew 90 frames in 1.51 s behind the editor. Desktop illustrated and 3D entry fetched the same 837,788 body bytes, uncompressed on localhost. [Renderer evidence](motion/report.md) | Suspend covered animation and preserve prior play state. Detect 3D support before loading the engine; lazy-load only the scene that is needed. Retest resource names and count settled parent renders. |
| 9 | P2 | Illustrated horizontal garden drags cancelled on three attempts; the arrows worked. Native Lighting selector horizontal arrows pan the live attic. [Motion](motion/report.md) · [keyboard](accessibility/report.md) | Scope gestures and keys to the surface that owns them; keep pinch zoom and arrows. Retest on a physical phone and a native select. |
| 10 | P2 | At 320px, the garden's right turn button and workshop sheet clip. At 390px the moth label sits against the building; in the remix view the sheet covers the lower part of the subject. Parent directions still tell the user to explore while the actionable control is Tempo. [Measurements](accessibility/report.md) · [portrait remix](screens/08-remix-phone.png) | Give title and action separate rows on narrow layouts; keep the whole subject visible while editing. Test the control rectangle, subject, and caption together. |
| 11 | P2 | Skills previews a list of 14 tools before making the visitor choose to enter the same belt. The primary screen's brightest landmark is the non-interactive galaxy; “Return” doesn't tell a newcomer where personal information lives. [Walkthrough](walkthrough.md) | Enter Skills in one tap with the semantic list intact. Call the telescope's home action “Attic” or “About & résumé.” Give Doodle-do visual priority without making the galaxy another button. |
| 12 | P3 | Shared secondary type is 8–9 CSS px; awkward single-word lines and prototype/renderer labels add noise. [Detector and false positives](impeccable/report.md) | Remove unnecessary status before enlarging it. Keep meaningful labels readable at 320px; don't strip the attic's texture or useful object captions to satisfy generic rules. |

**Backlog:** 0 P0, 5 P1, 6 P2, 1 P3. Suggested order: `adapt` for the attic targets and clipping; `clarify`/`harden` for destination contracts, routes and fallbacks; `animate`/`optimize` for the inspection and renderer; `polish` last. Re-run the same state, size and renderer matrix after changes.

## Evidence and release gate

- [Visual walkthrough and screenshot comparison](walkthrough.md) · [contact sheet](screens/overview.jpg). The desktop warm-lit attic, the full-bleed selectable sky, and the hands-on animation garden are worth keeping. Target ≤1 decision to enter a project; for Doodle-do, make the first interaction change something the visitor can see.
- [Impeccable CLI](impeccable/report.md): six real scans using 4.13.2. The source-only broken-image warning was not reproduced in the rendered attic. No browser overlay, global hook or site configuration was installed.
- [Accessibility](accessibility/report.md): 54 axe scans of nine states × three sizes × two renderers, no reported violations under the selected WCAG tags; 382 incomplete node occurrences. Manual interaction checks found failures automation missed. Named links, Escape focus return, Skills keyboard browsing and reduced-motion entry worked. Not a screen-reader listening test or WCAG certification.
- [Motion, actual embedded editor and performance](motion/report.md): desktop Windows Chromium on an RTX 4090 for performance; raw traces distinguish DOM latency, render callbacks, bytes and network/CPU emulation. A reduced-motion visitor could still opt in to the moth. Losing WebGL preserved the garden and tempo. The high-end rig and localhost cannot establish real mobile speed.
- Before submitting: test the complete telescope → garden → moth → editor → telescope trip on an older physical phone, iOS Safari, and the deployed origin; listen to it with a screen reader. Ask a first-time visitor to find Jason's résumé and demonstrate one project without hints. Passing these is more valuable than adding a cursor effect or another flight.
