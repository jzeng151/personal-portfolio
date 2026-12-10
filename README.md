# personal-portfolio

## Night visits — interactive 3D portfolio

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [the portfolio](http://127.0.0.1:8000/). Start in the attic with the journal, résumé and contact radio. Choose **Explore** to reach the telescope, or open `/explore/` directly. The original desktop remains at `/classic.html`, linked from the journal. All entry links are relative so the site can also be hosted under a project subdirectory.

Share the [Doodle-do garden](http://127.0.0.1:8000/explore/?view=doodle-do), [Skills belt](http://127.0.0.1:8000/explore/?view=skills), or [attic](http://127.0.0.1:8000/explore/?view=attic) directly. A project URL restores the place, not every camera angle. Notes open as paper over the scene without moving the camera. Close a note with its **×** or **Escape**; **Back to telescope** returns to the chart. In the garden, select the moth to change its wingbeat, or the workshop door to open the pixel editor. In Skills, swipe, scroll or use the arrow keys to browse. Scenes fill the viewport; the upper-right motion control pauses ambient animation. Reduced-motion preferences are respected on arrival.

In the attic, open the **light bulb** at the top right to compare Dusk and Moonlight. Toggle **Window shadow** to see the difference at the same camera angle. The lamps stay warm in both modes. The window shadow is calculated once per room build; the illustrated fallback changes tone without offering 3D shadows.

The 3D viewer uses a local MIT-licensed copy of Three.js 0.160.1 (`worlds/vendor/`). No build step, API key or CDN is required. You can also open `explore/index.html` directly from disk. When WebGL is unavailable, the same objects and panels work in illustrated mode. The Doodle-do editor uses its own site and requires an internet connection.

### Browser tests (development only)

With the server running, `cd tests/night-visits` and run `npm ci`. Set `NIGHT_VISITS_URL=http://127.0.0.1:8000/explore/` and `BROWSER_CHANNEL=msedge` in your environment (requires Edge). Run `npm test`, `npm run layout`, and `npm run accessibility`. Set `NIGHT_VISITS_LIVE=1` to repeat `node --test navigation.cjs` with WebGL enabled.