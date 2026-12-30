/* Tall Kampong: what can be built, who can move in, and what they say. */
const W = 20, MAXF = 30, HOUR = 8;            // columns, floors, real seconds in a game hour at normal speed
/* eff = what an hour there does for a person; vis = visitors from the street per open hour */
const DEFS = {
  walk:   { name:'Walkway', g:'move', w:1, cost:150, lv:1, text:'Joins rooms on a floor and holds up what is above.' },
  stairs: { name:'Stairs', g:'move', w:1, cost:600, lv:1, up:5, text:'Links a floor to the one above. Fine for two or three floors.' },
  lift:   { name:'Lift', g:'move', w:1, cost:900, lv:1, up:25, text:'Tap the floor it should reach. Tap above a shaft to extend it.' },
  studio: { name:'Studio flat', g:'home', w:2, cost:3000, lv:1, beds:2, rent:520, up:30, text:'One or two people.' },
  family: { name:'Family flat', g:'home', w:3, cost:5600, lv:2, beds:4, rent:1120, up:60, text:'Two parents and one or two children.' },
  loft:   { name:'Sky loft', g:'home', w:4, cost:14000, lv:5, beds:3, rent:1900, up:260, minF:8, text:'Floor 8 and higher. Fussy tenants, high rent.' },
  kopi:   { name:'Kopitiam', g:'food', w:4, cost:6000, lv:1, cap:12, price:13, stay:.8, open:[6.5,22], noise:2, vis:2.2, eff:{food:85,social:24}, up:110, text:'Everyone eats here. Loud, so keep it away from beds.' },
  shop:   { name:'Provision shop', g:'food', w:2, cost:3200, lv:1, cap:5, price:16, stay:.35, open:[8,22], vis:1.6, eff:{food:75,social:10}, up:50, text:'Quick snacks and groceries. Quiet.' },
  office: { name:'Office', g:'work', w:3, cost:7000, lv:2, jobs:6, rent:1050, up:70, text:'Six jobs. Fills your lifts at nine and at six.' },
  tailor: { name:'Tailor workshop', g:'work', w:2, cost:4200, lv:3, jobs:3, rent:620, noise:1, up:40, text:'Three jobs, some of them for your own residents.' },
  garden: { name:'Sky garden', g:'fun', w:3, cost:2600, lv:2, cap:9, stay:1.3, open:[6,21], eff:{fun:26,social:20,rest:4,calm:18}, up:45, text:'Free for all. Calms people down and makes friends.' },
  games:  { name:'Games room', g:'fun', w:3, cost:4800, lv:3, cap:8, price:9, stay:1.4, open:[11,23], noise:2, vis:1, eff:{fun:46,social:20}, up:70, text:'Carrom, darts and a lot of shouting.' },
  salon:  { name:'Hair salon', g:'fun', w:2, cost:3900, lv:3, cap:4, price:30, stay:.8, open:[10,20], vis:1.3, eff:{fun:26,social:18}, up:55, text:'A haircut and all the news of the block.' },
  library:{ name:'Library', g:'fun', w:3, cost:5200, lv:4, cap:8, stay:1.6, open:[9,21], eff:{fun:32,rest:8,calm:12}, up:80, text:'Free and silent. Good next to flats.' },
  gym:    { name:'Gym', g:'fun', w:3, cost:6400, lv:4, cap:8, price:14, stay:1.1, open:[6,23], noise:1, vis:1.3, eff:{fun:40,calm:14}, up:90, text:'Pays for itself if the lifts keep up.' },
  child:  { name:'Childcare', g:'care', w:3, cost:5000, lv:4, cap:10, open:[8,18], noise:1, up:120, text:'Parents are much happier with one in the block.' },
  care:   { name:'Caretaker', g:'care', w:1, cost:2400, lv:2, up:150, reach:5, text:'Cleans and mends five floors up and down.' },
  clinic: { name:'Clinic', g:'care', w:2, cost:5400, lv:3, cap:5, price:28, stay:.5, open:[8,20], vis:1, eff:{calm:80,rest:14}, up:90, text:'Stressed residents come here to be put right.' }
};
const GROUPS = { home:'Homes', food:'Food', work:'Work', fun:'Fun', care:'Care', move:'Lifts and stairs' };
const LEVELS = [
  { name:'A few floors', pop:0 }, { name:'Good neighbours', pop:12 }, { name:'A proper block', pop:30 },
  { name:'Talk of the estate', pop:60 }, { name:'Landmark', pop:100 }, { name:'Tall Kampong', pop:150 }
];
const NEEDS = { food:'Food', rest:'Rest', fun:'Fun', social:'Company' };
const TRAITS = {
  foodie:{ name:'Foodie', food:1.5 }, bookish:{ name:'Bookish', like:'library' }, sporty:{ name:'Sporty', like:'gym' }, green:{ name:'Green fingers', like:'garden' },
  chatty:{ name:'Chatty', social:1.4 }, shy:{ name:'Shy', social:.55 }, light:{ name:'Light sleeper', noise:1.8 }, calm:{ name:'Easy-going', stress:.55 }, rush:{ name:'Impatient', stress:1.6 }, gamer:{ name:'Competitive', like:'games' }
};
const FAMILY = ['Tan','Lim','Rahman','Pillai','Ong','Fernandez','Ismail','Goh','Nair','Koh','Pereira','Yusof','Chua','Menon','Teo','Salleh','Lau','Kaur','Seah','Hashim'];
const GIVEN = ['Wei Ling','Aisyah','Arjun','Mei','Farid','Priya','Jun Hao','Siti','Marcus','Kavitha','Boon','Nadia','Ravi','Hui Min','Daniel','Zainab','Ethan','Lakshmi','Kai','Rosnah','Grace','Hafiz','Xin Yi','Dev','Clara','Imran','Shanti','Jia Le','Amir','Yvonne'];
const PAINTS = [0xf2b9a0,0xf6dc96,0xb9dcc0,0xa9cfe2,0xe9b6c4,0xe9e3d6];
const EVENTS = [
  { k:'durian', title:'Durian lorry', text:'A lorry full of durians wants to park at the void deck tonight. The seller offers $900. Not everyone loves the smell.', a:['Let him park',g=>{ earn(900,'Durian lorry'); all(p=>{ p.need.food=Math.min(100,p.need.food+25); p.stress+=has(p,'light')?14:4; }); }], b:['Not tonight',()=>{}] },
  { k:'party', title:'Block party', text:'Residents want a long table, fairy lights and a karaoke machine. It would cost $700.', a:['Pay for it',g=>{ earn(-700,'Block party'); all(p=>{ p.need.social=100; p.need.fun=Math.min(100,p.need.fun+45); p.stress*=.5; }); const r=residents(); for(let i=0;i<r.length;i++) bond(r[i],r[Math.random()*r.length|0],18); }], b:['Maybe next month',()=>all(p=>p.stress+=5)] },
  { k:'leak', title:'Monsoon leak', text:'Rain is coming through the top floor. The roofer wants $650.', a:['Call the roofer',()=>earn(-650,'Roof repair')], b:['Put out buckets',()=>{ const t=topFloor(); for(const r of rooms()) if(r.f>=t-1) r.cond=Math.max(5,r.cond-35); }] },
  { k:'cat', title:'A cat has moved in', text:'A ginger cat has been sleeping by the letterboxes for a week. The caretaker asks what to do.', once:true, a:['She lives here now',()=>{ G.cat=true; }], b:['Find her a home',()=>earn(100,'A grateful shelter')] },
  { k:'film', title:'Film crew', text:'A drama series wants your corridors for a day and will pay $1,600. Expect cables, lights and shouting.', a:['Roll cameras',()=>{ earn(1600,'Film crew'); all(p=>{ p.stress+=12; p.need.fun=Math.min(100,p.need.fun+20); }); }], b:['No, thank you',()=>{}] },
  { k:'grant', title:'Greening grant', text:'The town council pays $1,200 to any block with a sky garden.', a:['Apply',()=>{ rooms().some(r=>r.k==='garden')?earn(1200,'Greening grant'):note('No garden, no grant. Build one before they ask again.'); }], b:['Skip the forms',()=>{}] }
];
if(typeof module!=='undefined') Object.assign(globalThis,{W,MAXF,HOUR,DEFS,GROUPS,LEVELS,NEEDS,TRAITS,FAMILY,GIVEN,PAINTS,EVENTS});
