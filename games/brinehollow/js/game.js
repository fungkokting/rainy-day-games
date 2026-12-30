/* Brinehollow: the hero, the fighting and the loop. S is the saved hero; P is the hero on the field. */
let S = { tier:0, quest:0, qstate:0 }, P = null, D = {}, held = null, paused = true, clock = 0, shake = 0, hover = null, townBag = [];
const $=q=>document.querySelector(q), KEY='brinehollow.save.v1', calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(38,1,.5,140);
const R=new THREE.WebGLRenderer({canvas:$('#view'),antialias:true,powerPreference:'high-performance'});
R.outputEncoding=THREE.sRGBEncoding; R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1.25; R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
let dpr=Math.min(devicePixelRatio||1,1.75); const over=$('#over'), o2=over.getContext('2d');
let VW=1,VH=1; function resize(){ VW=innerWidth; VH=innerHeight; R.setPixelRatio(dpr); R.setSize(VW,VH,false); const q=Math.min(devicePixelRatio||1,2); over.width=VW*q; over.height=VH*q; o2.setTransform(q,0,0,q,0,0); cam.aspect=VW/VH; cam.updateProjectionMatrix(); } addEventListener('resize',resize); resize();
const hemi=new THREE.HemisphereLight(0xffffff,0x222222,.4), lamp=new THREE.SpotLight(0xffd9ae,2.1,34,.72,.75,1.1), near=new THREE.PointLight(0xffb878,1.1,11,1.6), moon=new THREE.DirectionalLight(0xa9cbd0,.5);
lamp.castShadow=true; lamp.shadow.mapSize.set(1024,1024); lamp.shadow.camera.near=2; lamp.shadow.camera.far=30; lamp.shadow.bias=-.002; lamp.shadow.radius=3; moon.position.set(-6,12,3);
scene.add(hemi,lamp,lamp.target,near,moon,cam); const pool=[...Array(5)].map(()=>{ const l=new THREE.PointLight(0xffffff,0,10,1.7); scene.add(l); return l; });
scene.fog=new THREE.Fog(0,15,34); let zoom=1;

/* ---------- particles ---------- */
const NP=700, pt={i:0,p:new Float32Array(NP*3),c:new Float32Array(NP*3),s:new Float32Array(NP),v:new Float32Array(NP*3),l:new Float32Array(NP),m:new Float32Array(NP),z:new Float32Array(NP),g:new Float32Array(NP)};
const ptG=new THREE.BufferGeometry(); ptG.setAttribute('position',new THREE.BufferAttribute(pt.p,3)); ptG.setAttribute('color',new THREE.BufferAttribute(pt.c,3)); ptG.setAttribute('size',new THREE.BufferAttribute(pt.s,1));
const ptM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:800}},vertexShader:'attribute float size;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=size*h/-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,1.)*pow(max(0.,1.-d),1.4);}'});
const ptO=new THREE.Points(ptG,ptM); ptO.frustumCulled=false; scene.add(ptO); const tc=new THREE.Color();
function spark(x,y,z,c,n=8,sp=3,sz=.35,life=.5,grav=6){ tc.set(c); if(calm) n=Math.ceil(n/3); while(n--){ const i=pt.i=(pt.i+1)%NP,a=rnd(6.283),u=rnd(sp*.3,sp); pt.p[i*3]=x;pt.p[i*3+1]=y;pt.p[i*3+2]=z; pt.v[i*3]=Math.cos(a)*u;pt.v[i*3+1]=rnd(-.2,1)*sp*.8;pt.v[i*3+2]=Math.sin(a)*u; pt.c[i*3]=tc.r;pt.c[i*3+1]=tc.g;pt.c[i*3+2]=tc.b; pt.l[i]=pt.m[i]=life*rnd(.6,1.2); pt.z[i]=sz*rnd(.6,1.3); pt.g[i]=grav; } }
function stepSparks(dt){ for(let i=0;i<NP;i++){ if(pt.l[i]<=0){ pt.s[i]=0; continue; } pt.l[i]-=dt; const j=i*3; pt.v[j+1]-=pt.g[i]*dt; pt.p[j]+=pt.v[j]*dt; pt.p[j+1]=Math.max(.05,pt.p[j+1]+pt.v[j+1]*dt); pt.p[j+2]+=pt.v[j+2]*dt; pt.s[i]=pt.z[i]*Math.max(0,pt.l[i]/pt.m[i]); } ptG.attributes.position.needsUpdate=ptG.attributes.size.needsUpdate=ptG.attributes.color.needsUpdate=true; }
const texts=[]; function say(x,y,z,t,c='#fff',big){ texts.push({x:x+rnd(-.3,.3),y,z,t,c,big,l:.9}); if(texts.length>40) texts.shift(); }

/* ---------- ground marks and timed effects ---------- */
const fx=[]; const disc=()=>cached(GEO,'disc',()=>{ const g=new THREE.CircleGeometry(1,40); g.rotateX(-Math.PI/2); return g; }), rim=()=>cached(GEO,'rim',()=>{ const g=new THREE.RingGeometry(.9,1,48); g.rotateX(-Math.PI/2); return g; });
function mark(x,z,r,c,life,fill=true){ const g=new THREE.Group(),mk=o=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}); const a=new THREE.Mesh(rim(),mk(.85)),b=new THREE.Mesh(disc(),mk(.24)); a.scale.setScalar(r); g.add(a); if(fill) g.add(b); g.position.set(x,.07,z); scene.add(g); return {g,a,b,r,life}; }
function killMark(m){ scene.remove(m.g); m.a.material.dispose(); m.b.material.dispose(); }
function warn(x,z,r,delay,c,fn){ const m=mark(x,z,r,c,delay); fx.push({t:0,step(dt){ this.t+=dt; m.b.scale.setScalar(Math.max(.01,r*Math.min(1,this.t/delay))); if(this.t>=delay){ killMark(m); fn(); return true; } },end(){ killMark(m); }}); }
function ripple(x,z,r,c,life=.35){ const m=mark(x,z,r,c,life); fx.push({t:0,step(dt){ this.t+=dt; const k=this.t/life; m.a.scale.setScalar(Math.max(.01,r*(.3+.7*k))); m.b.scale.setScalar(Math.max(.01,r*(.3+.7*k))); m.a.material.opacity=.9*(1-k); m.b.material.opacity=.4*(1-k); if(k>=1){ killMark(m); return true; } },end(){ killMark(m); }}); }
function later(t,fn){ fx.push({t,step(dt){ this.t-=dt; if(this.t<=0){ fn(); return true; } }}); }

/* ---------- hero numbers ---------- */
const need=l=>Math.floor(70*Math.pow(l,1.55));
const invMax=30;
function newSave(cls){ const w=makeItem({slot:'weapon',ilvl:1,rar:0,cls}); return {cls,lvl:1,xp:0,gold:60,stats:{...CLASSES[cls].stats},pts:0,sp:0,ranks:{[CLASSES[cls].skills[0]]:1},inv:[],equip:{weapon:w},pots:{life:4,focus:2},deep:1,tier:0,quest:0,qstate:0,lamps:0,kills:0,deaths:0,time:0}; }
function derive(){
  const c=CLASSES[S.cls],m={}; for(const it of Object.values(S.equip)) if(it){ for(const k in it.mods) m[k]=(m[k]||0)+it.mods[k]; if(it.flag) m[it.flag]=1; }
  const st={}; for(const k in STATS) st[k]=S.stats[k]+(m[k]||0); const w=S.equip.weapon, base=w?dmgOf(w):[2,4];
  const mult=(1+st[c.main]*.014)*(1+(m.dmg||0)/100); let arm=st.might*.3; for(const it of Object.values(S.equip)) if(it&&it.arm) arm+=armOf(it); arm+=m.arm||0;
  D={...m,st,min:base[0]*mult,max:base[1]*mult,arm,life:Math.round(c.life+st.vigor*4+S.lvl*9+(m.life||0)),focus:Math.round(c.focus+st.wit*2+S.lvl*3+(m.focus||0)),critc:Math.min(60,5+st.grace*.18+(m.crit||0)),as:1+(m.as||0)/100,sp:5.7*(1+Math.min(45,m.ms||0)/100),freg:2.6+st.wit*.07,lreg:.4+(m.regen||0),cd:1-Math.min(45,m.cdr||0)/100,luck:1+(m.luck||0)/100,lamp:1+(m.lamp||0)/100};
  if(P){ P.hp=Math.min(P.hp,D.life); P.fo=Math.min(P.fo,D.focus); } return D;
}
const dmgOf=it=>it.dmg.map(v=>v*(1+(it.up||0)*.12)), armOf=it=>it.arm*(1+(it.up||0)*.12);
const soak=eff=>D.arm/(D.arm+38+eff*14);

