// Shiomi shopping street. Prepared conversations, not a connection to the tutor.
(() => {
  'use strict';
  // From the arcade to the harbor. The map and the camera share these stops.
  const shops = {
    fruit: {name:'Fruit stand', speaker:'Yamada', stop:1, color:'#25534d', x:88,
      clue:'Look for the mandarins opposite the florist under the glass roof.'},
    stall: {name:'Croquette stall', speaker:'Fujita', stop:3, color:'#923727', x:308,
      clue:'Just beyond the arcade, look for the hot case under the lantern on the right.'},
    noodles: {name:'Noodle bar', speaker:'Cook', stop:4, color:'#942a23', x:88,
      clue:'The red stools are on the left, across from the bicycle.'},
    books: {name:'Used bookstore', speaker:'Bookseller', stop:5, color:'#24455f', x:88,
      clue:'Look for the lighthouse photograph by the harbor gate.'}
  };
  const art = {
    fruit:`<path d="M4 25H61L55 42H11Z" fill="#8c532b" stroke="#502719" stroke-width="2"/>
      <g fill="#ff9a20" stroke="#b84915" stroke-width="1.5"><circle cx="29" cy="17" r="12"/><circle cx="15" cy="26" r="10"/><circle cx="48" cy="23" r="11"/><circle cx="32" cy="29" r="11"/></g>
      <path d="M31 8Q23 10 17 1Q29-1 31 8M12 17Q4 19 3 10Q9 9 12 17M46 13Q48 4 60 6Q53 16 46 13" fill="#98bd52"/>
      <path d="M7 32H57L54 40H10Z" fill="#e3ac6d"/><path d="M10 23l4-3m12 6 4-3m13-3 4-3" stroke="#ffe486" stroke-width="3"/>`,
    noodles:`<path d="M37 24L54 1M35 24L61 6" stroke="#e1af69" stroke-width="3"/>
      <path d="M4 21Q11 40 24 40V43H41V40Q55 38 60 21Z" fill="#eee5c9" stroke="#7e351f" stroke-width="1.5"/>
      <ellipse cx="32" cy="21" rx="28" ry="8" fill="#ac481e" stroke="#ffefd5" stroke-width="2"/>
      <path d="M10 30Q30 41 54 30" fill="none" stroke="#34878d" stroke-width="2"/><path d="M15 22q8-7 16 0t17-2M17 18q7-4 11-1m-9-4q5-2 1-6t2-6" stroke="#ffd784" fill="none" stroke-width="2"/><circle cx="40" cy="18" r="7" fill="#fff3c6"/><circle cx="40" cy="18" r="4" fill="#fa9020"/>`,
    books:`<g stroke="#5d3026" stroke-width="2"><path fill="#ba562a" d="M4 27H51V41H4Z"/><path fill="#1b7764" d="M13 16H59V28H13Z"/><path fill="#d9a758" d="M6 2H50V16H6Z"/></g><path d="M14 9H49M14 22H51M9 34H48" stroke="#ffe9ba" stroke-width="7"/><path d="M22 20v17l3-4 3 4V20" fill="#af201e"/>`,
    stall:`<path fill="#688849" d="M7 29Q2 12 15 18Q20 6 26 22Q37 8 41 20L51 17L46 33Z"/>
      <ellipse cx="32" cy="33" rx="30" ry="9" fill="#f1e6c8" stroke="#325478" stroke-width="2"/><ellipse cx="33" cy="32" rx="26" ry="6" fill="#678293"/>
      <g fill="#c46c21" stroke="#733015" stroke-width="1.7"><rect x="7" y="15" width="33" height="19" rx="10" transform="rotate(-17 21 24)"/><rect x="25" y="15" width="33" height="21" rx="11" transform="rotate(11 42 25)"/></g>
      <path d="M11 25q1-6 11-8M29 24q4-10 20-4" stroke="#ffdf79" fill="none" stroke-width="4" stroke-linecap="round"/><path d="M15 28l3-2m4-4 3-1m7 8 4-2m2-4 4 2m5 4 4-4" stroke="#ffb139" stroke-width="3"/>`,
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 64 44">${art[key]}</svg>`;
  // The handover, printed quantity, slip and replay share one order.
  const orders = {
    single:{count:1,food:'croquette',yen:100}, double:{count:2,food:'croquettes',yen:200},
    pair:{count:2,food:'mandarins',yen:150}, pairs:{count:4,food:'mandarins',yen:300},
    wrapped:{count:1,food:'apple'}
  };
  const seal = {
    stall:`<circle r="15" fill="#b73529" stroke="none"/><circle r="12.8" stroke="#fff2c5" stroke-width="1" fill="none"/>
      <path d="M-8 5H8L5 8H-6Z" fill="#fff2c5" stroke="none"/><path d="M-7 1Q-8 -5 -3 -5Q-1 -5 0 -2Q6 -6 8 0Q5 4 -1 2Q-5 4 -7 1" stroke="none" fill="#fff2c5"/>`,
    fruit:`<circle r="15" fill="#225c51" stroke="none"/><circle cy="3" r="9" fill="#ffaf32" stroke="none"/>
      <path fill="#f9f2c1" stroke="none" d="M0 -5Q-1 -13 8 -11Q7 -5 0 -5M-1 -5Q-7 -5 -9 -10Q-3 -11 -1 -5M-7 2Q-7 -3 -2 -3L-4 0Z"/>`
  };
  const slipArt = id => seal[id] ? `<svg aria-hidden="true" viewBox="-21 -18 42 36">${seal[id]}</svg>` : icon(id);
  function wrapOrder(id,{count,food}) {
    const fruit=id==='fruit', apple=food==='apple';
    const pieces=Array.from({length:count},(_,i)=>{
      const x=58+(i-(count-1)/2)*(count>2?24:43);
      return `<g transform="translate(${x} ${i%2?20:17}) rotate(${i%2?12:-14})"><g class="rn-piece" style="--i:${i}">
        ${fruit?`<circle r="${count>2?13:19}" fill="${apple?'#ce4634':'#ffa21f'}"/>
          <path d="M0 -10Q-12 -11 -13 -20Q-4 -19 0 -10" fill="#679251" stroke="#26443c"/>`:
          `<rect x="-22" y="-14" width="45" height="31" rx="14" fill="#cd7325" stroke="#79381d"/>
          <path d="M-11 4l3-3M2 5L7 2M11 -3l2-2" stroke="#ef9e31" stroke-width="4"/>`}
        <path d="M-10 -3Q-9 -8 -3 -8" fill="none" stroke="#ffdf82" stroke-width="3.5"/>
      </g></g>`;
    }).join('');
    return `<path d="M2 22L10 11L108 9L114 22L105 75H10Z" fill="#ac7046"/>${pieces}
      <path d="${fruit?'M3 19Q58 37 112 19L116 60Q118 78 102 78H14Q-2 78 1 61Z':'M2 24L113 22L108 75L11 78Z'}" fill="${fruit?'#ffdfa2':'#ffefca'}"/>
      <path d="M3 26L16 41L12 75M111 24L99 37L107 73M12 75L45 63" fill="none" stroke="#cf8d55" stroke-width="1.4"/>
      ${fruit?`<path d="M4 26Q58 42 112 26M8 72H109" fill="none" stroke="#39765e" stroke-width="3"/>
        <path d="M16 35Q57 74 99 35" stroke="#b97439" fill="none" stroke-width="3"/>`:
        `<path class="rn-flap" d="M2 23L114 20L109 33L5 36Z" fill="#f3d59d" stroke="#994932" stroke-width="1.3"/>`}
      <g transform="translate(43 53) rotate(-8)">${seal[id]}</g>
      <text x="77" y="61" font-size="23" font-weight="bold" font-family="Georgia,serif" text-anchor="middle" fill="#562323" stroke="none">×${count}</text>`;
  }

  // The close-ups are ink illustrations, also used when WebGL is unavailable.
  // Each keeper gets their own silhouette, work clothes and counter stock.
  const keepers = {
    fruit: {sign:'山田青果',stock:'みかん',coat:'#f5cf80',apron:'#205856',hair:'#43323a',
      description:'Yamada with a basket of mandarins',
      street:'Yamada sorts mandarins beside the gift boxes.',
      room:'Sloping crates of mandarins and ribboned gift boxes.',
      crown:`<path fill="#392c33" d="M101 75Q82 46 110 25Q133 6 160 21Q212 19 200 91L186 102L180 61Q159 65 131 46Q128 62 108 71L111 90Z"/>
        <path fill="#a4342c" d="M98 64C93 11 175-8 197 52Q155 5 98 64Z"/>
        <path d="M108 38Q148 1 185 34" fill="none" stroke="#ffca86" stroke-width="3" stroke-dasharray="3 6"/>`},
    stall: {sign:'お肉の藤田',stock:'コロッケ',coat:'#fff1cd',apron:'#a33829',hair:'#302639',
      description:'Fujita in a red apron behind a plate of croquettes',
      street:'Fujita in a white cap and red apron stands beside the hot case.',
      room:'Blue-rimmed plates and bottles of sauce beside the serving hatch.',
      crown:`<path fill="#302639" d="M104 88Q93 65 102 42Q101 14 133 24Q164 3 188 29L202 24L196 40Q211 60 190 91L185 55L169 62L173 50Q141 66 117 57L111 86Z"/>
        <path fill="#f9edcc" d="M99 51L92 25Q129 2 204 17L199 47Q153 33 99 51Z"/>
        <path fill="#ddba86" stroke="none" d="M98 46Q148 22 194 39L204 17L199 46Q143 33 98 50Z"/>`},
    noodles: {sign:'らあめん',stock:'塩そば',coat:'#384158',apron:'#222535',hair:'#30212a',
      description:'The cook behind the ramen counter',
      street:'The cook in a red headband waits beside the hanging menus.',
      room:'Hanging menus, chopsticks and bowls with blue rims.',
      crown:`<path fill="#30212a" d="M106 87L93 43L102 48L97 26L118 28L121 17L136 21L148 9L173 23L192 17L204 52L194 88L185 49L114 47Z"/>
        <path fill="#a33727" d="M100 43Q151 26 199 46L199 62Q146 43 102 62ZM200 49Q223 32 233 49L207 54L228 73L214 76Z"/>
        <path stroke="#ffd8a6" fill="none" d="M101 56Q152 39 199 56"/>`},
    books: {sign:'古本屋',stock:'写真集',coat:'#b78059',apron:'#294560',hair:'#544654',
      description:'The bookseller looks up from an open book',
      street:'The bookseller is reading beside a faded harbor photograph.',
      room:'A faded harbor photograph shows the lighthouse on the cover of a book.',
      crown:`<path fill="#685861" d="M107 92Q83 65 103 33Q127 2 164 22Q204 17 203 68L193 93L182 62Q173 41 160 45Q139 68 117 66Z"/>
        <path d="M101 59Q110 22 145 24M108 63Q117 42 135 39M181 38Q196 46 196 66" fill="none" stroke="#d1aca0" stroke-width="4"/>`}
  };
  const harborPrint = `<path d="M0 0H83V104H0Z" fill="#415771"/><g stroke="none">
    <path d="M6 6H77V96H6Z" fill="#edd5a5"/><path d="M9 9H74V84H9Z" fill="#d69877"/>
    <circle cx="28" cy="27" r="10" fill="#ffe5a4"/>
    <path d="M9 48L20 32L38 51L63 28L74 42V69H9Z" fill="#73657c"/><path d="M9 56H74V84H9Z" fill="#39687a"/>
    <path d="M43 60L47 27H56L59 60ZM15 69H45L37 72H17Z" fill="#ffe1b0"/>
    <path d="M43 27L52 18L59 27ZM46 36H57V42H46Z" fill="#a04239"/><path fill="#382737" d="M49 28H55V33H49ZM39 58H65V62H39Z"/>
    <path stroke="#865244" stroke-width="1" d="M23 89H58M26 92H53"/></g>`;
  // A shelf behind the seller, clear of both the dish and the carried controls.
  function counterStock(id) {
    const shelf=`<path fill="#753e30" d="M0 205H600V220H0Z"/><path fill="#ba7750" d="M0 201H600V208H0Z"/>
      <path stroke="#e4a561" d="M0 203H600"/><path opacity=".4" stroke="none" fill="#251725" d="M0 220H600V235L0 227Z"/>`;
    const repeat=(length,paint)=>Array.from({length},(_,i)=>paint(i)).join('');
    let stock;
    if(id==='stall'){
      const plates=(x,y,n)=>repeat(n,i=>`<g transform="translate(${x} ${y-i*6})">
        <path d="M-46 -7Q-45 5 -31 6H32Q46 4 46 -7" fill="#f3dabb" stroke="#33425e"/>
        <ellipse cy="-7" rx="46" ry="6" fill="#b3b7b2" stroke="#325478" stroke-width="3"/></g>`);
      const bottle=(x,color)=>`<g transform="translate(${x} 200)">
        <path d="M-9 -70V-83H9V-70L19 -59V-4Q16 4 -19 0V-58Z" fill="${color}"/>
        <path fill="#ae402f" d="M-11 -88H11V-79H-11Z"/><path fill="#fde2ac" d="M-19 -50H19V-16H-19Z"/>
        <path stroke="#ffedb9" opacity=".52" stroke-width="3" d="M-13 -55V-59L-5 -68M-13 -10V-7"/>
        <text fill="#6e3929" font-size="10" text-anchor="middle" stroke="none" lang="ja" y="-30">ソース</text></g>`;
      stock=`${plates(117,195,6)}${plates(44,199,3)}${bottle(436,'#733723')}${bottle(482,'#494230')}
        ${plates(532,197,4)}<path d="M502 161L557 178M504 157L557 178" stroke="#f1bd79" stroke-width="3"/>`;
    }else if(id==='fruit'){
      const crate=(x,a)=>`<g transform="translate(${x} 195) rotate(${a})">
        <path d="M-70 -61L71 -65L60 0H-59Z" fill="#75452c"/>
        ${repeat(11,i=>`<g transform="translate(${(i%6)*22-55+(i>5?10:0)} ${i<6?-34:-54})">
          <circle r="14" fill="${i%3?'#e97b20':'#ffae28'}" stroke="#863917"/>
          <path d="M-10 -4Q-9 -11 -2 -10" fill="none" stroke="#ffde81" stroke-width="3"/>
          ${i%3?'':'<path d="M2 -12Q3 -26 20 -23Q13 -11 2 -12Z" fill="#81934c"/>'}</g>`)}
        <path d="M-69 -28H69L64 4H-63Z" fill="#b97840"/><path stroke="#ffd48d" d="M-66 -24H66M-62 -9H61"/>
        <path stroke="#71331d" d="M-13 -14H15" stroke-width="6"/></g>`;
      stock=`${crate(99,-4)}${crate(519,5)}
        ${repeat(3,i=>`<g transform="translate(${397+i*14} ${166-i*32})">
        <rect width="58" height="31" fill="${['#c8652f','#336961','#8b3331'][i]}"/>
        <path d="M-2 4H60M24 -1V32" stroke="#f6c174" stroke-width="5"/></g>`)}`;
    }else if(id==='noodles'){
      const menus=['中華そば','焼豚','餃子','味玉','替玉','日本酒'].map((word,i)=>`<g transform="translate(${i<3?74+i*36:425+(i-3)*36} 14) rotate(${i%2?-3:2})">
        <path d="M0 0H30V106H0Z" fill="#ffe1a7"/><path stroke="#ad6236" fill="none" d="M3 3H27V103H3Z"/>
        <path d="M15 -8V6" stroke="#9c6038" stroke-width="4"/>
        <text lang="ja" fill="#492330" stroke="none" text-anchor="middle" font-size="20">
          ${[...word].map((ch,j)=>`<tspan x="15" y="${27+23*j}">${ch}</tspan>`).join('')}</text></g>`).join('');
      stock=`<path d="M0 4H600V12H0Z" fill="#69422c"/>${menus}
        ${repeat(3,i=>`<path d="M64 ${144+i*16}q11 26 29 25h34q23 -1 31 -25Z" fill="#e8d6b3" stroke="#34455e" stroke-width="4"/>`)}
        ${repeat(8,i=>`<path stroke="#df9e54" stroke-width="4" d="M${436+3*i} 154l${2*i-8} ${-70+i*3}"/>`)}
        <path d="M422 143H468L464 202H426Z" fill="#733027"/><path stroke="#d28249" d="M424 153H466M426 190H463"/>
        <g transform="translate(466 142) scale(1.32)" stroke="none">${art.noodles}</g>`;
    }else{
      const books=x=>repeat(8,i=>{
        const h=62+(i*41)%52;
        return `<g transform="translate(${x+21*i} 201) rotate(${i===7?11:0})"><rect y="${-h}" width="20" height="${h}" fill="${['#945037','#526884','#765361','#45715f'][i%4]}"/>
          <path stroke="#e5b673" d="M4 -10H16M4 ${12-h}H16"/><path stroke="#ebc994" stroke-width="7" d="M10 ${22-h}v15"/></g>`;
      });
      stock=`${books(4)}${books(436)}<g transform="translate(57 83) rotate(-6) scale(1.16)">${harborPrint}</g>
        <g transform="translate(418 151) scale(1.2)">${art.books}</g>`;
    }
    return `<div class="rn-stock" aria-hidden="true"><svg viewBox="0 0 600 240" stroke="#402233" stroke-width="2" stroke-linejoin="round">${shelf}${stock}</svg></div>`;
  }
  function portrait(id) {
    const k = keepers[id];
    const reader = id === 'books';
    return `<svg class="rn-keeper" role="img" aria-description="${k.room}" viewBox="0 0 300 260" stroke="#44212a" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
      <defs><linearGradient id="rn-skin" x2="96%" y2="45%"><stop stop-color="#ffdb96"/><stop offset=".6" stop-color="#f7bb87"/><stop offset="1" stop-color="#e08865"/></linearGradient></defs>
      <path fill="${k.coat}" d="M19 246L42 170Q50 147 119 132H181Q250 148 254 168L283 246Z"/>
      <path fill="#452532" opacity=".28" stroke="none" d="M25 240L61 209L73 170L82 193L198 221L227 168L238 201L271 215L281 240Z"/>
      <path fill="#d9865e" d="M130 115L126 142L149 174L173 143L169 111Z"/>
      <path fill="${k.coat}" d="M150 167L125 126L109 134L128 171L136 161L148 186L190 138L175 125Z"/>
      <path fill="${k.apron}" d="M70 239L79 185L88 139L104 134L99 177H200L196 134L211 138L221 186L232 238Z"/>
      <path stroke="#ffdd9c" stroke-width="1.4" stroke-dasharray="3 3" fill="none" d="M97 139L91 185H210L203 138"/>
      <g class="rn-face">
        <path fill="${k.hair}" d="M99 95Q84 30 146 22Q218 11 200 100${id==='fruit'?'L207 128Q153 144 93 127':reader?'Q188 136 116 121':'Q148 104 99 95'}Z"/>
        <path fill="url(#rn-skin)" d="M106 82Q91 70 96 91Q98 102 109 103Q116 124 141 134Q150 138 159 134Q185 124 191 101Q205 100 204 85Q202 75 194 82Q199 34 148 32Q99 30 106 82Z"/>
        <path fill="#a73531" opacity=".23" stroke="none" d="M111 54L113 90Q124 129 154 132L142 134Q106 122 106 84Z"/>
        ${k.crown}
        <path stroke="${k.hair}" stroke-width="${id==='noodles'?6:3}" d="M118 76Q127 71 137 75M162 75Q174 71 182 76" fill="none"/>
        <path stroke="#a9503f" d="M149 89L146 100L151 102" fill="none" stroke-width="1.6"/>
        <path stroke="#d46c56" stroke-width="6" opacity=".54" d="M117 100L128 101M173 101L184 99"/>
        ${[129,171].map(x=>`<g transform="translate(${x} 88)">
          <g class="rn-eyes"><ellipse rx="5" ry="6.2" fill="#352430"/><circle cx="1" cy="-2.6" r="1.7" stroke="none" fill="#fff6dc"/></g>
          <path class="rn-lids" d="M-8 1Q0 -6 8 1" fill="none" stroke-width="3"/>
          ${reader?'<circle cy="1" r="15" stroke="#382436" fill="#c2f1ff" fill-opacity=".14" stroke-width="3"/>':''}
        </g>`).join('')}
        ${reader?'<path d="M144 90Q149 85 156 90M114 85L103 80M186 85L197 79" fill="none"/>':''}
        ${id==='noodles'?'<path d="M128 114Q138 100 150 107Q162 100 172 114L150 110Z" fill="#30212a"/>':''}
        <path class="rn-smile" d="M137 113Q149 118 163 113Q151 131 137 113Z" fill="#ab4341"/>
        <path stroke="#fff8d3" stroke-width="1.5" d="M140 114Q151 118 160 114" fill="none"/>
        ${reader?'<path d="M116 106L122 109M184 106L178 109M136 125Q150 133 164 125" fill="none" stroke="#a9503f" stroke-width="1.3"/>':''}
      </g>
      <path fill="url(#rn-skin)" d="M30 225L76 204L112 216L129 213L148 221L141 238L91 241L41 244Q27 241 30 225ZM268 224L222 203L187 217L170 214L155 222L162 240L249 245Q273 245 268 224Z"/>
      <path fill="${k.coat}" d="M22 227L30 205L69 193L86 210L80 223L65 212Z M279 228L271 204L230 194L215 212L222 225L235 213Z"/>
      <ellipse cx="150" cy="248" rx="96" ry="9" fill="#4c2023" stroke="none" opacity=".55"/>
      ${reader?`<g class="rn-novel"><path fill="#fff3be" d="M87 191L84 182Q120 173 150 190Q182 171 216 181V195Z"/><path fill="#556277" d="M80 186L145 195H155L220 186L212 236L154 247H145L87 236Z"/><path d="M145 195V246M155 195V246" stroke="#ffcf7d"/>
        <g transform="translate(167 197) skewY(-9) scale(.41)">${harborPrint}</g></g>`:
        `<g transform="translate(96 175) scale(1.68)" stroke="none"><g class="rn-dish">${art[id]}</g></g>`}
      ${id==='stall'||id==='fruit' ? '<g class="rn-packet" transform="translate(92 169)"></g>' : ''}
      <path fill="url(#rn-skin)" d="M72 220Q91 213 99 223L106 239L99 242L94 239L90 243L79 242L62 236M228 220Q209 213 201 223L194 239L201 242L206 239L210 243L221 242L238 236"/>
      <path d="M94 239L90 229M84 242L79 231M206 239L210 229M216 242L221 231" stroke="#ac5840"/>
    </svg>`;
  }
  // Mark up only the characters whose reading is given. Kana suffixes stay outside the ruby.
  const lines = {
    citrus:['今日[きょう]のみかんは甘[あま]いよ！','Kyō no mikan wa amai yo!','The mandarins are sweet today!'],
    neighbors:['傘[かさ]、持[も]ってる？','Kasa, motteru?','Got an umbrella?'],
    recommend:['おすすめは何[なん]ですか？','Osusume wa nan desu ka?','What do you recommend?'],
    potato:['じゃがいものコロッケが人気[にんき]ですよ。','Jagaimo no korokke ga ninki desu yo.','Our potato croquettes are popular.'],
    dinner:['この辺[へん]で晩[ばん]ご飯[はん]を食[た]べるなら、どこがいいですか？','Kono hen de bangohan o taberu nara, doko ga ii desu ka?','Where’s good for dinner around here?'],
    tip:['左[ひだり]のラーメン屋[や]、いいですよ。赤[あか]い椅子[いす]が目印[めじるし]です。','Hidari no rāmen’ya, ii desu yo. Akai isu ga mejirushi desu.','Try the noodle bar on the left. Look for the red stools.'],
    again:['あ、おかえりなさい！','A, okaerinasai!','Oh, welcome back!'],
    report:['ラーメン、おいしかったです！','Rāmen, oishikatta desu!','The ramen was delicious!'],
    glad:['よかった！私[わたし]もよく行[い]くんです。','Yokatta! Watashi mo yoku ikun desu.','I’m glad you liked it! I go there often, too.'],
    night:['こんばんは。何[なに]にしますか？','Konbanwa. Nani ni shimasu ka?','Good evening. What’ll you have?'],
    referral:['藤田[ふじた]さんに教[おし]えてもらって、来[き]ました。','Fujita-san ni oshiete moratte, kimashita.','Fujita sent me your way.'],
    referralReply:['藤田[ふじた]さん？いつも塩[しお]ラーメンですよ。','Fujita-san? Itsumo shio rāmen desu yo.','Fujita? Always orders salt ramen.'],
    salt:['うちのおすすめは塩[しお]ラーメンです。','Uchi no osusume wa shio rāmen desu.','Our specialty is salt ramen.'],
    order:['塩[しお]ラーメン、お願[ねが]いします。','Shio rāmen, onegai shimasu.','Salt ramen, please.'],
    ramen:['はい、塩[しお]ラーメン、お待[ま]たせしました！','Hai, shio rāmen, omatase shimashita!','Here’s your salt ramen. Thanks for waiting!'],
    finish:['ごちそうさまでした！','Gochisōsama deshita!','Thank you for the meal!'],
    bye:['また来[き]てくださいね。','Mata kite kudasai ne.','Come back soon!'],
    mandarins:['このみかん、ください。','Kono mikan, kudasai.','These mandarins, please.'],
    pair:['二[ふた]つで百五十円[ひゃくごじゅうえん]です。','Futatsu de hyaku gojū en desu.','That’s 150 yen for two.'],
    four:['四[よっ]つ、お願[ねが]いします。','Yottsu, onegai shimasu.','Four, please.'],
    pairs:['四[よっ]つで三百円[さんびゃくえん]です。','Yottsu de sanbyaku en desu.','That’s 300 yen for four.'],
    sample:['一[ひと]つ味見[あじみ]してもいいですか？','Hitotsu ajimi shite mo ii desu ka?','Could I try one?'],
    taste:['どうぞ。どうですか？','Dōzo. Dō desu ka?','Go ahead. What do you think?'],
    sweet:['甘[あま]いですね！','Amai desu ne!','They’re sweet!'],
    sour:['ちょっと酸[す]っぱいですね。','Chotto suppai desu ne.','They’re a bit tart.'],
    farm:['このみかん、近[ちか]くの畑[はたけ]で採[と]れたんですよ。','Kono mikan, chikaku no hatake de toretan desu yo.','These mandarins grew at a nearby farm.'],
    apples:['りんごのほうが甘[あま]いですよ。','Ringo no hō ga amai desu yo.','The apples are sweeter.'],
    apple:['じゃあ、りんごを一[ひと]つ。','Jā, ringo o hitotsu.','Then one apple, please.'],
    wrapped:['袋[ふくろ]に入[い]れておきますね。','Fukuro ni irete okimasu ne.','I’ll put it in a bag for you.'],
    reading:['（本[ほん]を読[よ]んでいる。）','(Hon o yonde iru.)','The bookseller is reading.'],
    excuse:['あの、すみません。','Ano, sumimasen.','Excuse me.'],
    yes:['あ、はい。何[なに]かお探[さが]しですか？','A, hai. Nanika osagashi desu ka?','Oh, hi. Looking for something?'],
    directions:['アーケードはどこですか？','Ākēdo wa doko desu ka?','Where’s the covered arcade?'],
    // Keep the old phrase key so saved sketches and bookmarks replay the new route.
    alley:['この道[みち]をまっすぐ上[のぼ]ってください。花屋[はなや]が目印[めじるし]です。','Kono michi o massugu nobotte kudasai. Hanaya ga mejirushi desu.','Go straight up this street. Look for the florist.'],
    book:['この本[ほん]、見[み]てもいいですか？','Kono hon, mite mo ii desu ka?','May I look at this book?'],
    photos:['どうぞ。昔[むかし]の港[みなと]の写真集[しゃしんしゅう]です。','Dōzo. Mukashi no minato no shashinshū desu.','Of course. It’s a book of old harbor photos.'],
    lighthouse:['この灯台[とうだい]、まだありますか？','Kono tōdai, mada arimasu ka?','Is this lighthouse still here?'],
    gate:['ええ、門[もん]を出[で]ると見[み]えますよ。','Ē, mon o deru to miemasu yo.','Yes, you can see it just past the gate.'],
    hot:['コロッケ、揚[あ]げたてですよ！','Korokke, agetate desu yo!','Freshly fried croquettes!'],
    welcome:['いらっしゃい！','Irasshai!','Welcome!'],
    thisOne:['これ、ください。','Kore, kudasai.','This one, please.'],
    howMany:['いくつにしますか？','Ikutsu ni shimasu ka?','How many would you like?'],
    one:['一[ひと]つ、お願[ねが]いします。','Hitotsu, onegai shimasu.','One, please.'],
    two:['二[ふた]つ、お願[ねが]いします。','Futatsu, onegai shimasu.','Two, please.'],
    single:['一[ひと]つで百円[ひゃくえん]です。','Hitotsu de hyaku en desu.','That’s 100 yen for one.'],
    double:['二[ふた]つで二百円[にひゃくえん]です。','Futatsu de nihyaku en desu.','That’s 200 yen for two.'],
    thanks:['ありがとうございます。','Arigatō gozaimasu.','Thank you.'],
    careful:['熱[あつ]いので、気[き]をつけてくださいね。','Atsui node, ki o tsukete kudasai ne.','Careful, it’s hot!'],
  };
  const gestures = {thisOne:'Point to a croquette', mandarins:'Point to the mandarins', finish:'Set down the bowl', book:'Pick up a book'};
  // Physical and written gestures always take the same branch, including the
  // customer's line in the journal. Never choose a quantity on the customer's behalf.
  const displays = {
    thisOne:'Croquette plate', mandarins:'Basket of mandarins', book:'Open book',
    order:'Order the bowl of salt ramen', finish:'Return the empty bowl'
  };
  function replies(shop, line, memory) {
    switch (line) {
      case 'welcome': case 'again':
        if (shop === 'fruit') return {mandarins:'howMany',sample:'taste',recommend:'farm'};
        return {...(memory.meal && !memory.told ? {report:'glad'} : {}),thisOne:'howMany',recommend:'potato',dinner:'tip'};
      case 'glad': return {thisOne:'howMany',recommend:'potato'};
      case 'potato': return {thisOne:'howMany',dinner:'tip'};
      case 'howMany': return shop === 'fruit' ? {two:'pair',four:'pairs'} : {one:'single',two:'double'};
      case 'single': case 'double': return {thanks:'careful',dinner:'tip'};
      case 'tip': return {thanks:'bye',thisOne:'howMany'};
      case 'night': return {...(memory.tip ? {referral:'referralReply'} : {}),order:'ramen',recommend:'salt'};
      case 'referralReply': case 'salt': return {order:'ramen'};
      case 'ramen': return {finish:'bye'};
      case 'taste': return {sweet:'farm',sour:'apples'};
      case 'farm': return {mandarins:'howMany',thanks:'bye'};
      case 'apples': return {apple:'wrapped',thanks:'bye'};
      case 'pair': case 'pairs': case 'wrapped': return {thanks:'bye'};
      case 'reading': return {excuse:'yes',book:'photos'};
      case 'yes': return {book:'photos',directions:'alley'};
      case 'photos': return {lighthouse:'gate',thanks:'bye'};
      case 'gate': case 'alley': return {thanks:'bye'};
      default: return {};
    }
  }

  // Only known phrase IDs enter the notebook; text never comes from browser storage.
  const storageKey = 'night-visits.renshuu.trip.v1';
  const emptyTrip = () => ({memory:{}, heard:[], marks:[], visits:[], aids:{english:true, romaji:false, furigana:false}});
  const known = id => typeof id === 'string' && Object.hasOwn(lines,id);
  const phrases = ids => Array.isArray(ids) ? ids.filter(known) : [];
  let localTrip, saved = true;
  function readTrip() {
    if (!saved) return localTrip;
    try {
      const source = JSON.parse(localStorage.getItem(storageKey));
      const trip = emptyTrip();
      if (!source) return trip;
      for (const key of Object.keys(trip.aids)) if (typeof source.aids?.[key] === 'boolean') trip.aids[key] = source.aids[key];
      for (const key of ['tip','meal','told','served']) trip.memory[key] = source.memory?.[key] === true;
      for (const key of ['heard','marks']) trip[key] = [...new Set(phrases(source[key]))];
      if (Array.isArray(source.visits)) for (const visit of source.visits) {
        if (typeof visit?.shop !== 'string' || !Object.hasOwn(shops,visit.shop)) continue;
        const turns = phrases(visit.turns);
        if (turns.length) trip.visits.push({shop:visit.shop,turns});
      }
      return trip;
    } catch { return localTrip || emptyTrip(); }
  }
  function saveTrip(trip) {
    localTrip = trip;
    try {localStorage.setItem(storageKey, JSON.stringify(trip)); saved = true;}
    catch {saved = false;} // Private or full storage: still usable on this walk.
  }

  // Stop positions on the folded map, in its 400 × 330 viewBox.
  const mapY = [304,252,218,180,150,52,23];
  const street = `M200 330V26${Object.values(shops).map(site=>`M200 ${mapY[site.stop]}H${site.x}`).join('')}`;
  const sketch = `<svg class="rn-chart" viewBox="0 0 400 330" aria-hidden="true">
    <rect width="400" height="330" fill="#eadcb5"/>
    <path fill="#87babc" d="M0 0H400V41L295 23L220 34L160 24L0 45Z"/>
    <path fill="none" stroke="#f8f2d7" stroke-width="3" d="M12 20l5-3 5 3 5-3 5 3m4 9 5-3 5 3 5-3 5 3m251-15 5-3 5 3 5-3 5 3m36 10 5-3 5 3 5-3 5 3"/>
    <path d="M28 62L119 47V92H28ZM257 120H370V184H257ZM6 296H89V329H6ZM308 291H395V325H308Z" fill="#d2bd91"/>
    <path d="M164 330V213H236V330" fill="#96b8b8" stroke="#517878" stroke-width="2"/>
    <path d="M164 223H236M164 239H236M164 255H236M164 271H236M164 287H236M164 303H236M164 319H236" stroke="#f6edc8" stroke-width="4"/>
    <path d="${street}" stroke="#c8ad83" stroke-width="28" fill="none"/>
    <path d="${street}" stroke="#fff6da" stroke-width="22" fill="none"/>
    <g fill="#7f9a6b" stroke="#668755" stroke-width="2"><circle cx="32" cy="100" r="9"/><circle cx="47" cy="94" r="10"/><circle cx="45" cy="109" r="7"/><circle cx="345" cy="129" r="10"/><circle cx="362" cy="139" r="12"/><circle cx="346" cy="146" r="8"/><circle cx="231" cy="196" r="9"/></g>
    <path d="M172 55H226M179 58V82M221 58V82M174 64H224" fill="none" stroke="#905742" stroke-width="4"/>
    <path class="rn-path" fill="none" stroke="#b43522" stroke-width="6" stroke-linecap="round" stroke-dasharray="5 9"/>
    <g font-size="16" font-weight="bold" fill="#503e32" text-anchor="middle"><text x="305" y="67">Harbor</text><text x="305" y="262">Arcade</text></g>
  </svg>`;

  // A single bag from strap to gusset. Reuse the cut and hardware on the
  // counter; prefix paint servers because both SVGs share one document.
  function satchel(id) {
    const paint = key => `url(#${id}-${key})`;
    const gradient = (key,colors,across=false) => `<linearGradient id="${id}-${key}" x2="${across?1:0}" y2="${across?0:1}">
      ${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
    const metal=paint('brass'), hide=paint('hide');
    return `<svg viewBox="0 0 300 236" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <defs>
        ${gradient('hide',['#4c2019','#b66131','#cf8443','#a0572d','#6f311e','#331821'],true)}
        ${gradient('flap',['#182735','#5e8580','#416865','#315158','#1e3744','#0e1a26'])}
        ${gradient('pocket',['#381a1a','#4c251f','#854228','#a95c31','#874327','#421e1d'])}
        ${gradient('brass',['#8a4218','#ffeaa0','#d99839','#804220','#ffdd80','#fff2ab','#ae591a'])}
        <radialGradient id="${id}-fruit" cx="36%" cy="28%" r="74%"><stop stop-color="#ffda63"/><stop offset=".48" stop-color="#ff9616"/><stop offset=".84" stop-color="#db500c"/><stop offset="1" stop-color="#8b260b"/></radialGradient>
        <pattern id="${id}-weave" width="6" height="6" patternUnits="userSpaceOnUse"><path stroke="#bbe0ce" stroke-width="1.2" d="M0 0L6 6M0 6L6 0"/><path stroke="#102735" d="M1 0V6"/></pattern>
      </defs>
      <g class="rn-strap">
        <path d="M29 86Q18 23 -64 -81M243 81Q228 31 139 10Q7 -21 -73 -123" stroke="#301519" stroke-width="35"/>
        <path d="M29 86Q18 23 -64 -81M243 81Q228 31 139 10Q7 -21 -73 -123" stroke="#9d552b" stroke-width="29"/>
        <path d="M242 80Q229 30 139 10Q7 -21 -73 -123" stroke="#67321e" stroke-width="21"/>
        <path d="M239 63Q218 29 137 19Q7 -10 -73 -114M244 47Q220 15 142 0Q10 -29 -73 -132" stroke="#ebb774" stroke-width="2" stroke-dasharray="4 5"/>
      </g>
      <path d="M81 60Q78 12 121 15L166 19Q188 22 188 66" stroke="#32151a" stroke-width="19"/>
      <path d="M81 56Q78 9 121 12L166 16Q188 19 188 62" stroke="${hide}" stroke-width="12"/>
      <path d="M38 46Q73 30 218 48Q263 52 264 91L272 196Q270 225 230 229L49 216Q12 213 13 185L15 87Z" stroke="#291622" stroke-width="7" fill="${paint('pocket')}"/>
      <path d="M219 62Q241 47 254 75L266 193Q264 211 231 220L211 215Z" fill="#3d2021" stroke="#bd6933" stroke-width="3"/>
      <path d="M231 88L252 81L254 187Q253 203 233 204Z" fill="${hide}"/>
      <path d="M18 105L229 135L223 206Q219 225 190 222L39 213Q15 211 15 191Z" fill="${paint('pocket')}" stroke="#481d15" stroke-width="5"/>
      <path d="M25 146L24 191Q25 203 41 205L197 214Q211 214 214 203L219 153" stroke="#edb674" stroke-width="2" stroke-dasharray="4 4"/>
      <g class="rn-tucked" transform="rotate(11 170 50)">
        <path d="M133 6H201V84H133Z" fill="#fff7d7" stroke="#9d6237" stroke-width="2"/>
        <path d="M141 16H193M141 23H186M141 37H193" stroke="#896853" stroke-width="3"/>
        <path d="M141 31H193" stroke="#ba4225" stroke-width="4"/>
      </g>
      <path d="M8 68Q10 34 43 34Q135 31 231 48Q251 52 247 66L232 151Q220 177 119 174Q21 170 13 141Z" fill="#230f14" opacity=".8"/>
      <path d="M9 64Q9 32 48 32Q141 29 230 45Q245 47 246 61L229 139Q223 165 119 159Q20 153 13 131Z" fill="${paint('flap')}" stroke="${hide}" stroke-width="9"/>
      <path d="M15 64Q13 37 48 36Q141 34 230 49Q239 50 241 61L225 138Q219 158 119 155Q21 150 18 130Z" fill="${paint('weave')}" opacity=".2"/>
      <path d="M20 55Q30 37 48 39M24 76L24 126Q38 149 120 148Q199 152 219 134L235 61" stroke="#f1ce96" stroke-width="2.3" stroke-dasharray="5 5"/>
      <g transform="rotate(4 119 111)">
        <path d="M99 33H137L139 176Q116 213 96 174Z" fill="#1e1014" opacity=".72"/>
        <path d="M102 33H134V172Q119 202 102 172Z" fill="${hide}" stroke="#42231d" stroke-width="2"/>
        <path d="M106 38V168Q116 191 130 169V38" stroke="#efc087" stroke-dasharray="3 5" stroke-width="1.8"/>
        <circle cx="118" cy="61" r="6" fill="${metal}"/>
        <path d="M118 88V109M118 165V166" stroke="#3e1c13" stroke-width="6" stroke-dasharray="1 12"/>
        <rect x="95" y="118" width="46" height="34" rx="8" stroke="#361819" stroke-width="10"/>
        <rect x="95" y="116" width="46" height="34" rx="8" stroke="${metal}" stroke-width="7"/>
        <path d="M118 115V135" stroke="${metal}" stroke-width="6"/>
      </g>
      <circle cx="235" cy="64" r="14" stroke="${metal}" stroke-width="7"/>
      <g class="rn-mikan">
        <path d="M236 78Q211 75 248 108Q268 66 237 77" stroke="#411a1a" stroke-width="9"/>
        <path d="M236 78Q211 75 248 108Q268 66 237 77" stroke="#ffb044" stroke-width="5"/>
        <path d="M241 107L256 105M239 188L235 203M244 188L246 206M249 189L255 202" stroke="${metal}" stroke-width="6"/>
        <path d="M245 114C208 96 179 169 230 185C292 203 304 100 245 114Z" fill="${paint('fruit')}" stroke="#ffd782" stroke-width="4"/>
        <path d="M244 115Q257 84 289 96Q279 122 244 115Z" fill="#5a994d" stroke="#b4cb74" stroke-width="3"/>
        <path d="M246 114L277 99" stroke="#30532f" stroke-width="3"/>
        <path d="M220 140Q222 129 231 128" stroke="#fff4ba" stroke-width="7"/>
        <path d="M229 160L231 162M242 168L246 169M260 161L261 159M272 146L273 142" stroke="#af3c0d" stroke-width="4"/>
      </g>
    </svg>`;
  }
  const cover = `<span class="rn-cover"><span lang="ja">ことば</span> ${icon('fruit')} <span>Pocket phrasebook</span></span>`;

  (window.NVPlaces ||= {}).renshuu = function mount(host, ctx) {
    let trip = readTrip();
    let aids = trip.aids;
    const ui = document.createElement('div');
    ui.className = 'rn-visit';
    ui.innerHTML = `<div class="rn-doors"></div>
      <dialog class="rn-paper rn-map" aria-label="Neighborhood map">
        <div class="rn-paper-top"><h2>Neighborhood map</h2><button data-shut>Close map</button></div>
        <div class="rn-atlas">${sketch}
          ${Object.entries(shops).map(([id,site]) => `<button data-site="${id}" style="left:${site.x/4}%;top:${mapY[site.stop]/3.3}%;--paint:${site.color}">${icon(id)}<span>${site.name}</span></button>`).join('')}
          <span class="rn-here">You</span>
        </div>
        <div class="rn-directions" role="status"></div>
      </dialog>
      <div class="rn-shelf"></div>
      <div class="rn-call" role="status"></div>
      <button class="rn-charm" data-bag aria-haspopup="dialog" aria-label="Open shoulder bag with the mandarin charm">${satchel('hip')}</button>
      <dialog class="rn-bag" aria-label="Shoulder bag">
        <div class="rn-paper-top"><h2>Shoulder bag</h2><button data-shut>Close bag</button></div>
        <div class="rn-pocket"><button data-journal aria-haspopup="dialog">${cover}</button><button class="rn-slip" hidden></button></div>
        <button class="rn-fold" aria-label="Open the neighborhood map" aria-haspopup="dialog">${sketch} Neighborhood map</button>
      </dialog>
      <dialog class="rn-paper rn-journal" aria-label="Pocket phrasebook">
        <div class="rn-paper-top"><h2>Pocket phrasebook</h2><button data-shut>Close phrasebook</button></div>
        <div class="rn-toggles">
          ${['English','Romaji','Furigana'].map(label => `<label><input type="checkbox" data-aid="${label.toLowerCase()}">${label}</label>`).join('')}
        </div>
        <div class="rn-index">
          <select aria-label="Phrasebook page">
            ${Object.entries(shops).map(([id,site])=>`<option value="${id}">${site.name}</option>`).join('')}
            <option value="heard">Overheard</option><option value="marks">Bookmarks</option>
          </select>
          <button data-practice>Practice</button>
        </div>
        <div class="rn-pages"></div>
        <div class="rn-end"><p></p><button data-reset>Start a new trip</button></div>
      </dialog>
      <dialog class="rn-talk"><div class="rn-scene">
        <div class="rn-heading"><button data-leave>← Step away</button><button data-restart hidden>Start over</button><div><strong></strong><span>Scripted conversation</span></div></div>
        <div class="rn-counter">
          <div class="rn-window"></div>
          <div class="rn-handbook"><button data-bag aria-haspopup="dialog" aria-label="Open shoulder bag with the mandarin charm">${satchel('counter')}</button>
            <button data-journal aria-label="Open pocket phrasebook">${cover}</button></div>
        </div>
        <div class="rn-exchange"><div class="rn-subtitles" role="status" tabindex="-1"></div><div class="rn-replies"></div></div>
      </div></dialog>`;
    host.append(ui);
    const el = selector => ui.querySelector(selector);
    el('.rn-shelf').append(ctx.perch);
    const talk = el('.rn-talk');
    const call = el('.rn-call');
    let exchange;
    const doors = new Map();
    let shop, line, said, taken;
    const pickup = () => Object.hasOwn(orders,line);
    function phrase(key) {
      const [jp, roman, en] = lines[key];
      const kana = jp.replace(/([一-龯々]+)\[([^\]]+)\]/g, aids.furigana ? '<ruby>$1<rt>$2</rt></ruby>' : '$1');
      return `<span class="rn-jp" lang="ja">${kana}</span>${aids.romaji ? `<em>${roman}</em>` : ''}${aids.english ? `<span>${en}</span>` : ''}`;
    }
    function dialogue() {
      const choices = replies(shop, line, trip.memory);
      talk.dataset.line = line;
      talk.classList.toggle('rn-wrapped',pickup());
      talk.classList.toggle('rn-taken',taken);
      const keeper = el('.rn-keeper');
      const order=orders[line];
      const wrapping=shop==='stall'?'a stamped paper sleeve':'a citrus-print bag';
      keeper.setAttribute('aria-label',line === 'reading' ? 'The bookseller is reading' :
        order ? `${shops[shop].speaker} bows ${taken ? 'in thanks' : `with ${order.count} ${order.food} in ${wrapping}`}` : keepers[shop].description);
      const subtitle = el('.rn-subtitles');
      subtitle.innerHTML = `${said ? `<div class="rn-echo"><b>You</b>${phrase(said)}</div>` : ''}
        <div><b>${line === 'reading' ? 'At the counter' : shops[shop].speaker}</b>${phrase(line)}</div>`;
      const actions = el('.rn-replies');
      actions.replaceChildren();
      const display = el('.rn-display');
      const charm = el('.rn-handbook [data-bag]');
      const receipt = el('.rn-offer');
      receipt.hidden = !pickup() || taken;
      if (!receipt.hidden) {
        const packet=keeper.querySelector('.rn-packet');
        packet.innerHTML=wrapOrder(shop,order);
        packet.classList.toggle('rn-folding',ctx.motion());
        const [kind,item,price] = souvenirs[line].split(' · ');
        receipt.innerHTML = `<b>Take ${kind.toLowerCase()}</b> ${price || item}`;
        receipt.setAttribute('aria-label',receipt.textContent + (price ? ` · ${item}` : ''));
        receipt.onclick = () => {
          taken = true;
          talk.classList.add('rn-taken');
          keeper.setAttribute('aria-label',`${shops[shop].speaker} bows in thanks`);
          const moving = ctx.motion();
          if (moving) {
            const a = receipt.getBoundingClientRect(), b = charm.getBoundingClientRect();
            const copy = receipt.cloneNode(true);
            copy.inert = true;
            receipt.after(copy);
            const dx=b.left+b.width*.53-a.left-a.width/2, dy=b.top+b.height*.23-a.top-a.height/2;
            copy.animate([{transform:'rotate(-6deg)'},{transform:`translate(${dx*.45}px,${dy*.5-38}px) scale(.8) rotate(8deg)`},
              {transform:`translate(${dx}px,${dy}px) scale(.24) rotate(10deg)`}],
              {duration:350,easing:'ease-in'}).onfinish = () => copy.remove();
            charm.querySelector('.rn-mikan').animate([{transform:'rotate(0)'},{transform:'rotate(-24deg)'},{transform:'rotate(12deg)'},{transform:'rotate(0)'}],
              {delay:300,duration:440,easing:'ease-out'});
          }
          receipt.hidden = true;
          fillPocket();
          if (moving) charm.querySelector('.rn-tucked').animate([{opacity:0},{opacity:1}],{delay:285,fill:'backwards',duration:90});
          charm.focus({preventScroll:true});
        };
      }
      display.hidden = true;
      display.onclick = null;
      for (const [key, next] of Object.entries(choices)) {
        const button = document.createElement('button');
        button.innerHTML = `${gestures[key] ? `<span class="rn-gesture">${icon(shop)}${gestures[key]}</span>` : ''}${phrase(key)}`;
        button.onclick = () => {
          said = key;
          line = next;
          el('[data-restart]').hidden = true;
          if (pickup()) taken = false;
          exchange.turns.push(said, line);
          const memory = trip.memory;
          if (line === 'tip') memory.tip = true;
          if (line === 'single' || line === 'double') memory.served = true;
          if (said === 'finish') {memory.meal = true; memory.told = false;}
          if (said === 'report') memory.told = true;
          saveTrip(trip);
          dialogue();
          subtitle.focus({preventScroll:true});
          talk.scrollTop = 0;
        };
        actions.append(button);
        if (displays[key]) {
          display.hidden = false;
          display.setAttribute('aria-label',`${displays[key]} · ${lines[key][0].replace(/\[[^\]]+\]/g,'')}`);
          display.onclick = button.onclick;
        }
      }
      if (!actions.childElementCount) {
        actions.innerHTML = '<button>Back to the street →</button>';
        actions.firstElementChild.onclick = () => talk.close();
      }
      fillPocket();
    }
    function enter(id, restart = false) {
      if (talk.open && !restart) return;
      shop = id;
      taken = false;
      // Only resume an unanswered question. A sale or recommendation should
      // never prevent starting a different conversation on the next visit.
      const last = trip.visits.at(-1);
      const pending = !restart && last?.shop === id && last.turns.length >= 3 &&
        ({stall:['howMany'],fruit:['howMany','taste'],books:['yes']}[id]?.includes(last.turns.at(-1)));
      el('[data-restart]').hidden = !pending;
      if (pending) {
        exchange = last;
        [said,line] = last.turns.slice(-2);
      } else {
        said = null;
        line = {noodles:'night', books:'reading', stall:trip.memory.served ? 'again' : 'welcome'}[id] || 'welcome';
        exchange = {shop, turns:[line]};
        trip.visits.push(exchange);
        saveTrip(trip);
      }
      call.hidden = true;
      talk.setAttribute('aria-label',shops[shop].name);
      el('.rn-heading strong').textContent = shops[shop].name;
      talk.style.setProperty('--paint',shops[shop].color);
      talk.dataset.shop=id;
      el('.rn-window').innerHTML = `${counterStock(id)}<span aria-hidden="true" lang="ja">${keepers[id].sign}</span>
        <i aria-hidden="true" lang="ja">${keepers[id].stock}</i>
        <div class="rn-vendor">${portrait(id)}<button class="rn-display" hidden></button><button class="rn-offer" hidden></button></div>`;
      dialogue();
      if (!restart) {
        talk.showModal();
        unfold(talk,doors.get(id));
      }
      talk.scrollTop = 0;
      el('.rn-subtitles').focus({preventScroll:true});
    }
    el('[data-leave]').onclick = () => talk.close();
    el('[data-restart]').onclick = () => enter(shop,true);
    for (const [id, site] of Object.entries(shops)) {
      const door = document.createElement('button');
      door.className = `rn-sign rn-${id}`;
      door.style.setProperty('--paint',site.color);
      door.setAttribute('aria-label',`Visit the ${site.name.toLowerCase()}`);
      door.setAttribute('aria-description',keepers[id].street);
      door.innerHTML = icon(id);
      door.setAttribute('aria-haspopup','dialog');
      door.onclick = () => enter(id);
      ctx.controls[id] = door;
      el('.rn-doors').append(door);
      doors.set(id, door);
    }
    ctx.controls.remix = doors.get('fruit');
    let greeting, quiet;
    function overhear(key) {
      greeting = key;
      call.innerHTML = phrase(key);
      call.hidden = false;
      if (!trip.heard.includes(key)) {trip.heard.push(key); saveTrip(trip);}
      clearTimeout(quiet);
      quiet = setTimeout(() => {call.hidden = true;}, 9000);
    }
    overhear('citrus');

    const bag = el('.rn-bag');
    const book = el('.rn-journal');
    const page = el('.rn-index select');
    const pages = el('.rn-pages');
    const practice = el('[data-practice]');
    const hip = el('.rn-charm');
    const aidsPanel = el('.rn-toggles');
    const note = el('.rn-end p');
    const souvenirs = {
      ...Object.fromEntries(Object.entries(orders).map(([key,{count,food,yen}])=>
        [key,`${yen?'Receipt':'Parcel'} · ${count} ${food}${yen?` · ${yen} yen`:''}`])),
      ramen:'Meal ticket · Salt ramen',alley:'Sketch · Walk to the arcade',photos:'Postcard · Harbor lighthouse'
    };
    const isSouvenir = key => Object.hasOwn(souvenirs,key);
    const souvenirOf = visit => visit.turns.findLast(isSouvenir);
    let practiceKeys = [], card, returnScroll = 0;
    function footnote() {
      note.textContent = saved ? 'Saved in this browser. Scripted lines, text only.' : 'Storage unavailable. This trip lasts until you reload.';
    }
    function mark(key) {
      const active = trip.marks.includes(key);
      const label = aids.english ? lines[key][2] : lines[key][0].replace(/\[[^\]]+\]/g,'');
      return `<button data-mark="${key}" aria-label="${active ? 'Remove bookmark' : 'Bookmark'}: ${label}" aria-pressed="${active}">${active ? '★' : '☆'}</button>`;
    }
    function entry(key, author) {
      const label = aids.english ? lines[key][2] : lines[key][0].replace(/\[[^\]]+\]/g,'');
      return `<div class="rn-entry">
        <button data-replay="${key}" aria-label="Replay: ${label}"><b>${author} · Replay</b>${phrase(key)}</button>${mark(key)}
      </div>`;
    }
    function showPages() {
      const id = page.value;
      let keys = [];
      let entries;
      if (id === 'heard' || id === 'marks') {
        keys = trip[id];
        const author = id === 'heard' ? 'Overheard' : 'Bookmark';
        entries = keys.map(key => entry(key, author)).join('');
      } else {
        entries = trip.visits.map((visit,index) => {
          if (visit.shop !== id) return '';
          keys.push(...visit.turns);
          // Two orders in one visit can even have the same quantity.
          const keepsakes = visit.turns.map((key,turn) => isSouvenir(key) ?
            `<button class="rn-receipt" data-visit="${index}" data-turn="${turn}">${slipArt(id)}<span>${souvenirs[key]}<b>Revisit exchange →</b></span></button>` : '').join('');
          return `<section>${keepsakes}${visit.turns.map((k,i) => entry(k,i%2 ? 'You' : shops[id].speaker)).join('')}</section>`;
        }).reverse().join('');
      }
      practiceKeys = [...new Set(keys)];
      if (!entries) entries = `<p>${id === 'marks' ? 'No bookmarks yet. Mark a line with a star.' : 'Nothing here yet. Take a walk and try a conversation.'}</p>`;
      pages.innerHTML = entries;
      practice.disabled = !practiceKeys.length;
      footnote();
    }
    function alternate(active) {
      for (const selector of ['.rn-index','.rn-end','.rn-toggles']) el(selector).hidden = active;
      if (active) {
        returnScroll = book.scrollTop;
        book.scrollTop = 0;
      } else {
        book.classList.remove('rn-practicing');
        card = null;
        showPages();
        book.scrollTop = returnScroll;
      }
    }
    function drawCard() {
      const {keys,index,quiz,revealed} = card;
      const key = keys[index];
      const text = quiz && !revealed ? `<p>${lines[key][2]}</p>` : phrase(key);
      pages.innerHTML = `<div class="rn-card">
        <b>${quiz ? 'How would you say this?' : 'Text replay'} · ${index+1} / ${keys.length}</b>
        <div role="status">${text}</div>
        ${quiz && !revealed ? '<button data-reveal>Reveal Japanese</button>' : `${mark(key)}${keys.length > 1 ? '<button data-next>Next line →</button>' : ''}`}
        <button data-return>${quiz ? 'Finish practice' : 'Back to journal'}</button>
      </div>`;
      pages.querySelector('[data-reveal],[data-next],[data-return]').focus();
    }
    function study(keys,quiz = false) {
      book.classList.toggle('rn-practicing',quiz);
      card = {keys,index:0,quiz,revealed:false};
      alternate(true);
      drawCard();
    }
    practice.onclick = () => study(practiceKeys,true);
    page.onchange = showPages;
    pages.onclick = e => {
      const target = e.target.closest('button');
      if (!target) return;
      const data = target.dataset;
      if (data.replay) study([data.replay]);
      if ('visit' in data) study(trip.visits[Number(data.visit)].turns);
      if (data.mark) {
        const key = data.mark;
        if (trip.marks.includes(key)) trip.marks = trip.marks.filter(k => k !== key);
        else trip.marks.push(key);
        saveTrip(trip);
        if (card) drawCard();
        else {
          const position = [...pages.querySelectorAll('[data-mark]')].indexOf(target);
          showPages();
          (pages.querySelectorAll('[data-mark]')[position] || page).focus({preventScroll:true});
        }
      }
      if ('reveal' in data) {card.revealed = true; drawCard();}
      if ('next' in data) {
        card.index = (card.index+1) % card.keys.length;
        card.revealed = false;
        drawCard();
      }
      if ('return' in data) {alternate(false); page.focus({preventScroll:true});}
      if ('clear' in data) {
        if (talk.open) talk.close();
        call.hidden = true;
        trip = {...emptyTrip(),aids};
        saveTrip(trip);
        fillPocket();
        page.value = 'heard';
        alternate(false);
        page.focus();
      }
    };
    el('[data-reset]').onclick = () => {
      alternate(true);
      pages.innerHTML = `<div class="rn-card"><b>Start a new trip?</b>
        <p>Clear conversations, bookmarks, souvenirs and shop memories in this browser. Your language settings and other worlds won’t change.</p>
        <button data-return>Keep this trip</button> <button data-clear>Clear this journal</button></div>`;
      pages.querySelector('[data-return]').focus();
    };
    function unfold(dialog,from) {
      if (!ctx.motion() || !from?.offsetWidth) return;
      const r = from.getBoundingClientRect(), to = dialog.getBoundingClientRect();
      const x = r.left + r.width/2 - to.left - to.width/2;
      const y = r.top + r.height/2 - to.top - to.height/2;
      dialog.animate([{transform:`translate(${x}px,${y}px) scale(.22) rotate(-3deg)`,opacity:.35},
        {transform:'none',opacity:1}],{duration:310,easing:'cubic-bezier(.2,.7,.25,1)'});
    }
    const slip = el('.rn-slip');
    const bags = ui.querySelectorAll('[data-bag]');
    function fillPocket() {
      // The journal records each reply immediately. Only the slip still on
      // the counter is unavailable; an earlier order can be in this same visit.
      const offered = talk.open && pickup() && !taken ? exchange : null;
      const pocketTurn = visit => (visit === offered ? visit.turns.slice(0,-1) : visit.turns).findLastIndex(isSouvenir);
      const visit = trip.visits.findLast(v => pocketTurn(v) >= 0);
      const turn = visit && pocketTurn(visit);
      const item = visit && souvenirs[visit.turns[turn]];
      for (const button of bags) {
        button.classList.toggle('rn-packed',!!visit);
        if (visit) button.setAttribute('aria-description',`In bag: ${item}`);
        else button.removeAttribute('aria-description');
      }
      slip.hidden = !visit;
      if (!visit) {slip.replaceChildren();slip.onclick=null;return;}
      slip.innerHTML = `${slipArt(visit.shop)}<span>${item}</span>`;
      slip.onclick = () => openJournal(visit,turn);
    }
    fillPocket();
    talk.addEventListener('close',fillPocket);
    for (const button of bags) button.onclick = () => {
      fillPocket();
      // A route changes the view, never the conversation behind an open bag.
      el('.rn-fold').hidden = talk.open;
      bag.showModal();
      unfold(bag,button);
    };
    for (const button of ui.querySelectorAll('[data-journal]')) button.onclick = () => openJournal();
    function openJournal(visit,turn) {
      if (bag.open) bag.close();
      page.value = visit?.shop || (talk.open ? shop : trip.visits.at(-1)?.shop || 'heard');
      returnScroll = 0;
      alternate(false);
      for (const box of aidsPanel.querySelectorAll('input')) box.checked = aids[box.dataset.aid];
      book.showModal();
      book.scrollTop = 0;
      if (visit) pages.querySelector(`[data-visit="${trip.visits.indexOf(visit)}"][data-turn="${turn}"]`)?.focus();
    }
    el('.rn-journal [data-shut]').onclick = () => book.close();
    el('.rn-bag [data-shut]').onclick = () => bag.close();
    aidsPanel.onchange = e => {
      aids[e.target.dataset.aid] = e.target.checked;
      saveTrip(trip);
      showPages();
      if (talk.open) dialogue();
      if (!call.hidden) call.innerHTML = phrase(greeting);
    };

    // A reset or bookmark change in a second tab must not be undone by the
    // next reply here. Only resume an exchange still present in that journal.
    function refreshTrip(event) {
      if (!saved || (event.key !== null && event.key !== storageKey)) return;
      const index = trip.visits.indexOf(exchange);
      trip = readTrip();
      aids = trip.aids;
      if (talk.open) {
        const resumed = trip.visits[index];
        if (resumed?.shop === shop && resumed.turns.join() === exchange.turns.join()) {
          exchange = resumed;
          dialogue();
        } else talk.close();
      }
      fillPocket();
      if (book.open) {
        for (const box of aidsPanel.querySelectorAll('input')) box.checked = aids[box.dataset.aid];
        alternate(false);
      }
      if (!call.hidden) call.innerHTML = phrase(greeting);
    }
    window.addEventListener('storage',refreshTrip);

    const map = el('.rn-map');
    const route = el('.rn-directions');
    let destination, pendingWalk;
    let passage, position = 0;
    function showRoute(id) {
      destination = id;
      for (const button of map.querySelectorAll('[data-site]')) {
        const site = button.dataset.site;
        const current = id === site;
        button.setAttribute('aria-label',`${current ? 'Walk' : 'Show route'} to ${shops[site].name.toLowerCase()}`);
        button.setAttribute('aria-pressed',String(current));
        button.querySelector('span').textContent = current ? 'Walk →' : shops[site].name;
      }
      const site = shops[id];
      const path = el('.rn-atlas .rn-path');
      const here = document.body.classList.contains('immersive') ? position : 0;
      el('.rn-here').style.top = `${mapY[here]/3.3}%`;
      path.setAttribute('d', site ? `M200 ${mapY[here]}V${mapY[site.stop]}H${site.x}` : '');
      if (id && ctx.motion()) {
        const length = path.getTotalLength();
        path.animate([{strokeDasharray:`0 ${length}`},{strokeDasharray:`${length} ${length}`}],{duration:380,easing:'ease-out'});
      }
      route.innerHTML = site ? `<strong>${site.name}</strong> · ${site.clue} <em>Tap the storefront again to go there.</em>`
        : 'Trace a route from the glass arcade to the harbor. Choose a shop to see where to stop.';
    }
    el('.rn-fold').onclick = () => {
      bag.close();
      showRoute(null);
      map.showModal();
      unfold(map,hip);
    };
    el('.rn-map [data-shut]').onclick = () => map.close();
    for (const button of map.querySelectorAll('[data-site]')) button.onclick = () => {
      const id = button.dataset.site;
      if (destination !== id) {showRoute(id); return;}
      map.close();
      pendingWalk = id;
      doors.get(id).focus({preventScroll:true,focusVisible:true});
      followRoute();
    };
    // In the illustration the door already has focus. Carry only a confirmed
    // walk to the first usable live passage, never refocus or open the shop.
    function followRoute() {
      if (!pendingWalk || !passage || !document.body.classList.contains('immersive') ||
          document.querySelector('dialog[open], #main.inspecting')) return;
      passage.move(shops[pendingWalk].stop,true);
      pendingWalk = null;
    }
    function revealDoor(id,node) {
      if (!passage || !node.matches('body.immersive :focus-visible')) return;
      // A visible door can still be passing out of view on the way to another stop.
      if (passage.moving || node.classList.contains('rn-offstage')) passage.move(shops[id].stop,true);
    }
    for (const [id,node] of doors) node.onfocus = () => {
      if (pendingWalk) pendingWalk = id;
      else revealDoor(id,node);
    };
    const controls = [hip, ...document.querySelectorAll('#motion, #quiet')];
    let point, finder;
    // Slide a corner along its projected edge, never out onto the street.
    function trimCorner(a,b,axis,limit) {
      if (a[axis]>=limit || b[axis]<=limit) return;
      const t = (limit-a[axis])/(b[axis]-a[axis]);
      a[1-axis] += (b[1-axis]-a[1-axis])*t;
      a[axis] = limit;
    }
    function frame(camera, place, path) {
      const arriving = !passage && !pendingWalk;
      passage = path;
      followRoute();
      // Listen where the lens actually is, not at the end of a pending scroll.
      const nearest = Math.round(passage.position);
      if (nearest !== position) {
        position = nearest;
        const voice = ['citrus','citrus','hot','hot',null,'neighbors',null][position];
        if (voice && !talk.open && (voice!==greeting || call.hidden)) overhear(voice);
        else call.hidden = true;
      }
      const peek = Math.min(1,Math.max(0,(-camera.rotation.x-.12)*4)).toFixed(3);
      if (hip.style.getPropertyValue('--peek')!==peek) hip.style.setProperty('--peek',peek);
      if (!place.streetSigns) return;
      point ||= camera.position.clone();
      const width = ui.clientWidth, height = ui.clientHeight;
      if (!finder?.isConnected) finder = document.querySelector('.passage');
      // Only project a keyboard target onto a nearby, unobstructed shopfront.
      // Exposed fragments still take taps on the model itself.
      for (const [id,node] of doors) {
        const face = place.streetSigns[id];
        const stop = shops[id].stop;
        const approaching = (id==='fruit' || id==='stall') && position===stop-1;
        if (!face || (position!==stop && !approaching)) {node.classList.add('rn-offstage'); continue;}
        const {corners,normal} = face;
        let visible = point.subVectors(camera.position,corners[0]).dot(normal) > 0;
        let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
        const quad = [];
        for (const corner of corners) {
          point.copy(corner).project(camera);
          if (Math.abs(point.z)>1) {visible=false;break;}
          const x=(1+point.x)*width/2, y=(1-point.y)*height/2;
          left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
          quad.push([x,y]);
        }
        visible &&= left>=0 && top>=0 && right<=width && bottom<=height;
        if (visible && id==='noodles' && finder) {
          // In short landscape use the cloth beside the finder, or the strip
          // below it if there isn't a finger's width left on the right.
          const guide = finder.getBoundingClientRect();
          if (left<guide.right && top<guide.bottom) {
            const [a,b,c,d] = quad;
            if (right-guide.right>=44) {
              trimCorner(a,b,0,guide.right);
              trimCorner(d,c,0,guide.right);
            } else {
              trimCorner(a,d,1,guide.bottom);
              trimCorner(b,c,1,guide.bottom);
            }
            left=Math.min(a[0],d[0]); top=Math.min(a[1],b[1]);
            visible = right-left>=24 && bottom-top>=24;
          }
        }
        visible &&= ![finder,...controls].some(control => {
          const rect = control?.getBoundingClientRect();
          return rect && left<rect.right && right>rect.left && top<rect.bottom && bottom>rect.top;
        });
        node.classList.toggle('rn-offstage',!visible);
        if (!visible) continue;
        const clip=`polygon(${quad.map(([x,y])=>`${x-left}px ${y-top}px`).join(',')})`;
        if (node.style.getPropertyValue('--rx')===`${left}px` && node.style.getPropertyValue('--ry')===`${top}px` && node.style.getPropertyValue('--face')===clip) continue;
        node.style.setProperty('--rx',`${left}px`);node.style.setProperty('--ry',`${top}px`);
        node.style.setProperty('--rw',`${right-left}px`);node.style.setProperty('--rh',`${bottom-top}px`);
        node.style.setProperty('--face',clip);
      }
      // Tab in the illustration won't fire focus again when projection hides the door.
      if (arriving) for (const [id,node] of doors) revealDoor(id,node);
    }
    return {
      // The two legacy illustrations still have different foreground shops.
      primary: () => enter(ctx.arcade || document.body.classList.contains('immersive') ? 'fruit' : 'stall'),
      directions:'Scroll or swipe up to walk toward the sea. Swipe sideways to look around. Tap a counter to talk, or open the shoulder bag for a map. The compass takes you back to the florist.',
      frame, walkOnSwipe:true,
      resume(id) {
        if (doors.has(id) && ctx.canResumeFocus()) enter(id);
      },
      keepsake() {
        const visit = trip.visits.findLast(souvenirOf);
        return visit ? `${shops[visit.shop].name} · ${souvenirs[souvenirOf(visit)]}` : '';
      },
      dispose() {
        window.removeEventListener('storage',refreshTrip);
        clearTimeout(quiet);
        for (const dialog of ui.querySelectorAll('dialog[open]')) dialog.close();
      }
    };
  };
})();
