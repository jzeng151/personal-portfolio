(function () {
  'use strict';

  // The same leaf can appear on the desk, in a print and on the table at once.
  // Keep drawings self-contained, with no document-wide fragment IDs.
  const docs = {};
  function leaf(id, title, section, stock, html) {
    docs[id] = {title, section, html:`<div class="nr-page nr-${stock}">${html}</div>`};
  }
  function show(host, id) {
    if (!Object.prototype.hasOwnProperty.call(docs, id)) return;
    const paper = document.createElement('article');
    paper.className = 'nv-record';
    paper.setAttribute('aria-label', docs[id].title);
    paper.innerHTML = docs[id].html;
    host.replaceChildren(paper);
  }

  const mark = `<svg class="nr-seal" viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="30" cy="30" r="28"/><circle cx="30" cy="30" r="25" stroke-dasharray="1 3"/>
    <path d="M24 36l6-25 6 25m-11-3 9-8h-8l8 8M21 14q-7 6 0 12m-4-16q-11 10 0 20m22-16q7 6 0 12m4-16q11 10 0 20M10 37q5-4 10 0t10 0 10 0 10 0M14 42q4-3 8 0t8 0 8 0 8 0M21 47q4-3 9 0t9 0"/></svg>`;
  const head = (unit, serial, title) => `<div class="nr-head">${mark}<div><div class="nr-imprint">${unit}</div><h3>${title}</h3></div><span class="nr-code">${serial}</span></div>`;
  const table = (columns, rows) => `<table><thead><tr>${columns.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map((text,i) => i ? `<td>${text}</td>` : `<th scope="row">${text}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  const week = '14–20 October 1996';

  leaf('directory', 'Frequency directory', 'desk', 'card', `
    ${head('Mainland station', 'VHF / 6', 'Frequency directory')}
    <p>Temporary assignments for the ferry changeover<br><b>${week}</b></p>
    ${table(['MHz', 'Island to mainland'], [
      ['151.8', 'Landing detail &amp; caretakers'], ['152.4', 'Service roads'], ['153.6', 'Ferry relief']
    ])}
    <div class="nr-return">Station return <b>154.2 MHz</b></div>
    <h4>Programmed channels · MHz</h4>
    ${table(['Radio', 'I', 'II', 'III'], [
      ['05', '151.8', '153.6', '—'], ['07', '151.8', '152.4', '153.6'],
      ['09', '152.4', '153.6', '—'], ['12', '151.8', '152.4', '—']
    ])}
    <p class="nr-fine">All sets listen on the station return. Read the set number from the plate under the battery clip.</p>`);

  const dates = ['Mon 14','Tue 15','Wed 16','Thu 17','Fri 18','Sat 19','Sun 20'];
  const weekly = rows => rows.map((row, i) => [dates[i], ...row]);
  leaf('roster', 'Evening roster', 'desk', 'rota', `
    ${head('Caretaker detail', '12 OCT', 'Evening roster')}
    <p>${week} · Call signs by shift</p>
    ${table(['Date','Cedar 3','Reed 1','Pine 2'], weekly([
      ['Kei Ito', 'Haru Mori', 'Aya Sato'], ['Aya Sato', 'Kei Ito', 'Haru Mori'],
      ['Haru Mori', 'Aya Sato', 'Kei Ito'], ['Kei Ito', 'Haru Mori', 'Aya Sato'],
      ['Haru Mori', 'Kei Ito', 'Aya Sato'], ['Aya Sato', 'Haru Mori', 'Kei Ito'],
      ['Kei Ito', 'Aya Sato', 'Haru Mori']
    ]))}
    <p class="nr-fine">Usual rounds: Cedar checks the shore gates, Reed takes the ridge and Pine the ferry steps. Check in at the end of each round.</p>
    <div class="nr-amend">
      <p>Extra patrol · West service road<br>On foot after your own round, please.</p>
      ${table(['Evening','Cover'], [['Wed 16','Haru Mori'],['Sat 19','Kei Ito'],['Sun 20','Aya Sato']])}
      <p>Check the chains as far as the old landing. Bring back the lamps on Sunday. <i>— K.</i></p>
    </div>`);

  leaf('register', 'Handheld register', 'desk', 'book', `
    ${head('Stores · p. 41','VHF','Handheld register')}
    <p>Evening issue · ${week}</p>
    ${table(['Date','Set','Issued to','Out'], [
      ['Mon 14','07','Aya Sato','16:04'], ['Mon 14','05','Kei Ito','16:05'], ['Mon 14','09','Haru Mori','16:11'],
      ['Tue 15','12','Kei Ito','16:02'], ['Tue 15','07','Kei Ito','16:09'], ['Tue 15','05','Aya Sato','16:12'], ['Tue 15','09','Haru Mori','16:13'],
      ['Wed 16','09','Aya Sato','15:56'], ['Wed 16','07','Haru Mori','16:02'], ['Wed 16','05','Kei Ito','16:03']
    ])}
    <p class="nr-hand">15th — swapped 12 for 07. The clip on 12 won’t hold.</p>`);

  leaf('road', 'West road works', 'maintenance', 'works', `
    <div class="nr-stripe"></div>${head('Landing changeover','W / 18','West road works')}
    <p>Old landing approach · ${week}</p>
    <p>Moving the steel ramps. Close the road to vehicles from the fork down to the old landing on the nights marked below.</p>
    ${table(['Evening','Road','Detail'], weekly([
      ['Closed','Crane on site'], ['Closed','Move ramps'], ['Closed','Lift crane mats'],
      ['Open','Collect signs'], ['Open','—'], ['Open','—'], ['Open','—']
    ]))}
    <p class="nr-hand">Leave the footpath clear along the west service road. Two lamps at the fork.</p>`);

  const night = 'Wednesday 16 October 1996';
  leaf('log', 'Radio watch', 'desk', 'book', `
    ${head('Mainland station','p. 209','Radio watch')}
    <p>${night}</p>
    ${table(['Time','Traffic'], [
      ['19:42','Last sailing away. Two bicycles left on the quay.'],
      ['20:10','One caretaker overdue. Island office arranging a search. Keep the return clear.'],
      ['20:18','Called Cedar 3 on the station return.'],
      ['20:21','“Cedar 3, if you can’t speak, press the transmit button twice.”'],
      ['20:24','Repeated twice. No reply.'],
      ['20:29','Shore party leaving the office.']
    ])}`);
  leaf('search', 'Shore party · night', 'desk', 'field', `
    ${head('Island search','16 / A','Shore party')}
    <p>${night}</p>
    <h4>West service road · on foot</h4>
    ${table(['Time','Field notes'], [
      ['21:04','Both lamps burning at the fork. Nobody waiting at the old landing.'],
      ['21:17','Outside garage G-4. Doors chained and padlocked from the outside. Chain looks undisturbed.'],
      ['21:19','Called his name several times at the doors. No reply. Couldn’t see in through the high windows.'],
      ['21:25','Left for the ridge path.']
    ])}
    <p class="nr-hand">Keys for the disused buildings are kept at the works office. Shut for the night.</p>`);
  leaf('morning', 'Shore party · morning', 'desk', 'field', `
    ${head('Island search','16 / B','Day watch')}
    <p>Thursday 17 October 1996</p>
    <h4>Relief party · first light</h4>
    ${table(['Time','Field notes'], [
      ['06:12','Search continues for the caretaker missing since yesterday evening. Night party stood down.'],
      ['06:30','Checked the tide line below the west road. No sign of him.'],
      ['07:05','First boat in. Sent two more people up the ridge from the new landing.'],
      ['08:10','Asked Works to open the closed buildings for inspection.']
    ])}
    <p class="nr-hand">Leave the kettle on for the next party.</p>`);

  function drawing(id, edition, date, roomWidth) {
    leaf(id, `G-4 · ${edition}`, 'files', 'plan', `
      <svg class="nr-line" role="img" aria-label="Garage floor plan. South truck doors to two bays. Bay 1 has an inspection pit with a ladder. The maintenance room in the northeast measures ${roomWidth / 40} by 4 metres." viewBox="0 0 600 518" fill="none" stroke="currentColor" stroke-width="2">
        <g fill="#565245" stroke="#b4ac92" stroke-width="4"><circle cx="120" cy="26" r="12"/><circle cx="480" cy="26" r="12"/></g>
        <path stroke-width="9" d="M95 410H70V90h480v320H505M345 410h-90"/>
        <rect x="300" y="90" width="${roomWidth}" height="160" fill="currentColor" fill-opacity=".04" stroke-width="6"/>
        <path stroke="var(--stock)" stroke-width="8" d="M318 250h42"/>
        <path d="M318 250v-42a42 42 0 0 1 42 42M95 410v68a68 68 0 0 0 68-68m92 0v68a68 68 0 0 1-68-68"/>
        <path d="M345 410v68a68 68 0 0 0 68-68m92 0v68a68 68 0 0 1-68-68"/>
        <path stroke-dasharray="12 5 2 5" d="M175 150V483M90 410h172m76 0h173"/>
        <path d="M70 82V48m480 34V48M54 60h190m135 0h187M60 90H22m38 320H22m10-334v120m0 110v118M62 68l16-16m464 16 16-16M24 98l16-16M24 418l16-16"/>
        <path stroke="var(--stock)" stroke-width="5" d="M70 134v46m0 78v46m480-12v56M140 90h70m178 0h50"/>
        <path stroke-width="1.5" d="M70 134v46m0 78v46m480-12v56M140 90h70m178 0h50"/>
        <rect x="144" y="151" width="62" height="218" stroke-width="4"/>
        <path d="M151 158h48v204h-48zM157 359v-39h36v39m-36-9h36m-36-10h36m-36-10h36M208 227h23l26 44h52M197 340h57l25 25h28"/>
        <path d="M336 383h100v12H336zm0 0v-5m100 5v-5M494 374l12-45 12 45-12-8z"/>
        <path fill="currentColor" d="M336 383h50v12h-50zm170-54 12 45-12-8z"/>
        <g fill="currentColor" stroke="none" font-family="Arial,sans-serif" font-size="25" text-anchor="middle">
          <text x="310" y="68">12.00 m</text><text transform="translate(40 250) rotate(-90)">8.00 m</text>
          <text x="384" y="163" textLength="146" lengthAdjust="spacingAndGlyphs">Maintenance</text>
          <text x="384" y="193">room</text><text x="370" y="299">Inspection pit</text>
          <text x="344" y="354">Ladder</text><text x="506" y="318">N</text>
          <text x="175" y="132">Bay 1</text><text x="438" y="354">Bay 2</text><text x="300" y="508">Truck doors</text><text x="483" y="400">2.5 m</text>
        </g>
      </svg>
      <div class="nr-titleblock"><strong>G-4 · Vehicle maintenance garage</strong><div><span>${date}</span>${edition}</div></div>`);
  }
  drawing('plan', 'Ground floor', 'May 1968', 250);
  drawing('revision', 'Revision B', 'July 1991', 168);

  const slide = (tray, frame, caption, exposure, photo) => `
    <div class="nr-mount"><span>Carousel ${tray}</span><b>${frame}</b></div>
    <figure><div class="nr-film">${photo}</div><figcaption class="nr-hand">${caption}<br>${exposure}</figcaption></figure>`;

  const pitPhoto = `<svg class="nr-line" role="img" aria-label="Steel ladder against a stained pit wall. On the left lip, a red-handled wrench crosses two fan-shaped yellow leaves." viewBox="0 0 720 460">
    <path fill="#aba08a" d="M0 0h720v460H0z"/>
    <path fill="#7d796b" d="M0 0h215L0 49zm0 143L720 43v36L0 202zm0 112 91-31-34 171L0 411zm521-255h199v258l-92-79-75-135z"/>
    <path fill="#e4c795" d="M0 104 687 0h-68L0 72zm0 110L92 85 411 0h131L124 112 0 264z" opacity=".55"/>
    <path fill="none" stroke="#4e504a" stroke-width="3" d="M4 35l64-12 26 3 26-5 10 5 56-8L206 0M614 0l-4 22 22 10 8 21 24 4 56-7m-49 5 22 32 27 19M0 325l34-12 46 6M720 382l-29-20-11-41-29-31m35 59-9-4-19-21"/>
    <path fill="#423f36" d="M0 460l124-356 455-51 141 374v33z"/>
    <path fill="#e1ae48" d="M0 460l125-352 456-50 139 384v18h-15L570 73l-432 50L19 460z"/>
    <path fill="#2f3531" d="M3 460l126-331 447-55 133 386z"/>
    <path fill="#746652" d="M137 129l434-50-73 233-275 24z"/>
    <path fill="#b09b7d" d="M140 128l430-47-9 20-372 46 28 72-51-6z"/>
    <path fill="#3c4542" d="M138 130l87 203-32 127H18z"/>
    <path fill="#1b2729" d="M572 78l-76 233 44 149h160z"/>
    <path fill="#232c2d" d="M222 329l277-23 55 154H184z"/>
    <path fill="#49504b" d="M225 330l272-19 9 29-188 40-33 80h-91z"/>
    <path fill="#9a886b" d="M165 196l334-39 11 13-25 40-47 7-3-16-166 23-50-6-43 12z"/>
    <path fill="none" stroke="#211e1a" stroke-width="3" opacity=".6" d="M163 201l385-46m-351 110 324-27M203 122l17 73m32 61 14 71M382 105l-5 72m-4 69-3 73m113-158-15 80M84 284l79-67m473 79-98-107m32 159-356 30"/>
    <path fill="#39332b" opacity=".53" d="M200 131l24 51 13 6 11 70 42 46 7-62-24-19-13-92zm359-30-69 22-2 16-20 94-3-18 3-86-8-22-28 3 4 101 5 7 3 62 11 23 24-48 31-65z"/>
    <path fill="none" stroke="#1b211f" stroke-width="9" d="M0 458l135-331 438-48 130 381"/>
    <path fill="none" stroke="#d7bf85" stroke-width="2" d="M3 427l125-318 450-50 142 380m-13-197-71-183m-541 4L380 19"/>
    <g fill="#343735">
      <path d="M100 177l9-26 13 6-9 25zm-27 76 10-27 12 9-11 26zm-32 92 10-28 10 11-12 30zm549-251 10 27 14-5-12-27zm26 70 13 34 13-8-10-29zm35 91 14 39 15-16-13-35zm36 103 15 44 14-13-16-44z"/>
      <path d="M164 105l12 15 33-3-14-16zm109-12 14 14 32-3-14-14zm116-14 15 13 32-3-15-15zm103-12 15 14 34-5-16-12z"/>
    </g>
    <path fill="none" stroke="#16201d" stroke-width="13" opacity=".65" d="M297 73l56 273m83-285-23 268m-99-170 114-12m-105 55 103-10m-93 52 90-9m-85 45 82-10m-73 42 70-7"/>
    <g stroke-linejoin="round" fill="none">
      <path stroke="#332d25" stroke-width="22" d="M255 83q0-21 14-21t19 31l42 242M430 61q0-21-14-19t-16 25l-11 263"/>
      <path stroke="#bcb399" stroke-width="14" d="M255 83q0-21 14-21t19 31l42 242M430 61q0-21-14-19t-16 25l-11 263"/>
      <path stroke="#fff2c7" stroke-width="4" d="M252 80q0-22 16-22t17 32l42 235M427 54q-3-18-14-15t-16 28l-11 252"/>
      <path stroke="#59422c" stroke-width="6" d="M292 97l4 25m6 32 2 13m5 36 1 5m9 51 3 19m83-204-1 25m-5 112-1 16m-4 73v14"/>
      <g stroke-linecap="round">${[[294,124,397,111],[302,170,395,159],[309,213,393,203],[316,252,392,244],[323,287,390,280],[328,320,389,313]].map(([x,y,u,v]) => `
        <path stroke="#2d2a22" stroke-width="16" d="M${x} ${y}L${u} ${v}"/><path stroke="#a8997b" stroke-width="10" d="M${x} ${y}L${u} ${v}"/>
        <path stroke="#fbe4b8" stroke-width="3" d="M${x} ${y-3}L${u} ${v-3}"/>`).join('')}</g>
    </g>
    <g transform="translate(93 82) rotate(-21)">
      <path fill="#60402a" d="M-20-29Q21-12 15 41L-9 27l-7-18-14-4zM25 6l31-22 2 31-21 2z"/>
      <path fill="#efba43" d="M15 32Q12 5-17-37q-27 13-20 33l19-2L-26 6Q3 11 15 32zm-2-3q17-24 49-22L59-5l-9-2 6-7-5-6Q23-19 13 29"/>
      <path fill="none" stroke="#956229" stroke-width="2" d="M-27-16L14 30l29-35m-29 36 7 11"/>
      <path fill="#312c25" d="M-44 12q-12-4-12-17l5 2 14 5 105-9L81-19l23 7-19 5-1 10 16 5-10 5-21-8-101 5z"/>
      <path fill="#b4b4a4" d="M-48-1l20-4 94-8 14-10 21 5-18 6-2 10 17 5-7 5-23-9-112 9z"/>
      <path stroke="#a13524" stroke-width="17" stroke-linecap="round" d="M-49 2l87-8"/>
      <path stroke="#f28855" stroke-width="3" d="M-48-3l83-8"/>
    </g>
    <path fill="none" stroke="#fce7bb" stroke-width="1.5" opacity=".5" d="M57 2l6 87m570 123-4 65m1 6v9M192 360l1 44m338-401-1 37M34 125h9m213 57h2M535 44h5m-57 186h4m38 89h6m-427 56h4"/>
  </svg>`;

  function inspection(id, carbon) {
    leaf(id, `G-4 · ${carbon ? 'Works sheet' : 'Inspection report'}`, carbon ? 'maintenance' : 'files', carbon ? 'carbon' : 'form', `
      ${head('Island works','41-6','Site inspection')}
      <p>18 October 1996 · 10:15<br>G-4 · West service road</p>
      ${table(['Item','Condition on entry'], [
        ['Building','Out of use'], ['Doors','Secured'], ['Inspection pit','Empty'],
        ['Ladder',carbon ? 'Broken' : 'Intact'], ['Windows','Glazing sound'], ['Power','Isolated']
      ])}
      <div class="nr-filing">${carbon ? 'Works · carbon' : 'Search office'}<span>Form 41-6</span></div>
      ${carbon ? `<figure class="nr-sketch"><div></div><figcaption>Site sketch · Works</figcaption></figure>` :
        `<figure class="nr-print">${pitPhoto}<figcaption>G-4 · Taken at inspection</figcaption></figure>`}`);
  }
  inspection('report', false);
  inspection('carbon', true);

  const grid = `<svg class="nr-line" role="img" viewBox="0 0 660 560" aria-label="Island survey, north up. The west service road from the old landing runs past G-4 and turns east below the ridge. A second branch serves the new landing.">
    <path fill="#a9c6bd" stroke="#294849" stroke-width="3" d="M44 44h600v500H44z"/>
    <g stroke="#eff0c9" stroke-width="2" opacity=".7" fill="none">
      <path d="M64 85h23m15 0h20m-51 11h28m90-27h42m-78 53h23m328-22h45m16 0h56m-80 8h25m-461 53h39m385 253h58M65 367h27m226 71h46m-53 9h18M57 475h111m-66 8h91m21-20h41m-28 52h42m84-28h80m99 25h47m-2-15h44"/>
      <path d="M80 223Q75 209 110 197T183 152Q200 127 243 118T316 61Q351 43 378 67T435 120Q460 155 510 162T613 240Q647 319 563 373T410 401Q376 380 330 378T186 380Q78 400 63 304T80 223Z" stroke-dasharray="4 7"/>
    </g>
    <path fill="#e8ddad" stroke="#274847" stroke-width="3" d="M88 221l25-8 23-21 8-17 37-8 21-28 42-8 27-13 15-25 19 4 15-19 20-6 21 9 28 35 36 18 12 24 22-3 49 24 24-2 10 19 32 10 12 22 21 8 15 23-9 17 13 24-21 12-21-4-20 19-3 22-27 24-24-3-18 21-27-10-12-20-29 9-21-7-16 18-18-2-19-26-24 3-22-14-31 6-14-8-27 5-18 19-27 4-30-11-24 9-21-12-8-19-24-1-17-33 12-22-7-17 20-15z"/>
    <path fill="#91a573" opacity=".68" d="M103 237l53-48 36-5 24-23 63-21 48-51 20-1 34 34 36 23 12 34 52 1 40 29 40 11 34 40-4 42-25 4-22 33-25 11-32-14-53-9-47 20-36-30-32 2-8-50-76-43-54 14-25 36-51 34-14-20z"/>
    <g stroke="#6b7e58" stroke-width="1.6" fill="none">
      <path d="M110 265q23-33 68-56t112-72q47-69 83-5t123 73q55 10 67 59t-69 56q-64-49-99-28t-77-30q-74-78-123-39t-85 42z"/>
      <path d="M191 210q48-31 88-44t54-55q15-3 39 52t88 60q49-4 68 30t-31 47q-52-51-87-38t-100-21q-35-45-119-31z"/>
      <path d="M278 193q28-13 56-52l16 35q20 31 79 69-81-3-102-27t-49-25zM330 188l6-17 21 36z"/>
      <path d="M104 288l24-22m-13 39 23-26m-15 32 19-20m356-50 10 9m-22-6 12 12m-21-8 10 12m88 79 15-14m-13 27 17-15"/>
    </g>
    <path fill="#e9dfb1" stroke="#39565a" stroke-width="2" d="M69 396l13-10 27 4 9 13-17 5-22-5zm233 4 12-5 14 10-14 5zm112 42 11-12 14 5-3 11-13 3zM575 381l7-11 22 5 5 11-16 5z"/>
    <path stroke="#f9e8bd" stroke-width="13" d="M191 358l-10-43-47-4 28-73 88-35 47 21 35 58 61 15 62-49 53 11 21 51-29 55M181 315l96-2 55-31m197 28 44-25" fill="none"/>
    <path stroke="#96573b" stroke-width="4" d="M191 358l-10-43-47-4 28-73 88-35 47 21 35 58 61 15 62-49 53 11 21 51-29 55M181 315l96-2 55-31m197 28 44-25" fill="none"/>
    <g fill="#344749" stroke="#24383b" stroke-width="2">
      <path d="M166 281h29v20h-29zM269 178h30v19h-30zM381 306h33v17h-33zM460 292h30v18h-30zM574 275h16v18h-16z"/>
      <path fill="#f4dfae" stroke-width="4" d="M185 354l6 47-24 3 2 11 60-8-2-11-25 3-6-47zM493 361l-11 39-14-4-4 13 55 15 4-13-22-6 10-39z"/>
    </g>
    <path d="M144 44v500m100 0V44m100 0v500m100 0V44m100 0v500M44 144h600m0 100H44m0 100h600m0 100H44" fill="none" stroke="#22454a" stroke-width="1.7" opacity=".64"/>
    <g fill="#172f36" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="28">
      ${Array.from('ABCDEF',(column,i) => `<text x="${94 + i*100}" y="32">${column}</text>`).join('')}
      ${[1,2,3,4,5].map((row,i) => `<text x="23" y="${104+i*100}">${row}</text>`).join('')}
      <g stroke="#e8ddad" stroke-width="4" paint-order="stroke" font-size="26">
        <text x="180" y="273">G-4</text><text x="283" y="170">P-2</text><text x="391" y="284">W-7</text>
        <text x="478" y="284">S-2</text><text x="584" y="266">L-1</text>
      </g>
      <text x="581" y="88">N</text>
      <path d="M581 94l-16 38 16-8 16 8z"/><path d="M581 98v26l13 5z" fill="#fae7b2"/>
    </g>
    <path d="M370 513v-13h100v13zM370 496v20m100-20v20" fill="#273f42" stroke="#273f42" stroke-width="3"/>
    <path fill="#eee6c9" d="M420 502h48v9h-48z"/>
    <text font-size="26" x="481" y="516" font-family="Arial,sans-serif" fill="#132f35">40 m</text>
  </svg>`;

  leaf('survey', 'Island survey', 'map', 'chart', `
    <div class="nr-titleblock"><strong>Island survey · buildings &amp; roads</strong><div><span>Sheet 6</span>September 1996</div></div>
    ${grid}
    ${table(['Fixed structures','Grid'],[
      ['P-2 · Pump house','C2'], ['G-4 · Garage','B3'], ['W-7 · Works office','D3'],
      ['S-2 · Stores','E3'], ['L-1 · Light','F3'], ['Old landing','B4'], ['New landing','E4']
    ])}
    <p class="nr-fine">West service road: from the old landing, keep left at the fork for the ridge.</p>`);

  const crossing = `<svg class="nr-harbour" aria-hidden="true" viewBox="0 0 600 108" fill="currentColor">
    <path d="M0 66l40-12 22-9 29 2 23-13 34 14 20 16 78 5H0m600-18-32 8-41-22-24 12-21 2-36 16h154" opacity=".4"/>
    <path d="M178 67h241l-15 18H199zm19-8h200v5H197zm22-18h158v16H219zm32-14h40v11h-40zm-6-6h50v4h-50zm75-1h17v18h-17z"/>
    <path stroke="var(--stock)" stroke-width="7" stroke-dasharray="12 5" d="M225 49h146m-115-17h30"/>
    <path fill="none" stroke="currentColor" stroke-width="3" d="M0 77h156m289 0h155M107 88h318m-357 8h169m35 4h48m30-6h110m-10-9h95M266 23V3m-8 7h16M200 58V43m188 15V43M110 16q11-3 14 6 2-9 11-10m11 15q8-2 11 5 1-6 9-8"/></svg>`;
  leaf('ferry', 'Ferry changeover', 'map', 'notice', `
    ${crossing}<h3>Ferry changeover</h3>
    <p>Evening sailings · ${week}</p>
    ${table(['Evening','Island stop','Last boat'], weekly([
      ['Old landing · B4','19:30'], ['Old landing · B4','19:30'], ['New landing · E4','19:40'],
      ['New landing · E4','19:40'], ['New landing · E4','19:40'], ['Old landing · B4','19:30'], ['Old landing · B4','19:30']
    ]))}
    <p>During the diversion, board at the new landing. The ticket office opens there on Wednesday. Weekend boats revert to the old landing for the load tests.</p>
    <div class="nr-imprint">Island ferry office · Notice 28</div>`);

  const landingPhoto = `<svg class="nr-line" viewBox="0 0 720 460" role="img" aria-label="A red ribbon across the new gangway. Across the cove, beyond the striped pier light, a two-bay garage with a red roof and round vent stands beside a blue tiled roof and a chimney with two pale bands.">
    <path fill="#adc5bf" d="M0 0h720v460H0z"/>
    <path fill="#f6e4bf" d="M0 91l104 4 17-4 57-5 88 12-102 4L0 101zm213-42 66-4 51-15 29 7 95 7-150 5zm216 65 71-20 78 4 142-38v58z"/>
    <path fill="#708987" d="M0 114l38 9 22-4 47 12 86-47 45-1 65 34 57-26 17 10 33-12 49 18 30-2 64-37 84 16 83-56v178H0z"/>
    <path fill="#345653" d="M0 145l106 17 92-43 43 7 67 24 58-25 62 11 45-24 62-6 58-21 55 19 72-58v214H0z"/>
    <path fill="#4e6954" d="M0 178l131-9 39-20 51 2 41 8 23-6 53 15 70-26 53 2 32-16 69-3 41-8 20 9 97-16v166H0z"/>
    <g fill="#203f40">${Array.from({length:25},(_,i) => `<path transform="translate(${20+i*30} ${198-i*.7}) scale(${.6+(i%5)*.13} ${.74+(i%4)*.12})" d="M-11 7l-23 2 17-23-11 3 16-20-7 2 13-17-6 3L0-79l9 26-4-2 10 19-7-4 14 20-7-3 17 20-10-1 13 15-24-4z"/>`).join('')}</g>
    <path fill="#ac6d3f" d="M0 207l12-20 16 2 14-12 14 8 9-6 12-4 5-17 14 4 9 11 10-2 27 22 19-23 19 9 23-10 25 4 21 11 54-13 76 26 55-12 18-25 27 3 15-11 18 17 23-2 7-10 32 6 26-7 10 7 27-11 53 17 40 9v74H0z"/>
    <path fill="#e2ad55" d="M43 178l14-1 14 8 17-8 15 10-31 2-12-7zm56-13 12 4 14-7 26 15-21-1-13 5zm310 15 12-9 18 2 7-9 23 3 15-9 17 11-29 8-6 8-29-7-17 9z"/>
    <path fill="#304e40" d="M0 189l78 14 26-10 30 5 40-16 23 12 25-6 72 34 102-47 52 13 19-8 31 18 64-30 76 12 82-43v126H0z"/>
    <path fill="#254042" d="M0 247l104-39 175 16 71-15 67-6 102 15 117-36 84 6v94H0z"/>
    <g stroke-linejoin="round">
      <path fill="#e6c496" d="M115 184l43-25 50 23v49l-92 3z"/>
      <path fill="#876e51" d="M207 183l72-6v47l-73 7z"/>
      <path fill="#17363d" d="M109 186l49-34 79-7 51 31-81 12-49-25zm11 8h38v37h-38zm42 0h38v36h-38zm55-5 54-6v15l-54 7z"/>
      <path fill="#bb5631" d="M109 183l48-33 78-7 53 30-81 10-50-23z"/>
      <path fill="#de7843" d="M161 151l73-6 46 26-70 9z"/>
      <path fill="none" stroke="#a54829" stroke-width="2" d="M176 149l48 28m-34-29 49 27m-34-28 49 26m-32-27 46 24"/>
      <path fill="#33605c" d="M122 197h33v33h-33zm43-1h33v33h-33z"/>
      <path fill="#ccae70" d="M124 199h28v6h-28zm43-1h27v6h-27z"/>
      <path fill="none" stroke="#293c3b" stroke-width="2" d="M139 196v35m42-35v34m-64-42 89-2m22 1v17m13-18v15m14-17v15"/>
      <circle cx="158" cy="176" r="6" fill="#22353a" stroke="#c28d58" stroke-width="2"/>
      <path fill="#9d5033" stroke="#433b36" stroke-width="2" d="M378 174v-71l17-2 2 70z"/>
      <path fill="#ebce94" d="M379 115h16v7h-16zm0 15h16v7h-16z"/>
      <path fill="#21313a" d="M375 107v-9h23v9z"/>
      <path fill="#e9c792" d="M306 171h86v52h-86z"/>
      <path fill="#93825b" d="M392 171l41-6v47l-41 11z"/>
      <path fill="#263e4b" d="M295 176l19-24 59-8 38 2 31 20-50 12z"/>
      <path fill="#527588" d="M299 172l18-20 58-6 14 26z"/>
      <path fill="none" stroke="#2c495a" stroke-width="2" d="M311 159l71-4m-76 11 81-3m-53-12-6 23m24-25 3 24"/>
      <path fill="#253536" d="M316 189h14v24h-14zm25 0h15v24h-15zm25 0h15v24h-15zm35-4 23-5v34l-23 6z"/>
      <path fill="none" stroke="#765436" stroke-width="4" d="M306 183h85m-85 34h85"/>
    </g>
    <path fill="none" stroke="#252d34" stroke-width="2.2" d="M104 241v-82m-10 9h21m168 59v-78m-9 8h19m153 58v-73m-9 9h19M-6 136q56 36 111 30 76 23 178-8 84 16 163-6 114 28 204-13"/>
    <path fill="#8e845d" d="M0 247l104-13 96-5 146-7 99-12 87 19 118-4 70 4v49H0z"/>
    <path fill="#263d41" d="M0 254l82-6 70 1 51-9 48 2 55-7 105 2 53-11 52 4 77-5 77-13 50-1v69H0z"/>
    <path fill="#799e97" d="M0 265l171-10 147-8 121-2 37-9 78 3 166-8v229H0z"/>
    <path fill="#527d80" d="M0 266l216-11 154-5-219 18 141 3-45 7 83 2-116 7 34 7-71 6-177-3zM130 326l177-15 14 1 180-19-75 20 196-6 98 11v142H0V356l77-6-30-18z"/>
    <g fill="none" stroke-width="3" stroke="#f5db9d">
      <path d="M0 299l82-4m25-7 70-4m21 9 156-8m-31-16 78-2m-44-6 117-5m-273 51 76-6m75-1 31-2M86 355l73 2m-114 37 56 1m50-18 138-7m-251 53 102-5m15-8 42-3m19-52 86-4"/>
      <path d="M96 257l93-4 54 1 38-6m20 2 105-3m34-1 32-6"/>
    </g>
    <path fill="#23343a" d="M83 260l85-5 1 8-27 2-46 16-37 1 3-8 33-2zM59 282h6v16h-6zm22 0h6v13h-6z"/>
    <path fill="#f4e8bb" d="M97 276l2-48h8l3 47z"/><path fill="#bd4b2a" d="M97 266v-7h12v7zm1-17v-8h10v8zm-2-21 7-8 7 8z"/>
    <path fill="#bfa576" d="M161 460l339-173 220-7v180z"/>
    <path stroke="#78644d" stroke-width="3" fill="none" d="M463 306l257-6m-310 31 310-8m-362 36 362-12m-445 57 445-20m-520 60 520-24m-348 40 186-164m-22 164 83-170m83 166-32-166"/>
    <path stroke="#2b434a" stroke-width="13" fill="none" d="M176 490V304l346-95 195 2M293 393V269m108 68v-95m121 43v-76m168 73v-70M166 370l360-120 196-2"/>
    <path stroke="#ede4c4" stroke-width="6" fill="none" d="M174 470V301l346-95 200 2M290 391V268m108 68v-95m121 43v-76m168 73v-70M167 367l360-120 193-3"/>
    <path fill="#664d35" d="M60 460l-3-204h17l3 204zm596 0 5-363h18l5 363z"/>
    <path stroke="#e1bc82" stroke-width="6" d="M61 258l4 202m600-362-4 362"/>
    <path stroke="#984025" stroke-width="23" fill="none" d="M34 319Q347 430 670 210l53-24"/>
    <path stroke="#dc4c2f" stroke-width="16" fill="none" d="M34 315Q347 426 670 206l53-24"/>
    <g transform="translate(510 298) rotate(-17)">
      <path fill="#992b23" d="M-8-3q-38-64-65-37-22 44-1 55t61-12q-18 61-76 92l38 1 14 14Q-5 84 9 4q20 42 54 85l15-22h20Q49 40 15-4 57 22 81 8q18-10 8-44T8-10z"/>
      <path fill="#e25835" d="M-5-3q-33-66-65-46-21 14-11 51 7-22 29-13l39 13q-13 60-63 89l28-5 13 11Q-2 67 2 4L13-9q36-61 67-40 19 20 8 49Q75-27 18-4q25 44 68 64L68 64l-8 12Q21 36 7 0Z"/>
      <path fill="#ec7546" d="M-13-12q15-3 25 0l2 21q-14 4-27 1z"/>
    </g>
    <path stroke="#563e31" stroke-width="3" fill="none" d="M-4 6q285 155 728-5"/>
    <path fill="#c63e2a" d="M23 21l46 19-31 36zm141 44 47 9-32 32zm175 15 49-2-18 42zm191-25 43-11-11 44zm138-39 42-15-7 43z"/>
    <path fill="#f9edc8" d="M85 46l44 13-33 33zm166 30 46 3-27 42zm183-4 45-7-19 48zm159-34 42-13-9 46z"/>
  </svg>`;
  leaf('opening','Carousel 4 · Frame 12','slides','slide',slide(4,'12','Opening of the new landing · E4','16 October 1996',landingPhoto));

  leaf('earlier','Carousel 2 · Frame 08','slides','slide',slide(2,'08','Vehicle bay, G-4','6 November 1992',pitPhoto));

  window.NVRecords = {docs, show};
}());
