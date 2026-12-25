# Night Visits — Impeccable detector results

**The first thing to fix is the shared microtype.** On both opening views the detector measured “Night visits” at 9 CSS px on desktop and 8 px at phone width. The renderer status, “Live 3D”, was 9 px in every rendered scan. These are legibility warnings, not WCAG violations based on font size alone. Try at least 11 px for both labels, then recheck the narrow layout. No application changes were made.

## Evidence

Ran the official npm launcher `impeccable@4.13.2` with its `@impeccable/cli-windows-x64@0.1.36` engine on December 6, 2026 (Eastern time). Each findings link is the CLI’s JSON stdout. Counts are per scan; repeated selectors are not new defects. All six scans returned **2** (completed with primary findings); **1** would indicate an operational failure.

| Scan | Primary | Advisory | Raw evidence |
|---|---:|---:|---|
| Telescope `/explore/`, 1280×800 | 2 | 0 | [JSON](explore-1280x800.json) |
| Telescope `/explore/`, 390×844 | 2 | 1 | [JSON](explore-390x844.json) |
| Attic `/explore/?view=attic`, 1280×800 | 2 | 2 | [JSON](attic-1280x800.json) |
| Attic `/explore/?view=attic`, 390×844 | 2 | 2 | [JSON](attic-390x844.json) |
| Attic → Journal open, 390×844 | 2 | 2 | [JSON](journal-390x844.json) · [state before/after](journal-state.json) |
| Static entry HTML + two explicit stylesheets | 1 | 0 | [JSON](source.json) · [stderr](source.stderr.txt) |

### Findings in context

- **`undersized-ui-text`**: `div.signature > span` is the “Night visits” subtitle; `#mode-label` is the live rendering status. The measured sizes match [the desktop and narrow-screen CSS](../../../worlds/observatory.css#L25). The status is the more consequential of the two: it communicates which renderer loaded.
- **`straggler` (advisory)**: the last line of the telescope hint contains only “belt.” at 390 px. The attic hint ends with “radio.” alone at both sizes, including with Journal open. Try “Use the telescope, open my journal, read my résumé, or tune the radio.” Recheck both widths before changing the layout.
- **`repeating-stripes-gradient` (advisory)**: reported against `body` in the attic states. The matching CSS is the [attic footer’s subtle repeating texture](../../../worlds/observatory.css#L14), not a stripe over the entire viewport. The rule identifies a technique; it does not establish that the illustrated desk design is generic or that the texture impairs reading.
- **`kicker-above-heading`**: only after opening Journal. The rendered sheet has “Journal” above “A little about me”. This is an accurate structural match but not necessarily a defect: “Journal” identifies the object just opened. Test whether one heading or both provides better orientation; don't remove context just to silence the rule.
- **`broken-image` (source only)**: [the entry template](../../../explore/index.html#L5) contains `<img id="art" alt="">` without `src`; [the runtime](../../../worlds/worlds.js#L80) assigns a fallback asset. On the phone-width attic run, `study-tall.webp` had decoded (`naturalWidth: 585`), the image was `display:none`, and a 390×626 `#world-view` canvas was present. **Not a reproduced broken image** in that state. This observation does not exercise a failed WebGL initialization.

### How to reproduce

The npm package and cache were installed under a session scratch directory; no skill installation, hook registration, global package installation, or project configuration was needed. From the repository root, with `impeccable` pointing at that scratch install’s executable:

```sh
impeccable detect --json --viewport 1280x800 'http://127.0.0.1:8877/explore/'
impeccable detect --json --viewport 390x844 'http://127.0.0.1:8877/explore/'
impeccable detect --json --viewport 1280x800 'http://127.0.0.1:8877/explore/?view=attic'
impeccable detect --json --viewport 390x844 'http://127.0.0.1:8877/explore/?view=attic'
impeccable detect --json explore/index.html worlds/worlds.css worlds/observatory.css
```

For Journal, a temporary Edge browser with a loopback-only DevTools port loaded the attic at 390×844. After “Live 3D” appeared, the Journal button (`#pins [data-to=personal]`) was focused and Enter pressed. `impeccable detect --json --cdp <port> --target /explore/` scanned that already-open page: the URL alone does **not** select the Journal. The heading “A little about me”, focus on `sheet-title`, and viewport were verified before and after. The browser and temporary profile were closed/removed. No user-visible detector overlay was installed.

## What this covers — and what it does not

The [official detector](https://impeccable.style/docs/detector/) checks specific markup, CSS, or rendered-page patterns. URL mode rendered the initial page at the specified CSS viewport; it did not navigate the experience. The source scanner resolved linked CSS against `explore/`, ignoring `<base href="../worlds/">`, and warned that CSS-dependent HTML checks were incomplete. Passing the real CSS files explicitly allowed their standalone checks, not full HTML/CSS correlation. Browser evidence shows the page itself loaded both correct `/worlds/` stylesheets. No repo-root `DESIGN.md` or `.impeccable/` was present for design-system comparison.

- The upstream [audit directions](https://github.com/pbakaus/impeccable/blob/skill-v4.13.2/skill/reference/audit.md) call for five separately assessed dimensions: accessibility, performance, theming, responsiveness, and implementation integrity. They require verifying detector findings in context, assigning impact/severity, and exercising interactions such as touch rather than inferring them from viewport width. **No `/20` audit score follows from this CLI output.**
- The upstream [critique directions](https://github.com/pbakaus/impeccable/blob/skill-v4.13.2/skill/reference/critique.md) distinguish an independent design assessment from detector/browser evidence. Design specificity, task clarity, cognitive load, heuristic scores and persona walkthroughs require the former. This report supplies detector evidence, **not a completed critique** or a design score.
- The scans do not establish that a visitor can identify a project planet, understand a 3D object, recover from a wrong turn, or reach the résumé using touch or a screen reader. They do not measure frame pacing, contrast throughout a moving scene, behavior on physical phones, or all lighting, motion, panel and fallback states. The most useful follow-up is to watch a first-time phone visitor open a project and return to the attic, then repeat the path by keyboard.
