# personal-portfolio

## Night visits — interactive 3D portfolio

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [the portfolio](http://127.0.0.1:8000/). The homepage enters the attic, also available at `/explore/`. Select **Projects** on the telescope to reach [the five planets](http://127.0.0.1:8000/explore/?view=chart), or use the journal, résumé and contact radio. The journal links to the [classic desktop portfolio](http://127.0.0.1:8000/classic.html).

| Project | Place | First interaction |
|---|---|---|
| [SoilSense](http://127.0.0.1:8000/explore/?view=soilsense) | Night pass | Select Earth to plant a field, or either instrument screen to compare rotations. Choose a season, plant from a seed packet, then use the dish to see that plan in orbit. |
| [PopEngine](http://127.0.0.1:8000/explore/?view=popengine) | Above Central Park | Compare today’s date with the filing dates on the board. Move the show a week or change the venue and see which deadlines change. The example uses your local calendar and a fixed set of permit rules. |
| [Betwixt and Between](http://127.0.0.1:8000/explore/?view=betwixt) | Wellspring | Meet Nell in the market. Follow the invitation and the lantern, revisit choices in the writer’s journal, and use the hourglass to compare histories. The second history is saved in this browser, not shared between visitors. |
| [renshuu](http://127.0.0.1:8000/explore/?view=renshuu) | Seaside shopping street | Start beside the florist in the glass arcade. Scroll or swipe up to walk downhill to the sea. Tap a counter to talk, or open the shoulder bag for the map and phrasebook. These prepared exchanges have text replay, not voice recording. |
| [Doodle-Do](http://127.0.0.1:8000/explore/?view=doodle-do) | Animation garden | Turn left at the fork to draw or duplicate a frame at the easel. Pull the gold ring to play or pause the full-color garden theater. The cottage opens a local build of Doodle-Do; your edits play onstage when you return. |

Choose an illustrated book on the attic shelf to read about a project. Its picture takes you to the world. You can also open the book beside the little telescope in the scene without leaving your work. Select the telescope or plushies to return to the chart. The books use local examples and optional recordings, not live AI, permit decisions or agricultural advice.

In 3D the book, telescope and pair of toys stay in place when you turn away. Open the **field guide** beside the compass for the project book or the star chart from any stop. The illustrated edition has its own arrangement. Book travel uses a [capture of the destination](docs/night-visits-direction.md) rather than enlarging the picture on the page. The capture shows a fresh visit, not the visitor’s saved progress. Tap again or press Escape during the dissolve to stay in the book. With motion paused the trip starts immediately.

The [original walkthroughs](http://127.0.0.1:8000/explore/?view=chart&controls=classic) are available with `controls=classic`. Wellspring’s `?split=50`, `#market`, `#ruins` and `#flood` links still work. In the classic viewer, `worlds/projects.js` lets you omit any combination of `problem`, `engineering`, `demo`, `live` and `repo`. Omit all five to hide the details control without removing the experience. `demo` can be a local clip or an HTTPS video file; `live` is an HTTPS app URL. Doodle-Do’s clip is a product recording. PopEngine and SoilSense use walkthroughs made from project screenshots.

Drag or swipe to look around. **A/D** or **←/→** turn the camera. Scroll to move along a path, or use **W/S**, **↑/↓** or the arrows beside the compass. Tap the compass or press **R** to return to the start. **R** also recenters the attic. **H** hides the controls. **Escape** restores them or closes a note. The motion control pauses ambient animation and makes travel instantaneous; the initial setting follows reduced-motion preferences. At Twin Peaks, the comparison handle uses the arrow keys when focused. With no note or transition open, press **Escape** to return directly to the telescope.

The star marks a world that’s still loading. Viewpoint arrows appear when its 3D path is ready, even with motion paused. The viewer starts lighter on devices that report limited memory or data saving, then adjusts resolution and reflections to sustained frame times. Slow animation alone never switches a world to 2D. If the browser refuses the initial graphics settings, the viewer tries a lighter 3D context on the default adapter. If the browser discards the canvas during travel, the next world can use a fresh one without repeating the download. If graphics or a required download fail, **Illustrated view · Retry 3D** lets you try again without returning to the telescope.

If 3D is slow on your computer, [open the illustrated edition](http://127.0.0.1:8000/explore/?quality=illustrated). It skips WebGL and the 3D engine, keeps the books and project activities, and stays illustrated as you travel. Open `/explore/` again for 3D.

To compare graphics settings, open `/explore/?view=chart&quality=low`, replacing `low` with `balanced` or `high` as needed. Omit `quality` for automatic adjustment. Inspect `document.body.dataset.quality` for the active level and `document.body.dataset.graphicsError` for a fallback reason (`requested` for the illustrated link, otherwise `webgl-unavailable`, `context-lost`, `assets`, `initialization` or `render`). A lost context alone does not prove that memory ran out.

The garden starts with Doodle-Do’s four-frame chicken walk. Draw with a pointer or use the arrow keys and Space on the canvas. The cottage takes a copy of the easel drawing. If both versions have changed, choose which to open. The garden uses tab storage where available; save a `.doodledo` file for a lasting copy. The separate hosted editor does not automatically receive local edits.

In the attic, open the **light bulb** at the top right to compare Dusk and Moonlight. Toggle **Window shadow** to see the difference at the same camera angle. The lamps stay warm in both modes. The window shadow is calculated once per room build; the illustrated fallback changes tone without offering 3D shadows.

The viewer uses a local MIT-licensed copy of Three.js 0.160.1 (`worlds/vendor/`). Each project builds a 3D scene and defines a route through it. `worlds/roam.js` moves a perspective camera continuously along that route, with independent look controls. These are guided paths, not unrestricted walking. Both histories of Wellspring share one camera so the comparison stays aligned as you move. `worlds/assets/night/` contains per-place WebP bundles, clips and local fonts with their licenses. No build step, API key or CDN is required. `explore/index.html` also works directly from disk. Without WebGL, illustrated views retain the actions and notes. External links, including the separately hosted editor, require internet access.

PopEngine’s skyline is an illustration based on selected [City of New York building records](https://data.cityofnewyork.us/d/5zhs-2jue), projected onto the Manhattan street grid. It is not an official city rendering.

## Testing and publishing

With the local server running, set `NIGHT_VISITS_URL=http://127.0.0.1:8000/explore/` and `BROWSER_CHANNEL=msedge` in your shell (requires Edge). Run `npm ci` in `tests/night-visits/` and `npm test` for the entry, navigation and motion checks. `npm run layout` and `npm run accessibility` run the separate audits.

For Cloudflare, run `npx wrangler@4.162.0 dev --local` from the repository root. Wrangler runs `node scripts/build-site.cjs` to copy only public site files into `.wrangler/site`. The `_redirects` rules serve directory indexes without renaming `.html` bookmarks. Check `/`, `/classic.html` and `/explore/?view=popengine` before publishing.

Deployment is manual. From a clean checkout of the intended commit, run `npx wrangler@4.162.0 deploy --dry-run`, then `npx wrangler@4.162.0 deploy --strict` with the Cloudflare account for `jzeng.dev`. A Git merge or revert alone does not update the site. To roll back, redeploy a known-good release or restore a previous deployment in Cloudflare.