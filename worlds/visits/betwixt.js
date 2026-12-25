// The writer's square. No URL choice, comparison gesture or camera pose is a story event.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const button = (action, text, attrs = '') => `<button type="button" data-do="${action}" ${attrs}>${text}</button>`;
  const icon = (id, extra = '') => `<svg class="wb-art ${extra}" aria-hidden="true" viewBox="0 0 100 120"><use href="#wb-${id}"/></svg>`;
  const limit = (n, low, high) => Math.max(low, Math.min(n, high));

  // Small paintings for the illustrated edition and the writer's journal.
  const pieces = `<svg class="wb-patterns" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="wb-gilt" x2=".9" y2=".5"><stop stop-color="#fffcca"/><stop offset=".49" stop-color="#ffbc56"/><stop offset=".66" stop-color="#ab5922"/><stop offset="1" stop-color="#ffe695"/></linearGradient>
    <linearGradient id="wb-sea" x2=".4" y2=".9"><stop stop-color="#96e1ce"/><stop offset=".55" stop-color="#23867e"/><stop offset="1" stop-color="#12364e"/></linearGradient>
    <linearGradient id="wb-hair" x2=".6" y2=".85"><stop stop-color="#f09549"/><stop offset=".38" stop-color="#ac4830"/><stop offset="1" stop-color="#492335"/></linearGradient>
    <radialGradient id="wb-skin" cx=".35" cy=".24" r=".75"><stop stop-color="#ffe4ac"/><stop offset="1" stop-color="#df8b5f"/></radialGradient>
    <linearGradient id="wb-glaze"><stop stop-color="#77202b"/><stop offset=".28" stop-color="#ec3e1d"/><stop offset=".49" stop-color="#ff9952"/><stop offset=".77" stop-color="#b22219"/><stop offset="1" stop-color="#5f161d"/></linearGradient>
    <linearGradient id="wb-wool"><stop stop-color="#14223b"/><stop offset=".3" stop-color="#19656c"/><stop offset=".69" stop-color="#278682"/><stop offset="1" stop-color="#12263e"/></linearGradient>
    <radialGradient id="wb-fur" cx=".36" cy=".23" r=".73"><stop stop-color="#ffcc82"/><stop offset=".56" stop-color="#d78c4c"/><stop offset="1" stop-color="#824226"/></radialGradient>
    <linearGradient id="wb-paper" x1="0" y1="0" x2="1" y2=".75"><stop stop-color="#fff7d3"/><stop offset=".58" stop-color="#ffdf9f"/><stop offset="1" stop-color="#b68650"/></linearGradient>
    <pattern id="wb-thread" patternUnits="userSpaceOnUse" width="5" height="7"><path stroke="#6e392780" stroke-width=".7" d="M1 0l-2 3m4 0L0 6m6-3L3 6"/></pattern>
    <linearGradient id="wb-copper" x2=".55" y2="1"><stop stop-color="#ffd38a"/><stop offset=".39" stop-color="#e48b48"/><stop offset=".66" stop-color="#c06532"/><stop offset="1" stop-color="#8d3826"/></linearGradient>
    <g id="wb-eclipse" stroke="none" fill="url(#wb-gilt)">
      <circle r="8" fill="#153840" stroke="#d6a461" stroke-width="1.3"/><path d="M0-6A6 6 0 1 0 6 0A5 5 0 0 1 0-6"/>
      ${Array.from({length:12},(_,i)=>`<path transform="rotate(${30*i})" d="M-1-9Q-3-13 0-15Q0-12 1-10Z"/>`).join('')}
    </g>
    <g id="wb-star" fill="#fff3b6" stroke="none"><path d="M0 -10Q1 0 7 0Q1 1 0 10Q-1 1-7 0Q-1 0 0-10"/></g>
    <g id="wb-moss" stroke="#5e3027" stroke-width="2.8">
      <path fill="url(#wb-fur)" d="M28 67Q3 42 10 26Q2 11 21 6Q32 4 36 14Q49 7 63 14Q72 2 87 10Q100 20 88 31Q94 55 73 62Q97 81 78 103Q51 115 22 102Q8 84 28 67"/>
      <path fill="#93462a" stroke="#ffc07d" d="M16 27Q8 17 18 13T31 19ZM70 19Q80 7 86 17T79 28Z"/>
      <path fill="url(#wb-fur)" d="M21 21Q1 60 50 61Q98 61 77 22Q46 2 21 21"/>
      <path fill="url(#wb-thread)" stroke="none" d="M21 21Q1 60 50 61Q98 61 77 22Q46 2 21 21"/>
      <path d="M48 13Q44 26 48 41M49 63V108" stroke="#6c3927" stroke-width="1.1" stroke-dasharray="2 2"/>
      <g fill="#321f27"><circle cx="30" cy="33" r="4"/><circle cx="67" cy="33" r="4"/></g>
      <g fill="#fffae4" stroke="none"><circle cx="29" cy="31" r="1.5"/><circle cx="66" cy="31" r="1.5"/></g>
      <ellipse cx="48" cy="46" rx="16" ry="11" fill="#ffda94"/><path d="M43 41Q48 37 54 41L49 46Z" fill="#4e3027"/>
      <path d="M19 54Q54 67 79 53L79 64 95 87 82 96 67 68Q42 76 19 65Z" fill="#c31e32"/>
      <path d="M20 63Q43 73 71 64L85 89" fill="none" stroke="#ffe6a4" stroke-width="2" stroke-dasharray="4 2"/>
      <defs><g id="wb-paw"><ellipse rx="17" ry="16" fill="url(#wb-fur)"/><ellipse rx="12" ry="11" stroke="#6f4838" fill="#f1b474" stroke-width="1.2" stroke-dasharray="2 2"/>
        <path d="M-5-4l-1-1m5 0v-2m6 3 1-1M-4 4Q1-4 5 4T-4 4" stroke-linecap="round" fill="#6f3829"/></g></defs>
      <use href="#wb-paw" x="23" y="95"/><use href="#wb-paw" x="76" y="95"/>
    </g>
    <g id="wb-fluff" fill="#fff8de" stroke="#846457" stroke-width="1.1"><path d="M-7 0Q-10-7-3-5Q2-13 6-5Q14-5 10 3Q11 9 5 8Q1 12-3 6Q-12 8-7 0"/></g>
    <g id="wb-torn" stroke="#4b2730" stroke-width="2.2" stroke-linejoin="round">
      <g transform="translate(3 8) rotate(-16 46 59) scale(.89)">
        <path fill="#94502d" d="M32 54Q3 56 5 81Q11 93 21 82L20 101Q50 115 78 101L73 78Q88 88 94 80Q99 68 68 52Z"/>
        <path fill="url(#wb-fur)" d="M11 32Q-2 19 12 8Q25-1 36 15Q48 8 67 14L72 12 73 19 79 16 77 23 85 22 83 30Q98 61 51 63Q6 62 11 32Z"/>
        <path fill="#5f3626" d="M12 14Q22 5 28 17L17 25ZM69 17L79 12 88 24 82 33Z"/>
        <use href="#wb-fluff" x="79" y="19"/><path d="M74 8Q76 2 91 3M84 27Q96 32 94 17" fill="none"/>
        <path d="M27 34l7 6m0-7-7 8"/><circle fill="#2d2031" cx="63" cy="34" r="4"/>
        <ellipse cx="46" cy="47" rx="16" ry="11" fill="#efc790"/><path d="M41 42L51 41 47 47Z" fill="#39202a"/>
        <path d="M18 54Q42 66 77 53L81 64 95 101 87 96 86 105 79 99 77 105 67 68Q44 77 18 65Z" fill="#bf1531"/>
        <path d="M23 61Q47 70 75 59L90 93" fill="none" stroke="#ffbd72" stroke-dasharray="3 3"/>
        <ellipse cx="23" cy="97" rx="16" ry="15" fill="#b4754b"/><ellipse cx="67" cy="98" rx="15" ry="13" fill="#cc8a4a"/>
        <path fill="#3b1d26" d="M32 75L44 76 49 85 46 89 54 103 40 96 41 87Z"/>
        <path d="M27 76L39 73M35 84L47 78M38 93L54 85M47 99Q55 97 52 110" stroke-width="1.4"/>
        <use href="#wb-fluff" x="44" y="88"/>
      </g>
      <path fill="#b56b3a" d="M78 16Q75 6 85 4Q99 3 98 18Q98 27 85 29L86 22 79 23Z"/>
      <path fill="#efb46d" d="M82 13Q88 3 94 14Q95 20 88 22Z"/>
      <path d="M81 22Q74 35 62 28" stroke-width="1.3" stroke-dasharray="3 2"/>
      <use href="#wb-fluff" x="11" y="98"/><use href="#wb-fluff" transform="translate(21 112) scale(.6)"/>
    </g>
    <g id="wb-cloth" stroke="#693928" stroke-width="2">
      <path d="M3 54L38 23 96 42 83 99 20 107Z" fill="#e6b976"/>
      <path d="M8 60L40 31 92 48M20 98L76 91 92 48" stroke-dasharray="4 3" stroke="#9c4427"/>
      <path d="M4 52L83 98 20 107Z" fill="#ffebba"/><path d="M21 107L96 42 83 99Z" fill="#efd398"/>
    </g>
    <g id="wb-wrapped"><use href="#wb-cloth"/><use href="#wb-torn" transform="translate(9 1) scale(.8)"/>
      <path d="M4 52L83 98 20 107Z" fill="#ffebba" stroke="#693928" stroke-width="2"/><path d="M21 107L96 42 83 99Z" fill="#efd398" stroke="#693928" stroke-width="2"/>
      <path d="M31 104L94 52" stroke="#aa3227" stroke-width="3" stroke-dasharray="5 3"/>
    </g>
    <g id="wb-stitched"><use href="#wb-moss"/><path d="M63 16L75 26M67 12L79 22M36 76L55 89M39 73L34 80M45 78L40 84M53 83L47 89" stroke="#512733" stroke-width="2"/></g>
    <g id="wb-purse" stroke="#522432" stroke-width="2.5">
      <path d="M27 17L42 23 54 13 65 23 77 18 65 38Q117 101 53 106Q-15 103 35 39Z" fill="url(#wb-hair)"/>
      <path d="M32 35Q53 43 68 34M32 42Q49 49 69 41Q91 46 79 73" fill="none" stroke="url(#wb-gilt)" stroke-width="5"/>
      <path d="M31 43Q11 72 21 85M38 44Q29 58 34 60M58 45Q72 68 62 88M21 85Q43 110 76 91" stroke="#f7b865" stroke-width="1.2" stroke-dasharray="2 2"/>
      <use href="#wb-eclipse" transform="translate(48 74) scale(1.37)"/>
    </g>
    <g id="wb-nell" stroke="#422a34" stroke-width="1.2">
      <path fill="#402533" d="M37 94H48L46 115Q27 119 34 111L38 107ZM52 95H64L63 110Q68 119 52 116Z"/>
      <path fill="url(#wb-wool)" d="M44 35Q27 41 32 55L36 64Q25 82 23 103Q47 111 76 103Q74 85 63 64L67 49Q62 36 54 35Z"/>
      <path fill="#e6b77a" d="M40 64H56L64 99Q45 102 34 98Z"/>
      <path stroke="#ffd97c" stroke-width="2" d="M25 101Q47 108 74 101M36 63H63"/>
      <path fill="#13303e" d="M34 63L38 66 28 99 24 101ZM61 64Q66 91 73 98L64 100Z"/>
      <use href="#wb-eclipse" transform="translate(48 88) scale(.48)"/>
      <path fill="#b72b28" d="M37 31Q50 35 60 31L69 43Q52 51 32 44Q23 60 12 53L17 49 12 45Q25 48 34 39Z"/>
      <path d="M15 51Q23 57 32 42Q51 49 65 42" stroke="#fdb463" fill="none"/>
      <use href="#wb-eclipse" transform="translate(33 42) scale(.35)"/>
      <g transform="translate(5 4) rotate(-5 45 24) scale(.91)">
        <path fill="#612731" d="M38 35Q22 28 31 11Q40-2 59 4Q75 10 66 36L66 43Z"/>
        <path fill="url(#wb-skin)" d="M33 16Q31 34 42 38Q54 40 60 26L54 10Z"/>
        <path d="M33 26Q37 29 41 27M49 28Q52 30 57 27" stroke="#d77959" stroke-width="3"/>
        <path d="M34 24Q36 21 41 24M47 24Q51 21 55 24" stroke-width="1.7"/>
        <path fill="#41212a" d="M33 21Q36 17 41 18L41 19ZM46 18L46 17Q53 18 56 22Z"/>
        <path d="M43 26L41 29H44M41 33Q44 31 48 34" fill="none" stroke="#953b36"/>
        <g fill="#273135"><ellipse cx="37" cy="24" rx="1.3" ry="1.7"/><ellipse cx="50" cy="24" rx="1.6" ry="1.9"/></g>
        <path fill="url(#wb-hair)" d="M31 22Q28 2 49 2Q69 0 69 20L62 31Q63 19 52 12Q45 17 33 16Z"/>
        <path d="M33 14Q44 14 49 10M57 12L60 15" fill="none" stroke="#d37444"/>
        <path fill="#ffe2a1" d="M62 20L57 18 61 16 63 12 65 17 70 18 64 21Z"/><circle cx="63" cy="18" r="1.5" fill="#10585d"/>
      </g>
      <path fill="url(#wb-sea)" d="M31 43Q24 50 27 61L41 65 46 58 36 54M65 43Q76 53 68 65L50 63 50 57 60 54"/>
      <path fill="#6b2a27" d="M58 30Q71 29 69 40Q75 43 71 49Q75 53 69 57L73 65 65 61Q60 63 62 57Q57 54 61 49Q56 45 60 41Q53 36 58 30Z"/>
      <path d="M58 33Q67 36 69 40L61 45 70 50 63 55M66 57L69 61" fill="none" stroke="#bf5834" stroke-width="2.4"/>
      <path d="M61 57L68 58" stroke="#ffc25b" stroke-width="2"/>
      <path fill="url(#wb-skin)" d="M34 57Q35 51 45 54Q56 52 60 59Q42 68 34 57Z"/>
    </g>
    <g id="wb-copper-piece" fill="url(#wb-copper)">
      <circle cy="3" r="21" fill="#8d3826" stroke="#421f22" stroke-width="2"/><circle r="21" stroke="#632e22" stroke-width="1.5"/>
      <circle r="18" fill="none" stroke="#793810" stroke-width="2" stroke-dasharray="1 3"/>
      <path d="M-20-5Q-16-22 1-21L-7-18Z" fill="#fff1ba"/>
      <use href="#wb-eclipse" transform="scale(1.1)"/>
    </g>
    <g id="wb-coins">
      <use href="#wb-copper-piece" transform="translate(24 57) rotate(-16)"/><use href="#wb-copper-piece" transform="translate(73 45) rotate(16)"/>
      <use href="#wb-copper-piece" transform="translate(50 78) rotate(22)"/>
    </g>
    <g id="wb-wages"><use href="#wb-nell"/><use href="#wb-coins" transform="translate(32 37) scale(.28)"/></g>
    <g id="wb-purchase"><use href="#wb-nell"/><use href="#wb-moss" transform="translate(30 40) scale(.32)"/></g>
    <g id="wb-letter" stroke="#753832" stroke-width="2.5">
      <path fill="url(#wb-wool)" d="M40 71L28 108 43 111 51 72Z"/><path fill="url(#wb-glaze)" d="M48 71L58 111 71 108 60 72Z"/>
      <rect x="6" y="31" width="88" height="57" rx="3" fill="url(#wb-paper)"/>
      <path d="M6 86L49 51 94 86M6 32L50 67 94 32Z" fill="url(#wb-paper)"/>
      <path d="M16 40H84M35 46H65" stroke="#d2a86a"/>
      <path d="M37 64L39 57Q42 51 49 52L51 50 55 53Q64 54 63 66L65 70 61 72Q52 82 43 76L38 76 39 72Z" fill="#bd293d"/>
      <circle cx="50" cy="65" r="10" fill="none" stroke="#f68d54"/>
      <path d="M44 65L50 59 56 65 50 71Z" fill="#fff7b8" stroke="none"/>
      <circle cx="63" cy="73" r="8.4" fill="#144046" stroke="#ce8b42"/>
      <use href="#wb-eclipse" transform="translate(63 73) scale(.56)"/>
    </g>
    <g id="wb-hand" stroke="#46263a" stroke-width="2.3" stroke-linejoin="round">
      <path fill="url(#wb-wool)" d="M5 105L29 68 68 85 55 119 21 114Z"/>
      <path fill="url(#wb-skin)" d="M30 72Q13 58 21 26Q26 22 29 32L34 43 44 17Q50 9 53 17L49 36 62 10Q70 6 70 14L61 39 77 17Q86 14 83 24L72 46 88 32Q96 32 92 41L77 64 59 83Z"/>
      <path d="M33 43Q48 40 52 57M54 63Q60 52 73 49" stroke="#a05a3a"/>
      <path fill="url(#wb-gilt)" d="M25 60L73 82 62 103 14 80Z"/>
      <path fill="#713342" d="M23 68L64 86 61 93 20 75Z"/><use href="#wb-eclipse" transform="translate(43 81) scale(.66)"/>
    </g>
    <g id="wb-stone" stroke="#382737" stroke-width="2.3" stroke-linejoin="round">
      <path fill="#807887" d="M4 58L15 32 70 23 93 37 94 59 85 67 91 96 17 102 3 92Z"/>
      <path fill="#c8b098" d="M4 58L15 32 70 23 93 37 67 53Z"/>
      <path fill="#261929" d="M5 68L67 63 94 51 85 70 62 81 6 87Z"/>
      <path d="M69 53L65 63M65 80L58 89 63 101M40 29L36 38 47 42 45 53"/>
      <path stroke="#ffdd96" d="M8 88L62 82 86 71"/>
    </g>
    <g id="wb-sent"><use href="#wb-hand"/><use href="#wb-letter" transform="translate(7 -5) rotate(13 50 50) scale(.85)"/><path fill="url(#wb-skin)" stroke="#512437" stroke-width="2" d="M20 51Q20 25 27 29L40 49Q42 64 29 58"/></g>
    <g id="wb-hidden"><use href="#wb-stone"/><path fill="#ecd697" stroke="#3a1f32" stroke-width="2" d="M15 75L69 68 77 75 20 85Z"/><path fill="#a9232b" d="M28 76L43 74 46 107 36 100 30 111Z"/></g>
    <g id="wb-lamp" stroke="#562c28" stroke-width="3">
      <circle cx="50" cy="14" r="10" stroke="url(#wb-gilt)" fill="none"/>
      <path fill="url(#wb-gilt)" d="M13 38L50 15 87 38 76 44 71 88 82 98 50 111 18 98 29 88 24 44Z"/>
      <path fill="currentColor" d="M23 44L48 50 76 44 70 89 49 95 30 89Z"/>
      <path stroke="#b3773f" d="M49 51V93M15 39L48 46 86 39M19 97L49 104 81 97" fill="none"/>
      <path d="M31 49Q28 92 45 68T30 64M68 49Q74 92 55 68T69 64M19 40L30 73M79 40L69 73" fill="none" stroke="#504032" stroke-width="1.7"/>
      <use href="#wb-eclipse" transform="translate(50 69) scale(.78)"/>
    </g>
    <g id="wb-fire"><path d="M38 77Q32 66 48 49Q55 65 63 66L66 56Q76 83 52 87Q41 87 38 77Z" fill="#f86f22" stroke="#9c3722" stroke-width="2"/><path fill="#fff3a5" d="M46 76L51 60 59 75Q54 88 46 76"/></g>
    <g id="wb-road" color="#ffdb68"><use href="#wb-lamp"/><use href="#wb-fire"/></g>
    <g id="wb-dark" color="#272032"><use href="#wb-lamp"/><path d="M28 46L49 53 74 47 69 86 49 93 32 86Z" fill="#241d36"/><path d="M49 53V93" stroke="#ad7850" stroke-width="2"/></g>
    <g id="wb-lens" stroke="#18445b" stroke-width="2"><circle cx="50" cy="58" r="37" fill="url(#wb-gilt)"/><circle cx="50" cy="58" r="31" fill="url(#wb-sea)"/><path d="M24 58Q24 35 50 32M32 55Q32 44 45 41" stroke="#c0faff" stroke-width="4"/><use href="#wb-star" x="62" y="67"/></g>
    <g id="wb-ferry" color="#40f5ff"><use href="#wb-lamp"/><use href="#wb-lens" transform="translate(21 36) scale(.58)"/></g>
    <g id="wb-match"><path d="M18 104L62 47" stroke="#502032" stroke-width="12"/><path d="M18 104L62 47" stroke="#ffcd73" stroke-width="7"/><use href="#wb-fire" transform="translate(5 -56) scale(1.2)"/></g>
    <g id="wb-cap" stroke="#452538" stroke-width="2.3"><path d="M36 57L85 29" stroke-width="11"/><path d="M36 57L85 29" stroke="url(#wb-gilt)" stroke-width="7"/><path d="M13 86Q23 77 28 52Q35 41 43 52Q48 78 59 86Z" fill="url(#wb-gilt)"/><ellipse cx="36" cy="86" rx="24" ry="7" fill="#471f30"/></g>
    <linearGradient id="wb-clay" x2=".2" y2="1"><stop stop-color="#c54327"/><stop offset=".6" stop-color="#9f251f"/><stop offset="1" stop-color="#471e29"/></linearGradient>
    <g id="wb-jug" stroke="#7c3027" stroke-width="3">
      <ellipse cx="76" cy="57" rx="19" ry="25" fill="none" stroke="#a74526" stroke-width="8"/>
      <path d="M29 18H64Q46 36 72 56Q95 80 65 102H26Q0 77 20 56Q46 38 29 18Z" fill="url(#wb-clay)"/>
      <path d="M20 56Q28 43 31 43L25 54Z" fill="#eeaa63" stroke="none"/>
      <ellipse cx="46" cy="17" rx="18" ry="6" fill="#4c2128"/>
      <path stroke="url(#wb-gilt)" stroke-width="4" d="M28 20H65M32 33H60M16 59H74M12 78H79M28 99H64"/>
      <path d="M23 69L32 62 44 73 56 62 66 69" stroke="#ffc07a" fill="none"/>
    </g>
    <g id="wb-journal" stroke="#341c29" stroke-width="2">
      <path fill="#702e26" d="M10 26L75 12 88 21V103L23 114 10 106Z"/>
      <path fill="#f5cb8c" d="M12 29L85 21V99L18 110Z"/>
      <path fill="#9c4337" d="M9 22L81 10V94L9 106Z"/>
      <path d="M16 21V104M24 26L76 17V89L24 99Z" stroke="#e8ad61" fill="none"/>
      <path d="M37 65Q45 37 95 4L92 24 78 37 86 34Q71 55 52 58L39 77Z" fill="#fff1c2"/>
      <path d="M32 82Q56 43 83 20" stroke="#a57b4b" fill="none"/>
      <path d="M60 101L73 99V119L66 114 60 119Z" fill="#d55032"/>
    </g>
    <g id="wb-glass" stroke="#622f2f" stroke-width="2.3">
      <path fill="#443844" d="M14 12H86L77 28 69 57 79 95 88 106H12L21 94 31 56Z"/>
      <path fill="#346074" d="M25 21H75Q75 42 53 59Q77 76 75 99H25Q23 76 47 59Q25 42 25 21Z" stroke="#fff6b3"/>
      <path fill="#ffc256" stroke="none" d="M29 34H71L50 58ZM26 97Q48 71 74 97Z"/>
      <path d="M50 56V86" stroke="#ffe49f" stroke-width="4" stroke-dasharray="4 6"/>
      <path fill="url(#wb-gilt)" d="M15 11H85V110H15ZM23 19V101H77V19Z" fill-rule="evenodd"/>
      <rect x="7" y="5" width="86" height="13" rx="6" fill="url(#wb-gilt)"/><rect x="7" y="102" width="86" height="13" rx="6" fill="url(#wb-gilt)"/>
      <use href="#wb-star" x="35" y="30"/>
    </g>
    <g id="wb-door" stroke="url(#wb-gilt)" stroke-width="2">
      <ellipse cx="50" cy="60" rx="36" ry="45" fill="#091b2e"/>
      <ellipse cx="50" cy="60" rx="43" ry="49" stroke-dasharray="1 3" stroke-width="6"/>
      <ellipse cx="50" cy="60" rx="28" ry="53" transform="rotate(23 50 60)"/>
      <path d="M62 12L42 51 54 68 41 104 59 67 48 49Z" fill="#fff4ba"/>
      <circle cx="35" cy="35" r="8" fill="#ffce65"/><circle cx="68" cy="26" r="4" fill="#fffbdf"/>
      <use href="#wb-star" x="74" y="81"/><use href="#wb-star" x="25" y="78"/>
    </g>
  </defs></svg>`;

  const key = 'nv.wellspring.visit.1', otherKey = 'nv.wellspring.other.1';
  const labels = {nell:'Nell', letter:'Letter', lamp:'Lantern', jug:'Jug', rescue:'Rescue', relief:'Relief boat', pass:'Pass', moss:'Moss'};
  const options = {
    nell: {buy:'Buy Moss', leave:'Keep the coins'},
    letter: {send:'Deliver the invitation', hide:'Hide the letter'},
    lamp: {road:'Light the road', dark:'Leave the road dark', ferry:'Signal the ferry'},
    jug: {take:'Take the blue glass', leave:'Leave the glass'},
    rescue: {lift:'Lift Moss out'},
    relief: {call:'Call a relief boat'},
  };
  const first = () => ({events:[], seconds:120, glimpse:'', flipped:false, paused:false});

  // Events retain their place in the story when rewritten. Only the event log is
  // persisted; the present, the graph, and both renderers use this same projection.
  const choices = events => Object.fromEntries(events.map(({id,value}) => [id,value]));
  function glassBeforeSignal(events) {
    // A new signal goes at the end; a revision stays at the original lantern visit.
    for (const {id, value} of events) {
      if (id === 'lamp') break;
      if (id === 'jug') return value === 'take';
    }
    return false;
  }
  function present(story) {
    const entries = choices(story.events);
    const {nell, letter, jug, lamp, rescue} = entries;
    // In the other square the glass is for a new relief call, not a revised signal.
    const glassAtLamp = story.other ? jug === 'take' : glassBeforeSignal(story.events);
    const ferry = glassAtLamp && lamp === 'ferry';
    const settled = !!(nell && letter && lamp);
    const truce = settled && (ferry || (letter === 'send' && lamp === 'road'));
    const sacked = settled && !truce;
    const rebuilt = !!(sacked && entries.relief && rescue);
    const ruined = sacked && !rebuilt;
    const bought = nell === 'buy' || nell === 'auto-buy';
    const carried = bought || !!rescue;
    const pool = ruined && !carried;
    const title = rebuilt ? 'The rebuilt market' : ruined ? 'The ruins' : truce ? 'A truce at the pass' : 'The uneasy market';
    const sign = rebuilt ? 'Rebuilt by the river' : ruined ? 'The talks failed' : truce ? (ferry ? 'Truce by river' : 'The pass is open')
      : letter && lamp ? 'Last call at the toy stall' : letter ? 'Awaiting a signal' : lamp ? 'Awaiting the letter' : 'The pass is disputed';
    const notes = {
      nell: nell === 'buy' ? 'Nell bought Moss with her three coppers.' : nell === 'leave' ? 'Nell kept her coins.'
        : nell ? `While you were away, Nell ${bought ? 'bought Moss' : 'left the stall empty-handed'}.` : 'Nell counts three copper coins beside the toy stall.',
      letter: letter === 'send' ? 'You delivered the invitation to the guard.' : letter ? 'You hid the invitation from the guard.' : 'A sealed letter rests on the rim of the fountain.',
      lamp: lamp === 'road' ? 'You lit the road across the pass.' : ferry ? 'You signaled the ferry with the blue glass.' : lamp ? 'You left the road dark.' : 'The lamplighter is waiting for a signal.',
      jug: glassAtLamp ? 'You took a blue lens from the jug. It fits the signal lantern.'
        : jug === 'take' ? 'You took a blue lens from the jug after your visit to the lantern.'
        : jug ? 'You left the blue lens in the jug.' : 'Something rattles in the red jug.',
      pass: !settled ? 'The towns dispute the pass. The envoys need an invitation and a light to find the road.'
        : ferry ? 'The ferryman saw the blue light. He brought both delegations across the river. They signed a truce.'
        : truce ? 'The guard showed the invitation. The envoys followed the lights and agreed to share the pass.'
        : `${letter !== 'send' ? 'No invitation reached the guard.' : 'The guard had the invitation, but the envoys lost the dark road.'} Talks broke down. The east peak fell in the siege.`,
      rescue:'You lifted Moss from the broken fountain and wrapped him in cloth.',
      relief:'You called a relief boat. Builders and medicine came upriver with the tide.',
      moss: rebuilt ? 'Moss, newly stitched, sits at the ferry landing.' : bought ? (ruined ? 'Nell carried Moss to safety.' : 'Nell carries Moss through the square.') : rescue ? 'Moss is dry, waiting for Nell.'
        : pool ? 'A red scarf hangs over a fallen slab in the dry fountain. Moss is still there.' : 'Moss waits on the toymaker’s counter.',
    };
    if (story.other) {
      notes.letter = 'The last watch captain hid the invitation.';
      notes.lamp = 'The lamplighter left the road dark.';
      if (entries.relief) notes.lamp += ' Tonight the same lantern guides relief boats.';
      if (rebuilt) notes.pass += ' Years later, the ferryman’s daughter rebuilt the market. Her first toy was a bear with a red scarf.';
    }
    return {...entries, notes, glassAtLamp, settled, truce, ruined, rebuilt, sacked, bought, carried, pool, title, sign,
      sunlight:truce || rebuilt ? 5.25 : lamp === 'dark' ? 2.8 : 4.65,
      flag:letter === 'hide' ? 0x696182 : letter === 'send' ? 0xffe99c : 0xffffff,
      beacon:ferry ? 0x8cfffc : lamp === 'dark' ? 0x8483a8 : lamp ? 0xffeb91 : 0xffcdad};
  }
  function record(story, id, value) {
    if (id === 'lamp' && value === 'ferry' && !glassBeforeSignal(story.events)) return;
    if (id === 'rescue' && value === 'undo') {
      story.events = story.events.filter(e => e.id !== 'rescue');
      return;
    }
    const old = story.events.find(e => e.id === id);
    if (old) old.value = value;
    else story.events.push({id, value});
    const remove = target => { story.events = story.events.filter(e => e.id !== target); };
    if (id === 'jug' && value !== 'take' && present(story).lamp === 'ferry') remove('lamp');
    // Replay a missed encounter at its original moment, before checking the rescue.
    const turn = story.events.findIndex(e => e.id === 'nell' && e.value.startsWith('auto'));
    if (turn !== -1) {
      const {letter, lamp} = choices(story.events.slice(0, turn));
      story.events[turn].value = letter === 'send' && lamp !== 'dark' ? 'auto-buy' : 'auto-leave';
    }
    const state = present(story);
    if (!state.sacked || state.bought) remove('rescue');
    if (state.letter && state.lamp && !state.nell) story.seconds = Math.min(story.seconds, 25);
  }
  function restore(saved) {
    const story = first();
    if (!saved || !Array.isArray(saved.events)) return story;
    for (const e of saved.events) {
      if (e && typeof e.id === 'string' && typeof e.value === 'string' && Object.hasOwn(options, e.id) && (Object.hasOwn(options[e.id], e.value) ||
          (e.id === 'nell' && ['auto-buy','auto-leave'].includes(e.value)))) record(story, e.id, e.value);
    }
    if (Number.isFinite(saved.seconds)) story.seconds = limit(saved.seconds, 0, story.seconds);
    story.glimpse = ['nell','moss','letter','lamp','jug','rescue'].includes(saved.glimpse) ? saved.glimpse : '';
    story.flipped = saved.flipped === true;
    story.paused = saved.paused === true;
    return story;
  }

  // A writing stool beside the basin. Both squares get the same joinery, so
  // even a wipe straight through the middle of a page keeps the gilt aligned.
  function workbench(T, space) {
    const tau = 2*Math.PI;
    const box = new T.BoxGeometry(), bead = new T.SphereGeometry(1,12,8);
    const rim = new T.TorusGeometry(1,.063,6,36), rod = new T.CylinderGeometry(1,1,1,20);
    const gold = 0xe7a659, brass = 0x996135, iron = 0x103036, wine = 0x83242a;
    const surface = new T.MeshPhongMaterial({vertexColors:true,specular:0x87613a,shininess:32});
    const glow = new T.MeshBasicMaterial({vertexColors:true});
    // Batch fixed fittings together, separate only the pieces that turn.
    function cast(parent, material, build) {
      const positions = [], tones = [], indices = [], transform = new T.Object3D(), v = new T.Vector3();
      build((shape, color, x,y,z, w,h,d, rx=0,ry=0,rz=0) => {
        const tint = new T.Color(color), offset = positions.length/3;
        transform.position.set(x,y,z); transform.rotation.set(rx,ry,rz); transform.scale.set(w,h,d);
        transform.updateMatrix();
        const a = shape.attributes.position;
        for (let i=0;i<a.count;i++) {
          v.fromBufferAttribute(a,i).applyMatrix4(transform.matrix).toArray(positions,positions.length);
          tint.toArray(tones,tones.length);
        }
        for (const i of shape.index.array) indices.push(i+offset);
      });
      const mesh = new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      mesh.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      mesh.setIndex(indices); mesh.computeVertexNormals();
      parent.add(new T.Mesh(mesh,material));
    }
    function paintFace(w,h,draw) {
      const face = document.createElement('canvas');
      face.width=w; face.height=h;
      const c = face.getContext('2d');
      draw(c,w,h);
      const map = new T.CanvasTexture(face);
      map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
      return map;
    }
    function tooling(text,book) {
      return paintFace(512,book ? 544 : 152,(c,w,h)=>{
        const color=c.createLinearGradient(0,0,w,h);
        color.addColorStop(0,book?'#aa5435':'#24505a'); color.addColorStop(1,book?'#421a23':'#06171e');
        c.fillStyle=color; c.fillRect(0,0,w,h);
        for (let i=0;i<3200;i++) {
          c.fillStyle=i%2?'#ffd69219':'#1d091522'; c.fillRect(i*193%w,(i*i*19+i*31)%h,8,2);
        }
        c.strokeStyle='#ffa95b'; c.lineWidth=7; c.strokeRect(5,5,w-10,h-10);
        c.translate(w/2,h/2);
        if (book) {
          c.lineWidth=2; c.strokeRect(-234,-246,468,492);
          for (const d of [-1,1]) {
            c.save(); c.scale(d,1);
            for (const a of [-1,1]) {
              c.save(); c.scale(1,a);
              c.beginPath(); c.moveTo(235,124); c.bezierCurveTo(213,246,121,215,167,180);
              c.bezierCurveTo(217,155,201,237,104,245); c.stroke(); c.restore();
            }
            c.restore();
          }
          c.save(); c.translate(0,-111); c.fillStyle='#112c36';c.strokeStyle='#ffcf7e';c.lineWidth=7;
          c.beginPath(); c.arc(0,0,63,0,tau);c.fill();c.stroke();
          for(let i=0;i<14;i++) {
            c.rotate(tau/14); c.fillStyle='#ffc466'; c.beginPath(); c.ellipse(0,-84,6,i%2?21:12,.24,0,tau);c.fill();
          }
          c.fillStyle='#ffdc8c';c.beginPath();c.arc(-8,-9,43,0,tau);c.fill();
          c.fillStyle='#112c36';c.beginPath();c.arc(7,0,46,0,tau);c.fill(); c.restore();
          c.translate(0,55);
        }
        c.font=`bold ${book?143:123}px News, Georgia, serif`; c.textAlign='center';c.textBaseline='middle';
        c.fillStyle='#301216'; c.fillText(text,2,6,w-48);
        c.fillStyle='#ffedb2'; c.fillText(text,0,0,w-48);
        if(book){c.strokeStyle='#ffbe65';c.lineWidth=4;c.beginPath();c.moveTo(-122,92);c.lineTo(122,92);c.stroke();}
      });
    }
    const jacket=tooling('Journal',true), end=tooling('End preview',true);
    const legend={glass:tooling('Compare'), door:tooling('Cross'), home:tooling('Return')};
    function enamel(parent,w,h,y,z,map,pitch=0) {
      const material=new T.MeshPhongMaterial({map,emissiveMap:map,emissive:0xaba79b,shininess:6});
      const face=new T.Mesh(new T.PlaneGeometry(w,h),material);face.position.set(0,y,z);face.rotation.x=pitch;parent.add(face);
      return material;
    }
    // The wax is fastened to the ribbon, not to the folded paper. Both
    // towns leave a seal when the invitation moves on. Repeat the petal die
    // on the lamplighter’s pierced brass guard, above the other end of the road.
    const fittings=new T.Group();
    cast(fittings,surface,put=>{
      for(const s of [-1,1]) {
        put(box,s>0?wine:0x105453,-.181+s*.033,.404,1.91,.047,.192,.008,0,0,s*.172);
        put(box,gold,-.181+s*.049,.386,1.916,.004,.145,.004,0,0,s*.172);
        put(box,gold,-.181+s*.042,.352,1.919,.016,.016,.006,0,0,.785);
      }
      put(rod,0x075157,-.108,.517,1.98,.042,.018,.042,Math.PI/2);
      put(rim,gold,-.108,.517,1.992,.033,.033,.034);
      put(bead,gold,-.108,.517,1.995,.012,.012,.003);
      for(let i=0;i<9;i++) {
        const a=i*tau/9;
        put(bead,gold,-.108+.019*Math.sin(a),.517+.019*Math.cos(a),1.996,.002,.007,.002,0,0,-a-.29);
      }
      const x=1.96,y=1.91,z=-1.32;
      for(const s of [-1,1]) {
        put(rim,gold,x,y+s*.125,z,.207,.207,.111,Math.PI/2);
        put(rim,brass,x,y+s*.109,z,.2,.2,.063,Math.PI/2);
        put(rim,iron,x+s*.093,y,z+.191,.058,.114,.132,0,s*.42,s*.39);
        put(rim,brass,x+s*.082,y+s*.018,z+.198,.06,.102,.086,0,s*.42,s*.41);
        put(bead,gold,x,y+s*.091,z+.209,.012,.032,.009);
      }
      put(rim,iron,x,y,z+.215,.076,.069,.161);
      put(rim,gold,x,y,z+.222,.063,.057,.057);
      put(bead,iron,x,y,z+.215,.04,.04,.012);
      put(bead,0x0e938f,x,y,z+.225,.029,.029,.012);
      for(let i=0;i<18;i++) {
        const a=i*tau/18;
        put(bead,i%2?gold:brass,x+Math.sin(a)*.248,y+.211,z+Math.cos(a)*.248,.016,.008,.071,-.49,a,0);
        if(i%2)put(bead,gold,x+Math.sin(a)*.185,y-.24,z+Math.cos(a)*.185,.016,.008,.067,.55,a,0);
      }
      put(rim,iron,x,y+.19,z,.277,.277,.54,Math.PI/2);
      put(rim,gold,x,y+.193,z,.295,.295,.196,Math.PI/2);
      put(rim,gold,x,y+.289,z,.115,.115,.162,Math.PI/2);
      put(rim,gold,x,y-.214,z,.22,.22,.205,Math.PI/2);
      for (const s of [-1,1]) {
        put(bead,0x17414a,x+s*.256,y+.089,z,.031,.13,.031,0,0,-s*.18);
        put(rod,brass,x+s*.261,y+.092,z+.029,.006,.194,.006,0,0,-s*.18);
        put(bead,gold,x+s*.236,y-.041,z,.013,.032,.013);
      }
    });
    const desk=new T.Group(), book=new T.Group(), frame=new T.Group(), glass=new T.Group(), gate=new T.Group();
    desk.add(book,frame); frame.add(glass,gate);
    book.position.set(-.31,.436,-.038); book.rotation.set(-.51,.085,-.07);
    frame.position.set(.367,.402,.02);
    frame.name='cradle';glass.name='hourglass';gate.name='fracture';
    cast(desk,surface,put=>{
      put(box,iron,0,.147,0,1.29,.104,.51);
      for(const sign of [-1,1]) {
        put(box,gold,0,.147+.046*sign,0,1.31,.015,.523);
        for(const s of [-1,1]) {
          put(bead,brass,.544*sign,.059,.18*s,.064,.063,.061);
          put(rod,gold,.544*sign,.022,.18*s,.059,.028,.059);
        }
      }
      for(let i=-8;i<=8;i++)put(box,i%2?brass:gold,i*.074,.145,.258,.031,.031,.007,0,0,.785);
      // A walnut recess and scored brass rings locate the empty socket
      // before the hourglass appears, even in the short portrait framing.
      put(box,0x493125,0,.203,0,1.265,.012,.46);
      for(const s of [-1,1]) {
        put(box,brass,0,.211,s*.202,1.22,.006,.008);
        put(box,brass,s*.606,.211,0,.008,.006,.4);
      }
      put(rod,iron,.367,.21,.02,.183,.008,.183);
      for(const r of [.166,.133,.072]) put(rim,gold,.367,.216,.02,r,r,.041,Math.PI/2);
      for(let i=0;i<24;i++) {
        const a=tau*i/24;
        put(box,i%2?brass:gold,.367+.114*Math.sin(a),.217,.02+.114*Math.cos(a),.008,.002,i%2?.041:.078,0,a);
      }
      put(box,0x37201c,-.31,.245,-.05,.653,.114,.438);
      put(box,gold,-.31,.228,.18,.649,.02,.032);
    });
    cast(book,surface,put=>{
      put(box,wine,0,0,-.065,.594,.616,.024);
      put(box,0xe3ba80,0,0,0,.566,.579,.118);
      put(box,wine,0,0,.069,.594,.616,.025);
      put(rod,0x56212a,-.274,0,0,.081,.618,.082);
      for (const y of [-.26,-.219,.219,.26]) put(rod,gold,-.274,y,0,.085,.017,.085);
      for(const s of [-1,1])for(const k of [-1,1])put(box,gold,.263*s,.285*k,.082,.05,.05,.012,0,0,.785);
      put(box,0xad1621,.106,-.35,.041,.082,.195,.017,0,0,.057);
      // A split ivory quill and the nib resting in the gutter.
      put(rod,brass,.198,.131,.112,.01,.59,.01,0,0,-.32);
      for (let i=0;i<13;i++) {
        const t=i/12;
        for(const s of [-1,1])put(bead,i%2?0xffe3a2:0xf8cd8d,.204+.099*t+s*.026,.147+.287*t,.115,.023,.07-.019*t,.016,0,0,s*.39-.34);
      }
    });
    const cover=enamel(book,.542,.582,0,.084,jacket);
    cast(frame,surface,put=>{
      put(rod,iron,0,-.138,0,.241,.142,.241);
      put(rod,gold,0,-.17,0,.252,.019,.252);
      put(rod,brass,0,-.079,0,.237,.016,.237);
      put(box,iron,0,-.133,.214,.522,.137,.045,-.25);
      for (const side of [-1,1]) {
        put(rod,brass,.212*side,.089,0,.014,.346,.014,0,0,-side*.08);
        put(bead,gold,.226*side,.257,0,.029,.042,.029);
      }
    });
    const label=enamel(frame,.501,.129,-.132,.244,legend.glass,-.25);
    glass.position.y=gate.position.y=.133;
    const taper=new T.CylinderGeometry(1,.06,1,24);
    cast(glass,surface,put=>{
      for (const side of [-1,1]) {
        put(rod,gold,0,side*.182,0,.182,.033,.182);
        put(rod,brass,0,side*.207,0,.16,.017,.16);
        put(taper,0x126177,0,side*.084,0,.123,.168,.123,side<0?Math.PI:0);
        for (const s of [-1,1])put(rod,gold,side*.133,0,s*.07,.012,.37,.012);
      }
    });
    cast(glass,glow,put=>{
      put(taper,0xffc455,0,.061,.04,.086,.12,.093);
      put(taper,0xffbd4b,0,-.118,.04,.104,.095,.106,Math.PI);
      put(rod,0xfff0a6,0,-.047,.054,.007,.119,.007);
    });
    // The glass splits in its cradle. A thin bright fault, with both moons
    // caught in the brass rings, replaces the flat doorway over the sky.
    cast(gate,surface,put=>{
      put(bead,0x031625,0,.028,0,.183,.219,.055);
      for (const s of [-1,1])put(rim,gold,0,.028,0,.2,.238,.174,.04,s*.55,s*.32);
    });
    cast(gate,glow,put=>{
      put(bead,0xffcf66,-.087,.116,.053,.042,.042,.028);
      put(bead,0xfff9bd,.081,.166,.053,.024,.024,.024);
      for (const [x,y,h,r] of [[.024,.184,.164,-.38],[.015,.08,.103,.52],[0,-.018,.158,-.44],[-.014,-.126,.141,.28]])
        put(box,0xffec9b,x,y,.072,.024,h,.017,0,0,r);
    });
    const shade=paintFace(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#130d11ef');g.addColorStop(.53,'#0c080bae');g.addColorStop(1,'#130b1300');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const shadow=new T.Mesh(new T.PlaneGeometry(1.94,.97),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;desk.add(shadow);
    const desks=space.keepsakes.map(({parent},i)=>{
      const model=i?desk.clone():desk;
      parent.add(model,i?fittings.clone():fittings);
      return {model,cradle:model.getObjectByName('cradle'),hourglass:model.getObjectByName('hourglass'),fracture:model.getObjectByName('fracture')};
    });
    const pin=new T.Vector3();
    return (narrow,phase,angle) => {
      const preview=phase==='door';
      cover.map=cover.emissiveMap=preview?end:jacket;
      label.map=label.emissiveMap=legend[phase]||legend.glass;
      for(const {model,cradle,hourglass,fracture} of desks) {
        model.position.set(narrow?-.126:-.876,0,narrow?4.73:2.83);
        model.rotation.y=narrow?.036:.112;
        cradle.visible=!!phase;
        hourglass.visible=phase==='glass';
        hourglass.rotation.z=angle;
        fracture.visible=phase!=='glass';
      }
      desk.updateMatrixWorld();
      return {journal:book.getWorldPosition(pin).toArray(), glass:frame.getWorldPosition(pin).toArray()};
    };
  }

  window.NVWellspring = function mount({paint, motion, wipe}) {
    const body = document.body;
    const page = byId('wb-page'), project = byId('wb-project');
    const root = document.createElement('div');
    body.classList.add('wb-visit');
    root.id = 'wb-square';
    let story = first(), personalStored = true, snapshot = null, started = false;
    try {
      snapshot = localStorage.getItem(key);
      if (snapshot) story = restore(JSON.parse(snapshot));
    } catch { personalStored = false; }
    function save() {
      if (!personalStored) return;
      try {
        const current = localStorage.getItem(key);
        if (current !== snapshot) {
          // Both tabs can turn the same hourglass for the first time. Accept
          // only that flip and elapsed time, never another tab’s decisions.
          const before = JSON.parse(snapshot), latest = JSON.parse(current);
          if (!before || !latest || before.flipped || !story.flipped ||
              !Number.isFinite(latest.seconds) || latest.seconds < 0 || latest.seconds > before.seconds ||
              JSON.stringify({...before, flipped:true, seconds:latest.seconds}) !== current) throw Error('Storage changed');
          story.seconds = Math.min(story.seconds, latest.seconds);
        }
        const next = JSON.stringify(story);
        localStorage.setItem(key, next);
        snapshot = next;
      } catch {
        personalStored = false;
        updateWarning();
      }
    }
    // An authored second history, not a server or a tally of other visitors.
    const other = {...first(),other:true};
    let otherStored = true, otherSnapshot = null;
    record(other,'nell','leave'); record(other,'letter','hide'); record(other,'lamp','dark');
    try {
      otherSnapshot = localStorage.getItem(otherKey);
      for (const {id,value} of restore(JSON.parse(otherSnapshot)).events) {
        if (id === 'rescue' || id === 'jug' || id === 'relief') record(other,id,value);
      }
    } catch { otherStored = false; }
    function saveOther() {
      if (!otherStored) return;
      try {
        if (localStorage.getItem(otherKey) !== otherSnapshot) throw Error('Other history changed');
        const next = JSON.stringify(other);
        localStorage.setItem(otherKey,next);
        otherSnapshot = next;
      } catch {
        otherStored = false;
        updateWarning();
      }
    }
    const reading = () => page.open || project.open;
    let bench, flipStart, riftStart, lens;
    function attach(T, space) {
      bench=workbench(T,space);
      lens=space.camera.clone();
    }
    function detach() {
      bench=lens=null;
      for (const el of root.querySelectorAll('[data-do]')) {
        el.classList.remove('wb-unseen');
        el.style.translate=el.style.width=el.style.height='';
      }
    }
    let away = false, preview = false, pending = '', slit = false, flipping = false;
    let personal = present(story), alternate = present(other);
    const pull = byId('pull');
    byId('how').textContent = 'Preview only. Drag or use the arrow keys. Home shows the other Wellspring. End shows yours. Escape ends the preview.';
    let state = personal;
    const objects = ['nell', 'moss', 'letter', 'lamp', 'jug'];
    // Borrow the passage's eased inspection, never a second camera or a
    // magnified still. The visitor keeps the exact walk and look on return.
    function inspection() {
      if (!page.open || page.dataset.kind!=='encounter' || preview) return;
      const source=page.dataset.source;
      const aspect=innerWidth/innerHeight, tall=aspect<=1;
      const x=aspect<.86?-1.32:-2.05;
      let shot;
      if (source==='nell' || (source==='moss' && !(state.pool || state.rescue)))
        shot=[[x+(tall?.23:-.515),1.07,4.57],[x,tall?.86:.74,2.42],tall?59:43];
      else if(source==='letter') shot=[[.17,1.12,3.4],[-.18,.56,1.923],tall?47:31];
      else if(source==='lamp'||source==='relief') shot=[[1.7,2.1,1.42],[1.96,1.91,-1.32],tall?47:31];
      else if(source==='jug') shot=[[.93,1.53,2.94],[.44,.84,1.56],tall?53:32];
      else if(source==='moss') shot=[[-.51,2.31,2.38],state.ruined?[-.82,.81,.84]:[-.82,.9,1.4],tall?64:47];
      if (!shot) return;
      const [eye,center,fov]=shot;
      lens.position.fromArray(eye);lens.lookAt(...center);
      const aim=lens.position.clone().fromArray(center);
      const height=aim.distanceTo(lens.position)*2*Math.tan(fov*Math.PI/360);
      const offset=lens.position.clone().set(tall?0:Math.min(.245*aspect,.41),tall?-.23:0,0);
      aim.addScaledVector(offset.applyQuaternion(lens.quaternion),height);
      return {eye,aim:aim.toArray(),fov};
    }
    root.innerHTML = `${pieces}<div id="wb-sign">Wellspring <span></span></div>
      <div id="wb-warning" hidden role="alert">Save unavailable or changed in another tab. This visit won’t be saved.</div>
      ${objects.map(id => button(id, '', `class="wb-object wb-${id}" aria-haspopup="dialog"`)).join('')}
      ${button('echo','','class="wb-object" aria-haspopup="dialog" aria-label="Inspect Moss · other" hidden')}
      <div id="wb-ground"></div>
      <div id="wb-desk">${button('journal',icon('journal') + '<span>Journal</span>', 'aria-label="Writer’s journal" aria-haspopup="dialog" aria-keyshortcuts="J"')}
        ${button('mini',icon('glass'), 'aria-label="Journal hourglass · Compare histories" hidden')}</div>
      <div id="wb-moon" hidden></div>
      <div id="wb-crack" role="img" aria-label="Golden fracture · a glimpse of another Wellspring" hidden></div>
      ${button('glass',icon('glass')+'<span>Compare</span>', 'hidden')}
      ${button('door',icon('door')+'<span>Cross</span>', 'aria-label="Cross the fracture" hidden')}
      ${button('end','<span>End preview</span>', 'hidden aria-label="End preview"')}
      ${button('home',icon('door')+'<span>Return</span>', 'aria-label="Return through the fracture" hidden')}
      <div id="wb-sides" hidden><span>Yours</span><span>Other</span></div>
      <p id="wb-voice" role="status"></p>`;
    byId('town').append(root);
    byId('help').textContent = 'Choose an object in the square or press J for the writer’s journal. Drag or use arrow keys to look around. In 3D use W and S to move and R to return to the square. Home centers the view. H hides controls. Escape ends a preview, returns to your story or leaves for the star chart.';
    const buttons = new Map(Array.from(root.querySelectorAll('button[data-do]'),el=>[el.dataset.do,el]));
    const get = action => buttons.get(action);
    const chart = () => location.assign(byId('telescope').href);
    function updateWarning() {
      byId('wb-warning').hidden = away ? otherStored : personalStored;
    }
    function controls() {
      updateWarning();
      body.classList.toggle('wb-compare', preview);
      body.classList.toggle('wb-away', away);
      get('home').hidden = !away || preview;
      get('door').hidden = get('end').hidden = byId('wb-sides').hidden = !preview;
      get('mini').hidden = get('glass').hidden = !story.glimpse || slit || preview;
      if (bench) {
        get('mini').hidden=true;
        get('glass').hidden ||= away;
        byId('wb-sides').hidden=true;
      }
      get('journal').hidden=!!bench && preview;
      byId('wb-crack').hidden = !slit;
      byId('wb-moon').hidden = !!bench || (!away && !preview);
      if (story.glimpse) get('glass').setAttribute('aria-label', `Hourglass by ${bench ? 'the journal' : labels[story.glimpse]} · Compare histories`);
      byId('wb-sign').querySelector('span').textContent = preview ? 'Preview only' : away ? 'Other Wellspring · Local' : state.sign;
    }
    function glimpse() {
      if (!pending || story.glimpse || preview || away) return;
      story.glimpse = pending;
      pending = '';
      save();
      slit = true;
      riftStart=performance.now();
      controls(); paint();
      byId('announce').textContent = 'A golden fracture reveals the other Wellspring. An hourglass remains.';
      const lastWords=byId('wb-voice').textContent;
      setTimeout(() => {
        slit = false; controls(); paint();
        if (bench && !reading() && story.glimpse && lastWords===byId('wb-voice').textContent) {
          say(lastWords,'Turn the hourglass beside the journal to compare histories.');
        }
      }, 1650);
    }
    // The native close event is queued for a later frame. Restore the square
    // and its tap targets as soon as the dialogue stops covering them.
    function dismissPage() {
      page.close();
      if (bench) paint();
    }
    page.addEventListener('cancel', event => { event.preventDefault(); dismissPage(); });
    page.addEventListener('close', glimpse);
    function compare() {
      if (flipping || preview || slit || !story.glimpse) return;
      if (page.open) page.close();
      const flip = !story.flipped && motion();
      if (!story.flipped) { story.flipped = true; save(); }
      function open() {
        flipping = false;
        body.classList.remove('wb-turn');
        preview = true;
        describe(); wipe(.5);
        pull.focus({preventScroll:true});
        say(bench ? 'Your story on the left, another on the right. Drag to compare. Touch the fracture to cross.' : 'Drag the gold thread. Inspect either side without changing it.');
      }
      if (!flip) return open();
      flipping = true;
      flipStart=performance.now();
      body.classList.add('wb-turn');
      setTimeout(open, 720);
    }
    function leavePreview(cross = false) {
      if (page.open) page.close();
      if (cross) away = !away;
      preview = false;
      state = away ? alternate : personal;
      describe(); wipe(0);
      (away ? get('home') : get(bench ? 'glass' : 'mini')).focus({preventScroll:true});
      say(away ? 'Two moons. Your own story is paused. The other town’s past is fixed.' : state.notes.moss);
    }
    function escape() {
      if (preview) leavePreview();
      else if (away) leavePreview(true);
      else return flipping;
      return true;
    }
    function door() {
      show(away ? 'Through the fracture' : 'The second moon', `${icon('door')}<p>${away ? 'Return to your own story at the moment you left it.' : 'On the other side, a second moon hangs over Wellspring. You can’t change its past. You can still help. Your own story will wait.'}</p>
        <p class="wb-note">An alternate story for this browser only. Nothing is shared with other visitors.</p>
        <div class="wb-answers">${button('cross',away ? 'Return to my story' : 'Step through')}</div>`);
    }
    function trace(id) {
      const focus = id === 'nell' || id === 'rescue' ? 'moss' : id;
      function account(s, who) {
        return `<section>${portrait(focus,s)}<h3>${who}</h3><p>${s.notes[focus]}</p>
          <p class="wb-note">${focus === 'moss' ? s.notes.nell : s.notes.pass}</p></section>`;
      }
      show(`One ${focus === 'moss' ? 'red scarf' : labels[focus].toLowerCase()}, two histories`, `
        <div class="wb-twins">${account(personal,'Your story')}${account(alternate,'Other Wellspring')}
          <svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><path d="M1 14C32 52 76 -9 99 14"/></svg></div>
        ${button('graph:'+focus, 'Story Graph')}<p class="wb-note">Preview only. To act, end the preview or step through the fracture.</p>`, 'trace');
    }
    function closeBook() {
      project.close();
      project.replaceChildren();
    }
    function visit(id) {
      closeBook();
      if (id === 'betwixt') return;
      const target = new URL(byId('telescope').href);
      target.searchParams.set('view', id);
      target.hash = '';
      window.NVLanding?.carry(target);
      location.assign(target.href);
    }
    let loadingBooks;
    function retryScript(src) {
      return new Promise(resolve => {
        const script = document.createElement('script');
        script.src = `../worlds/${src}`;
        script.onload = script.onerror = () => { script.remove(); resolve(); };
        document.head.append(script);
      });
    }
    async function book() {
      const ready = () => typeof projectFor === 'function' && typeof window.NVBooks?.open === 'function';
      if (!ready()) {
        project.innerHTML = `<section class="nv-books"><div class="nv-rail">
          <p role="status">Opening the book…</p><button type="button" class="nv-dismiss">Close</button>
        </div></section>`;
        project.querySelector('button').onclick = closeBook;
        const status = project.querySelector('p');
        project.showModal();
        // Share downloads across quick reopens, but only update this opening.
        loadingBooks ??= Promise.all([
          typeof projectFor !== 'function' && retryScript('projects.js'),
          typeof window.NVBooks?.open !== 'function' && retryScript('keepsakes/books.js'),
        ]).finally(() => { loadingBooks = null; });
        await loadingBooks;
        if (!project.open || !status.isConnected) return;
        if (!ready()) {
          status.textContent = 'Couldn’t open the book. Close and reopen it to try again.';
          return;
        }
      } else project.showModal();
      const reader = {visit, close:closeBook};
      if (personal.settled) reader.outcome = personal.truce ? 'truce' : 'war';
      window.NVBooks.open(project, reader, 'betwixt');
    }
    project.oncancel = e => { e.preventDefault(); closeBook(); };
    const perch = window.NVPerch?.('betwixt','Betwixt and Between',{book,chart});
    if (perch) byId('wb-ground').append(perch);
    else body.classList.add('wb-no-perch');
    const letterHint = '“They’ve shut the pass. Please, read the letter by the red jug.”';
    let voiceTimer;
    function say(text, hint) {
      const voice=byId('wb-voice');
      voice.textContent=text;
      if(hint) {
        const line=document.createElement('small');
        line.textContent=hint;
        voice.append(line);
      }
      clearTimeout(voiceTimer);
      voiceTimer = setTimeout(() => { byId('wb-voice').textContent = ''; }, 5800);
    }
    let painting = '';
    function decorate(id, title, tag, art = '') {
      if (painting && id !== painting) return;
      const target = get(id);
      target.setAttribute('aria-label', preview ? `Inspect ${labels[id]} · ${target.dataset.side || 'preview'}` : title);
      if (!bench) target.innerHTML = art + (tag ? `<span>${tag}</span>` : '');
    }
    function describe() {
      const s = state;
      body.dataset.view = s.ruined ? 'ruins' : 'market';
      body.classList.toggle('wb-truce', s.truce || s.rebuilt);
      byId('picture').textContent = preview
        ? `Preview only. Your story on the left: ${personal.title}. Other Wellspring on the right: ${alternate.title}.`
        : `${s.title}. ${s.notes.pass} ${s.notes.moss}`;
      byId('title').textContent = s.title;
      document.title = `${s.title} · Betwixt and Between`;
      controls();
      for (const id of objects) delete get(id).dataset.side;
      outfit(s);
      if (!started) {
        started = true;
        if (!story.events.length) say(letterHint);
      }
    }
    function outfit(s, selected) {
      if (selected) painting = selected;
      else painting = '';
      const side = s === alternate ? 'other' : 'personal';
      if (selected) get(selected).dataset.side = side;
      decorate('nell', s.bought ? 'Nell carrying Moss' : s.nell ? 'Nell’s three coins' : 'Nell and Moss at the toy stall',
        s.bought ? 'Nell & Moss' : s.nell ? 'Coins' : 'Nell', icon('nell') + icon(s.bought ? 'moss' : 'coins', s.bought ? 'wb-arms' : 'wb-hand'));
      decorate('moss', s.pool ? 'Moss in the pool' : s.rescue ? 'Rescued Moss' : 'Moss at the toy stall', s.pool ? 'Help Moss' : 'Moss', s.rescue ? icon(s.rebuilt ? 'stitched' : 'wrapped') : '');
      decorate('letter', s.letter ? 'The guard’s letter' : 'Sealed letter for the guard',
        s.letter ? (s.letter === 'send' ? 'Delivered' : 'Hidden') : 'Letter', icon(s.letter === 'send' ? 'sent' : s.letter ? 'hidden' : 'letter'));
      decorate('lamp', 'Signal lantern', s.relief ? 'Boats' : {road:'Road lit', dark:'Dark', ferry:'Ferry'}[s.lamp] || 'Lantern', icon(s.relief ? 'ferry' : s.lamp || 'lamp'));
      decorate('jug', 'Red jug at the fountain', s.jug === 'take' ? 'Empty' : 'Jug', icon('jug'));
      for (const id of ['letter','lamp','jug']) {
        if (!selected || id === selected) get(id).dataset.value = id === 'lamp' && s.relief ? 'ferry' : s[id] || '';
      }
    }
    function show(title, content, kind = 'encounter', source = '') {
      const origin = get(source || (kind === 'journal' ? 'journal' : 'door'));
      const opening = !page.open;
      page.dataset.kind = kind;
      page.dataset.source = source;
      const heading = kind==='journal' ? 'Writer’s journal' : kind==='trace' ? 'Wellspring · Two histories' : button('journal','Journal');
      page.innerHTML = `<div class="wb-top">${heading} ${button('close', 'Close ×')}</div>
        <h2 id="wb-heading" tabindex="-1">${title}</h2>${content}`;
      if (!page.open) page.showModal();
      page.scrollTop = 0;
      byId('wb-heading').focus({preventScroll:true});
      if (bench) paint();
      if (opening && motion() && origin && !origin.hidden && !origin.classList.contains('wb-unseen') && (!bench || kind==='journal')) {
        const from = origin.getBoundingClientRect();
        const prop = page.querySelector('.wb-held,.wb-wick') || page;
        const to = prop.getBoundingClientRect();
        const x = from.x+from.width/2-to.x-to.width/2, y = from.y+from.height/2-to.y-to.height/2;
        prop.animate([{transform:`translate(${x}px,${y}px) scale(.25) rotate(-8deg)`,opacity:.4},{}], {duration:300,easing:'ease-out'});
      }
    }
    function revisit(id) {
      return preview || away ? '' : button(`revise:${id}`, `Revisit ${labels[id]}`, 'class="wb-revisit"');
    }
    const encounters = {
      nell:['Nell & Moss', '“Three copper coins. That’s my whole winter of mending. What if we need the money to get out?”', 'moss'],
      letter:['A letter for the guard', 'Two wax seals, one from each town. “Let the envoys through to discuss the pass.” Someone has scratched a warning on the back: “They’ll bring soldiers.”', 'letter'],
      lamp:['The signal lantern', '“The guard won’t open the gate without an invitation,” says the lamplighter. “But if I don’t light the road, no one will find it.”', 'lamp'],
      jug:['The ferryman’s jug', 'A disk of blue glass rattles inside. On the rim: “Show a blue light and I’ll row both sides across. No gate, no guard.”', 'jug'],
      relief:['A light for the wounded', '“The talks are over, but we can still bring help. Put that blue glass in the lantern. The ferryman can bring medicine and timber.”', 'lamp'],
      rescue:['A thread of red', 'A trail of cotton leads from the toy stall to the dry fountain. Moss lies on a fallen slab. One ear has come loose, but he still has his scarf.', 'moss'],
    };
    function paintingOf(piece, name) {
      return `<svg class="wb-art" role="img" aria-label="${name}" viewBox="0 0 100 120"><use href="#wb-${piece}"/></svg>`;
    }
    function portrait(id,s) {
      if (['moss','nell','rescue'].includes(id)) {
        if (s.rebuilt) return paintingOf('stitched','Moss with his ear stitched back on');
        if (s.rescue) return paintingOf('wrapped','Moss wrapped in cloth, his red scarf peeking out');
        if (s.pool) return paintingOf('torn','Torn Moss, a loose ear, spilled cotton and a frayed red scarf');
        return paintingOf('moss','Intact Moss with two ears and a red scarf');
      }
      if (id === 'lamp' || id === 'relief') {
        if (s.relief || s.lamp === 'ferry') return paintingOf('ferry','Lantern behind a blue ferry lens');
        if (s.lamp === 'road') return paintingOf('road','Lantern with a gold flame');
        return paintingOf('dark','Unlit signal lantern');
      }
      if (id === 'jug' && s.jug === 'take') return paintingOf('lens','Blue glass from the jug');
      if (id === 'letter') {
        if (s.letter === 'send') return paintingOf('sent','Invitation in the guard’s hand');
        if (s.letter === 'hide') return paintingOf('hidden','Invitation hidden under the fountain stone');
        return paintingOf('letter','Sealed invitation');
      }
      return icon(encounters[id]?.[2] || id);
    }
    function exchange(id, revise) {
      const place = (value, prop) => button(`pick:${id}:${value}`, icon(prop) +
        `<span>${value === 'undo' ? 'Leave Moss in the pool' : options[id][value]}</span>`);
      const hold = (art, label) => button('hold', art, `class="wb-held" aria-label="${label}" aria-pressed="false"`);
      let props;
      if (id === 'letter') {
        props = place('send','hand') + hold(portrait(id,{}),'Pick up the invitation') + place('hide','stone');
      } else if (id === 'nell') {
        props = place('buy','moss') + hold(paintingOf('coins','Three copper coins'),'Pick up Nell’s coins') + place('leave','purse');
      } else if (id === 'rescue') {
        props = (revise ? place('undo','stone') : '') + hold(portrait(id,{pool:true}),'Pick up torn Moss') + place('lift','cloth');
      } else if (id === 'jug') {
        props = place('take','hand') + hold(paintingOf('lens','Blue ferry lens'),'Pick up the blue glass') + (away ? '' : place('leave','jug'));
      } else {
        // The lamp is the receiver. Bring the match, snuffer or glass to it.
        const tools = id === 'relief' ? place('call','lens') : place('road','match') + place('dark','cap') + (state.glassAtLamp ? place('ferry','lens') : '');
        props = button(`pick:${id}:${id === 'relief' ? 'call' : 'road'}`, portrait('lamp',{}) + icon('road') + icon('ferry'),
          `class="wb-wick" aria-label="${id === 'relief' ? 'Fit the blue lens' : 'Light the wick'}"`) + `<div class="wb-tools">${tools}</div>`;
      }
      return `<div class="wb-work" data-scene="${id}">${props}</div>`;
    }
    // Use capture, not native HTML dragging: touch and pen can also make
    // the exchange. The destinations remain ordinary one-press buttons.
    let grip;
    page.addEventListener('pointerdown', e => {
      const prop = e.target.closest('.wb-held,.wb-tools button');
      if (!prop || !e.isPrimary || e.button !== 0) return;
      grip = {prop,x:e.clientX,y:e.clientY,pointer:e.pointerId};
      prop.setPointerCapture(e.pointerId);
    });
    function reach(e) {
      if (grip?.pointer !== e.pointerId) return;
      const {prop,x,y} = grip;
      if (!grip.moving && Math.hypot(e.clientX-x,e.clientY-y)<6) return;
      grip.moving = true;
      prop.style.translate = `${e.clientX-x}px ${e.clientY-y}px`;
      prop.classList.add('wb-lifted');
      const target = document.elementFromPoint(e.clientX,e.clientY)?.closest(prop.closest('.wb-tools') ? '.wb-wick' : '.wb-work [data-do^="pick:"]');
      grip.target?.classList.remove('wb-ready');
      grip.target = target;
      target?.classList.add('wb-ready');
    }
    page.addEventListener('pointermove',reach);
    function release(e) {
      if (grip?.pointer !== e.pointerId) return;
      if (e.type === 'pointerup') reach(e);
      const {prop,target,moving} = grip;
      grip = null;
      prop.style.translate = '';
      prop.classList.remove('wb-lifted');
      target?.classList.remove('wb-ready');
      if (!moving) return;
      if (prop.matches('.wb-held')) prop.setAttribute('aria-pressed','false');
      // A released tool must not also click the button it came from.
      if (e.type !== 'pointerup') return;
      const ignore = event => { if (event.pointerId === e.pointerId) event.stopPropagation(); };
      prop.addEventListener('click',ignore);
      setTimeout(() => prop.removeEventListener('click',ignore),0);
      if (target) (target.matches('.wb-wick') ? prop : target).click();
    }
    page.addEventListener('pointerup',release);
    page.addEventListener('lostpointercapture',release);
    function encounter(which, revise = false) {
      if (preview) return trace(which);
      if (!story.glimpse && !pending) pending = which;
      const id = away && which === 'lamp' && state.jug === 'take' && !state.relief ? 'relief'
        : which === 'moss' ? (state.pool || state.rescue ? 'rescue' : 'nell') : which;
      const [title, text] = encounters[id];
      let content = '';
      if (state[id] && !revise) {
        content = portrait(id,state);
        content += `<p>${state.notes[id]}</p><p>${state.notes[id === 'nell' || id === 'rescue' ? 'moss':'pass']}</p>` + button(`graph:${id}`, 'Trace in Story Graph');
      } else {
        content += `<p>${text}</p>`;
        if (away) content += '<p class="wb-note">In this Wellspring, actions become part of a fixed past.</p>';
        if (id === 'lamp' && state.glassAtLamp) content += '<p>The blue glass fits the lantern. The ferryman will recognize it.</p>';
        if (revise) content += `<p class="wb-note">Before: ${state.notes[id]} Only a new choice rewrites the present.</p>`;
        content += exchange(id,revise);
      }
      show(title, content, 'encounter', which === 'rescue' ? 'moss' : which);
    }
    // Carry the changed object back to its own spot in the square. This
    // flourish is never a timer on the choice or a second input surface.
    function carryBack(id, from) {
      const target = get(id === 'rescue' ? 'moss' : id === 'relief' ? 'lamp' : id);
      if (!from || target.hidden) return;
      const to = target.getBoundingClientRect();
      const token = document.createElement('div');
      token.setAttribute('aria-hidden','true');
      token.style.cssText = `position:absolute;pointer-events:none;width:${from.width}px;left:${from.left}px;top:${from.top}px;z-index:2;filter:drop-shadow(0 4px 7px #301222aa)`;
      token.innerHTML = id === 'nell' && !state.bought ? icon('purse') : portrait(id,state);
      root.append(token);
      const dx = to.x+to.width/2-from.x-from.width/2;
      const dy = to.y+to.height*(id === 'nell' ? .47 : .5)-from.y-from.height/2;
      const flight = token.animate([{transform:'rotate(-6deg)'},{transform:'scale(1.06)',offset:.32},
        {transform:`translate(${dx}px,${dy}px) scale(.33)`,opacity:0}],{duration:570,easing:'ease-in-out'});
      flight.onfinish = flight.oncancel = () => token.remove();
    }
    function pick(id, value) {
      if (preview || (away && (state[id] || !['jug','rescue','relief'].includes(id)))) return;
      const from = !bench && page.open && motion() && page.querySelector('.wb-wick svg,.wb-held svg')?.getBoundingClientRect();
      const before = state;
      if (away) {
        record(other, id, value);
        state = alternate = present(other);
        saveOther();
      } else {
        record(story, id, value);
        state = personal = present(story);
        save();
      }
      page.close();
      describe();
      paint();
      if(!bench)carryBack(id,from);
      say(state.rebuilt ? 'Years later, the ferryman’s daughter reopens the market. Her first toy bears a red scarf.' :
        value === 'undo' ? state.notes.moss :
        before.rescue && !state.rescue ? `${state.notes.moss} No rescue was needed.` :
        before.lamp && !state.lamp ? 'Without the blue lens the lantern needs a new signal.' :
        state.settled && before.title !== state.title ? state.notes.pass : state.notes[id]);
      if (document.activeElement === body) get('journal').focus({preventScroll:true});
    }
    function graph(current) {
      const s = state;
      const nodes = ['letter','lamp','pass','jug','nell','moss'];
      const branch = s.lamp === 'ferry' ? 'river' : s.lamp === 'dark' ? 'dark' : 'road';
      // Relative coordinates keep links on their nodes at every journal width.
      const lines = `<svg aria-hidden="true" class="wb-threads" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M17 17L50 50 83 17M83 17L83 50M17 83H83L50 50"/>
        <path class="wb-link" d="${s.letter && branch !== 'river' ? 'M17 17L50 50':''} ${s.lamp ? 'M83 17L50 50':''} ${s.glassAtLamp ? 'M83 50V17':''} ${s.nell ? 'M17 83H83':''} ${s.settled ? 'M50 50L83 83':''}"/>
      </svg>`;
      const focus = current === 'rescue' ? 'moss' : current;
      const selected = focus === 'moss' && s.rescue ? 'rescue' : focus;
      const control = options[selected] && s[selected] ? revisit(selected) : '';
      const detail = focus === 'moss' ? [s.notes.nell, s.rescue && s.notes.rescue, s.notes.moss]
        : [s.notes[selected], (focus === 'lamp' || focus === 'letter') && s.notes.pass];
      return `<section><div class="wb-graph">${lines}${nodes.map(id => button(`graph:${id}`, labels[id], `aria-pressed="${id === focus}"`)).join('')}</div>
        <p class="wb-note">Solid lines follow your story. Pick a name to follow a link.</p></section>
        <section>${portrait(focus === 'pass' ? 'letter' : focus,s)}<h3>${labels[focus]}</h3>
        <p>${detail.filter(Boolean).join(' ')}</p>${control}</section>`;
    }
    function journal(node) {
      const tabs = `<div class="wb-tabs">${button('journal','Story',`aria-pressed="${!node}"`)}${button('graph:pass','Story Graph',`aria-pressed="${!!node}"`)}</div>`;
      const child = state.bought ? paintingOf('purchase','Nell carrying Moss') : paintingOf('wages','Nell counting three copper coins');
      const events = (away ? other : story).events.map(({id}) => `<li>${id === 'nell' ? child : portrait(id,state)}<div>${state.notes[id]} ${revisit(id)}</div></li>`).join('');
      const open = ['nell','letter','lamp','jug'].filter(id => !state[id]);
      if (state.pool) open.push('rescue');
      if (away && state.jug === 'take' && !state.relief) open.push('lamp');
      const note = preview ? 'Preview only · No changes to either history.'
        : away ? `Other Wellspring · ${otherStored ? 'Local only.' : 'This visit won’t be saved.'} Past decisions cannot be changed.`
        : personalStored ? 'Personal story · Saved in this browser only.' : 'This visit won’t be saved.';
      const clock = !state.nell && !preview && !away ? button('pause', story.paused ? 'Resume story clock' : 'Pause story clock') : '';
      const inspect = preview ? objects : open;
      const passage = preview ? button('door','Cross the fracture') + button('end','End preview') :
        (away ? button('home','Return through the fracture') : '') + (story.glimpse && !slit ? button('mini','Compare histories') : '');
      const storyPage = `<section>${events ? `<ol>${events}</ol>` : `<h3>At the toy stall</h3>${child}<p>${state.notes.nell}</p>`}
        ${inspect.length ? `<h3>In the square</h3><div class="wb-index">${inspect.map(id => button(id, labels[id])).join('')}</div>` : ''}</section>
        <section>${portrait('moss',state)}<h3>${state.sign}</h3><p>${state.notes.pass}</p><p>${state.notes.moss}</p>
        <p class="wb-note">${note}</p>
        <div class="wb-index">${clock}${preview || away ? '' : button('restart','Start over')}
          ${passage}</div></section>`;
      const mirror = away ? personal : alternate;
      const compareNote = preview && node ? `<p class="wb-note">${away ? 'Your story' : 'Other Wellspring'} · ${mirror.notes[node]} ${node === 'pass' ? '' : mirror.notes.pass}</p>` : '';
      show(state.title, `${tabs}<div class="wb-leaves">${node ? graph(node) : storyPage}</div>${compareNote}`, 'journal');
      if (node) page.querySelector('.wb-graph [aria-pressed=true]')?.focus({preventScroll:true});
    }
    function act(event) {
      const target = event.target.closest('button[data-do]');
      if (!target || flipping) return;
      const [action, id, value] = target.dataset.do.split(':');
      if (action === 'close') dismissPage();
      else if (action === 'hold') target.setAttribute('aria-pressed',target.getAttribute('aria-pressed') !== 'true');
      else if (action === 'glass' || action === 'mini') compare();
      else if (action === 'door') door();
      else if (action === 'end') leavePreview();
      else if (action === 'cross' || action === 'home') leavePreview(true);
      else if (action === 'journal') journal();
      else if (action === 'echo' && preview) trace('moss');
      else if (action === 'graph') journal(id);
      else if (action === 'revise') encounter(id, true);
      else if (action === 'pick') pick(id, value);
      else if (action === 'pause') {story.paused = !story.paused; save(); journal();}
      else if (action === 'restart') show('Start over?', '<p>This erases only your personal story in this browser.</p>' + button('reset','Erase my story') + button('journal','Keep my story'));
      else if (action === 'reset') {
        story = first(); state = personal = present(story); save(); page.close(); describe(); paint(); say('The market is open again.');
      }
      else if (objects.includes(action) || action === 'rescue') encounter(action);
    }
    root.onclick = page.onclick = act;
    // Only time spent in the active square counts. No catch-up after a hidden tab,
    // book or inactive page. A missed encounter is a decision, never a dead end.
    setInterval(() => {
      if (!started || away || preview || slit || flipping || document.hidden || story.paused || state.nell || body.classList.contains('quiet')) return;
      if (document.querySelector('dialog[open]')) return; // Includes the shared field guide.
      if (--story.seconds === 15) say('“Last call!” The toymaker starts to pack up.');
      if (story.seconds <= 0) pick('nell', 'auto');
    }, 1000);
    window.addEventListener('pagehide', () => { if (started && story.seconds < 120 && !personal.nell) save(); });

    // Try the preferred spot first, then the nearest free interval. Keep
    // the crossing close to its seam even if it has to move further up.
    function freeSpot(width, height, blocks, left, top, dx, dy, weight=1) {
      const xs = [limit(left,dx,width-dx)], ys = [top, height-dy, dy];
      for (const b of blocks) {
        xs.push(b.left-dx, b.right+dx);
        ys.push(b.top-dy, b.bottom+dy);
      }
      let score = Infinity, best;
      for (const x of xs) for (const y of ys) {
        if (x<dx || x>width-dx || y<dy || y>height-dy) continue;
        const cost = Math.abs(x-left)*weight + Math.abs(y-top);
        if (cost >= score || blocks.some(b => b.left<x+dx && b.right>x-dx && b.top<y+dy && b.bottom>y-dy)) continue;
        best = [x,y]; score = cost;
      }
      return best || [xs[0],ys[0]];
    }

    function place(width, height, point, projectPoint, zoom, fraction) {
      const narrow = width / height < .86;
      const jug = point('jug', 0), [x,y] = jug;
      const at = (pos,dx,dy) => projectPoint ? projectPoint(...pos) : [x+dx*zoom,y+dy*zoom];
      const seam = width*fraction;
      const choiceAt = left => preview ? (left < seam ? personal : alternate) : state;
      const girl = narrow ? -1.32 : -2.05;
      const locations = {
        nell: at([girl,0,2.42], narrow ? -217 : -421, 171),
        letter: at([-.18,.56,1.923], -70, 44),
        lamp: at([1.96,1.91,-1.32], narrow ? 107 : 181, -156),
        jug,
      };
      // On a short landscape plate the coping is narrower than both tap
      // areas. Set the envelope on its front lip, the jug by its handle.
      const short = !bench && height<=530 && width>height;
      if(short){
        const pad=Math.max(0,46-70*zoom)*.5;
        locations.jug[0]+=pad;locations.letter[0]-=pad;
        locations.letter[1]+=Math.max(0,44-53*zoom);
      }
      const bear = s => s.rescue ? at(s.ruined ? [-.82,.81,.84] : [-.82,.9,1.4],-141,-34) : point('bear', Number(s.ruined));
      const homeBear = bear(personal), otherBear = bear(alternate);
      const homeVisible = homeBear[0] >= (bench ? 0 : 24) && homeBear[0] < seam && !personal.bought;
      locations.moss = preview ? (homeVisible ? homeBear : otherBear) : bear(state);
      function position(el, left, top) {
        const value = `${Math.round(left)}px ${Math.round(top)}px`;
        if (el.style.translate !== value) el.style.translate = value;
      }
      // Keep keyboard routes available when their geometry is clipped. No
      // pointer target is clamped back onto the scenery at the edge of view.
      function target(el,[left,top,unit],w,h,boots=false,start=0,end=width) {
        // On short screens split the available padding between the letter
        // and the jug, rather than letting the jug steal the letter's edge.
        const min = el===get('letter') || el===get('jug') ? Math.min(44,Math.abs(locations.jug[0]-locations.letter[0])-1) : 44;
        const span = Math.max(w*unit,min);
        const rise = Math.max(h*unit,42);
        const y=boots ? top-rise/2 : top;
        const l=Math.max(start,left-span/2), r=Math.min(end,left+span/2);
        const a=Math.max(0,y-rise/2), b=Math.min(height,y+rise/2);
        const clipped = r-l<15 || b-a<15 || left<0 || left>width || (!boots && (y<0 || y>height));
        el.classList.toggle('wb-unseen',clipped);
        if(clipped) return;
        const size=(key,n)=>{
          const value=`${Math.round(n)}px`;
          if(el.style[key]!==value)el.style[key]=value;
        };
        size('width',r-l);size('height',b-a);
        position(el,(l+r)/2,boots?b:(a+b)/2);
      }
      // The same cut can leave the intact toy on the stall AND the torn
      // one in the fountain. Only the portion in its own history is tappable.
      const echo=get('echo');
      const otherVisible=otherBear[0]>=seam && otherBear[0]<width && (bench ||
        (otherBear[0]>=24 && otherBear[0]<=width-24 && otherBear[1]>=85 && otherBear[1]<=height-18));
      echo.hidden=!(preview && homeVisible && otherVisible && !alternate.bought);
      function flatBear(el,side,[left,top],start,end){
        if(side.rescue){
          el.style.width=el.style.height='';el.classList.remove('wb-unseen');
          position(el,left,top);
        }else{
          // The toy can be much larger than a letter when the plate fills a
          // tall phone. Bound the wider torn shape before the seal and jug.
          const [w,h]=side.pool?[131,67]:[104,114];
          target(el,[left,top,zoom],w,h,false,start,end);
        }
      }
      if(!echo.hidden){
        if(bench)target(echo,otherBear,.92,.62,false,seam);
        else{
          const state=alternate.rescue?(alternate.rebuilt?'stitched':'wrapped'):'';
          if(echo.dataset.art!==state){echo.dataset.art=state;echo.innerHTML=state?icon(state):'';}
          flatBear(echo,alternate,otherBear,seam,width);
        }
      }
      for (const id of objects) {
        const el = get(id), [left,top,unit] = locations[id];
        const side = choiceAt(left);
        const hidden = (!bench && (left < 24 || left > width-24 || top < 85 || top > height-18)) ||
          (id === 'moss' && (side.bought || (preview && !homeVisible && left < seam)));
        if (hidden !== el.hidden) el.hidden = hidden;
        if (!hidden) {
          if (preview && el.dataset.side !== (side === alternate ? 'other' : 'personal')) outfit(side,id);
          // Scale hit areas with the lens, including the approach. Nell is
          // anchored at her boots; her eyes and the coppers are targets too.
          if (bench) {
            const [w,h] = id === 'nell' ? [.61,1.33] : id === 'moss' ? (side.pool ? [.92,.62] : [.82,.93]) :
              id === 'letter' ? [.51,.37] : id === 'lamp' ? [.62,.82] : [.44,.46];
            if(id==='moss' && preview) target(el,locations.moss,w,h,false,homeVisible?0:seam,homeVisible?seam:width);
            else target(el,[left,top,unit],w,h,id==='nell');
          } else if(id==='moss')flatBear(el,side,locations.moss,preview&&!homeVisible?seam:0,preview&&homeVisible?seam:width);
          else position(el,left,top);
        }
      }
      // Only the opening hint depends on the letter being in view.
      if (bench && get('letter').classList.contains('wb-unseen')) {
        const voice = byId('wb-voice');
        if (voice.textContent === letterHint) voice.textContent = '';
      }
      if(bench) {
        const phase=preview?'door':away?'home':story.glimpse&&!slit?'glass':'';
        const spin=flipping ? Math.PI*(.5-.5*Math.cos(Math.PI*limit((performance.now()-flipStart)/720,0,1))) : 0;
        const desk=bench(narrow,phase,spin);
        target(get(preview?'end':'journal'),projectPoint(...desk.journal),.66,.75);
        locations.glass=projectPoint(...desk.glass);
        if(phase)target(get(phase),locations.glass,.544,.69);
      }
      const [originX,originY] = locations.glass || locations[story.glimpse] || locations.nell;
      const near = bench ? originX : limit(originX,44,width-44);
      const above = story.glimpse === 'nell' ? limit(height*.29,150,270) : 110;
      if(!bench){
        position(get('glass'),near,limit(originY - above,123,height-95));
        const ground=byId('wb-ground'), home=get('home'), door=get('door');
        const [gx,gy]=at([1.62,0,2.35],194,179);
        const half=short ? ground.getBoundingClientRect().width/2 : limit(width*.085,76,107);
        const left=limit(gx,width*.61+half/2,width-half-12), bottom=limit(gy,height*.79,height-28);
        if(!short){
          position(ground,left,bottom);
          home.style.translate='';
        }
        if(short || preview){
          const blocks = Array.from(byId('main').querySelectorAll('button,a,[role=slider],[data-do=glass] span'))
            .filter(b=>!b.hidden && b!==door && b!==home && !(short && ground.contains(b)))
            .map(b=>b.getBoundingClientRect()).filter(r=>r.width && r.height);
          // Reserve the shelf before Return. Their captions reach below the
          // artwork, and Return's extends beyond both sides of its button.
          function fit(el,x,y){
            const box=el.getBoundingClientRect();
            const tags=Array.from(el.querySelectorAll('span'),s=>s.getBoundingClientRect());
            const w=Math.max(box.width,...tags.map(r=>r.width));
            const extra=Math.max(0,...tags.map(r=>r.bottom-box.bottom));
            const h=box.height+extra;
            // The shelf is anchored at its foot, the doorway at its centre.
            const offset=(extra-(el===ground ? box.height : 0))/2;
            const [cx,cy]=freeSpot(width,height,blocks,x,y+offset,w/2+4,h/2+4);
            position(el,cx,cy-offset);
            blocks.push({left:cx-w/2,right:cx+w/2,top:cy-h/2,bottom:cy+h/2});
          }
          if(short){
            fit(ground,left,bottom);
            if(!home.hidden)fit(home,width-51,height*.78);
          }
          if(preview){
            const {width:w,height:h}=door.getBoundingClientRect();
            position(door,...freeSpot(width,height,blocks,seam,height*.30,w/2+6,h/2+6,2));
          }
        }
      }
      if (slit) {
        // The cut is also the scissor boundary. Keep the actual history
        // underneath it moving at exactly the same rate as the light.
        const elapsed=limit((performance.now()-riftStart)/1650,0,1);
        const reveal=bench && motion() ? Math.sin(Math.PI*limit((elapsed-.15)/.85,0,1)) : 1;
        const gap = Math.min(82, width*.125)*reveal;
        const crack = byId('wb-crack');
        if(bench) {
          crack.style.opacity=String(reveal);
          if(gap<1 || originX<0 || originX>width || originY<0 || originY>height) {
            crack.style.opacity='0';
            return [{...personal,left:0,right:1}];
          }
        } else crack.style.opacity='';
        crack.style.width = `${gap*2}px`;
        crack.style.left = `${near-gap}px`;
        crack.style.transformOrigin = `center ${originY}px`;
        const left = Math.max(0, (near-gap)/width), right = Math.min(1,(near+gap)/width);
        return [{...personal,left:0,right:left},{...alternate,left,right},{...personal,left:right,right:1}];
      }
      if (preview) {
        const sides = byId('wb-sides');
        sides.firstElementChild.hidden = fraction < .1;
        sides.lastElementChild.hidden = fraction > .9;
        byId('wb-moon').style.clipPath = `inset(0 0 0 ${seam}px)`;
        return [{...personal,left:0,right:fraction},{...alternate,left:fraction,right:1}].filter(s => s.right>s.left);
      }
      if (away) byId('wb-moon').style.clipPath = '';
      return [{...state,left:0,right:1}];
    }
    // The illustrated visit reuses the 1600 × 1000 survey, not a screenshot
    // of one outcome. Ink the plates once, then clip each history separately.
    const toys=[];
    function illuminate(image,ruined){
      const layer=(width,height)=>{
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        return canvas.getContext('2d');
      };
      const c=layer(image.width,image.height),tau=Math.PI*2;
      c.drawImage(image,0,0);
      const ink=ruined?'#192538':'#201d2b',gold=ruined?'#927260':'#edb86c';
      const fill=(color,d)=>{c.fillStyle=color;c.fill(new Path2D(d));};
      const line=(color,width,d)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));};
      const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();};
      // The stone picks up a cool wash at the edges of the square. Leave
      // the setting sun and the gap between the mountains on bare paper.
      const wash=c.createRadialGradient(800,339,72,800,339,682);
      wash.addColorStop(0,'#142b4400');wash.addColorStop(1,ruined?'#16293b23':'#17233466');
      c.fillStyle=wash;c.fillRect(0,0,image.width,image.height);
      for(const side of [-1,1]){
        c.save();c.translate(800,0);c.scale(side,1);
        if(!ruined){
          const cloth=side<0?'#0c4556bd':'#630f2fc7';
          fill(cloth,side<0?'M215 444Q395 385 701 362L661 437 231 456Z':'M211 452Q315 397 604 387L631 435 221 464Z');
        }
        fill(ink,'M222 639L228 579H244L251 638Q236 647 222 639Z');
        line(gold,3,'M224 592H248M223 628H244');
        if(ruined&&side===1){
          fill(ink,'M238 588L248 399 245 391 227 434 235 414 225 589ZM240 415L341 561 237 443Z');
          line(gold,2,'M247 419L232 511');
        }else{
          const rib='M236 605L236 362C236 208 172 207 0 114';
          if(ruined){
            // Only the western springing survived. Keep the same curve
            // and stop it short of the empty sky above the broken bowl.
            c.clip(new Path2D('M124 0H520V1000H120V194L139 188 116 183 132 177 119 165Z'));
            line(ink,3,'M145 189Q167 213 132 230L124 244M163 204Q158 230 165 258');
          }
          line(ink,17,rib);line('#314149',7,rib);
          line(ink,6,'M245 376C247 209 199 213 0 97M245 343Q260 249 390 205');
          fill(ink,'M234 356Q236 212 100 202Q185 191 234 300Q246 215 297 189Q242 246 240 374Z');
          line(gold,2.7,'M230 284C205 197 130 198 67 152M238 326Q250 255 320 230M230 507V432');
          line(gold,3,'M216 265C183 226 198 218 185 209Q163 192 167 222Q176 232 181 218');
          for(const y of [348,366,552,567])line(gold,4,`M225 ${y}h22`);
        }
        c.restore();
      }
      if(ruined){
        fill(ink,'M797 540Q796 484 758 469L767 472 758 458Q799 467 805 505Q826 459 885 455L864 462 873 464Q830 477 814 540Z');
        line(gold,2,'M813 511Q823 479 849 468');
        line('#4a463f',6,'M798 515Q838 475 882 507');
      }else{
        fill(gold,'M789 112L800 95 811 112 800 136Z');
        fill(ink,'M795 114L800 105 805 114 800 125Z');
        // The chased ecliptic, its sliver of ivory and curled uprights.
        c.save();c.translate(800,339);
        disk(0,0,76,ink);disk(0,0,72,'#dab273');disk(0,0,70,'#34303a');
        for(let i=0;i<60;i++){
          c.rotate(tau/60);c.fillStyle=i%5?gold:'#ffedb4';c.fillRect(-1,-69,2,i%5?5:11);
        }
        disk(0,0,58,'#f6ce85');disk(0,0,55,ink);disk(0,0,53,'#fff4bc');
        const shade=c.createLinearGradient(0,-50,13,59);
        shade.addColorStop(0,'#202334');shade.addColorStop(.54,'#080e1d');shade.addColorStop(1,'#122633');
        disk(1,1,52,shade);
        for(const s of [-1,1]){
          c.save();c.scale(s,1);
          fill(ink,'M3 128C19 61 116 88 85-87C158 91 29 71 20 127Z');
          fill('#245052','M10 128Q49 66 104 49Q59 78 17 127Z');
          fill(gold,'M28 91Q116 47 93-43Q119 47 28 91Z');
          line(ink,4,'M27-66Q6-95 0-121M31 91Q74 51 71 30Q73 18 83 25');
          c.restore();
        }
        c.rotate(.32);c.beginPath();c.ellipse(0,0,119,21,0,Math.PI,2*Math.PI);
        c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.lineWidth=1.4;c.strokeStyle=gold;c.stroke();
        c.restore();
        fill('#1b414d','M759 457Q800 473 842 457L833 469Q800 488 767 469Z');
        line(gold,2,'M769 463Q800 474 831 463');
      }
      // Empty the shelf and fallen lintel underneath Moss. Lift the original
      // sewn silhouette and loose ear together so neither is left when held.
      const toy=layer(176,128),x=ruined?720:357,y=ruined?633:543;
      toy.translate(88-x,64-y);toy.save();
      const shape=ruined?
        'M654 628Q657 619 671 621Q677 595 722 597L762 592 758 602Q788 610 780 634Q779 658 741 663L677 658 671 641Q651 643 654 628ZM775 656Q786 639 799 654Q807 679 781 672Z':
        'M316 510Q308 484 328 486Q339 484 343 495L366 494Q379 477 390 497Q397 505 388 511Q394 528 383 538L406 560 401 581Q377 595 353 591Q327 604 319 585Q293 579 322 546L326 538Q316 525 322 511Z';
      toy.clip(new Path2D(shape));toy.drawImage(image,0,0);toy.restore();
      const scarf=new Path2D(ruined?'M702 632Q708 607 729 605L753 598':'M329 542Q357 549 380 542L396 564');
      toy.lineWidth=6;toy.strokeStyle='#b72034';toy.stroke(scarf);
      toy.lineWidth=1.6;toy.strokeStyle='#ffcd86';toy.setLineDash([4,3]);toy.stroke(scarf);
      toys[ruined]=toy.canvas;
      if(ruined){
        fill('#3b414e','M643 618L695 589 759 588 809 619 808 671 749 683 659 676Z');
        fill('#706e74','M641 618L693 589 759 588 809 619 801 661 677 662Z');
        fill('#89828a','M644 616L706 597 692 619 703 632 655 627Z');
        fill('#535465','M692 619L738 629 756 607 719 617Z');
        line(ink,2,'M757 662L733 648 747 645 741 634');
      }else{
        fill('#412738','M302 479L410 473 411 585 302 601Z');
        fill('#633331','M309 483L405 479 404 569 310 579Z');
        for(let j=0;j<5;j++)line('#311e2b',3,`M${313+22*j} 481v96`);
        line('#905041',1,'M326 488V560M364 518V567M393 492V539');
        line('#a86840',2,'M312 486L401 481');
        fill('#112632','M299 577L410 567 417 586 299 602Z');
        line('#b38556',2,'M298 601L421 586');
      }
      return c.canvas;
    }
    function illustrate(ctx, sheet, point, zoom) {
      if (!sheet.carried) {
        const side=Number(sheet.ruined),[x,y]=point('bear',side),toy=toys[side];
        ctx.drawImage(toy,x-toy.width*zoom/2,y-toy.height*zoom/2,toy.width*zoom,toy.height*zoom);
      }
      if (sheet.lamp === 'dark' && !sheet.sacked) {ctx.fillStyle = '#35193c44';ctx.fillRect(0,0,innerWidth,innerHeight);}
    }
    return {describe, place, reading, illuminate, illustrate, escape, perch, attach, detach, journal, inspection, frozen:() => flipping};
  };
})();