/* ---------- items ---------- */
let uid=Date.now()%1e9;
function makeItem({slot,ilvl=1,rar,cls=S.cls}={}){
  slot=slot||pick(['weapon','weapon','head','body','boots','ring','charm']); ilvl=Math.max(1,ilvl);
  if(rar===undefined){ const q=Math.random()/(D.luck||1); rar=q<.018?3:q<.11?2:q<.42?1:0; } if(JEWEL.includes(slot)&&rar===0) rar=1;
  const kind=slot==='weapon'?CLASSES[cls].weapon:slot, bi=clamp(Math.floor((ilvl-1)/4+Math.random()*.9),0,4), it={id:++uid,slot,kind,rar,ilvl,mods:{},up:0,name:BASES[kind][bi],look:Math.min(3,rar)};
  if(slot==='weapon'){ const a=(5.4+ilvl*2.7)*({maul:1.22,harpoon:.84,staff:.95}[kind])*rnd(.92,1.1)*(1+rar*.06); it.dmg=[+(a*.72).toFixed(1),+(a*1.28).toFixed(1)]; }
  if(['head','body','boots'].includes(slot)) it.arm=Math.round((3+ilvl*1.9)*({head:.9,body:1.7,boots:.7}[slot])*rnd(.9,1.12));
  let ks=Object.keys(MODS).filter(k=>MODS[k].in.includes(slot)||MODS[k].in.includes(kind)), main=CLASSES[cls].main; ks=ks.filter(k=>!(k in STATS)||k===main||k==='vigor'||Math.random()<.35);
  for(let n=RARITY[rar].mods+(rar===2&&Math.random()<.4?1:0);n>0&&ks.length;n--){ const k=ks.splice(Math.random()*ks.length|0,1)[0],[lo,hi]=MODS[k].r(ilvl); it.mods[k]=Math.max(1,Math.round(rnd(lo,hi)*(rar===3?1.25:1))); }
  const mk=Object.keys(it.mods), pre=mk.find(k=>MODS[k].pre), suf=mk.find(k=>MODS[k].suf); if(rar===1||rar===2) it.name=(pre?MODS[pre].pre+' ':'')+it.name+(suf?' '+MODS[suf].suf:'');
  if(rar===3){ const r=pick(RELICS.filter(r=>r.slot===slot)); it.name=r.name; it.flag=r.flag; it.text=r.text; } 
  it.val=Math.round((6+ilvl*5)*[1,2.4,5,11][rar]); return it;
}
function drop(o,x,z){ // o: {gold} | {pot} | {item}
  const g=new THREE.Group(); g.position.set(x,0,z); const a=rnd(6.28), d=rnd(.5,1.4); let to={x:x+Math.cos(a)*d,z:z+Math.sin(a)*d}; if(!canStand(to.x,to.z)) to=nearestStand(x,z)||{x,z};
  if(o.gold) for(let i=0;i<Math.min(6,2+o.gold/15);i++) part(g,G.cyl(),mat(C.brass,{shine:90}),[rnd(-.2,.2),.04+i*.04,rnd(-.2,.2)],[.24,.06,.24],[rnd(-.3,.3),0,rnd(-.3,.3)]);
  else if(o.pot){ const c=o.pot==='life'?0xff8066:0x62d8c8; part(g,G.ball(),mat(c,{glow:.4}),[0,.2,0],[.34,.36,.34]); part(g,G.cyl(),mat(C.salt),[0,.42,0],[.12,.16,.12]); }
  else { const c=RARITY[o.item.rar].hex; part(g,G.gem(),mat(c,{glow:.35}),[0,.22,0],[.3,.4,.3],[.5,1,0]); glow(g,c,1.5,0,.25,0,.5); if(o.item.rar>=2){ const b=part(g,G.cyl(),cached(MATS,'beam'+c,()=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.26,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})),[0,2.6,0],[.24,5.2,.24]); b.castShadow=false; } }
  L.group.add(g); const it={...o,x:to.x,z:to.z,x0:x,z0:z,g,t:0}; L.drops.push(it);
  if(o.item){ const e=it.el=document.createElement('button'); e.textContent=o.item.name; e.style.color=RARITY[o.item.rar].css; e.onpointerdown=ev=>{ ev.stopPropagation(); ev.preventDefault(); goUse(it); }; $('#labels').append(e); if(o.item.rar===3) Snd.play('relic'); }
}
function loot(m){ const eff=m.eff, n=m.boss?1:m.elite?1:0; if(Math.random()<.55||n) drop({gold:Math.round(rnd(4,9)*(1+eff*.36)*(m.boss?8:m.elite?3:1)*Math.sqrt(D.luck))},m.x,m.z);
  if(Math.random()<.09) drop({pot:Math.random()<.68?'life':'focus'},m.x,m.z); let q=m.boss?4:m.elite?2:Math.random()<.17?1:0; while(q--) drop({item:makeItem({ilvl:eff+(m.boss?1:0),rar:m.boss&&q===0?(Math.random()<.4?3:2):undefined})},m.x,m.z); }
function take(d){ if(d.gone) return; if(d.gold){ S.gold+=d.gold; log(`${d.gold} gold`,'#dcae62'); Snd.play('coin'); } else if(d.pot){ if(S.pots[d.pot]>=12) return; S.pots[d.pot]++; Snd.play('item'); hud(); } else { if(S.inv.length>=invMax){ log('Your pack is full'); Snd.play('no'); return; } S.inv.push(d.item); d.el.remove(); log(d.item.name,RARITY[d.item.rar].css); Snd.play('item'); if(!S.equip[d.item.slot]) $('#b-bag').classList.add('dot'); else $('#b-bag').classList.add('dot'); }
  d.gone=true; L.group.remove(d.g); L.drops.splice(L.drops.indexOf(d),1); }

