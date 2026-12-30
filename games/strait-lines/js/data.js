/* Strait Lines: vehicles, cargo and prices. One tile is one unit; a game day is 1.4 seconds at normal speed. */
const N=44, DAY=1.4, CATCH=3;
const DEFS={
  road:   {name:'Road',g:'way',cost:60,lv:1,net:'road',text:'Drag from one place to another. Bridges are built where it meets water, and cost a lot more.'},
  bus:    {name:'Bus stop',g:'stop',cost:300,lv:1,net:'road',text:'Tap a road tile near houses or industry. Reaches three tiles around.'},
  sea:    {name:'Jetty',g:'stop',cost:900,lv:1,net:'sea',text:'Tap a shore tile. Ferries need no road or rail.'},
  rail:   {name:'Railway',g:'way',cost:110,lv:2,net:'rail',text:'Drag to lay track. Trains carry far more than buses.'},
  station:{name:'Station',g:'stop',cost:1600,lv:2,net:'rail',text:'Tap a railway tile. Reaches three tiles around.'},
  axe:    {name:'Remove',g:'way',cost:0,lv:1,text:'Tap a road, railway, stop or jetty to take it away.'}
};
const GROUPS={way:'Roads and rails',stop:'Stops'};
const FLEET={
  bus:{name:'Island bus',net:'road',pax:1,cap:30,sp:2.1,cost:2200,run:95,lv:1}, lorry:{name:'Lorry',net:'road',cap:24,sp:1.9,cost:2400,run:95,lv:1},
  ferry:{name:'Ferry',net:'sea',pax:1,cap:70,sp:1.7,cost:5200,run:190,lv:1}, barge:{name:'Barge',net:'sea',cap:80,sp:1.3,cost:5600,run:180,lv:1},
  train:{name:'Diesel train',net:'rail',pax:1,cap:120,sp:3.3,cost:9800,run:330,lv:2,cars:3}, goods:{name:'Goods train',net:'rail',cap:130,sp:2.8,cost:9800,run:330,lv:2,cars:4},
  coach:{name:'Express coach',net:'road',pax:1,cap:44,sp:3.1,cost:4600,run:150,lv:3}, hydro:{name:'Fast ferry',net:'sea',pax:1,cap:90,sp:3.2,cost:12500,run:380,lv:4}, metro:{name:'Electric express',net:'rail',pax:1,cap:180,sp:5,cost:21000,run:620,lv:5,cars:4}
};
const CARGO={pax:{name:'Passengers',rate:.72,col:0xf4efe4},tin:{name:'Tin ore',rate:2.9,col:0x8a97a0},rubber:{name:'Rubber',rate:3,col:0x4a4440},fish:{name:'Fish',rate:3.2,col:0x7fc4dc},durian:{name:'Durian',rate:3.4,col:0x9ab04a}};
const PLACES={mine:{name:'tin mine',gives:'tin',make:110},smelter:{name:'smelter',takes:'tin'},estate:{name:'rubber estate',gives:'rubber',make:100},works:{name:'tyre works',takes:'rubber'},fishery:{name:'fishery',gives:'fish',make:92,shore:true},cannery:{name:'cannery',takes:'fish'},orchard:{name:'durian orchard',gives:'durian',make:84}};
const LEVELS=[{name:'One old bus',moved:0},{name:'Local service',moved:1000},{name:'Strait operator',moved:8000},{name:'Island network',moved:30000},{name:'Pride of the islands',moved:80000}];
const TOWNS=['Tanjong Perak','Kuala Senja','Batu Lama','Pulai Bay','Sungai Kelip','Bukit Angin','Teluk Mutiara','Kampong Layar','Port Merah','Pasir Emas'];
const COLORS=[0xe4572e,0x2f7fd0,0xf0b429,0x3f9a5a,0x9a4fb0,0x1fa3a3,0xe0709a,0x7a5a3a];
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
if(typeof module!=='undefined') Object.assign(globalThis,{N,DAY,CATCH,DEFS,GROUPS,FLEET,CARGO,PLACES,LEVELS,TOWNS,COLORS,MONTHS});
