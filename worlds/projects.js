// Optional details: remove problem, engineering, demo, live or repo independently.
// Media opens only on request. Use HTTPS or a local clip in assets/night/.
const PROJECT_WORLDS = {
  planet: {
    name:'Doodle-Do', place:'The animation garden', builder:'buildGarden', repo:'doodle-do',
    art:'garden', scene:'lagoon', action:'Remix an animation', focus:[602,273], hit:[630,246,154,126],
    illustratedHit(x,y) {
      // Inclusive ink spans on the 320 × 180 drawing, scaled to the 1024 × 576 plate.
      // Keep the sky between the stair-stepped eaves and the ridge untappable.
      const col=Math.floor(x/3.2), row=Math.floor(y/3.2);
      if (!(row>=38 && row<=106)) return false;
      if (row>=100) return Math.abs(col-193) <= [13,14,15,16,17,17,16][row-100]; // steps
      if (row>=74) return col>=160 && col<=234; // facade and side pane
      const [left,right]=[
        [191,193],[191,193],[189,194],[188,196],[187,198],[186,200],
        [185,201],[184,203],[183,205],[182,206],[182,207],[181,209],
        [180,210],[179,211],[178,212],[177,214],[176,215],[175,216],
        [174,217],[173,218],[172,220],[171,221],[170,222],[169,223],
        [167,225],[166,226],[165,227],[163,228],[162,230],[160,231],
        [158,232],[157,233],[157,234],[157,235],[157,236],[158,235],
      ][row-38];
      return col>=left && col<=right;
    },
    description:'Wisteria hangs over a reflecting pool. Try painting a frame at the easel or step into the cottage to edit the animation.',
    problem:['Pixel animation in a browser','Draw a sprite, add a frame and watch it move as you work. The loop beside the canvas lets you check timing without exporting a GIF. Try the walking chicken from the editor’s own example file.'],
    engineering:['One palette, four drawings','Each pixel stores an index into a shared palette. Changing a swatch recolors all four poses without rewriting their pixels. The sample saves both the palette and the individual drawings in Doodle-Do’s native format.'],
    demo:'assets/night/doodle-do.webm', clip:'Compare mode · Product recording', live:'https://doodledo.xyz/canvas',
  },
  soilsense: {
    name:'SoilSense', place:'Night pass', builder:'buildOrbit', repo:'soilsense',
    art:'orbit', scene:'orbit', model:'satellite', action:'Compare rotations',
    description:'Earth fills the window of a survey satellite. Select Earth to plant a Kansas field, or use the console to compare crop rotations.',
    problem:['Three seasons on one field','SoilSense helps a Kansas grower compare crop rotations using field history, water constraints and priorities such as returns or soil health.'],
    demo:'assets/night/soilsense.webm', clip:'Field planner · Product screenshots',
    engineering:['How the plans differ','SoilSense weighs soil, weather, crop history, irrigation and grower priorities. In this example, soybean and wheat switch seasons. Both plans end with sorghum. The colors identify crops, not predicted yields.'],
  },
  survey: {
    get name(){
      const {plan,season,crop}=Nightfall.rotation;
      return `SoilSense · ${plan} · Season ${season}: ${crop}`;
    },
    place:'Field survey', builder:'buildSoilsense', repo:'soilsense',
    description:'Parcel 07 in Kansas. Select the crop to read the field note, or the layers key on the measuring rail to reveal illustrative contours.',
    stops:{problem:['Field question',45,50], engineering:['Compare layers',81.5,30.2]},
    get problem(){
      const {plan,crops}=Nightfall.rotation;
      return ['What should this field grow next?',`${plan}: ${crops.join(' → ')}. A Kansas grower might choose a different rotation depending on water availability, expected returns or soil health. These are examples, not planting recommendations.`];
    },
    get engineering(){
      const crop=Nightfall.rotation.crop.toLowerCase();
      return ['Parcel 07 · Kansas',`Slide right to reveal contours over the ${crop} rows. Both layers are illustrations, not satellite measurements.`];
    },
  },
  popengine: {
    name:'PopEngine', place:'Above Central Park', builder:'buildOffice', repo:'pop-engine',
    art:'office', scene:'borough', action:'Move the show', focus:[661,291], hit:[517,431,722,136],
    description:'A model of a large Bushwick street event sits on a drafting table facing the Manhattan skyline. Move the concert into the brick warehouse to see which permits change.',
    demo:'assets/night/popengine.webm', clip:'Permit planner · Product screenshots',
    problem:['Can this event happen on time?','PopEngine turns the details of a New York City event into a permit plan. A Bushwick street event is 35 days away. Its large street-event filing needs 45 days. Can the organizer keep the date?'],
    engineering:['Re-evaluate the venue','Compare the two scopes from PopEngine’s documented Bushwick example. Moving indoors drops the street-event requirement but introduces an assembly review. This is a walkthrough of that example, not legal advice.'],
  },
  betwixt: {
    name:'Betwixt and Between', place:'Twin Peaks', page:'betwixt.html',
  },
  renshuu: {
    name:'renshuu', place:'Seaside shopping street', builder:'buildStreet', repo:'renshuu',
    art:'seaside', scene:'street', action:'Try a phrase', focus:[510,291], hit:[829,318,224,180],
    description:'A glass arcade opens onto a rainy shopping street sloping to the sea. Look for mandarins on the left and croquettes on the right.',
    arcade:{art:'arcade',place:'Covered shopping arcade',focus:[457,300],hit:[139,461,276,178],description:'Fruit stands, lanterns and a bicycle beneath the glass roof. Turn left to buy mandarins.'},
    problem:['You recognize the food. Can you order it?','renshuu combines Japanese conversation practice, corrections and scheduled reviews. Recognizing a word on a sign and recalling it with the shopkeeper waiting are different skills.'],
    engineering:['When does a phrase come back?','Rate a sample review card. The tutor uses FSRS spaced repetition rather than one fixed timer: recall history and the rating inform the next interval.'],
  },
};
const projectFor = id => Object.hasOwn(PROJECT_WORLDS,id) ? PROJECT_WORLDS[id] : null;
const projectSceneFile = id => projectFor(id)?.scene || (id === 'survey' ? 'soilsense' : id);
// Project centers for the wide and narrow 3D chart, followed by depth and radius.
const CHART_WORLDS = [
  ['planet','Doodle-Do',.53,.22,.69,.15,.8,.18],
  ['soilsense','SoilSense',.79,.37,.73,.37,-.9,.14],
  ['popengine','PopEngine',.39,.46,.23,.32,.1,.10],
  ['betwixt','Betwixt and Between',.56,.67,.36,.57,-1.6,.11],
  ['renshuu','renshuu',.84,.74,.72,.78,-.4,.12],
];