/* ---------- moving between floors ---------- */
function spawnHero(x,z){ if(P) scene.remove(P.mod.g); const look=S.equip.weapon?S.equip.weapon.look||0:0, old=P; const mod=heroModel(S.cls,look); P={hero:S.cls,kind:'hero',mod,x,z,y:0,rot:.8,hp:old?old.hp:1e9,fo:old?old.fo:1e9,cd:old?old.cd:{},buff:old?old.buff:{},seed:0,walk:0,anim:0,wind:old?old.wind:true,safe:1.2}; scene.add(mod.g); derive(); P.hp=Math.min(P.hp,D.life); P.fo=Math.min(P.fo,D.focus); }
function clearFx(){ for(const f of fx) f.end&&f.end(); fx.length=0; for(const s of shots) scene.remove(s.g); shots.length=0; texts.length=0; for(const w of wisps) scene.remove(w.g); wisps.length=0; hover=null; if(P){ P.act=P.dash=P.path=P.want=null; } }
function enter(f,from){
  clearFx(); if(held&&f!==0&&held.floor!==f||from==='new') { held=null; }
  if(held&&f===held.floor&&from==='flare'){ dropFloor(); L=held.L; held=null; scene.add(L.group); for(const m of L.monsters) scene.add(m.mod.g); for(const d of L.drops) if(d.el) $('#labels').append(d.el); place(L.back.x,L.back.z); }
  else { if(from!=='flareout') dropFloor(); f===0?carveTown():carve(f); buildFloor(); let s=L.start; if(from==='below'&&f>0){ s={x:mid(L.exitR.cx),z:mid(L.exitR.cz)+3}; s=nearestStand(s.x,s.z); } place(s.x,s.z); }
  if(f===0){ P.hp=D.life; P.fo=D.focus; P.cd={}; stock(); if(held){ const x=mid(13.4),z=mid(12.6),g=glow(L.group,0xff8f70,3,x,.8,z,.9); const r=part(L.group,G.ring(),mat(0xff8f70,{glow:1}),[x,.1,z],[2,2,1],[1.57,0,0]); addInter('return',x,z,`Return to floor ${held.floor}`,{r:1.7,big:true}); lightAt(x,1.5,z,0xff8f70,1); } }
  else { S.deep=Math.max(S.deep,f); if(from!=='flare') P.wind=true; }
  const Z=ZONES[L.zone]; scene.fog.color=new THREE.Color(Z.fog).convertSRGBToLinear(); scene.fog.near=Z.near; scene.fog.far=Z.far; scene.background=scene.fog.color; hemi.color=col(Z.sky); hemi.groundColor=col(Z.ground); hemi.intensity=Z.amb*1.5; moon.intensity=f===0?.5:.12; Snd.town=f===0;
  camAt.x=P.x; camAt.z=P.z; reveal(); save(); hud(); toast(f===0?'Saltgate':Z.name, f===0?'Your wounds close by the harbour fires':`Floor ${f}${S.tier?` · Tide ${S.tier+1}`:''}`);
}
function place(x,z){ spawnHero(x,z); collide(P,.42); }
function travel(f,from){ if(travel.busy) return; travel.busy=true; paused=true; $('#fade').classList.add('on'); setTimeout(()=>{ try{ enter(f,from); }finally{ travel.busy=false; paused=false; $('#fade').classList.remove('on'); } },calm?30:320); }
function recall(){ if(!P||P.dead||L.floor===0||P.act||paused) return; if(L.boss&&L.boss.awake&&!L.boss.dead){ log('The flare will not catch while something this big is watching'); Snd.play('no'); return; }
  P.path=P.want=null; ripple(P.x,P.z,2.2,0xff8f70,1.1); P.act={t:0,dur:1.1,at:1.05,calm:true,fn(){ L.back={x:P.x,z:P.z}; const keep=L; held={floor:L.floor,L:keep}; Snd.play('boom'); paused=true; $('#fade').classList.add('on'); setTimeout(()=>{ scene.remove(keep.group); for(const m of keep.monsters) scene.remove(m.mod.g); for(const d of keep.drops) d.el&&d.el.remove(); enter(0,'flareout'); paused=false; $('#fade').classList.remove('on'); },300); }}; }
function save(){ if(!S.cls) return; try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }

/* ---------- monsters ---------- */
function spawnMonster(kind,x,z,eff,elite){ const b=MONSTERS[kind],e=eff-1,mod=monsterModel(kind); const hs=1+e*.42+e*e*.05,ds=1.12+e*.33+e*e*.016; const m={...b,kind,x,z,y:0,eff,elite,mod,rot:rnd(6.28),walk:0,anim:0,seed:rnd(9),st:'idle',t:rnd(1),slow:0,stun:0};
  m.max=m.hp=Math.round(b.hp*hs*(elite?3.2:1)*(elite==='tough'?1.6:1)); m.dmg=b.dmg*ds*(elite?1.3:1); m.xp=Math.round(b.xp*(1+e*.36)*(elite?4:1)); if(elite){ mod.g.scale.multiplyScalar(1.28); m.r*=1.2; m.name=ELITE[elite].name+' '+b.name; if(elite==='swift') m.sp*=1.55; const s=glow(mod.g,ELITE[elite].col,3,0,b.h*.5,0,.5); }
  mod.g.position.set(x,0,z); mod.g.visible=false; scene.add(mod.g); L.monsters.push(m); return m; }
function hitMob(m,mult,o={}){
  if(m.dead) return; const crit=Math.random()*100<D.critc; let d=rnd(D.min,D.max)*mult*(crit?1.9:1)*(P.buff.fury>0?1.4:1)*rnd(.95,1.05); d=Math.max(1,Math.round(d)); m.hp-=d; m.awake=true; if(m.st==='idle') m.st='chase'; m.fl=.09; flash(m.mod,true); m.barT=4;
  say(m.x,m.h*(SCALE[m.kind]?.8:1)+.4,m.z,d,crit?'#ffd06b':'#fff4ea',crit); spark(m.x,m.h*.5,m.z,m.shot||m.col||0xffd9c8,crit?12:6,4,.3,.4); Snd.play(crit?'crit':'hit'); if(crit) shake=Math.max(shake,.12);
  if(D.leech&&!o.dot) P.hp=Math.min(D.life,P.hp+D.leech); if(D.chill||o.slow) m.slow=Math.max(m.slow,o.slow||1.5); if(o.burn){ m.burn=3; m.burnD=mult*.16; } if(o.stun&&!m.boss) m.stun=Math.max(m.stun,o.stun);
  if(o.push&&!m.boss&&m.sp){ const q=Math.hypot(m.x-P.x,m.z-P.z)||1; m.kx=(m.x-P.x)/q*o.push; m.kz=(m.z-P.z)/q*o.push; }
  if(!m.boss&&m.hp<=0||m.boss&&m.hp<=0) killMob(m); focusFoe=m; focusT=3;
}
function killMob(m){
  if(m.dead) return; m.dead=true; m.t=0; m.mark&&killMark(m.mark); S.kills++; gainXp(m.xp); Snd.play('die'); spark(m.x,m.h*.5,m.z,m.shot||m.col||0xffc4b2,m.boss?90:18,m.boss?9:5,m.boss?.6:.4,m.boss?1.2:.6); if(L.stains.length<60){ const s=new THREE.Mesh(disc(),cached(MATS,'stain',()=>new THREE.MeshBasicMaterial({color:0x120b0a,transparent:true,opacity:.4,depthWrite:false}))); s.position.set(m.x,.02+rnd(.015),m.z); s.scale.set(rnd(.5,.9)*(m.boss?3:1),1,rnd(.5,.9)*(m.boss?3:1)); L.group.add(s); L.stains.push(s); }
  loot(m); if(D.sip) P.fo=Math.min(D.focus,P.fo+D.focus*.06); if(D.swift) P.buff.swift=3;
  if(D.explode&&!m.boom2){ const x=m.x,z=m.z; later(.12,()=>{ ripple(x,z,2.4,0xffa35c); Snd.play('boom'); area(x,z,2.4,.8,{dot:true}); }); }
  if(m.elite==='burst') warn(m.x,m.z,3,.9,0xff7a4c,()=>{ blast(m.x,m.z,3,m.dmg*1.6,0xff9a5c); });
  if(m.boss){ shake=.7; Snd.play('toll'); for(const o of L.monsters) if(!o.dead&&o.minion){ o.hp=0; killMob(o); } const it=L.inter.find(i=>i.kind==='down'); if(it){ it.locked=false; it.hidden=false; it.mod.g.visible=true; lightAt(it.x,2,it.z,ZONES[L.zone].glow,1); spark(it.x,1,it.z,ZONES[L.zone].glow,50,6,.5,1); }
    toast(m.name+' is still',m.kind==='bell'?'No sound at all, all the way up':'The way down is open'); const q={overseer:1,mother:2,bell:3}[m.kind]; if(S.quest===q&&S.qstate===1){ S.qstate=2; goalText(); } if(m.kind==='bell') later(4,win); save(); }
}
function area(x,z,r,mult,o={}){ let n=0; for(const m of L.monsters) if(!m.dead&&Math.hypot(m.x-x,m.z-z)<r+m.r&&sight({x,z},m)){ hitMob(m,mult,o); n++; } for(const b of L.inter.slice()) if(b.kind==='barrel'&&!b.done&&Math.hypot(b.x-x,b.z-z)<r+.4) smash(b); return n; }
function smash(b){ b.done=true; b.ob.gone=true; L.inter.splice(L.inter.indexOf(b),1); L.group.remove(b.mod.g); spark(b.x,.6,b.z,0xc99468,14,5,.3,.5); Snd.play('crack'); const q=Math.random(),e=L.floor+LAST_FLOOR*S.tier; if(q<.42) drop({gold:Math.round(rnd(3,8)*(1+e*.4))},b.x,b.z); else if(q<.58) drop({pot:Math.random()<.6?'life':'focus'},b.x,b.z); else if(q<.63) drop({item:makeItem({ilvl:e})},b.x,b.z); }
function gainXp(x){ if(S.lvl>=50) return; S.xp+=x; let up=false; while(S.xp>=need(S.lvl)){ S.xp-=need(S.lvl); S.lvl++; S.pts+=5; S.sp++; up=true; } if(up){ derive(); P.hp=D.life; P.fo=D.focus; Snd.play('level'); ripple(P.x,P.z,3,0xffd27a,.8); spark(P.x,1,P.z,0xffd27a,40,5,.45,1,2); toast('Level '+S.lvl,'5 stat points and 1 skill point to spend'); $('#b-hero').classList.add('dot'); save(); } }
function hurt(d,m){ if(!P||P.dead||P.safe>0) return; d*=1-soak(m?m.eff:1); if(P.buff.hide>0) d*=1-P.buff.hideV; d=Math.max(1,Math.round(d*rnd(.88,1.12))); P.hp-=d; say(P.x,2.2,P.z,d,'#ff8f74'); Snd.play('hurt'); $('#hurt').style.opacity=Math.min(.9,.25+d/D.life*2.5); shake=Math.max(shake,Math.min(.35,d/D.life)); if(m&&m.elite==='frost') P.buff.cold=1.8;
  if(D.thorns&&m&&!m.dead&&dist(m,P)<4) hitMob(m,.6,{dot:true});
  if(P.hp<=0){ if(D.wind&&P.wind){ P.wind=false; P.hp=D.life*.4; P.safe=1.5; toast('The cage sings','Your charm spends itself for this floor'); return; } P.hp=0; P.dead=true; P.act=P.path=P.want=P.dash=null; S.deaths++; const lost=Math.round(S.gold*.1); S.gold-=lost; save(); Snd.play('toll'); setTimeout(()=>modal('Your lamp goes out',`The lift crew drags you back to Saltgate. ${lost?`You lost ${lost} gold on the way.`:'You kept your purse.'}`,[['Wake up',()=>{ P.dead=false; P.hp=1e9; P.mod.g.rotation.x=0; held=null; travel(0); }]]),1100); } }
