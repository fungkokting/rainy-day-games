/* Brinehollow: rules, items, monsters and words. No drawing code here. */
const TILE = 2, LAST_FLOOR = 9;

const ZONES = {
  town:  { name:'Saltgate', fog:0x16292d, near:26, far:62, floor:['#8d8f86','#7c8179','#989487'], wall:['#5d6f70','#51625f','#6b7a76'], glow:0xffc98a, sky:0x7fb0b4, ground:0x24302f, amb:.4 },
  rose:  { name:'The Rose Galleries', fog:0x1c1013, near:15, far:34, floor:['#a98780','#977670','#b8968c'], wall:['#c58b80','#b67a70','#d3a094'], glow:0xff9d7e, sky:0xd9a99b, ground:0x3a1f20, amb:.30 },
  flood: { name:'The Flooded Works', fog:0x071a1c, near:15, far:34, floor:['#5f8480','#527571','#6d918b'], wall:['#4f8a86','#417773','#62a09a'], glow:0x6ff0dc, sky:0x8fd6cc, ground:0x0c2a2c, amb:.30 },
  choir: { name:'The Quiet Choir', fog:0x14100f, near:15, far:34, floor:['#8a8178','#776f68','#9b9186'], wall:['#b9ab99','#a49786','#cbbdaa'], glow:0xffd27a, sky:0xd8c7a6, ground:0x2a211c, amb:.27 }
};
const zoneOf = f => f===0 ? 'town' : f<=3 ? 'rose' : f<=6 ? 'flood' : 'choir';

const RARITY = [
  { name:'Plain', css:'#d9d2c8', hex:0xd9d2c8, mods:0 },
  { name:'Fine',  css:'#7fc9e8', hex:0x7fc9e8, mods:2 },
  { name:'Rare',  css:'#f2d06b', hex:0xf2d06b, mods:4 },
  { name:'Relic', css:'#ff8f70', hex:0xff8f70, mods:3 }
];

const CLASSES = {
  breaker: { name:'Breaker', who:'Halla', main:'might', line:'Heavy maul, close quarters, hard to kill.',
    stats:{might:14,grace:7,wit:5,vigor:14}, life:70, focus:30, atk:.62, range:2.3, melee:true, weapon:'maul', skills:['cleave','leap','ironhide','quake'] },
  harpooner: { name:'Harpooner', who:'Corrin', main:'grace', line:'Barbed darts from range, quick on the feet.',
    stats:{might:7,grace:15,wit:8,vigor:10}, life:52, focus:38, atk:.46, range:12, melee:false, weapon:'harpoon', skills:['fan','tumble','net','barbs'] },
  lampwright: { name:'Lampwright', who:'Imre', main:'wit', line:'Throws living flame. Fragile, devastating.',
    stats:{might:5,grace:8,wit:17,vigor:9}, life:44, focus:60, atk:.52, range:12, melee:false, weapon:'staff', skills:['flare','blink','wisp','sunfall'] }
};
const STATS = { might:'Might', grace:'Grace', wit:'Wit', vigor:'Vigor' };
const STAT_HELP = { might:'Breaker damage, a little armour', grace:'Harpooner damage, critical chance', wit:'Lampwright damage, focus and its recovery', vigor:'Life' };

