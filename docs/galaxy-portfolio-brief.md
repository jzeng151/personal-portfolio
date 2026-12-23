# Atlas v1 — approved brief

## Confirmed direction

- Each portfolio section appears as
  a place on the home screen.
  Selecting a place transitions into
  its section view.
- Projects is a galaxy; each project
  is a planet. Visitors choose a
  world and the camera handles the
  flight. Steering is not part of
  travel.
- Arrival opens an explorable
  setting with interactive objects,
  not just a project information
  panel.
- The planned showcase is Doodle-Do, SoilSense, PopEngine,
  Betwixt and Between, and renshuu. Lyre is deferred while it is in development.
  Doodle-Do, a web app for animating pixel art, remains the reference world.
  The current `/explore/` prototype features that world alongside two external
  projects (Revis and Chain Reaction) and archived MovieFlix notes. Those stops
  are not implementations of the other planned showcase worlds.
- Aim for good performance on mobile
  phones released in the last five
  years. This is a preference, not a
  hard device cutoff.

- Visitors can browse finished
  Doodle-do animations and remix one
  in place. Opening the workshop
  door loads Doodle-do’s own URL in
  an iframe inside the portfolio;
  the portfolio does not recreate
  the full editor.

- In v1, the only in-place remix
  edit is playback speed. Drawing
  and rearranging frames stay in
  Doodle-do. The workshop opens
  Doodle-do normally; the speed
  setting does not transfer into the
  editor. Label the door **Open
  Doodle-do**, not **Continue
  editing**.

- On Doodle-do’s planet, the camera
  stays at a fixed position,
  visitors can look left or right,
  and tapping an interactive object
  zooms the view onto it. These
  controls are not a requirement for
  other worlds: their interactions
  can be chosen to suit each
  project’s creative identity.
- The opening view shows the
  workshop without requiring a turn.
  Include one sample animation
  alongside it when the viewport has
  enough room; prioritize the
  workshop on narrow screens.
- When visible on arrival, the
  featured animation loops while its
  surroundings stay still. With
  reduced motion enabled, the
  animation starts only on request.

## Home screen direction

Each destination has a small,
always-visible label beside it in
the overview. No label boxes or
decorative orbit trails; visitors
can choose a destination on the
first tap without hovering.

The galaxy itself should look
realistic. Keep only the background
character of mock C: near-black
space with scattered pinprick stars.
None of A/B/C’s entity treatments is
approved; destinations should feel
part of the same space rather than
icons pasted over it. Each planet
gets its own art direction.

From a distance it belongs to the
realistic galaxy; its distinctive
style starts to appear during the
guided approach, before landing. For
Doodle-do, a coastline resolving
into pixels is one possible
treatment.

The attic is the default entrance to Night Visits.
Atlas remains available as the Star chart.

The Projects spiral is an exterior
landmark only. Once inside it, show
the project planets against local
stars, not the same galaxy behind
them. This also applies to the sky
after landing.

Version A (Atlas) has exactly three
labeled destinations: Projects
(galaxy), Skills (asteroid belt),
and Homeworld.

Selecting Homeworld returns to the attic home page, not a separate study.
A journal opens About,
a document on the desk opens Résumé,
and a radio opens Contact. All three
labels are visible on arrival.

The Skills belt is browse-only:
visitors pan past floating
asteroids, each labeled with one
skill or tool. There are no groups,
tap actions, detail pages, or
project links.

Version B (House) starts inside a
cozy attic study with a telescope at
the open window. Selecting **Explore** at the telescope opens the star chart.

Skills is available on the chart, not on the attic home screen. The workbench is scenery;
the home attic contains the journal, résumé and contact radio.

Compare the two playable entrances
at `worlds/index.html#atlas/home`
and `worlds/index.html#house/home`.

The prototype uses layered WebP
scenes and native HTML controls;
this does not settle the production
rendering engine.

## Approved v1 architecture

Start in the attic; retain Atlas as an alternate map and preserve its deep links.

Start with ordinary HTML navigation
and layered artwork for guided
travel, the browsable Skills belt,
and fixed-position landing views.
Animate the featured sprite
independently of its surroundings.

Add a lazy-loaded vanilla Three.js
scene only if a particular journey
needs depth or motion the layered
version cannot deliver. Do not
introduce React Three Fiber solely
for the atlas; revisit it if future
worlds need substantial shared React
UI and scene state.

Leave final artwork and individual
future project interactions to their
own design passes.

Before release, test a complete trip
on a representative older phone and
verify that the deployed portfolio
can embed Doodle-do, with a direct
link available.

Requirements sign-off does not
publish or replace the existing
portfolio.