function blast(x,z,r,d,c,m){ ripple(x,z,r,c,.4); spark(x,.4,z,c,20,6,.45,.6); Snd.play('boom'); shake=Math.max(shake,.16); if(Math.hypot(P.x-x,P.z-z)<r+.3) hurt(d,m); }

/* ---------- things in flight ---------- */
const shots=[], wisps=[];
function shoot(o){ const g=new THREE.Group(); if(o.dart){ part(g,G.cone(),mat(C.steel),[0,0,.3],[.12,.4,.12],[1.57,0,0]); part(g,G.cyl(),mat(C.wood),[0,0,-.1],[.05,.7,.05],[1.57,0,0]); glow(g,0xbfeee6,.8,0,0,.3,.5); } else { part(g,G.gem(),mat(o.c,{glow:1.4}),[0,0,0],[.26,.34,.26],[1.57,0,0]); glow(g,o.c,o.big?2.6:1.6,0,0,0,.8); } g.position.set(o.x,o.y||1.1,o.z); g.rotation.y=Math.atan2(o.dx,o.dz); scene.add(g); const s={life:1.1,r:.3,hit:new Set(),...o,g}; shots.push(s); return s; }
function stepShots(dt){ for(let i=shots.length;i--;){ const s=shots[i]; s.life-=dt; s.x+=s.dx*s.sp*dt; s.z+=s.dz*s.sp*dt; s.g.position.x=s.x; s.g.position.z=s.z; if(!s.dart&&Math.random()<.5) spark(s.x,s.g.position.y,s.z,s.c,1,.7,.35,.35,0); let end=s.life<=0;
    if(isWall(s.x+.1,s.z)&&isWall(s.x-.1,s.z)&&isWall(s.x,s.z+.1)&&isWall(s.x,s.z-.1)){ end=true; spark(s.x-s.dx*.4,1,s.z-s.dz*.4,s.c||0xffe6cc,5,3,.25,.3); }
    if(s.mine){ for(const m of L.monsters) if(!m.dead&&!s.hit.has(m)&&Math.hypot(m.x-s.x,m.z-s.z)<m.r+s.r){ s.hit.add(m); if(s.boom){ end=true; break; } hitMob(m,s.mult,s.o); if(!s.pierce){ end=true; break; } } if(!end) for(const b of L.inter) if(b.kind==='barrel'&&Math.hypot(b.x-s.x,b.z-s.z)<.7){ if(!s.boom) smash(b); end=true; break; } if(end&&s.boom) s.boom(s.x,s.z); }
    else if(!P.dead&&Math.hypot(P.x-s.x,P.z-s.z)<.42+s.r&&!(P.dash)){ end=true; hurt(s.dmg,s.from); }
    if(end){ scene.remove(s.g); shots.splice(i,1); } } }

