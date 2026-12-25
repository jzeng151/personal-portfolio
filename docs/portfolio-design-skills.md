# Design skills for Night Visits

**Recommendation:** use Impeccable to critique what is already on screen and Emil Kowalski’s interaction skill to refine what happens after a visitor acts. The portfolio already has a premise: the telescope leads to worlds where visitors discover the work. Preserve it. These are recommendations from reading the authors’ materials, not results from running the skills on this site.

| Resource | What the author supplies | Where I would use it |
| --- | --- | --- |
| Impeccable | `critique` ranks design and usability findings; `audit` checks accessibility, responsiveness, performance and theming. `quieter`, `typeset` and `distill` give the agent specific editing directions.[1] | Review the telescope view at phone and desktop widths. Can a first-time visitor distinguish a selectable planet from the decorative galaxy without hovering? Ask for the three most consequential changes before editing. |
| Emil Kowalski’s `emil-design-eng` | Concrete guidance on press states, easing, motion origins, interruptible gestures and when not to animate.[2] | Refine selection, zoom and Return together. If a visitor presses Escape midway through a close-up, the view should reverse from where it is, not finish the entrance first. |
| Taste Skill | Its author combines art direction with browser checks at multiple widths. The default brief is a company website: real photos, one section per screen, and a hero entrance.[3] | Borrow the reference and screenshot process for alternate compositions of one arrival scene. Do not let its page rules turn the star chart into a marketing page. |
| GOATED UI / `frontend-atlas` | Motion and transition recipes, browser audits, and a showcase the author identifies as built with the skill.[4] | Use as a reference after choosing an effect, not to choose effects for every surface. A showcase is not an independent award record. |

## First experiment

Prototype only the journey from the telescope to Doodle-do’s workshop. Let the planet’s coastline resolve into pixels on approach, then settle the camera so a single animated sprite draws the eye. Make playback speed the first thing the visitor can change. Compare it against an instant cut with the same composition and content. If the longer version doesn’t help a visitor recognize what Doodle-do does, keep the cut. On phone, keyboard, and reduced motion, the same work and the same way back should be easy to find.

Awwwards publishes four judging weights: design 40%, usability 30%, creativity 20%, and content 10%.[5] Treat these as a reason to test whether visitors actually discover the work, not as a score an agent can award itself.

## A winning spatial portfolio to study

Bruno Simon’s 2019 portfolio won Site of the Day.[6] In his walkthrough, Simon explains that he chose a bird’s-eye car game over first-person controls because the latter would be difficult for non-players.[7] His public repository includes the implementation and 3D assets.[8] For Night Visits, borrow the decision rather than the car: let visitors pick the destination and let the camera do the flying.

## Sources

[1] https://github.com/pbakaus/impeccable
[2] https://github.com/emilkowalski/skills
[3] https://github.com/Leonxlnx/taste-skill
[4] https://github.com/flash-hero/GOATED-UI-SKILL
[5] https://www.awwwards.com/about-evaluation
[6] https://www.awwwards.com/sites/bruno-simon-portfolio
[7] https://www.awwwards.com/bruno-simon-portfolio-wins-site-of-the-month-november.html
[8] https://github.com/brunosimon/folio-2019