/* pow = damage as a multiple of a normal hit, rising with each rank */
const SKILLS = {
  cleave:  { name:'Wide Swing', lv:1, cost:7, cd:1.2, pow:[1.7,.22], text:r=>`Strike everything in a wide arc for ${r}% damage and shove it back.` },
  leap:    { name:'Vault', lv:2, cost:10, cd:4.5, pow:[1.8,.28], text:r=>`Leap to a spot and land for ${r}% damage. Clears pools.` },
  ironhide:{ name:'Salt Skin', lv:4, cost:14, cd:14, pow:[.4,.03], text:r=>`Take ${r}% less damage for 6 seconds and heal slowly.` },
  quake:   { name:'Cave-in', lv:7, cost:24, cd:9, pow:[3.2,.45], text:r=>`Three shocks spread out from you, each for ${r/2|0}% damage, and stun.` },
  fan:     { name:'Fan of Darts', lv:1, cost:7, cd:1.1, pow:[.95,.12], text:r=>`Loose five darts in a spread, each for ${r}% damage.` },
  tumble:  { name:'Tumble', lv:2, cost:6, cd:3, pow:[1.1,.15], text:r=>`Roll clear and leave a powder charge that bursts for ${r}% damage.` },
  net:     { name:'Cold Net', lv:4, cost:13, cd:7, pow:[1.2,.2], text:r=>`Throw a net for ${r}% damage. Caught foes crawl for 4 seconds.` },
  barbs:   { name:'Rain of Barbs', lv:7, cost:24, cd:10, pow:[.9,.13], text:r=>`Barbs fall on an area for 3 seconds, ${r}% damage each volley.` },
  flare:   { name:'Flare', lv:1, cost:8, cd:.9, pow:[1.7,.24], text:r=>`Lob a flare that bursts for ${r}% damage and leaves foes burning.` },
  blink:   { name:'Snuff and Spark', lv:2, cost:12, cd:4, pow:[1.4,.2], text:r=>`Vanish and reappear nearby. Both spots flash for ${r}% damage.` },
  wisp:    { name:'Hungry Wisp', lv:4, cost:18, cd:9, pow:[.7,.1], text:r=>`Set a wisp that spits flame for 9 seconds, ${r}% damage a shot.` },
  sunfall: { name:'Small Sun', lv:7, cost:32, cd:11, pow:[5.5,.8], text:r=>`Call down a falling sun for ${r}% damage in a wide circle.` }
};
const skillPow = (k,rank)=>{ const s=SKILLS[k].pow; return s[0]+s[1]*(Math.max(1,rank)-1); };

const SLOTS = { weapon:'Weapon', head:'Head', body:'Body', boots:'Boots', ring:'Ring', charm:'Charm' };
const BASES = {
  maul:['Tamping Maul','Bracket Hammer','Shaft Breaker','Deepwork Maul','Bellfounder'],
  harpoon:['Dock Launcher','Eel Gun','Whaler','Reefpiercer','Long Verdict'],
  staff:['Lamp Pole','Wick Staff','Glassblower Rod','Beacon Staff','Daybringer'],
  head:['Felt Cap','Miner Helm','Iron Brow','Crystal Coif','Drowned Crown'],
  body:['Oilskin','Quilted Coat','Riveted Vest','Salt Mail','Wardplate'],
  boots:['Rope Shoes','Pit Boots','Hobnails','Tidewalkers','Surefoots'],
  ring:['Copper Band','Tin Loop','Silver Band','Coral Ring','Pearl Ring'],
  charm:['Knotted Cord','Bone Whistle','Glass Eye','Tide Token','Bell Shard']
};
const ALL = Object.keys(SLOTS), JEWEL = ['ring','charm'];
const MODS = {
  might:{t:v=>`+${v} Might`,in:ALL,r:l=>[2+l*.6,4+l*1.1],pre:'Stout'},
  grace:{t:v=>`+${v} Grace`,in:ALL,r:l=>[2+l*.6,4+l*1.1],pre:'Nimble'},
  wit:{t:v=>`+${v} Wit`,in:ALL,r:l=>[2+l*.6,4+l*1.1],pre:'Bright'},
  vigor:{t:v=>`+${v} Vigor`,in:ALL,r:l=>[2+l*.6,4+l*1.1],pre:'Hale'},
  life:{t:v=>`+${v} life`,in:['head','body','boots',...JEWEL],r:l=>[8+l*3,14+l*5],suf:'of the Ox'},
  focus:{t:v=>`+${v} focus`,in:['head','staff',...JEWEL],r:l=>[5+l,9+l*2],suf:'of Clear Water'},
  dmg:{t:v=>`+${v}% damage`,in:['weapon',...JEWEL],r:l=>[8+l,14+l*1.8],pre:'Cruel'},
  as:{t:v=>`+${v}% attack speed`,in:['weapon','ring'],r:l=>[6,12+l*.5],suf:'of Haste'},
  crit:{t:v=>`+${v}% critical chance`,in:['weapon',...JEWEL,'head'],r:l=>[3,5+l*.35],suf:'of the Gull'},
  leech:{t:v=>`+${v} life per hit`,in:['weapon','ring'],r:l=>[1,1.5+l*.4],suf:'of the Lamprey'},
  regen:{t:v=>`+${v} life each second`,in:['body',...JEWEL],r:l=>[1,1.5+l*.35],suf:'of Mending'},
  ms:{t:v=>`+${v}% movement speed`,in:['boots'],r:l=>[8,14+l*.6],suf:'of the Current'},
  arm:{t:v=>`+${v} armour`,in:['head','body','boots'],r:l=>[4+l*1.4,8+l*2.4],pre:'Crusted'},
  cdr:{t:v=>`${v}% shorter cooldowns`,in:['charm','head'],r:l=>[5,9+l*.4],suf:'of the Metronome'},
  luck:{t:v=>`+${v}% better finds`,in:['boots',...JEWEL],r:l=>[8,16+l],pre:'Lucky'},
  lamp:{t:v=>`+${v}% lamplight`,in:['head','charm'],r:l=>[12,28],suf:'of the Lighthouse'}
};
const RELICS = [
  {slot:'weapon',name:'Undertow',flag:'chill',text:'Your hits slow foes.'},
  {slot:'weapon',name:'Second Shift',flag:'multi',text:'Normal attacks strike twice.'},
  {slot:'body',name:'The Urchin Coat',flag:'thorns',text:'Foes that strike you take heavy damage.'},
  {slot:'head',name:'Canary Cage',flag:'wind',text:'Once a floor, survive a killing blow.'},
  {slot:'ring',name:'Powderkeg',flag:'explode',text:'Slain foes burst and hurt others.'},
  {slot:'charm',name:'Widow\'s Kettle',flag:'sip',text:'Each kill restores focus.'},
  {slot:'boots',name:'Ferryman\'s Debt',flag:'swift',text:'Each kill quickens you for 3 seconds.'}
];