/* ---------- hero actions ---------- */
const face=(x,z)=>{ if(Math.hypot(x-P.x,z-P.z)>.05) P.rot=Math.atan2(x-P.x,z-P.z); };
const reach=()=>CLASSES[S.cls].range;
function strike(tx,tz){ if(P.act||P.dash||P.dead) return; const c=CLASSES[S.cls]; face(tx,tz); const dur=c.atk/D.as; P.act={t:0,dur,at:dur*.5,fn(){ const go=()=>{ const dx=Math.sin(P.rot),dz=Math.cos(P.rot); if(c.melee){ Snd.play('swing'); sweep(2.3,.45,1,{}); } else if(S.cls==='harpooner'){ Snd.play('shoot'); shoot({x:P.x+dx*.6,z:P.z+dz*.6,dx,dz,sp:21,mult:1,mine:true,dart:true,life:.7}); } else { Snd.play('fire'); shoot({x:P.x+dx*.6,z:P.z+dz*.6,dx,dz,sp:16,mult:1,mine:true,c:0xffb060,life:.85}); } }; go(); if(D.multi) later(.13,go); }}; }
function sweep(r,cos,mult,o){ const dx=Math.sin(P.rot),dz=Math.cos(P.rot); slash(r); for(const m of L.monsters) if(!m.dead){ const ax=m.x-P.x,az=m.z-P.z,d=Math.hypot(ax,az)||1; if(d<r+m.r&&(d<m.r+.5||(ax*dx+az*dz)/d>cos)) hitMob(m,mult,o); } for(const b of L.inter.slice()) if(b.kind==='barrel'&&Math.hypot(b.x-P.x,b.z-P.z)<r&&((b.x-P.x)*dx+(b.z-P.z)*dz)>0) smash(b); }
function slash(r){ const g=new THREE.Mesh(cached(GEO,'arc',()=>{ const a=new THREE.RingGeometry(.55,1,24,1,-1.1,2.2); a.rotateX(-Math.PI/2); a.rotateY(Math.PI*1.5); return a; }),new THREE.MeshBasicMaterial({color:0xffe2cc,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})); g.position.set(P.x,1,P.z); g.rotation.y=P.rot; g.scale.setScalar(r); scene.add(g); fx.push({t:0,step(dt){ this.t+=dt; g.material.opacity=.6*(1-this.t/.18); if(this.t>.18){ this.end(); return true; } },end(){ scene.remove(g); g.material.dispose(); }}); }
function dash(tx,tz,max,t,h,end){ const d=Math.min(max,Math.hypot(tx-P.x,tz-P.z)),a=Math.atan2(tx-P.x,tz-P.z); let bx=P.x,bz=P.z; for(let s=.4;s<=d;s+=.4){ const x=P.x+Math.sin(a)*s,z=P.z+Math.cos(a)*s; if(isWall(x,z)) break; if(canStand(x,z)){ bx=x; bz=z; } } P.rot=a; P.path=P.want=null; P.dash={x0:P.x,z0:P.z,x1:bx,z1:bz,t:0,d:t,h,end}; P.safe=Math.max(P.safe,t); }
const CAST={
  cleave(x,z,p){ cast(.5,()=>{ Snd.play('swing'); sweep(3.3,-.25,p,{push:9}); shake=.14; }); },
  leap(x,z,p){ dash(x,z,9,.42,2.6,()=>{ area(P.x,P.z,2.9,p,{push:6,stun:.5}); ripple(P.x,P.z,2.9,0xffb59d); spark(P.x,.2,P.z,0xe8d2c6,20,6,.4,.5); Snd.play('boom'); shake=.25; }); },
  ironhide(x,z,p){ P.buff.hide=6; P.buff.hideV=Math.min(.8,p); Snd.play('item'); ripple(P.x,P.z,1.6,0xfff0e6,.6); },
  quake(x,z,p){ cast(.7,()=>{ [2.8,4.6,6.6].forEach((r,i)=>later(i*.22,()=>{ ripple(P.x,P.z,r,0xff9d7e,.4); for(let k=0;k<12;k++) spark(P.x+Math.cos(k*.52)*r,.2,P.z+Math.sin(k*.52)*r,0xffc4b2,3,4,.4,.5); area(P.x,P.z,r,p/2,{stun:1.1}); Snd.play('boom'); shake=.3; })); }); },
  fan(x,z,p){ cast(.36,()=>{ Snd.play('shoot'); for(let i=-2;i<3;i++){ const a=P.rot+i*.17; shoot({x:P.x+Math.sin(a)*.6,z:P.z+Math.cos(a)*.6,dx:Math.sin(a),dz:Math.cos(a),sp:20,mult:p,mine:true,dart:true,life:.6}); } }); },
  tumble(x,z,p){ const ox=P.x,oz=P.z; dash(x,z,6.5,.28,.5,()=>{}); warn(ox,oz,2.8,.7,0xffb060,()=>{ ripple(ox,oz,2.8,0xffb060); spark(ox,.4,oz,0xffb060,24,7,.45,.5); area(ox,oz,2.8,p,{push:7}); Snd.play('boom'); }); },
  net(x,z,p){ [x,z]=limit(x,z,10); cast(.4,()=>{ warn(x,z,3.4,.3,0x8fe9ff,()=>{ ripple(x,z,3.4,0x8fe9ff,.6); spark(x,.3,z,0xbff2ff,24,5,.4,.7); area(x,z,3.4,p,{slow:4}); Snd.play('crack'); }); }); },
  barbs(x,z,p){ [x,z]=limit(x,z,11); cast(.4,()=>{ for(let i=0;i<9;i++) later(i*.33,()=>{ ripple(x,z,3.6,0xbfeee6,.3); for(let k=0;k<7;k++) spark(x+rnd(-3,3),2.5,z+rnd(-3,3),0xdffaf4,1,.5,.5,.3,30); area(x,z,3.6,p,{}); Snd.play('shoot'); }); }); },
  flare(x,z,p){ cast(.42,()=>{ Snd.play('fire'); shoot({x:P.x+Math.sin(P.rot)*.6,z:P.z+Math.cos(P.rot)*.6,dx:Math.sin(P.rot),dz:Math.cos(P.rot),sp:14,mine:true,big:true,c:0xff8a4c,r:.45,life:clamp(Math.hypot(x-P.x,z-P.z)/14,.15,.9),boom(a,b){ ripple(a,b,2.7,0xff8a4c); spark(a,.6,b,0xffa35c,30,7,.55,.6); area(a,b,2.7,p,{burn:true}); Snd.play('boom'); shake=Math.max(shake,.12); }}); }); },
  blink(x,z,p){ const pop=()=>{ ripple(P.x,P.z,2.5,0xffd27a); spark(P.x,1,P.z,0xffe0a0,26,6,.5,.5); area(P.x,P.z,2.5,p,{push:5}); }; Snd.play('fire'); pop(); dash(x,z,8,.05,0,pop); P.safe=.35; },
  wisp(x,z,p){ [x,z]=limit(x,z,8); const s=nearestStand(x,z)||P, g=new THREE.Group(); part(g,G.gem(),mat(0xffd08a,{glow:1.4}),[0,1.3,0],[.34,.5,.34]); glow(g,0xffa040,3,0,1.4,0,.8); g.position.set(s.x,0,s.z); scene.add(g); wisps.push({g,x:s.x,z:s.z,t:9,c:.3,p}); Snd.play('item'); },
  sunfall(x,z,p){ [x,z]=limit(x,z,11); cast(.6,()=>{ const g=new THREE.Group(); part(g,G.ball(),mat(0xffd08a,{glow:1.5}),[0,0,0],[1.5,1.5,1.5]); glow(g,0xff9a4c,7,0,0,0,.9); scene.add(g); let t=0; fx.push({step(dt){ t+=dt; g.position.set(x,11*(1-t/.75)+.5,z); spark(x,g.position.y,z,0xffb060,2,2,.5,.5,0); if(t>=.75){ this.end(); ripple(x,z,4.6,0xffb060,.6); spark(x,.6,z,0xffc070,70,10,.7,.9); area(x,z,4.6,p,{burn:true}); Snd.play('boom'); shake=.45; return true; } },end(){ scene.remove(g); }}); warn(x,z,4.6,.75,0xffb060,()=>{}); }); }
};
const limit=(x,z,m)=>{ const d=Math.hypot(x-P.x,z-P.z); return d<=m?[x,z]:[P.x+(x-P.x)/d*m,P.z+(z-P.z)/d*m]; };
function cast(dur,fn){ dur/=Math.sqrt(D.as); P.path=null; P.act={t:0,dur,at:dur*.5,fn}; }
function useSkill(i){ if(!P||P.dead||paused||P.dash||P.act) return; const k=CLASSES[S.cls].skills[i],s=SKILLS[k],rk=S.ranks[k]||0; if(!rk){ log(S.lvl<s.lv?`${s.name} opens at level ${s.lv}`:`Spend a skill point on ${s.name} first`); Snd.play('no'); return; } if(P.cd[k]>0) return; if(P.fo<s.cost){ log('Not enough focus'); Snd.play('no'); return; }
  if(L.floor===0&&!['leap','tumble','blink'].includes(k)){ log('Not in town'); return; } const a=aim(); face(a.x,a.z); P.fo-=s.cost; P.cd[k]=s.cd*D.cd; CAST[k](a.x,a.z,skillPow(k,rk)); }
function drink(k){ if(!P||P.dead||paused||P.cd['p'+k]>0) return; if(!S.pots[k]){ log(k==='life'?'No red draughts left':'No blue draughts left'); Snd.play('no'); return; } if(k==='life'?P.hp>=D.life:P.fo>=D.focus) return; S.pots[k]--; P.cd['p'+k]=1.2; if(k==='life') P.hp=Math.min(D.life,P.hp+25+D.life*.38); else P.fo=Math.min(D.focus,P.fo+20+D.focus*.45); Snd.play('drink'); spark(P.x,1,P.z,k==='life'?0xff8066:0x62d8c8,14,2.5,.35,.7,-2); hud(); }

