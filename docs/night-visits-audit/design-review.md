# Night Visits — independent design assessment A

**26/40 · Acceptable. Keep the observatory; make the destinations legible.** The telescope is a memorable way to choose a project. It is not yet a reliable way to know *what choosing one will do*. On the same sky, one planet opens a world, two are external links, and one opens a note with no demo. The strongest interaction is inside Doodle-do: changing a moth’s wingbeat says more about a pixel-animation project than another paragraph would.

**Evidence and scope.** Used the [official Impeccable critique rubric](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/reference/critique-rubric.md). Inspected the served `/explore/` in a fresh named Chromium session (`night-visits-assessment-a`) at 1440×900 and touch-emulated 390×844. Visited the attic (`?view=attic`), Journal, telescope, Doodle-do garden, workshop sheet and editor dialog, Luna moth, MovieFlix, and Skills belt. Checked touch selection, Escape, focus return and reload. Consulted `explore/index.html` and `worlds/worlds.js` to distinguish intentional destinations from broken links. No detector, axe, other assessment or prior report used. This is a design walkthrough, not a screen-reader, physical-device, or remote-demo availability test.

## What to preserve

- **A place specific to Jason, not a portfolio template.** The lamp falls on a real journal, the radio is Contact, and the telescope points through the open attic window. Four plain labels make this navigable without asking anyone to decipher a room full of Easter eggs. The Journal earns its place with a personal detail and practical résumé/email exits.
- **Art that doubles as navigation.** The eyepiece makes room for four quite different silhouettes plus the asteroid belt. On the phone, tapping the Earth-like planet itself—not just its label—entered Doodle-do. All five text targets measured 44 CSS pixels high. Preserve the generous sky and real hit areas; don't replace them with a grid of cards.
- **A project you can play with.** The quiet shift from astronomical imagery to a warmly lit pixel garden suits the work. The moth close-up, its labeled tempo slider, and the workshop door give the scene a purpose. Escape closed the editor dialog; on the MovieFlix sheet Escape returned focus to MovieFlix and the next Tab reached Skills.

## Heuristic scorecard

Scores are 0–4. The last column names the fixes most likely to earn the next point, not a promise that a copy edit alone guarantees it.

| # | Heuristic | Score | Evidence → next point |
|---|---|---:|---|
| 1 | Visibility of system status | 3 | Scene titles and close-ups confirm arrival; the footer continues giving exploration instructions during inspection. F6 → 4. |
| 2 | Match with the real world | 3 | Telescope, journal and workshop are intelligible objects. Project names tell less than the objects about what visitors will find. F1 → 4. |
| 3 | User control and freedom | 2 | Local exits and Escape work; refresh abandons the current project, and “Return” has no visible destination. F2, F3 → 3. |
| 4 | Consistency and standards | 2 | Stable visual language; apparently equivalent planets perform three kinds of navigation. F1 → 3. |
| 5 | Error prevention | 3 | Read-only exploration is forgiving and tempo is bounded. An underline alone does not warn that selecting a planet opens another tab. F1 → 4. |
| 6 | Recognition rather than recall | 2 | Objects have text labels, but a newcomer has to open or remember names to find the kind of work they want. F1, F3 → 3. |
| 7 | Flexibility and efficiency | 2 | Touch, labels, keyboard and in-app exits coexist; there is no shareable project position, and the editor has an extra launch step. F2, F4 → 3. |
| 8 | Aesthetic and minimalist design | 3 | The full-bleed stage and restrained serif labels do most of the work. On the phone, a persistent secondary button competes with the garden title. F7 → 4. |
| 9 | Recognize, diagnose and recover from errors | 3 | The embedded editor offers “Open directly” if it fails. MovieFlix identifies the unavailable demo but gives no useful substitute. F5 → 4. |
| 10 | Help and documentation | 3 | Short scene instructions and the editor escape hatch suffice for a visit; the instructions are not always about the current task. F6 → 4. |

## Findings and actions