const MONSTERS = {
  crust:   { name:'Crustling', hp:15, dmg:4, xp:8,  sp:4.3, r:.45, range:1.35, wind:.28, rest:.7, ai:'melee', col:0xf0a894, h:1 },
  husk:    { name:'Husk Miner', hp:30, dmg:8, xp:14, sp:2.7, r:.5, range:1.75, wind:.5, rest:.9, ai:'melee', col:0xe9ddd0, h:2.1 },
  polyp:   { name:'Brine Polyp', hp:24, dmg:7, xp:14, sp:0, r:.55, range:9.5, wind:.6, rest:1.5, ai:'shoot', shot:0x8effc9, h:1.7 },
  drift:   { name:'Drift Bell', hp:22, dmg:8, xp:16, sp:2.6, r:.5, range:8, wind:.45, rest:1.4, ai:'shoot', kite:true, shot:0x8fe9ff, h:2.3 },
  shard:   { name:'Shardback', hp:58, dmg:13, xp:26, sp:2.9, r:.75, range:7.5, wind:.75, rest:1.5, ai:'charge', col:0xffb8a4, h:1.6 },
  tally:   { name:'Tallyman', hp:44, dmg:8, xp:32, sp:2.1, r:.5, range:9, wind:.8, rest:1.6, ai:'raise', kite:true, shot:0xffe08a, h:2.7 },
  overseer:{ name:'The Overseer', title:'who never rang the last shift', hp:480, dmg:15, xp:260, sp:2.5, r:1.15, range:3.2, wind:.8, rest:.8, ai:'overseer', boss:true, col:0xff9d7e, h:4.6 },
  mother:  { name:'Mother Brine', title:'who raised the flood', hp:620, dmg:13, xp:520, sp:1.9, r:1.7, range:3.8, wind:.8, rest:.8, ai:'mother', boss:true, col:0x6ff0dc, h:4 },
  bell:    { name:'The Bell Below', title:'that everyone still hears', hp:860, dmg:14, xp:1200, sp:1.2, r:1.8, range:4.2, wind:.9, rest:.75, ai:'bell', boss:true, col:0xffd27a, h:5.4 }
};
const SPAWN = { 1:['crust','crust','husk'], 2:['crust','husk','husk','polyp'], 3:['crust','husk','polyp','shard'], 4:['crust','drift','polyp','husk'], 5:['drift','polyp','shard','husk','crust'], 6:['drift','shard','tally','crust','polyp'], 7:['husk','tally','shard','drift'], 8:['tally','shard','drift','husk','polyp'], 9:['tally','shard','drift','crust','husk'] };
const BOSS = { 3:'overseer', 6:'mother', 9:'bell' };
const ELITE = {
  swift:{name:'Quick',col:0xbfe8ff}, tough:{name:'Encrusted',col:0xffd9cf}, burst:{name:'Volatile',col:0xffa35c}, frost:{name:'Chilling',col:0x7fd0ff}
};