/* ---------- using things ---------- */
function goUse(it){ if(P.dead) return; P.want=it; P.foe=null; if(dist(P,it)>(it.r||1.4)) P.path=findPath(P,it); }
function use(it){ P.want=null; P.path=null; face(it.x,it.z);
  if(it.item||it.gold||it.pot) return take(it); if(it.locked){ return; }
  ({ up(){ travel(L.floor-1,'below'); }, down(){ travel(L.floor+1); }, lift(){ openPanel('lift'); }, return(){ travel(held.floor,'flare'); }, maren(){ openPanel('shop'); }, fenn(){ openPanel('forge'); }, ysolde(){ openPanel('talk'); }, barrel(){ smash(it); },
    chest(){ if(it.done) return; it.done=true; L.inter.splice(L.inter.indexOf(it),1); it.mod.p.lid.rotation.x=-1.9; Snd.play('crack'); Snd.play('coin'); spark(it.x,.8,it.z,0xffd27a,24,4,.4,.8); const e=L.floor+LAST_FLOOR*S.tier; drop({gold:Math.round(rnd(12,24)*(1+e*.5))},it.x,it.z); drop({pot:'life'},it.x,it.z); drop({item:makeItem({ilvl:e+1,rar:Math.random()<.3?2:1})},it.x,it.z); if(Math.random()<.4) drop({item:makeItem({ilvl:e})},it.x,it.z); },
    shrine(){ it.done=true; L.inter.splice(L.inter.indexOf(it),1); L.group.remove(it.glow); Snd.play('level'); spark(it.x,1.4,it.z,0xffe0b0,30,4,.4,1,1); if(it.give==='life'){ P.hp=D.life; P.fo=D.focus; toast('Font of Mending','Life and focus restored'); } if(it.give==='fury'){ P.buff.fury=45; toast('Font of Fury','40% more damage for 45 seconds'); } if(it.give==='fortune'){ for(let i=0;i<5;i++) drop({gold:Math.round(rnd(8,16)*(1+L.floor*.5))},it.x,it.z); toast('Font of Fortune','The basin was full of coin'); } },
    signal(){ it.done=true; L.inter.splice(L.inter.indexOf(it),1); const x=it.x+.57,z=it.z; part(L.group,G.gem(),mat(0xffc27a,{glow:1.4}),[x,2.02,z],[.3,.36,.3]); glow(L.group,0xffc27a,4.5,x,2.05,z,.8); lightAt(x,2.3,z,0xffc27a,1.4); Snd.play('fire'); S.lamps=Math.min(3,(S.lamps||0)+1); if(S.lamps>=3){ S.qstate=2; toast('The lamps are lit','Tell Ysolde in Saltgate'); } goalText(); save(); } })[it.kind]?.(); }

/* ---------- monster minds ---------- */
let flow=null,flowK=''; function toHero(m){ const k=toT(P.x)+','+toT(P.z); if(k!==flowK||!flow||flow.L!==L){ flow=flood(toT(P.x),toT(P.z),26,blocked()); flow.L=L; flowK=k; } if(clearWalk(m,P,.35)) return P; const x=toT(m.x),z=toT(m.z); let b=null,v=1e9; for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c=cell(x+i,z+j)===FLOOR?flow[ix(x+i,z+j)]:-1; if(c>=0&&c<v){ v=c; b={x:mid(x+i),z:mid(z+j)}; } } return b; }
function think(m,dt){
  const d=dist(m,P), slow=m.slow>0?.45:1; if(m.slow>0) m.slow-=dt; if(m.burn>0){ m.burn-=dt; m.bt=(m.bt||0)-dt; if(m.bt<=0){ m.bt=.5; spark(m.x,1,m.z,0xff8a4c,3,1.5,.4,.5,-2); hitMob(m,m.burnD,{dot:true}); if(m.dead) return; } }
  if(m.kx){ m.x+=m.kx*dt; m.z+=m.kz*dt; m.kx*=1-8*dt; m.kz*=1-8*dt; if(Math.abs(m.kx)+Math.abs(m.kz)<.3) m.kx=0; }
  if(m.stun>0){ m.stun-=dt; m.walk=0; return; } m.t-=dt; m.walk=0;
  if(m.st==='idle'){ if(!P.dead&&d<(m.boss?11:9.5)&&sight(m,P)){ m.st='chase'; m.awake=true; if(m.boss){ toast(m.name,m.title); Snd.play('toll'); focusFoe=m; } for(const o of L.monsters) if(o.st==='idle'&&!o.boss&&dist(o,m)<5) o.st='chase'; } else if(m.sp&&!m.boss){ m.rot+=Math.sin(clock*.5+m.seed)*dt*.4; } return; }
  if(P.dead) return; if(m.boss){ focusFoe=m; focusT=1; }
  if(m.st==='run'){ m.x+=m.dx*13*dt; m.z+=m.dz*13*dt; m.walk=1.6; spark(m.x,.2,m.z,0xd9c2b6,1,2,.3,.4); if(!m.struck&&dist(m,P)<m.r+.6){ m.struck=true; hurt(m.dmg*1.3,m); } const nx=m.x+m.dx*.9,nz=m.z+m.dz*.9; if(m.t<=0||!canStand(nx,nz)){ m.st='rest'; m.t=m.rest; m.anim=0; if(!canStand(nx,nz)) shake=.1; } return; }
  if(m.st==='wind'){ const w=m.wt; m.anim=Math.min(.45,(w-m.t)/w*.45); if(m.ai!=='charge'||m.t>.25) turn(m,P.x,P.z,dt*(m.boss?2:5)); if(m.t<=0){ m.st='rest'; m.t=m.rest/(m.elite==='swift'?1.5:1); m.anim=.46; m.go(); } return; }
  if(m.st==='rest'){ if(m.anim) m.anim=Math.min(1,m.anim+dt*3)%1; if(m.t<=0){ m.st='chase'; m.anim=0; } else if(!m.kite&&!(d>m.range&&m.t<m.rest*.5)) return; }
  const see=d<m.range&&sight(m,P);
  if(m.st==='chase'&&see&&!(m.ai==='charge'&&d<1.2&&false)){ attack(m,d); return; }
  if(!m.sp) { if(d>18) m.st='idle'; return; }
  if(d>26&&!m.boss){ m.st='idle'; return; }
  let t=toHero(m); if(!t) return; let vx=t.x-m.x,vz=t.z-m.z; if(m.kite&&see&&d<5){ vx=m.x-P.x; vz=m.z-P.z; } const q=Math.hypot(vx,vz)||1, sp=m.sp*slow*Math.min(1.35,1+(m.eff-1)*.02); m.x+=vx/q*sp*dt; m.z+=vz/q*sp*dt; m.walk=slow; turn(m,m.x+vx,m.z+vz,dt*7);
}
function turn(m,x,z,k){ let a=Math.atan2(x-m.x,z-m.z)-m.rot; a=Math.atan2(Math.sin(a),Math.cos(a)); m.rot+=a*Math.min(1,k); }
function wind(m,t,fn){ m.st='wind'; m.t=m.wt=t/(m.elite==='swift'?1.3:1); m.go=fn; }
const bolt=(m,a,sp,c,mul=1,o={})=>shoot({x:m.x+Math.sin(a)*m.r,z:m.z+Math.cos(a)*m.r,dx:Math.sin(a),dz:Math.cos(a),sp,c,dmg:m.dmg*mul,from:m,life:2.4,...o});
function ring(m,n,sp,c,off=0,gap=0,mul=.8){ for(let i=0;i<n;i++) if(i>=gap) bolt(m,off+i/n*6.283,sp,c,mul); Snd.play('fire'); }
function summon(m,k,n){ const alive=L.monsters.filter(o=>o.minion&&!o.dead).length; for(let i=0;i<Math.min(n,8-alive);i++){ const a=rnd(6.28),s=nearestStand(m.x+Math.cos(a)*3,m.z+Math.sin(a)*3); if(!s) continue; const o=spawnMonster(k,s.x,s.z,m.eff); o.minion=true; o.xp=Math.round(o.xp*.3); o.st='chase'; spark(s.x,.5,s.z,0xffe08a,14,4,.4,.6); } }
function attack(m,d){
  const A={
    melee(){ wind(m,m.wind,()=>{ Snd.play('swing'); if(dist(m,P)<m.range+.5&&Math.cos(Math.atan2(P.x-m.x,P.z-m.z)-m.rot)>.2) hurt(m.dmg,m); }); },
    shoot(){ wind(m,m.wind,()=>{ bolt(m,m.rot,m.kind==='drift'?7:9.5,m.shot); if(m.elite) for(const s of [-.3,.3]) bolt(m,m.rot+s,9,m.shot); Snd.play('shoot'); }); },
    charge(){ if(d<1.9){ wind(m,.4,()=>{ if(dist(m,P)<2.3) hurt(m.dmg*.8,m); Snd.play('swing'); }); return; } wind(m,m.wind,()=>{ m.dx=Math.sin(m.rot); m.dz=Math.cos(m.rot); m.st='run'; m.t=.75; m.struck=false; m.anim=.5; Snd.play('swing'); }); m.mark=null; ripple(m.x,m.z,1.5,0xff7a4c,.7); },
    raise(){ if(Math.random()<.4) wind(m,1,()=>{ summon(m,'husk',2); Snd.play('toll'); }); else wind(m,m.wind,()=>{ for(const s of [-.25,0,.25]) bolt(m,m.rot+s,8.5,m.shot,.8); Snd.play('fire'); }); },
    overseer(){ const mad=m.hp<m.max*.5, r=Math.random(); if(r<.45){ wind(m,.75,()=>{ Snd.play('swing'); if(dist(m,P)<3.9) hurt(m.dmg,m); shake=.2; }); } else if(r<.8){ const a=m.rot,x=m.x+Math.sin(a)*2.6,z=m.z+Math.cos(a)*2.6; warn(x,z,3.6,1,0xff7a4c,()=>{ if(m.dead) return; blast(x,z,3.6,m.dmg*1.6,0xff9d7e,m); if(mad) ring(m,10,7,0xff9d7e,rnd(1),2); }); wind(m,1,()=>{}); } else wind(m,.9,()=>{ summon(m,'husk',mad?3:2); Snd.play('toll'); }); },
    mother(){ const mad=m.hp<m.max*.5,r=Math.random(); if(d<4&&r<.45) wind(m,.6,()=>{ Snd.play('swing'); if(dist(m,P)<4.5) hurt(m.dmg*1.1,m); }); else if(r<.72){ wind(m,.8,()=>{ ring(m,16,6.5,0x7ff5e2,rnd(1),3); if(mad) later(.5,()=>!m.dead&&ring(m,16,6.5,0x7ff5e2,rnd(1),3)); }); } else if(r<.86) wind(m,.8,()=>summon(m,'crust',mad?5:3)); else { wind(m,1,()=>{}); for(let i=0;i<(mad?6:4);i++) later(i*.22,()=>{ const x=P.x+(i?rnd(-2.5,2.5):0),z=P.z+(i?rnd(-2.5,2.5):0); warn(x,z,2.1,.95,0x6ff0dc,()=>!m.dead&&blast(x,z,2.1,m.dmg*1.2,0x9ffff0,m)); }); } },
    bell(){ const mad=m.hp<m.max*.55,r=Math.random(); if(d<4.6&&r<.35){ warn(m.x,m.z,5,1,0xffc860,()=>!m.dead&&blast(m.x,m.z,5,m.dmg*1.5,0xffd27a,m)); wind(m,1,()=>Snd.play('toll')); } else if(r<.62) wind(m,.9,()=>{ Snd.play('toll'); const g=irnd(0,17)/18*6.283; for(let w=0;w<(mad?3:2);w++) later(w*.6,()=>!m.dead&&ring(m,18,7.5,0xffd27a,g+w*.5,4)); }); else if(r<.88){ wind(m,1,()=>{}); for(let i=0;i<(mad?9:6);i++) later(i*.16,()=>{ const x=P.x+(i%3?rnd(-4,4):0),z=P.z+(i%3?rnd(-4,4):0); if(!isWall(x,z)) warn(x,z,1.9,.9,0xffb060,()=>!m.dead&&blast(x,z,1.9,m.dmg*1.25,0xffe0a0,m)); }); } else wind(m,.9,()=>summon(m,pick(['drift','husk']),mad?3:2)); }
  }; if(m.boss&&d>9&&m.sp&&Math.random()<.4) return; A[m.ai](); }