| ID | Priority · heuristic | Where and what happened | Action and acceptance check |
|---|---|---|---|
| F1 | **P1** · Consistency / recognition | **Eyepiece, both sizes.** “Select a planet to open a project” describes Doodle-do (local world), Revis and Chain Reaction (`target="_blank"` links), and MovieFlix (information only) as peers. The two external names are underlined but give no project description or explicit destination cue. This is the main decision in the portfolio. | Keep the names on the sky. Add a short identifying phrase and a consistent destination cue, e.g. “Doodle-do · animation playground”, “Revis · visit site ↗”, “MovieFlix · project note”. Give external links a matching accessible name. A first-time visitor should be able to choose a local experience or an external site *before* activating it, including on touch. |
| F2 | **P1** · Control / efficiency | **Doodle-do → Luna moth, phone.** The address was still `/explore/`. Reload returned to the eyepiece instead of the moth or even the garden. There is no way to send someone the project one just discovered by copying the address. Attic, by contrast, had `?view=attic`. | Give at least each project world a stable URL and restore it on reload. A shared garden URL should open the garden without replaying the telescope; browser Back should return to the preceding meaningful location. No need to store every camera movement. |
| F3 | **P2** · Control / recognition | **Telescope and detail sheets.** A visitor arriving directly at the telescope sees “Return” at top right with no prior location. It leads to the attic. Inside the workshop the same word moves to top left and closes the inspection, while “Back to telescope” remains at bottom right. On touch there is no hover title to disambiguate. | Name each level: “Attic”, “Close detail”, “Back to telescope”. Put the detail exit beside the detail or its heading. Verify the destination can be predicted without having visited it before. |
| F4 | **P2** · Efficiency | **Garden → workshop → editor.** Selecting the house labeled “Open Doodle-do” opened a sheet; only its “Launch editor” button opened the dialog. The intervening text says what the editor does but requires a second launch decision. | Either make the house a real “Launch pixel editor” action, with the one-line description in the dialog, or name it “About the workshop” and make the sheet worth opening. Retain the direct-link fallback and keyboard dismissal. |
| F5 | **P2** · Recovery | **MovieFlix sheet.** “IMDb recommendations based on your movie history. No public demo is linked yet.” This is honest, but the journey ends with what is missing rather than evidence of Jason’s work. | Keep the availability note. Add one real artifact—a screenshot with an explanation, a short implementation note, or an existing repository link if public. Visitors should be able to learn something specific even without a demo. |
| F6 | **P2** · Status / contextual help | **Open detail sheets.** While inspecting Luna moth, the footer still said “Look left or right, or tap a place to zoom in.” The visible controls were now Tempo and Pause, not the scene’s turn arrows. MovieFlix similarly retained the telescope’s “Select a planet…” instruction. | On inspection, hide the parent navigation hint or replace it with a short parent-location cue. Let the sheet supply the one current instruction. Restore the original hint when the sheet closes. |
| F7 | **P2** · Aesthetic hierarchy | **390×844 garden.** “← Back to telescope” occupies the right column alongside the title. “PROJECT WORLD / DOODLE-DO”, “The animation garden”, and its one-sentence instruction all wrap on the left, with the control aligned beside the heading rather than after it. Desktop has room for this composition; portrait does not. | At narrow widths give the title and hint a full-width reading line; place the return action in the existing header or a separate navigation row. Verify title, action and scene remain visible at 390×844 without competing in one row. |
| F8 | **P2** · Chunking / recognition | **Skills inspection, phone.** The first sheet presents 14 technologies in one dot-separated paragraph, then offers the belt, where the same tools appear as drifting labels. Reading the list and exploring the belt answer the same question in two different ways. | Keep both a quick read and the playful belt, but group the quick read by purpose (e.g. languages, interface, data, tools) or let visitors enter the belt directly with a grouped text alternative. A visitor looking for data skills should not need to scan all 14 names. |

## Cognitive load

**Moderate: 3 of 8 checks fail** on the combined “choose a project, visit it, come back” journey. This is not a claim that five planets alone make a scene unusable.

| Rubric check | Result | Observation |
|---|---|---|
| Single focus | Pass | The eyepiece asks for one decision: choose a destination. No filter or sorting controls compete. |
| Chunking | Fail | Skills presents 14 names as one unbroken group (F8). |
| Grouping | Pass | Each world label is attached to a physical object; attic home, scene, and contextual sheet are visually distinct. |
| Visual hierarchy | Pass | Scene dominates; title then instruction explains it. The mobile project footer is a local exception (F7). |
| One thing at a time | Pass | Pick a world, then an object, then adjust a control. The extra editor step is redundant, not simultaneous. |
| Minimal choices | Fail | Five visible eyepiece destinations exceed the rubric’s four-choice threshold. They fit comfortably; the issue is lack of differentiation, not lack of room (F1). The attic’s four destinations are easier to scan. |
| Working memory | Fail | Understanding what an unqualified project name or “Return” will do relies on having tried or remembered it (F1, F3). |
| Progressive disclosure | Pass | Lighting, workshop fallback and moth controls appear only when relevant. |

**Intrinsic load:** comparing unfamiliar projects is real work; a one-line purpose helps. **Extraneous load:** guessing destinations or re-entering a world after reload does not teach anything. **Germane load:** learning that the room's ordinary objects are portals pays off when a workshop door or moth becomes interactive; preserve that discovery.

## Persona walkthroughs and emotional journey

- **Jordan, first-time visitor.** At the attic, “Journal” and “Résumé” let Jordan make a confident choice; the Journal offers a concrete next step. Starting from the supplied telescope URL instead, nothing on the five labels tells Jordan where to find the pixel editor or whether a selection will leave the portfolio. F1 matters more than adding a tutorial.
- **Casey, interrupted phone visitor.** A thumb tap directly on Earth opened the garden, and the sheet’s slider and Pause were close at hand. Reloading from the moth lost the project. A durable project address (F2) would help more than enlarging already usable planet labels.
- **Alex, impatient evaluator.** Can skip the attic entirely and use explicit back controls. To reach the editor from the sky, however, Alex selects Doodle-do, then “Open Doodle-do”, then “Launch editor”. MovieFlix gives no artifact to inspect instead. F4 removes a repeated decision; F5 makes an unavailable demo a useful stop.

**Peak and ending:** the telescope-to-garden reveal and hands-on moth are the emotional peak; the journal and lamp are the strongest introduction to the person. The valley comes when curiosity is rewarded by an availability notice or when a reload sends the visitor back to space. Prioritize a predictable first choice and a worthwhile last impression over more scenery.

**Design decision for synthesis:** Should every planet lead first to a local project introduction, or should the sky stay a mixed launcher with explicit destination cues (F1)? The latter retains the shortest route to live work. Should project links restore the whole garden or the exact inspected object (F2)? The garden alone would resolve the larger loss of place.
