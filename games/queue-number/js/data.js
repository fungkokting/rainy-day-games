/* Queue Number: rooms, people and the things people catch. Sizes are in tiles; the door is in the middle of the front. */
const GW=26, GD=20, HOUR=7;
const DEFS={
  desk:  { name:'Registration', g:'core', w:3, d:2, cost:1200, lv:1, role:'clerk', time:1.5, text:'Everyone takes a number here first.' },
  gp:    { name:'Consult room', g:'core', w:3, d:3, cost:3000, lv:1, role:'doctor', time:3.4, text:'A doctor works out what is wrong and where to go next.' },
  pharm: { name:'Pharmacy', g:'cure', w:3, d:2, cost:2600, lv:1, role:'nurse', time:2.2, text:'Lozenges, creams and stern advice.' },
  dry:   { name:'Drying room', g:'cure', w:3, d:3, cost:3400, lv:1, role:'nurse', time:4, text:'Warm air for soggy people.' },
  bench: { name:'Bench', g:'calm', w:3, d:1, cost:120, lv:1, seats:3, item:true, text:'Seats three. Sitting people wait far longer.' },
  plant: { name:'Potted palm', g:'calm', w:1, d:1, cost:80, lv:1, item:true, joy:3, text:'Makes waiting nearby a little nicer.' },
  fan:   { name:'Standing fan', g:'calm', w:1, d:1, cost:220, lv:1, item:true, joy:5, text:'A cool breeze. Queues around it stay calmer.' },
  vend:  { name:'Drinks machine', g:'calm', w:1, d:1, cost:600, lv:1, item:true, joy:2, sells:true, text:'Cheers people up and earns a little.' },
  rest:  { name:'Staff room', g:'core', w:3, d:3, cost:1800, lv:1, text:'Tired staff come here for a nap and a biscuit.' },
  wc:    { name:'Toilet', g:'calm', w:2, d:2, cost:900, lv:2, text:'After a drinks machine, very welcome.' },
  lab:   { name:'Laboratory', g:'core', w:3, d:2, cost:4200, lv:2, role:'nurse', time:3, text:'Tests for the puzzling cases.' },
  neck:  { name:'Neck press', g:'cure', w:3, d:3, cost:5200, lv:2, role:'nurse', time:4, text:'Slowly unbends anyone who has been looking down.' },
  tub:   { name:'Chill tub', g:'cure', w:3, d:3, cost:5600, lv:2, role:'nurse', time:4.4, text:'Ice, cucumbers and a rubber duck.' },
  tune:  { name:'Tuning booth', g:'cure', w:3, d:3, cost:6400, lv:3, role:'doctor', time:4.6, text:'Gets a voice back in key, one note at a time.' },
  scan:  { name:'Scanner', g:'core', w:3, d:3, cost:8800, lv:3, role:'nurse', time:3.6, text:'Looks right through people. Politely.' },
  quiet: { name:'Quiet room', g:'cure', w:3, d:3, cost:6000, lv:4, role:'nurse', time:5, text:'Beanbags, rain sounds and no exams.' },
  ward:  { name:'Ward', g:'cure', w:4, d:3, cost:9800, lv:4, role:'doctor', time:3.4, beds:3, text:'Three beds for people who need more than a minute.' }
};
const GROUPS={core:'Rooms',cure:'Cures',calm:'Comfort'};
const ROLES={doctor:{name:'Doctor',wage:320,coat:0xf8f8f4},nurse:{name:'Nurse',wage:210,coat:0x5bb8c4},clerk:{name:'Clerk',wage:130,coat:0xf0b440},porter:{name:'Porter',wage:110,coat:0x6aa86a}};
/* test = a stop before the cure; tint = how they look; h = how fast they get worse */
const ILLS={
  karaoke:{name:'Karaoke throat',lv:1,cure:'pharm',pay:130,h:.7,note:'Sang until four. Can only honk.',tint:0xe4604e,word:'Honk'},
  toes:{name:'Monsoon toes',lv:1,cure:'dry',pay:190,h:.8,note:'Wet socks for a week. Has begun to sprout.',tint:0x6aa86a,word:'Squelch'},
  jitters:{name:'Kopi jitters',lv:1,cure:'pharm',pay:150,h:.9,note:'Eleven cups before noon.',tint:0x8a5638,word:'Bzzz'},
  neck:{name:'Phone neck',lv:2,cure:'neck',pay:290,h:.7,note:'Has not seen the sky since March.',tint:0x5a78c8,word:'Ow'},
  chilli:{name:'Chilli overload',lv:2,cure:'tub',pay:330,h:1.3,note:'Said it was not that spicy.',tint:0xff5a30,word:'Hot!'},
  aircon:{name:'Aircon chill',lv:2,test:'lab',cure:'dry',pay:360,h:.9,note:'Sits right under the vent. Slightly blue.',tint:0x7fc4ec,word:'Brrr'},
  flat:{name:'Flat notes',lv:3,test:'lab',cure:'tune',pay:480,h:.6,note:'Every word comes out in B minor.',tint:0x9a5fa8,word:'Laaa'},
  durian:{name:'Durian dreams',lv:3,test:'scan',cure:'pharm',pay:460,h:1,note:'Ate one alone, at midnight. Regrets nothing.',tint:0xd8c04a,word:'Phew'},
  exam:{name:'Exam hiccups',lv:4,test:'scan',cure:'quiet',pay:620,h:.8,note:'One hiccup for every past-year paper.',tint:0xf0b440,word:'Hic'},
  queue:{name:'Queue fever',lv:4,test:'lab',cure:'ward',pay:760,h:1.4,note:'Joined a line without knowing what it was for. Three times.',tint:0xe88fa8,word:'Next?'}
};
const LEVELS=[{name:'Corner clinic',cured:0},{name:'Busy clinic',cured:25},{name:'Polyclinic',cured:110},{name:'Teaching clinic',cured:300},{name:'City favourite',cured:650}];
const NAMES1=['Dr Soh','Dr Banerjee','Dr Wee','Dr Halim','Dr D’Cruz','Dr Ang','Dr Suresh','Dr Yeo','Dr Maria','Dr Loh'], NAMES2=['Lina','Hakim','Bee Hoon','Raju','Tess','Zul','Swee Lan','Devi','Mark','Ros','Jing','Omar','Kala','Peng','Nora','Vik'];
const QUIRK={quick:{name:'Quick hands',t:.78},kind:{name:'Kind voice',joy:9},tough:{name:'Never tired',e:.5},sleepy:{name:'Sleepy',e:1.6},neat:{name:'Neat',neat:1},slow:{name:'Takes their time',t:1.25,s:.6}};
const EVENTS=[
  {k:'wave',title:'It is going round',text:g=>`Half the estate has come down with ${ILLS[g.wave].name.toLowerCase()}. Expect a crowd for the next day.`,a:['We are ready',g=>{ g.waveT=24; }]},
  {k:'inspect',title:'Health inspector',text:g=>`An inspector walked through this morning and counted ${g.litter.length} bits of litter.`,a:['Read the report',g=>{ if(g.litter.length<6){ earn(1500,'Inspection award'); g.rep=Math.min(100,g.rep+6); note('Spotless. The inspector left a $1,500 award.'); } else { earn(-700,'Inspection fine'); g.rep=Math.max(0,g.rep-5); note('Too much litter: a $700 fine. Hire a porter.'); } }]},
  {k:'gift',title:'A grateful grandmother',text:()=>'She has brought curry puffs for the whole team.',a:['Share them out',g=>g.staff.forEach(s=>s.e=100)]},
  {k:'tv',title:'Local news',text:()=>'A camera crew wants to film the waiting area for an hour.',a:['Let them in',g=>{ const m=g.pats.length?g.pats.reduce((a,p)=>a+p.joy,0)/g.pats.length:60; if(m>48){ g.rep=Math.min(100,g.rep+8); note('A lovely piece. More people want to come here.'); } else { g.rep=Math.max(0,g.rep-7); note('They filmed the queue. It did not look good.'); } }],b:['Not today',()=>{}]}
];
if(typeof module!=='undefined') Object.assign(globalThis,{GW,GD,HOUR,DEFS,GROUPS,ROLES,ILLS,LEVELS,NAMES1,NAMES2,QUIRK,EVENTS});