/* ---------- each frame ---------- */
const camAt={x:0,z:0}, V=new THREE.Vector3(); let focusFoe=null, focusT=0, keyV={x:0,z:0}, padV={x:0,z:0}, firing=false, acc=0;
const project=(x,y,z)=>{ V.set(x,y,z).project(cam); return {x:(V.x*.5+.5)*VW,y:(-V.y*.5+.5)*VH,ok:V.z<1}; };
function nearestFoe(max,ang){ let b=null,bd=max; for(const m of L.monsters) if(!m.dead&&m.mod.g.visible){ const d=dist(m,P)-m.r-(m===P.foe?1.2:0); if(d<bd&&sight(P,m)){ bd=d; b=m; } } return b; }
function stepHero(dt){
  for(const k in P.cd) P.cd[k]=Math.max(0,P.cd[k]-dt); for(const k of ['fury','hide','swift','cold']) if(P.buff[k]>0) P.buff[k]-=dt; P.safe=Math.max(0,P.safe-dt);
  if(P.dead){ P.mod.g.rotation.x=Math.max(-1.5,P.mod.g.rotation.x-dt*3); P.walk=0; return; }
  P.hp=Math.min(D.life,P.hp+(D.lreg+(P.buff.hide>0?D.life*.015:0))*dt); P.fo=Math.min(D.focus,P.fo+D.freg*dt); P.walk=0;
  if(P.dash){ const q=P.dash; q.t+=dt; const k=Math.min(1,q.t/q.d); P.x=q.x0+(q.x1-q.x0)*k; P.z=q.z0+(q.z1-q.z0)*k; P.y=Math.sin(k*Math.PI)*q.h; if(k>=1){ P.dash=null; P.y=0; q.end(); } return; }
  if(P.act){ const a=P.act; a.t+=dt; P.anim=Math.min(.999,a.t/a.dur); if(!a.done&&a.t>=a.at){ a.done=true; a.fn(); } if(a.t>=a.dur){ P.act=null; P.anim=0; } if(!a.calm&&!a.done) return; if(P.act) return; }
  const sp=D.sp*(P.buff.swift>0?1.3:1)*(P.buff.cold>0?.6:1); let mx=keyV.x+padV.x,mz=keyV.z+padV.z; const ml=Math.hypot(mx,mz);
  if(firing){ const f=nearestFoe(CLASSES[S.cls].melee?5:11.5); if(f){ P.foe=f; P.path=P.want=null; const d=dist(P,f)-f.r; if(d<(CLASSES[S.cls].melee?reach()-.3:11.5)){ strike(f.x,f.z); return; } if(ml<.15){ mx=f.x-P.x; mz=f.z-P.z; const q=Math.hypot(mx,mz); mx/=q; mz/=q; } } else { strike(P.x+Math.sin(P.rot),P.z+Math.cos(P.rot)); return; } }
  if(mouse.down&&!mouse.ui) mouseOrder();
  if(Math.hypot(mx,mz)>.15){ const q=Math.max(1,Math.hypot(mx,mz)); P.path=P.want=P.foe=null; move(mx/q*sp*dt,mz/q*sp*dt); return; }
  if(P.foe){ const f=P.foe; if(f.dead){ P.foe=null; } else { const d=dist(P,f)-f.r; if(d<(CLASSES[S.cls].melee?reach()-.35:11)&&sight(P,f)){ P.path=null; strike(f.x,f.z); if(!mouse.down) P.foe=null; return; } P.re=(P.re||0)-dt; if(!P.path||P.re<=0){ P.re=.3; P.path=findPath(P,f); } } }
  if(P.want){ const w=P.want; if(w.gone||w.done){ P.want=null; } else if(dist(P,w)<(w.r||1.4)){ use(w); return; } }
  if(P.path&&P.path.length){ const t=P.path[0],dx=t.x-P.x,dz=t.z-P.z,d=Math.hypot(dx,dz),s=sp*dt; if(d<=s+.06){ P.path.shift(); } else { const ox=P.x,oz=P.z; move(dx/d*s,dz/d*s); if(Math.hypot(P.x-ox,P.z-oz)<s*.2){ P.stuck=(P.stuck||0)+dt; if(P.stuck>.3){ P.stuck=0; const tx=toT(P.x),tz=toT(P.z),o=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].map(([i,j])=>({x:mid(tx+i),z:mid(tz+j)})).filter(q=>canStand(q.x,q.z)); P.path=o.length?[pick(o)]:null; P.re=.5; } } else P.stuck=0; } } else P.path=null;
}
function move(dx,dz){ P.x+=dx; P.z+=dz; collide(P,.42); P.rot+=Math.atan2(Math.sin(Math.atan2(dx,dz)-P.rot),Math.cos(Math.atan2(dx,dz)-P.rot))*.35; P.walk=1; P.st2=(P.st2||0)+Math.hypot(dx,dz); if(P.st2>1.5){ P.st2=0; Snd.play('step'); } }
let lastT='',darkSeen=0; function reveal(){ const tx=toT(P.x),tz=toT(P.z),k=tx+','+tz+L.floor; if(k===lastT&&L.floor) return; lastT=k; const r=6; for(let z=-r;z<=r;z++) for(let x=-r;x<=r;x++){ if(x*x+z*z>r*r+2) continue; const a=tx+x,b=tz+z; if(a<0||b<0||a>=L.n||b>=L.n||L.seen[ix(a,b)]) continue; if(sight(P,{x:mid(a),z:mid(b)})) L.seen[ix(a,b)]=1; } drawMini(); }
function world(dt){
  clock+=dt; S.time+=dt; stepHero(dt); reveal(); stepShots(dt); for(let i=fx.length;i--;){ const f=fx[i]; if(f&&f.step(dt)){ const j=fx.indexOf(f); if(j>=0) fx.splice(j,1); } }
  for(let i=wisps.length;i--;){ const w=wisps[i]; w.t-=dt; w.c-=dt; w.g.position.y=Math.sin(clock*3)*.15; if(w.c<=0){ w.c=.55; let b=null,bd=10; for(const m of L.monsters) if(!m.dead&&dist(m,w)<bd&&sight(w,m)){ bd=dist(m,w); b=m; } if(b){ const d=dist(b,w)||1; shoot({x:w.x,z:w.z,dx:(b.x-w.x)/d,dz:(b.z-w.z)/d,sp:15,mult:w.p,mine:true,c:0xffb060,life:.8}); Snd.play('fire'); } } if(w.t<=0){ scene.remove(w.g); wisps.splice(i,1); } }
  const act=[]; for(let i=L.monsters.length;i--;){ const m=L.monsters[i]; if(m.fl>0){ m.fl-=dt; if(m.fl<=0) flash(m.mod,false); } if(m.dead){ m.t+=dt; const k=m.t/(m.boss?1.6:.45); m.mod.g.position.y=-k*.7*m.h; m.mod.g.rotation.z=k*.7; if(k>=1){ scene.remove(m.mod.g); L.monsters.splice(i,1); } continue; } const d=dist(m,P); if(d<28||m.st!=='idle'){ think(m,dt); if(!m.dead) act.push(m); } }
  for(let i=0;i<act.length;i++){ const a=act[i]; if(a.st==='idle') continue; for(let j=0;j<act.length;j++){ const b=act[j]; if(a===b) continue; const dx=a.x-b.x,dz=a.z-b.z,q=a.r+b.r; if(Math.abs(dx)<q&&Math.abs(dz)<q){ const d=Math.hypot(dx,dz)||.01; if(d<q&&a.sp){ a.x+=dx/d*(q-d)*.3; a.z+=dz/d*(q-d)*.3; } } } const d=dist(a,P),q=a.r+.4; if(a.sp&&d<q&&d>0&&!P.dash){ a.x+=(a.x-P.x)/d*(q-d); a.z+=(a.z-P.z)/d*(q-d); } if(a.sp) collide(a,Math.min(.8,a.r),a.kind==='drift'); }
  for(const d of L.drops.slice()){ d.t=Math.min(1,d.t+dt*2.6); d.g.position.set(d.x0+(d.x-d.x0)*d.t,Math.sin(d.t*Math.PI)*1.3,d.z0+(d.z-d.z0)*d.t); if(d.t>=1&&!d.item&&!P.dead&&dist(d,P)<1.7) take(d); }
  if(focusT>0) focusT-=dt; else focusFoe=null;
}
function view(dt){
  const t=clock; P.mod.g.position.set(P.x,P.y||0,P.z); P.mod.g.rotation.y=P.rot; animate(P,dt,t); 
  for(const m of L.monsters){ const g=m.mod.g, v=dist(m,P)<21&&!!L.seen[ix(toT(m.x),toT(m.z))]; g.visible=v; if(!v) continue; if(!m.dead) g.position.set(m.x,0,m.z); else { g.position.x=m.x; g.position.z=m.z; } g.rotation.y=m.rot; animate(m,m.slow>0?dt*.4:dt,t); }
  for(const i of L.inter) if(i.npc){ animate(i.npc,dt,t+i.x); if(dist(i,P)<6) i.mod.g.rotation.y+=Math.atan2(Math.sin(Math.atan2(P.x-i.x,P.z-i.z)-i.mod.g.rotation.y),Math.cos(Math.atan2(P.x-i.x,P.z-i.z)-i.mod.g.rotation.y))*dt*3; }
  const f=1-Math.pow(.0015,dt); camAt.x+=(P.x-camAt.x)*f; camAt.z+=(P.z-camAt.z)*f; const z=zoom*(VW/VH<.8?1.22:VH<460?.9:1), sh=calm?0:shake; shake=Math.max(0,shake-dt*1.4); const lift=VW/VH<.8?1.6:0; cam.position.set(camAt.x+10.6*z+rnd(-sh,sh),15.6*z+rnd(-sh,sh),camAt.z+10.6*z); cam.lookAt(camAt.x+lift*.7,.6,camAt.z+lift*.7);
  const fl=1+Math.sin(t*9)*.02+Math.sin(t*23)*.015, big=D.lamp||1; lamp.position.set(P.x-3.2,13.5,P.z+1.2); lamp.target.position.set(P.x,0,P.z); lamp.angle=Math.min(1.05,.62*big+(L.floor?0:.2)); lamp.intensity=(L.floor?2.5:1)*fl; near.position.set(P.x+.5,2.3,P.z+.5); near.intensity=(L.floor?1.3:.6)*fl; near.distance=11*big;
  const ls=L.lights.map(l=>[(l.x-P.x)**2+(l.z-P.z)**2,l]).sort((a,b)=>a[0]-b[0]); pool.forEach((p,i)=>{ const l=ls[i]&&ls[i][0]<420?ls[i][1]:null; if(!l){ p.intensity=0; return; } p.position.set(l.x,l.y,l.z); p.color.copy(cached(MATS,'lc'+l.c,()=>col(l.c))); p.intensity=1.7*l.i*(.94+Math.sin(t*5+l.x)*.06)*clamp((420-ls[i][0])/120,0,1); });
  if(L.water&&L.water.bumpMap){ L.water.emissiveIntensity=.9+Math.sin(t*1.3)*.15; } if(Math.random()<.35) spark(P.x+rnd(-9,9),rnd(.5,3),P.z+rnd(-9,9),ZONES[L.zone].glow,1,.25,.13,3,-.05);
  ptM.uniforms.h.value=VH*dpr*1.45; stepSparks(dt); R.render(scene,cam); drawOver(dt);
}
