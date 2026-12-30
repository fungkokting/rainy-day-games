/* Brinehollow: carving floors out of rock, and finding a way through them. */
let L = null;                       // the floor being played
const rnd=(a=1,b)=> b===undefined ? Math.random()*a : a+Math.random()*(b-a);
const irnd=(a,b)=> Math.floor(rnd(a,b+1));
const pick=a=>a[Math.random()*a.length|0];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const WALL=0, FLOOR=1, POOL=2;
const ix=(x,z)=>z*L.n+x, toT=v=>Math.floor(v/TILE), mid=t=>(t+.5)*TILE;
const cell=(x,z)=> x<0||z<0||x>=L.n||z>=L.n ? WALL : L.grid[ix(x,z)];
const isWall=(wx,wz)=>cell(toT(wx),toT(wz))===WALL;
const canStand=(wx,wz)=>cell(toT(wx),toT(wz))===FLOOR;

function carve(floor){
  const n=42; L={n,grid:new Uint8Array(n*n),seen:new Uint8Array(n*n),rooms:[],floor,zone:zoneOf(floor),monsters:[],inter:[],drops:[],obst:[],lights:[],stains:[]};
  const want=BOSS[floor]?8:10;
  for(let t=0;t<400&&L.rooms.length<want;t++){
    const w=irnd(5,9),h=irnd(5,9),x=irnd(2,n-w-3),z=irnd(2,n-h-3);
    if(L.rooms.some(r=>x<r.x+r.w+2&&x+w+2>r.x&&z<r.z+r.h+2&&z+h+2>r.z)) continue;
    L.rooms.push({x,z,w,h,cx:x+(w>>1),cz:z+(h>>1)});
  }
  for(const r of L.rooms) for(let z=r.z;z<r.z+r.h;z++) for(let x=r.x;x<r.x+r.w;x++) L.grid[ix(x,z)]=FLOOR;
  const dig=(a,b)=>{ let x=a.cx,z=a.cz; const wide=Math.random()<.5, xFirst=Math.random()<.5; const put=()=>{ L.grid[ix(x,z)]=FLOOR; if(wide&&x+1<n-1&&z+1<n-1){ L.grid[ix(x+1,z)]=FLOOR; L.grid[ix(x,z+1)]=FLOOR; } };
    const gx=()=>{ while(x!==b.cx){ x+=Math.sign(b.cx-x); put(); } }, gz=()=>{ while(z!==b.cz){ z+=Math.sign(b.cz-z); put(); } }; xFirst?(gx(),gz()):(gz(),gx()); };
  const inn=[L.rooms[0]], out=L.rooms.slice(1), d=(a,b)=>Math.abs(a.cx-b.cx)+Math.abs(a.cz-b.cz);   // join nearest rooms, then add two loops
  while(out.length){ let best=[1e9]; for(const a of inn) for(const b of out) if(d(a,b)<best[0]) best=[d(a,b),a,b]; dig(best[1],best[2]); inn.push(best[2]); out.splice(out.indexOf(best[2]),1); }
  for(let i=0;i<2;i++) dig(pick(L.rooms),pick(L.rooms));
  // start and exit: the two rooms furthest apart on foot
  const far=r=>{ const f=flood(r.cx,r.cz); return L.rooms.reduce((m,q)=>f[ix(q.cx,q.cz)]>f[ix(m.cx,m.cz)]?q:m,r); };
  L.startR=far(L.rooms[0]); L.exitR=far(L.startR);
  if(BOSS[floor]){ const r=L.exitR; for(let z=Math.max(2,r.cz-5);z<=Math.min(n-3,r.cz+5);z++) for(let x=Math.max(2,r.cx-5);x<=Math.min(n-3,r.cx+5);x++) if(Math.hypot(x-r.cx,z-r.cz)<5.6) L.grid[ix(x,z)]=FLOOR; }
  const chance={rose:.12,flood:.75,choir:.3}[L.zone];
  for(const r of L.rooms){ if(r===L.startR||r===L.exitR||r.w<6||r.h<6||Math.random()>chance) continue;
    const pw=irnd(2,r.w-4),ph=irnd(2,r.h-4),px=r.x+1+irnd(0,r.w-pw-2),pz=r.z+1+irnd(0,r.h-ph-2),old=L.grid.slice();
    for(let z=pz;z<pz+ph;z++) for(let x=px;x<px+pw;x++) L.grid[ix(x,z)]=POOL;
    const f=flood(L.startR.cx,L.startR.cz); if(old.some((v,i)=>v===FLOOR&&L.grid[i]===FLOOR&&f[i]<0)||L.grid[ix(r.cx,r.cz)]===POOL&&Math.random()<0) L.grid=old; }
  return L;
}
function carveTown(){
  const n=26; L={n,grid:new Uint8Array(n*n),seen:new Uint8Array(n*n).fill(1),rooms:[],floor:0,zone:'town',monsters:[],inter:[],drops:[],obst:[],lights:[],stains:[]};
  for(let z=0;z<n;z++) for(let x=0;x<n;x++){ const d=Math.hypot(x-12.5,z-12.5)+Math.sin(x*1.3)*.6+Math.cos(z*1.7)*.6; if(d<10.4) L.grid[ix(x,z)]=FLOOR; }
  for(let z=3;z<n-3;z++) for(let x=18;x<n-3;x++) if(L.grid[ix(x,z)]&&x+z>33) L.grid[ix(x,z)]=POOL;
  L.startR={cx:13,cz:14}; L.exitR={cx:12,cz:7}; return L;
}
/* Tiles that hold a solid prop: paths go round them */
function blocked(){ const b=new Uint8Array(L.n*L.n); for(const o of L.obst) if(!o.gone&&o.r>.34) b[ix(toT(o.x),toT(o.z))]=1; return b; }
function flood(tx,tz,max=1e9,block){
  const f=new Int16Array(L.n*L.n).fill(-1), q=[ix(tx,tz)]; f[q[0]]=0;
  for(let i=0;i<q.length;i++){ const c=q[i],x=c%L.n,z=c/L.n|0,v=f[c]; if(v>=max) break; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const k=ix(x+a,z+b); if(L.grid[k]===FLOOR&&f[k]<0&&!(block&&block[k])){ f[k]=v+1; q.push(k); } } }
  return f;
}
function sight(a,b){ const d=dist(a,b),s=Math.ceil(d/.18); for(let i=1;i<s;i++) if(isWall(a.x+(b.x-a.x)*i/s,a.z+(b.z-a.z)*i/s)) return false; return true; }
function clearWalk(a,b,r=.45){ const dd=(b.x-a.x)**2+(b.z-a.z)**2; for(const o of L.obst){ if(o.gone) continue; const m=o.r+r; if((o.x-b.x)**2+(o.z-b.z)**2<m*m) continue; const t=clamp(((o.x-a.x)*(b.x-a.x)+(o.z-a.z)*(b.z-a.z))/(dd||1),0,1); if(t>0&&Math.hypot(a.x+(b.x-a.x)*t-o.x,a.z+(b.z-a.z)*t-o.z)<Math.min(m,Math.hypot(a.x-o.x,a.z-o.z)-.04)) return false; } const d=dist(a,b); if(d<.01) return true; const nx=-(b.z-a.z)/d*r,nz=(b.x-a.x)/d*r,s=Math.ceil(d/.4); for(let i=0;i<=s;i++){ const x=a.x+(b.x-a.x)*i/s,z=a.z+(b.z-a.z)*i/s; if(!canStand(x+nx,z+nz)||!canStand(x-nx,z-nz)) return false; } return true; }
function nearestStand(x,z){ if(canStand(x,z)) return {x,z}; let best=null,bd=1e9; const tx=toT(x),tz=toT(z); for(let r=1;r<9&&!best;r++) for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) if(cell(tx+a,tz+b)===FLOOR){ const p={x:mid(tx+a),z:mid(tz+b)},d=Math.hypot(p.x-x,p.z-z); if(d<bd){ bd=d; best=p; } } return best; }
function findPath(a,to){
  const g=nearestStand(to.x,to.z); if(!g) return []; if(clearWalk(a,g)) return [g];
  const bl=blocked(); bl[ix(toT(a.x),toT(a.z))]=0; let f=flood(toT(g.x),toT(g.z),1e9,bl); if(f[ix(toT(a.x),toT(a.z))]<0) f=flood(toT(g.x),toT(g.z)); let x=toT(a.x),z=toT(a.z); if(cell(x,z)!==FLOOR||f[ix(x,z)]<0) return [];
  const pts=L.obst.some(o=>!o.gone&&Math.hypot(o.x-mid(x),o.z-mid(z))<o.r+.45)?[]:[{x:mid(x),z:mid(z)}]; let guard=600; while(f[ix(x,z)]>0&&guard--){ let bx=x,bz=z,bv=f[ix(x,z)]; for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){ const v=f[ix(x+i,z+j)]; if(v>=0&&v<bv){ bv=v; bx=x+i; bz=z+j; } } x=bx; z=bz; pts.push({x:mid(x),z:mid(z)}); }
  pts.push(g); const out=[]; let from=a,i=0; while(i<pts.length){ let j=Math.min(pts.length-1,i+14); while(j>i&&!clearWalk(from,pts[j])) j--; out.push(pts[j]); from=pts[j]; i=j+1; } return out;
}
/* Push a round body out of walls, pools and solid props */
function collide(o,r,fly){
  const tx=toT(o.x),tz=toT(o.z);
  for(let z=tz-1;z<=tz+1;z++) for(let x=tx-1;x<=tx+1;x++){ const c=cell(x,z); if(c===FLOOR||(fly&&c===POOL)) continue;
    const nx=clamp(o.x,x*TILE,x*TILE+TILE),nz=clamp(o.z,z*TILE,z*TILE+TILE),dx=o.x-nx,dz=o.z-nz,d=Math.hypot(dx,dz); if(d<r&&d>1e-5){ o.x=nx+dx/d*r; o.z=nz+dz/d*r; } }
  if(!fly) for(const b of L.obst){ if(b.gone) continue; const dx=o.x-b.x,dz=o.z-b.z,d=Math.hypot(dx,dz),m=r+b.r; if(d<m&&d>1e-5){ o.x=b.x+dx/d*m; o.z=b.z+dz/d*m; } }
  if(cell(toT(o.x),toT(o.z))===WALL||(!fly&&!canStand(o.x,o.z))){ const g=nearestStand(o.x,o.z); if(g){ o.x+=(g.x-o.x)*.5; o.z+=(g.z-o.z)*.5; } }
}