const QUESTS = [
  { name:'Cold Lamps', goal:'Relight the 3 signal lamps on floor 2', ask:'The signal lamps on the second floor went cold the night the shift did not come up. Relight all three and we will at least see what is climbing.', done:'I saw them catch, one after another. First good light in a year. Take this, and rest before you go lower.', gold:120 },
  { name:'The Last Shift', goal:'Defeat the Overseer on floor 3', ask:'The Overseer kept the gate shut when the water rose. He is still down there, still keeping count of men who drowned. End his shift.', done:'Then their names can come off the board. All sixty-one of them. Here, this was for whoever did it.', gold:300 },
  { name:'What Raised the Flood', goal:'Defeat Mother Brine on floor 6', ask:'The sea did not break in. Something down in the Works called it. The divers named her Mother Brine, back when there were divers.', done:'The harbour dropped a hand\'s width this morning. You did that.', gold:600 },
  { name:'The Bell Below', goal:'Silence the bell on floor 9', ask:'You hear it too, when the wind drops. We never cast a bell for that mine. Go down and make it stop.', done:'Listen. Nothing. I had forgotten what nothing sounds like.', gold:1500 }
];

/* 24x24 icon paths */
const ICON = {
  maul:'M3 20 13 10l2 2L5 22zM12 3l9 9-4 3-8-8z', harpoon:'M2 20 15 7l2 2L4 22zM14 3l8-1-1 8-3-3-1-1z', staff:'M4 22 13 9l2 1L6 23zM17 1l5 5-5 6-5-6z',
  head:'M4 14a8 8 0 0 1 16 0v3H4zM2 18h20v3H2z', body:'M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3-4 3z', boots:'M7 3h6v10l7 3v5H7z',
  ring:'M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 1l3 3-3 3-3-3z', charm:'M6 2h2l4 7 4-7h2l-5 9a5 5 0 1 1-2 0z',
  cleave:'M3 13C5 5 13 2 21 5c-7 0-12 3-13 9l3 1-6 6-3-8z', leap:'M4 20c0-9 5-14 12-14V2l6 6-6 6v-4c-5 0-9 3-12 10z', ironhide:'M12 2 3 6v6c0 5 4 9 9 11 5-2 9-6 9-11V6z', quake:'M12 2l3 7h7l-6 5 3 8-7-5-7 5 3-8-6-5h7z',
  fan:'M12 22 3 7l3-2 5 11V2h2v14l5-11 3 2z', tumble:'M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-5-6-5z', net:'M3 3h18v18H3zm3 3v3h3V6zm5 0v3h3V6zm5 0v3h2V6zM6 11v3h3v-3zm5 0v3h3v-3zm5 0v3h2v-3zM6 16v2h3v-2zm5 0v2h3v-2z', barbs:'M5 2h2v9h3l-4 6-4-6h3zM12 7h2v9h3l-4 6-4-6h3zM18 1h2v8h3l-4 6-4-6h3z',
  flare:'M13 1c1 5 6 7 6 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3 0-6 2-9z', blink:'M12 1l2 8 8 3-8 3-2 8-2-8-8-3 8-3z', wisp:'M12 3a7 7 0 0 1 7 7v11l-3-3-2 3-2-3-2 3-2-3-3 3V10a7 7 0 0 1 7-7zM9 9v3h2V9zm4 0v3h2V9z', sunfall:'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4z',
  life:'M9 2h6v5c3 1 5 4 5 7a8 8 0 0 1-16 0c0-3 2-6 5-7z', bag:'M8 7V5a4 4 0 0 1 8 0v2h4l1 15H3L4 7zm2 0h4V5a2 2 0 0 0-4 0z', map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z', home:'M12 2 1 11h3v11h6v-7h4v7h6V11h3z', menu:'M3 5h18v3H3zM3 11h18v3H3zM3 17h18v3H3z', hand:'M8 11V4a2 2 0 0 1 4 0v5l7 2v6l-3 5H9l-6-8 2-2z'
};
const icon = (k,c='currentColor')=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${c}" fill-rule="evenodd" d="${ICON[k]}"/></svg>`;