/* ---------- turning the grid into a place you can see ---------- */
function put(kind,x,z,rot=0,scale=1){ const m=prop(kind); m.g.position.set(x,0,z); m.g.rotation.y=rot; m.g.scale.setScalar(scale); L.group.add(m.g); return m; }
function buildFloor(){
  const Z=ZONES[L.zone], grp=L.group=new THREE.Group(), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(), S=new THREE.Vector3(), P=new THREE.Vector3();
  const fl=[],po=[],wl=[]; const n=L.n;
  for(let z=0;z<n;z++) for(let x=0;x<n;x++){ const c=L.grid[ix(x,z)]; if(c===FLOOR) fl.push([x,z]); else if(c===POOL) po.push([x,z]); else { let near=false; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) if(cell(x+a,z+b)!==WALL) near=true; if(near) wl.push([x,z]); } }
  const inst=(g,m,list,f,cs)=>{ if(!list.length) return; const me=new THREE.InstancedMesh(g,m,list.length); list.forEach((q,i)=>{ f(q,i); me.setMatrixAt(i,M); me.setColorAt(i,col(pick(cs)).multiplyScalar(rnd(.86,1.08))); }); me.receiveShadow=true; me.frustumCulled=false; grp.add(me); return me; };
  const slab=noiseTex(L.zone==='rose'||L.zone==='choir'?'slab':'cobble');
  const fm=cached(MATS,'floor'+L.zone,()=>new THREE.MeshPhongMaterial({map:slab,bumpMap:slab,bumpScale:.06,shininess:L.zone==='flood'?60:16,specular:col(L.zone==='flood'?0x5a8f8c:0x332a28)}));
  const plane=cached(GEO,'tile',()=>{ const g=new THREE.PlaneGeometry(TILE,TILE); g.rotateX(-Math.PI/2); return g; });
  inst(plane,fm,fl,([x,z])=>{ E.set(0,irnd(0,3)*Math.PI/2,0); M.compose(P.set(mid(x),0,mid(z)),Q.setFromEuler(E),S.set(1,1,1)); },Z.floor);
  const bed=cached(MATS,'bed'+L.zone,()=>new THREE.MeshPhongMaterial({map:slab,color:col(L.zone==='choir'?0x4a3520:0x24504e)}));
  inst(plane,bed,po,([x,z])=>{ M.makeTranslation(mid(x),-.75,mid(z)); },['#ffffff']);
  if(po.length){ const wm=cached(MATS,'water'+L.zone,()=>new THREE.MeshPhongMaterial({color:col({rose:0xd98a7c,flood:0x2fa79c,choir:0xb98a3c,town:0x2c6a72}[L.zone]),emissive:col({rose:0x4a1c16,flood:0x0c4a44,choir:0x3a2508,town:0x0b2a30}[L.zone]),transparent:true,opacity:.78,shininess:140,specular:0xffffff,bumpMap:noiseTex('wall'),bumpScale:.12})); L.water=wm; inst(plane,wm,po,([x,z])=>{ M.makeTranslation(mid(x),-.16,mid(z)); },['#ffffff']); }
  const wt=noiseTex('wall'), wm=cached(MATS,'wall'+L.zone,()=>new THREE.MeshPhongMaterial({map:wt,bumpMap:wt,bumpScale:.1,flatShading:true,shininess:L.zone==='rose'?46:20,specular:col(0x4c4442)}));
  // walls between the camera and a floor tile are cut low so nothing hides behind them
  const isLow=(x,z)=>cell(x-1,z)!==WALL||cell(x,z-1)!==WALL||cell(x-1,z-1)!==WALL;
  const tall=wl.filter(q=>!isLow(...q)), low=wl.filter(q=>isLow(...q)), H=L.zone==='town'?1.5:3;
  for(let v=0;v<3;v++) for(const [set,h] of [[tall,H],[low,.62]]){ const me=inst(rockGeo(v),wm,set.filter((q,i)=>i%3===v),([x,z])=>{ E.set(0,irnd(0,3)*Math.PI/2,0); M.compose(P.set(mid(x),0,mid(z)),Q.setFromEuler(E),S.set(1,h*rnd(.88,1.14),1)); },Z.wall); if(me) me.castShadow=h>1; }
  scene.add(grp);
  L.zone==='town'?dressTown():dressDungeon(tall);
}
function lightAt(x,y,z,c,i=1){ L.lights.push({x,y,z,c,i}); }
function addInter(kind,x,z,label,o={}){ const it={kind,x,z,label,r:1.7,...o}; L.inter.push(it); if(o.solid) L.obst.push(it.ob={x,z,r:o.solid}); return it; }
function freeSpot(r,pad=1,solid){ for(let i=0;i<60;i++){ const x=irnd(r.x+pad,r.x+r.w-1-pad),z=irnd(r.z+pad,r.z+r.h-1-pad); if(cell(x,z)!==FLOOR) continue; if(solid){ let open=true; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) if(cell(x+a,z+b)!==FLOOR) open=false; if(!open) continue; } const p={x:mid(x)+rnd(-.5,.5),z:mid(z)+rnd(-.5,.5)}; if(L.obst.some(o=>dist(o,p)<o.r+(solid?2:1.1))||L.inter.some(o=>dist(o,p)<1.8)) continue; return p; } return null; }
function lampProp(x,z,c,rot=rnd(6)){ const m=put('lamp',x,z,rot); const lx=Math.cos(rot)*.42,lz=-Math.sin(rot)*.42; const f=part(L.group,G.gem(),mat(c,{glow:1.3}),[x+lx,1.5,z+lz],[.22,.26,.22]); const g=glow(L.group,c,2.6,x+lx,1.52,z+lz,.55); L.obst.push({x,z,r:.3}); return {m,f,g,x:x+lx,z:z+lz}; }
function dressDungeon(tall){
  const Z=ZONES[L.zone], f=L.floor, sx=mid(L.startR.cx), sz=mid(L.startR.cz), ex=mid(L.exitR.cx), ez=mid(L.exitR.cz);
  L.start={x:sx,z:sz+1.9}; 
  put('stairs',sx,sz-.6,0); addInter('up',sx,sz-.5,f===1?'Climb to Saltgate':'Climb to floor '+(f-1),{r:2}); lightAt(sx,2.4,sz,0xffc98a,.9);
  if(f<LAST_FLOOR){ const s=put('stairs',ex,ez,0); const it=addInter('down',ex,ez+.2,'Descend to floor '+(f+1),{r:2.1}); it.locked=!!BOSS[f]; if(it.locked){ s.g.visible=false; it.mod=s; it.hidden=true; } glow(s.g,Z.glow,3.4,0,.6,-.4,.5); if(!it.locked) lightAt(ex,2,ez,Z.glow,1); }
  // crystal seams along the walls carry most of the light
  let last=[]; for(const [x,z] of tall.sort(()=>Math.random()-.5)){ if(last.length>26) break; const s=cell(x,z+1)===FLOOR?[0,1]:cell(x+1,z)===FLOOR?[1,0]:null; if(!s) continue; const wx=mid(x)+s[0]*1.05,wz=mid(z)+s[1]*1.05; if(last.some(p=>Math.hypot(p[0]-wx,p[1]-wz)<9)) continue; last.push([wx,wz]);
    const g=new THREE.Group(); g.position.set(wx,0,wz); g.rotation.y=rnd(6); g.scale.setScalar(rnd(.8,1.35)); const cm=mat({rose:0xe0705a,flood:0x35c4ac,choir:0xe0a040}[L.zone],{glow:.5,shine:90}); for(let i=0;i<5;i++) part(g,G.gem(),cm,[rnd(-.4,.4),rnd(.2,.5),rnd(-.4,.4)],[.3,rnd(.6,1.5),.3],[rnd(-.6,.6),rnd(6),rnd(-.6,.6)]); glow(g,{rose:0xff6a48,flood:0x3fe0c8,choir:0xffb040}[L.zone],4.2,0,.7,0,.36); L.group.add(g); lightAt(wx+s[0]*.6,1.3,wz+s[1]*.6,Z.glow,1); }
  // timbers on tall walls
  const tim=tall.filter(([x,z])=>(cell(x,z+1)===FLOOR||cell(x+1,z)===FLOOR)&&(x+z)%3===0).slice(0,60), M=new THREE.Matrix4();
  if(tim.length&&L.zone!=='choir'){ const me=new THREE.InstancedMesh(G.box(),mat(L.zone==='rose'?C.wood:0x3f4a44),tim.length); tim.forEach(([x,z],i)=>{ const a=cell(x,z+1)===FLOOR; M.makeScale(.3,3.3,.3); M.setPosition(mid(x)+(a?0:1.08),1.6,mid(z)+(a?1.08:0)); me.setMatrixAt(i,M); }); me.castShadow=true; me.frustumCulled=false; L.group.add(me); }
  const others=L.rooms.filter(r=>r!==L.startR&&r!==L.exitR);
  for(const r of L.rooms){
    if(r!==L.startR&&!(BOSS[f]&&r===L.exitR)) for(let i=irnd(1,3);i--;){ const p=freeSpot(r,0,true); if(p){ const m=put('barrel',p.x,p.z,rnd(6)); addInter('barrel',p.x,p.z,'Barrel',{mod:m,solid:.42,r:1.6,quiet:true}); } }
    const p=freeSpot(r,0,true); if(p&&Math.random()<.4){ put(L.zone==='choir'?'bones':'cart',p.x,p.z,rnd(6)); if(L.zone!=='choir') L.obst.push({...p,r:.85}); }
    const b=freeSpot(r,0); if(b) put('bones',b.x,b.z,rnd(6));
  }
  for(const r of others.slice().sort(()=>Math.random()-.5).slice(0,3)){ const p=freeSpot(r,1,true); if(p){ const m=put('chest',p.x,p.z,0); addInter('chest',p.x,p.z,'Open chest',{mod:m,solid:.6,r:1.9}); } }
  { const p=freeSpot(pick(others),1,true); if(p){ const k=pick(['life','fury','fortune']); const m=put('shrine',p.x,p.z); const c={life:0xff8f70,fury:0xffd27a,fortune:0x7fe0c8}[k]; const g=glow(L.group,c,2.4,p.x,1.5,p.z,.7); lightAt(p.x,1.8,p.z,c,.8); addInter('shrine',p.x,p.z,{life:'Font of Mending',fury:'Font of Fury',fortune:'Font of Fortune'}[k],{mod:m,glow:g,give:k,solid:.6,r:2}); } }
  if(f===2&&S.quest===0&&S.qstate===1){ let sig=0; for(const r of [...others.slice().sort(()=>Math.random()-.5),...others]){ if(sig>=3-(S.lamps||0)) break; const p=freeSpot(r,1,true)||freeSpot(r,0); if(p){ sig++; const m=put('lamp',p.x,p.z,0,1.35); addInter('signal',p.x,p.z,'Light the signal lamp',{mod:m,solid:.35,r:2.1,big:true}); } } }
  // inhabitants
  const eff=f+LAST_FLOOR*S.tier;
  for(const r of L.rooms){ if(r===L.startR||(BOSS[f]&&r===L.exitR)) continue; const lead=pick(SPAWN[f]); let c=Math.round(r.w*r.h/13+f*.18+rnd(1.4)); if(lead==='crust') c+=2;
    for(let i=0;i<c;i++){ const p=freeSpot(r,0); if(p) spawnMonster(i<c*.6?lead:pick(SPAWN[f]),p.x,p.z,eff); }
    if(Math.random()<.16+f*.02){ const p=freeSpot(r); if(p) spawnMonster(pick(SPAWN[f].filter(k=>k!=='polyp')),p.x,p.z,eff,pick(Object.keys(ELITE))); } }
  if(BOSS[f]){ const b=spawnMonster(BOSS[f],ex,ez-1,eff); L.boss=b; for(let i=0;i<4;i++){ const a=i*1.571+.78; const x=ex+Math.cos(a)*8.5,z=ez+Math.sin(a)*8.5; if(canStand(x,z)){ lampProp(x,z,Z.glow); lightAt(x,2,z,Z.glow,1); } } }
}
function dressTown(){
  const T=(k,x,z,r=0,s=1,ob)=>{ const m=put(k,mid(x),mid(z),r,s); if(ob) L.obst.push({x:mid(x),z:mid(z),r:ob}); return m; };
  L.start={x:mid(13),z:mid(14)};
  for(const [x,z,r] of [[7,7.4,.5],[17.4,4.9,-.15],[4.6,13,1.45]]){ T('house',x,z,r); for(const o of [-1.7,0,1.7]) L.obst.push({x:mid(x)+Math.cos(r)*o,z:mid(z)-Math.sin(r)*o,r:1.75}); }
  T('lift',12,6,0); for(const [a,b] of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]]) L.obst.push({x:mid(12)+a,z:mid(6)+b,r:.3}); glow(L.group,0xffb872,4,mid(12),1.6,mid(6),.5); lightAt(mid(12),3,mid(6)+1,0xffb872,1.3); L.inter.push({kind:'lift',x:mid(12),z:mid(6)+.4,r:2.4,label:'Ride the mine lift',big:true});
  T('stall',17.4,10.2,-.6,1,1.4); T('forge',7.2,12.4,.7,1,1.3); lightAt(mid(7.2),1.9,mid(12.4),0xff8c4c,1.2);
  T('fire',13.7,10.4,0,1,.8); lightAt(mid(13.7),1.2,mid(10.4),0xff8c3c,1.3);
  T('salt',9.6,18,0,1.1,1.5); T('salt',7.6,17,1,.8,1.1); T('boat',18.5,17,.8,1.2); T('boat',20.4,13.6,.3,1); T('cart',14.4,6.6,.4,1,.8); T('barrel',15.6,10.8,0,1,.42); T('barrel',15.9,11.5,0,.85,.4); T('barrel',9.4,11.4,0,1,.42);
  for(const [x,z] of [[10,9],[15,8.6],[10.4,15.6],[16,14.6]]){ const l=lampProp(mid(x),mid(z),0xffc27a); lightAt(l.x,1.9,l.z,0xffb872,1); }
  const npc=(k,x,z,r,label)=>{ const m=npcModel(k); m.g.position.set(mid(x),0,mid(z)); m.g.rotation.y=r; L.group.add(m.g); addInter(k,mid(x),mid(z),label,{solid:.5,r:2.3,big:true,mod:m,npc:{mod:m,kind:'npc',seed:x}}); };
  npc('maren',16.5,11,-.5,'Trade with Maren'); npc('fenn',8.5,12.6,1.1,'Temper gear with Fenn'); npc('ysolde',12.6,11,0.2,'Speak with Ysolde');
}
function dropFloor(){ if(!L||!L.group) return; scene.remove(L.group); for(const m of L.monsters) scene.remove(m.mod.g); L.group.traverse(o=>{ if(o.isInstancedMesh) o.dispose&&o.dispose(); }); for(const d of L.drops) d.el&&d.el.remove(); }
