/* Brinehollow: every model, texture and sound is made here in code. */
const GEO = {}, MATS = {}, TPL = {};
const cached = (o,k,f)=> o[k] || (o[k]=f());
const col = h => new THREE.Color(h).convertSRGBToLinear();
const G = {
  box:()=>cached(GEO,'box',()=>new THREE.BoxGeometry(1,1,1)),
  cyl:()=>cached(GEO,'cyl',()=>new THREE.CylinderGeometry(.5,.5,1,9)),
  taper:()=>cached(GEO,'taper',()=>new THREE.CylinderGeometry(.3,.5,1,9)),
  cone:()=>cached(GEO,'cone',()=>new THREE.ConeGeometry(.5,1,7)),
  ball:()=>cached(GEO,'ball',()=>new THREE.IcosahedronGeometry(.5,2)),
  dome:()=>cached(GEO,'dome',()=>new THREE.SphereGeometry(.5,14,7,0,Math.PI*2,0,Math.PI/2)),
  gem:()=>cached(GEO,'gem',()=>{ const g=new THREE.CylinderGeometry(.32,.5,1,6).toNonIndexed(); const p=g.attributes.position; for(let i=0;i<p.count;i++) if(p.getY(i)>.4){ const x=p.getX(i),z=p.getZ(i); p.setY(i, .5+(.32-Math.hypot(x,z))*1.5);} g.computeVertexNormals(); return g; }),
  ring:()=>cached(GEO,'ring',()=>new THREE.TorusGeometry(.5,.07,6,20)),
  roof:()=>cached(GEO,'roof',()=>{ const s=new THREE.Shape(); s.moveTo(-.5,0); s.lineTo(.5,0); s.lineTo(0,1); const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}); g.translate(0,0,-.5); return g; })
};
function mat(c,o={}){
  return cached(MATS, c+JSON.stringify(o), ()=>{
    const m = new THREE.MeshPhongMaterial({ flatShading:!o.smooth, shininess:o.shine??12, specular:col(o.shine>40?0x889090:0x1c2222), transparent:!!o.op, opacity:o.op||1, side:o.dbl?THREE.DoubleSide:THREE.FrontSide });
    m.color = col(c); if(o.glow){ m.emissive = col(c); m.emissiveIntensity = o.glow; } if(o.op) m.depthWrite=false; return m; });
}
function part(parent,g,m,p=[0,0,0],s=[1,1,1],r=[0,0,0]){
  const me = new THREE.Mesh(g,m); me.position.set(...p); me.scale.set(...s); me.rotation.set(...r); parent.add(me); return me;
}
function piv(parent,name,x=0,y=0,z=0){ const g=new THREE.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g; }

/* Merge plain-coloured meshes that share a pivot into one, so a whole monster is a handful of draw calls */
const BAKED = ()=>cached(MATS,'baked',()=>new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:22,specular:col(0x3a4242)}));
function bake(root){
  const groups=[]; root.traverse(o=>{ if(!o.isMesh) groups.push(o); });
  for(const g of groups){
    const ms=g.children.filter(c=>c.isMesh && !c.material.transparent && !c.material.emissiveIntensity_on && !(c.material.emissive && c.material.emissive.getHex()) );
    if(!ms.length) continue;
    const pos=[],nor=[],cl=[];
    for(const m of ms){
      m.updateMatrix(); const a=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()); a.applyMatrix4(m.matrix); a.computeVertexNormals();
      const p=a.attributes.position.array,n=a.attributes.normal.array,c=m.material.color;
      for(let i=0;i<p.length;i+=3){ pos.push(p[i],p[i+1],p[i+2]); nor.push(n[i],n[i+1],n[i+2]); cl.push(c.r,c.g,c.b); }
      g.remove(m);
    }
    const b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); b.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); b.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));
    const me=new THREE.Mesh(b,BAKED()); me.castShadow=true; me.receiveShadow=true; g.add(me);
  }
  return root;
}
/* A model: built once, then cloned. .p holds its moving pivots by name. */
function model(key,build){
  const t = cached(TPL,key,()=>{ const g=new THREE.Group(); build(g); return bake(g); });
  const g=t.clone(), p={}, meshes=[]; g.traverse(o=>{ if(o.name) p[o.name]=o; if(o.isMesh){ meshes.push(o); o.userData.m=o.material; } });
  return {g,p,meshes};
}
const FLASH = ()=>cached(MATS,'flash',()=>new THREE.MeshBasicMaterial({color:0xfff1e8}));
function flash(mod,on){ for(const m of mod.meshes) m.material = on?FLASH():m.userData.m; }

/* ---------- textures ---------- */
function noiseTex(kind){
  return cached(MATS,'tex'+kind,()=>{
    const n=256,c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d');
    x.fillStyle='#c9c9c9'; x.fillRect(0,0,n,n);
    let s=kind.length*977; const R=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<520;i++){ const v=R()<.5?0:255; x.fillStyle=`rgba(${v},${v},${v},${R()*.07})`; x.beginPath(); x.ellipse(R()*n,R()*n,4+R()*34,3+R()*14,R()*3,0,7); x.fill(); }
    if(kind==='wall'){ for(let y=0;y<n;y+=14+R()*18){ x.strokeStyle=`rgba(${R()<.5?'0,0,0':'255,255,255'},${.1+R()*.16})`; x.lineWidth=1+R()*5; x.beginPath(); x.moveTo(0,y); for(let i=0;i<=n;i+=32) x.lineTo(i,y+R()*12-6); x.stroke(); } }
    else { x.strokeStyle='rgba(0,0,0,.42)'; x.lineWidth=5; const cut=kind==='slab'?[[0,0,1,.5],[0,.5,.45,.5],[.45,.5,.55,.5]]:[[0,0,.5,.34],[.5,0,.5,.34],[0,.34,.3,.33],[.3,.34,.4,.33],[.7,.34,.3,.33],[0,.67,.55,.33],[.55,.67,.45,.33]];
      for(const [a,b,w,h] of cut){ const v=R()*40-20|0; x.fillStyle=v>0?`rgba(255,255,255,${v/160})`:`rgba(0,0,0,${-v/130})`; x.fillRect(a*n,b*n,w*n,h*n); x.strokeRect(a*n,b*n,w*n,h*n); x.fillStyle='rgba(255,255,255,.16)'; x.fillRect(a*n+4,b*n+4,w*n-8,3); } }
    for(let i=0;i<7;i++){ x.strokeStyle='rgba(0,0,0,.3)'; x.lineWidth=1.3; x.beginPath(); let a=R()*n,b=R()*n; x.moveTo(a,b); for(let j=0;j<6;j++){ a+=R()*44-22; b+=R()*44-22; x.lineTo(a,b);} x.stroke(); }
    for(let i=0;i<260;i++){ x.fillStyle=`rgba(255,255,255,${R()*.4})`; x.fillRect(R()*n,R()*n,1.6,1.6); }
    const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t; });
}
function glowTex(){ return cached(MATS,'glowtex',()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,.95)'); g.addColorStop(.25,'rgba(255,255,255,.38)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); }); }
function glow(parent,color,size,x=0,y=0,z=0,o=.7){
  const s=new THREE.Sprite(cached(MATS,'gl'+color+o,()=>new THREE.SpriteMaterial({map:glowTex(),color,opacity:o,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false})));
  s.scale.setScalar(size); s.position.set(x,y,z); parent.add(s); return s;
}
function rockGeo(v){ return cached(GEO,'rock'+v,()=>{
  const g=new THREE.BoxGeometry(2.02,1,2.02,3,3,3).toNonIndexed(), p=g.attributes.position;
  const h=(a,b,c)=>{ const s=Math.sin(a*127.1+b*311.7+c*74.7+v*53.3)*43758.5; return s-Math.floor(s); };
  for(let i=0;i<p.count;i++){ const x=+p.getX(i).toFixed(2),y=+p.getY(i).toFixed(2),z=+p.getZ(i).toFixed(2); const up=y>.45;
    p.setXYZ(i, x+(h(x,y,z)-.35)*.2*Math.sign(x||1), y+.5+(up?(h(z,x,3)-.5)*.13:0), z+(h(y,z,x)-.35)*.2*Math.sign(z||1)); }
  g.computeVertexNormals(); return g; }); }

/* ---------- people ---------- */
const C = { iron:0x59666b, steel:0x9aa8a8, salt:0xf1ded4, rose:0xe58f7b, wood:0x7a5338, dark:0x26302f, skin:0xc98f6d, skin2:0x8d5a3f, skin3:0xe2b08f, oil:0x2f6f6b, ochre:0xc58a3a, leather:0x5c3c2a, bone:0xd8cbb8, brass:0xc79a4b };
function limb(p,name,x,y,w,len,m1,m2,z=0){ const a=piv(p,name,x,y,z); part(a,G.taper(),mat(m1),[0,-len*.27,0],[w,len*.6,w],[Math.PI,0,0]); part(a,G.taper(),mat(m2),[0,-len*.72,.01],[w*.92,len*.52,w*.92],[Math.PI,0,0]); return a; }
function heroModel(cls,look=0){
  const trim=[C.steel,0x7fb7c9,C.brass,C.rose][look]||C.steel;
  return model('hero'+cls+look,g=>{
    const b=piv(g,'body',0,.92,0);
    if(cls==='breaker'){
      const lL=limb(g,'legL',-.2,.9,.32,.9,C.dark,C.iron), lR=limb(g,'legR',.2,.9,.32,.9,C.dark,C.iron);
      for(const l of [lL,lR]) part(l,G.box(),mat(C.leather),[0,-.82,.08],[.26,.18,.44]);
      part(b,G.cyl(),mat(C.leather),[0,.02,0],[.66,.22,.48]); part(b,G.taper(),mat(C.iron),[0,.4,0],[1.02,.66,.68],[Math.PI,0,0]); part(b,G.box(),mat(trim),[0,.44,.24],[.5,.42,.16]);
      part(b,G.box(),mat(C.rose),[0,-.22,.24],[.32,.5,.06]); part(b,G.box(),mat(0xb8604f),[0,.12,-.3],[.62,1.1,.07],[.14,0,0]);
      part(b,G.dome(),mat(C.salt),[-.52,.6,0],[.58,.5,.6],[0,0,.4]); part(b,G.dome(),mat(C.salt),[.52,.6,0],[.58,.5,.6],[0,0,-.4]);
      part(b,G.gem(),mat(C.rose),[-.62,.9,0],[.16,.32,.16],[0,0,.5]); part(b,G.gem(),mat(C.rose),[.62,.9,0],[.16,.32,.16],[0,0,-.5]);
      const h=piv(b,'head',0,.8,0); part(h,G.ball(),mat(C.skin3),[0,.2,.02],[.4,.46,.42]); part(h,G.dome(),mat(C.iron),[0,.26,0],[.5,.5,.5]); part(h,G.cyl(),mat(trim),[0,.27,0],[.56,.07,.56]); part(h,G.box(),mat(0xb5532f),[0,.06,-.22],[.16,.5,.14],[.2,0,0]); part(h,G.ball(),mat(0xffd9a0,{glow:1}),[0,.38,.24],[.14,.14,.1]);
      limb(b,'armL',-.56,.54,.27,.8,C.iron,C.leather); const r=limb(b,'armR',.56,.54,.27,.8,C.iron,C.leather);
      const w=piv(r,'wep',0,-.74,.08); w.rotation.x=.7; part(w,G.cyl(),mat(C.wood),[0,.35,0],[.09,1.75,.09]); part(w,G.box(),mat(C.iron),[0,1.2,0],[.44,.4,.72]); part(w,G.gem(),mat(trim),[0,1.2,.5],[.4,.36,.4],[Math.PI/2,0,0]); part(w,G.cyl(),mat(C.brass),[0,.95,0],[.16,.12,.16]);
    } else if(cls==='harpooner'){
      const lL=limb(g,'legL',-.15,.9,.25,.9,C.dark,C.leather), lR=limb(g,'legR',.15,.9,.25,.9,C.dark,C.leather);
      for(const l of [lL,lR]) part(l,G.box(),mat(C.dark),[0,-.83,.07],[.2,.15,.38]);
      part(b,G.taper(),mat(C.oil),[0,.36,0],[.76,.68,.52],[Math.PI,0,0]); part(b,G.taper(),mat(0x285f5c),[0,-.12,0],[.84,.42,.66]); part(b,G.cyl(),mat(trim),[0,.08,0],[.62,.1,.46]); part(b,G.box(),mat(C.leather),[0,.36,.24],[.12,.86,.06],[0,0,.7]);
      part(b,G.cyl(),mat(C.leather),[-.18,.42,-.32],[.24,.7,.2],[0,0,.35]); for(let i=0;i<4;i++) part(b,G.cone(),mat(C.steel),[-.36+i*.06,.84+i*.03,-.32],[.06,.22,.06],[0,0,.35]);
      const h=piv(b,'head',0,.72,0); part(h,G.ball(),mat(C.skin2),[0,.2,.04],[.36,.42,.36]); part(h,G.ball(),mat(C.oil),[0,.25,-.05],[.5,.54,.46]); part(h,G.cone(),mat(C.oil),[0,.34,-.26],[.34,.4,.34],[-2,0,0]); part(h,G.box(),mat(C.salt),[0,.1,.2],[.3,.14,.1]);
      limb(b,'armL',-.42,.52,.21,.76,C.oil,C.leather); const r=limb(b,'armR',.42,.52,.21,.76,C.oil,C.leather);
      const w=piv(r,'wep',0,-.7,.1); w.rotation.x=1.5; part(w,G.box(),mat(C.wood),[0,.1,0],[.13,.75,.18]); part(w,G.cyl(),mat(C.iron),[0,.55,.05],[.12,.8,.12]); part(w,G.box(),mat(C.brass),[0,.42,.05],[.78,.07,.09]); part(w,G.cone(),mat(trim),[0,1.08,.05],[.16,.36,.16]); part(w,G.ring(),mat(C.brass),[0,.02,-.08],[.3,.3,.4],[0,1.57,0]);
    } else {
      limb(g,'legL',-.14,.9,.22,.9,C.dark,C.dark); limb(g,'legR',.14,.9,.22,.9,C.dark,C.dark);
      part(b,G.taper(),mat(C.ochre),[0,.34,0],[.7,.72,.48],[Math.PI,0,0]); part(b,G.taper(),mat(0xa9722c),[0,-.26,0],[.98,.72,.82]); part(b,G.box(),mat(C.salt),[0,.1,.31],[.16,1,.06],[-.1,0,0]); part(b,G.cyl(),mat(C.leather),[0,.02,0],[.62,.1,.5]); part(b,G.box(),mat(trim),[.3,-.06,.28],[.18,.22,.12]);
      part(b,G.cyl(),mat(C.rose),[0,.72,0],[.46,.16,.42]);
      const h=piv(b,'head',0,.76,0); part(h,G.ball(),mat(C.skin),[0,.18,.02],[.36,.44,.36]); part(h,G.cone(),mat(C.salt),[0,-.02,.15],[.24,.36,.16],[Math.PI-.15,0,0]); part(h,G.cyl(),mat(C.dark),[0,.34,0],[1.02,.05,1.02],[.05,0,0]); part(h,G.taper(),mat(C.dark),[0,.52,0],[.52,.38,.52]); part(h,G.cyl(),mat(trim),[0,.4,0],[.54,.08,.54]);
      limb(b,'armL',-.4,.54,.24,.74,C.ochre,C.ochre); const r=limb(b,'armR',.4,.54,.24,.74,C.ochre,C.ochre);
      const w=piv(r,'wep',0,-.66,.08); w.rotation.x=.25; part(w,G.cyl(),mat(C.wood),[0,.35,0],[.08,2.2,.08]); part(w,G.cyl(),mat(C.brass),[0,1.42,0],[.36,.08,.36]); part(w,G.cyl(),mat(C.brass),[0,1.86,0],[.3,.08,.3]); part(w,G.cone(),mat(trim),[0,2,0],[.3,.22,.3]); part(w,G.gem(),mat(0xffd08a,{glow:1.3}),[0,1.6,0],[.24,.34,.24]); for(const a of [0,1.57,3.14,4.71]) part(w,G.box(),mat(C.brass),[Math.cos(a)*.15,1.64,Math.sin(a)*.15],[.03,.4,.03]);
      glow(w,0xffb060,1.5,0,1.62,0,.6);
    }
  });
}
function npcModel(k){
  const [coat,skin,hair]={maren:[0x9c4f45,C.skin,0x2b211d],fenn:[0x4b5a5e,C.skin2,0xd8d2c8],ysolde:[0x5e7f86,C.skin3,0xe8e2d8]}[k];
  return model('npc'+k,g=>{ limb(g,'legL',-.14,.8,.24,.8,C.dark,C.leather); limb(g,'legR',.14,.8,.24,.8,C.dark,C.leather); const b=piv(g,'body',0,.86,0);
    part(b,G.taper(),mat(coat),[0,.32,0],[.78,.7,.54],[Math.PI,0,0]); part(b,G.taper(),mat(coat),[0,-.22,0],[.9,.6,.74]); part(b,G.box(),mat(C.salt),[0,-.05,.3],[.44,.7,.08],[-.16,0,0]);
    const h=piv(b,'head',0,.72,0); part(h,G.ball(),mat(skin),[0,.2,.03],[.4,.46,.4]); part(h,G.ball(),mat(hair),[0,.3,-.07],[.48,.4,.44]); if(k==='ysolde') part(h,G.ball(),mat(hair),[0,.5,-.16],[.24,.22,.24]); if(k==='fenn') part(h,G.cone(),mat(hair),[0,-.02,.16],[.3,.4,.18],[3,0,0]);
    limb(b,'armL',-.42,.5,.22,.72,coat,skin); const r=limb(b,'armR',.42,.5,.22,.72,coat,skin); if(k==='fenn'){ const w=piv(r,'wep',0,-.66,.06); w.rotation.x=1.4; part(w,G.cyl(),mat(C.wood),[0,.2,0],[.06,.7,.06]); part(w,G.box(),mat(C.steel),[0,.55,0],[.18,.2,.36]); } });
}

/* ---------- things in the deep ---------- */
const crys=(p,m,x,y,z,s,rx=0,rz=0)=>part(p,G.gem(),m,[x,y,z],[s*.5,s*1.4,s*.5],[rx,x*3,rz]);
const BUILD = {
  crust(g){ const b=piv(g,'body',0,.42,0),sh=mat(0xe39a86),dk=mat(0x9c5548); part(b,G.ball(),sh,[0,.06,-.05],[1,.56,.86]); part(b,G.ball(),dk,[0,-.08,.04],[.86,.34,.8]); const cr=mat(0xffd9cc,{shine:80}); crys(b,cr,-.16,.38,-.16,.34,-.3,.3); crys(b,cr,.14,.42,-.1,.42,-.2,-.2); crys(b,cr,.02,.32,-.34,.28,-.8,0);
    for(const s of [-1,1]){ part(b,G.cyl(),dk,[s*.16,.24,.38],[.05,.2,.05]); part(b,G.ball(),mat(0xfff0b8,{glow:1}),[s*.16,.36,.39],[.11,.11,.11]);
      const a=piv(b,s<0?'armL':'armR',s*.4,.02,.3); part(a,G.cyl(),dk,[s*.06,0,.14],[.12,.34,.12],[1.4,0,0]); part(a,G.ball(),sh,[s*.04,.02,.42],[.32,.24,.44]); part(a,G.cone(),mat(0xffe5da),[s*.12,.02,.68],[.12,.3,.12],[1.57,0,0]); part(a,G.cone(),mat(0xffe5da),[-s*.06,.02,.66],[.1,.24,.1],[1.57,0,0]);
      const l=piv(g,s<0?'legL':'legR',s*.36,.4,0); for(let i=-1;i<2;i++) part(l,G.cone(),dk,[s*.24,-.14,i*.26-.05],[.09,.62,.09],[i*.3,0,s*2.5]); } },
  husk(g){ const cl=0x6a625c,sk=0xcfc3b7,cr=mat(0xf6e4da,{shine:90}); limb(g,'legL',-.17,.88,.26,.88,cl,sk); limb(g,'legR',.17,.88,.26,.88,cl,sk); const b=piv(g,'body',0,.9,0); b.rotation.x=.22;
    part(b,G.taper(),mat(cl),[0,.36,0],[.8,.76,.5],[Math.PI,0,0]); part(b,G.box(),mat(0x8b7a5c),[-.18,.36,.2],[.09,.7,.12]); part(b,G.box(),mat(0x8b7a5c),[.18,.36,.2],[.09,.7,.12]); crys(b,cr,-.42,.74,-.06,.5,-.2,.6); crys(b,cr,-.26,.86,-.14,.62,-.3,.25); crys(b,cr,-.5,.52,-.12,.34,0,1.1); crys(b,cr,.1,.6,-.3,.4,-1,0);
    const h=piv(b,'head',.04,.76,.06); part(h,G.ball(),mat(sk),[0,.18,.02],[.36,.44,.36]); part(h,G.dome(),mat(C.brass),[0,.26,0],[.5,.42,.5]); part(h,G.cyl(),mat(C.brass),[0,.27,.04],[.6,.04,.62]); part(h,G.box(),mat(0x2b2624),[0,.05,.17],[.18,.12,.06]); for(const s of [-1,1]) part(h,G.ball(),mat(0xffb59d,{glow:1.4}),[s*.08,.19,.18],[.075,.06,.05]);
    limb(b,'armL',-.46,.56,.2,.84,sk,sk); const r=limb(b,'armR',.46,.56,.2,.84,cl,sk), w=piv(r,'wep',0,-.78,.06); w.rotation.x=1.3; part(w,G.cyl(),mat(C.wood),[0,.3,0],[.07,1.2,.07]); part(w,G.cone(),mat(C.iron),[0,.84,.26],[.13,.56,.13],[1.75,0,0]); part(w,G.cone(),mat(C.iron),[0,.84,-.24],[.13,.46,.13],[-1.75,0,0]); },
  polyp(g){ const b=piv(g,'body',0,0,0),m=mat(0x3f8f7d),d=mat(0x2b6256); part(b,G.taper(),d,[0,.14,0],[1.2,.3,1.2]); part(b,G.taper(),m,[0,.62,0],[.78,.9,.78]); part(b,G.cyl(),mat(0xbff2dc),[0,1.08,0],[.66,.1,.66]); part(b,G.ball(),mat(0x9dffd4,{glow:1.2}),[0,1.18,0],[.42,.36,.42]); glow(b,0x6fffc8,1.8,0,1.25,0,.45);
    for(let i=0;i<8;i++){ const a=i/8*6.283,t=piv(b,'t'+i,Math.cos(a)*.3,1.06,Math.sin(a)*.3); t.rotation.set(Math.sin(a)*.75,0,-Math.cos(a)*.75); part(t,G.cone(),mat(0x6fc7a9),[0,.32,0],[.15,.72,.15]); part(t,G.ball(),mat(0xf6c3b2),[0,.68,0],[.11,.11,.11]); } },
  drift(g){ const b=piv(g,'body',0,1.35,0); part(b,G.dome(),mat(0x9be6f5,{glow:.35,op:.62,smooth:1}),[0,0,0],[1.15,1.3,1.15]); part(b,G.dome(),mat(0xf4b7c0,{glow:.5}),[0,.02,0],[.6,.8,.6]); part(b,G.ring(),mat(0xd8fbff,{glow:.8}),[0,.01,0],[1.12,1.12,.9],[1.57,0,0]); glow(b,0x6fd8ff,2.6,0,.2,0,.4);
    for(let i=0;i<6;i++){ const a=i/6*6.283,t=piv(b,'t'+i,Math.cos(a)*.36,0,Math.sin(a)*.36); part(t,G.cone(),mat(0xa9e8f2,{glow:.3}),[0,-.5,0],[.1,1,.1],[Math.PI,0,0]); } },
  shard(g){ const b=piv(g,'body',0,.8,0),hd=mat(0x6d5a58),cr=mat(0xffc4b2,{shine:90}); part(b,G.ball(),hd,[0,.02,-.1],[1.05,.95,1.7]); part(b,G.ball(),mat(0x57474a),[0,.1,.5],[.95,.95,.9]); for(let i=0;i<9;i++) crys(b,cr,(i%3-1)*.3,.5-(Math.abs(i%3-1)*.08),.5-(i/3|0)*.5,.62-(i/3|0)*.08,-.45,(i%3-1)*-.5);
    const h=piv(b,'head',0,-.02,.95); part(h,G.ball(),hd,[0,0,0],[.62,.58,.7]); part(h,G.box(),mat(0x3f3436),[0,-.1,.36],[.34,.26,.3]); for(const s of [-1,1]){ part(h,G.gem(),cr,[s*.24,-.04,.5],[.14,.6,.14],[1.1,0,s*-.3]); part(h,G.ball(),mat(0xffa27a,{glow:1.4}),[s*.2,.14,.26],[.09,.08,.08]); }
    for(const [n,x,z] of [['legL',-.32,.45],['legR',.32,.45],['armL',-.32,-.55],['armR',.32,-.55]]){ const l=piv(g,n,x,.7,z); part(l,G.taper(),hd,[0,-.34,0],[.34,.7,.36],[Math.PI,0,0]); } },
  tally(g){ const b=piv(g,'body',0,.2,0),rb=mat(0x3d4340),rl=mat(0x59615c); part(b,G.taper(),rb,[0,.7,0],[1.05,1.5,.95]); part(b,G.taper(),rl,[0,1.55,0],[.86,.6,.52],[Math.PI,0,0]); part(b,G.box(),mat(C.brass),[0,.8,.36],[.2,1.3,.05],[-.16,0,0]);
    const h=piv(b,'head',0,1.9,.05); part(h,G.cone(),rb,[0,.28,-.05],[.62,.86,.62]); part(h,G.ball(),mat(C.bone),[0,.12,.1],[.32,.42,.3]); for(const s of [-1,1]) part(h,G.ball(),mat(0xffe08a,{glow:1.5}),[s*.07,.15,.24],[.07,.05,.04]);
    const l=limb(b,'armL',-.44,1.72,.24,.84,0x3d4340,C.bone); part(l,G.box(),mat(C.leather),[.1,-.86,.16],[.5,.08,.62]); part(l,G.box(),mat(C.salt),[.1,-.81,.16],[.44,.05,.56]); limb(b,'armR',.44,1.72,.24,.84,0x3d4340,C.bone);
    const o=piv(b,'orbit',0,1.5,0); for(let i=0;i<6;i++){ const a=i/6*6.283; part(o,G.ball(),mat(0xffd27a,{glow:.9}),[Math.cos(a)*.95,Math.sin(a*2)*.12,Math.sin(a)*.95],[.15,.15,.15]); } },
  overseer(g){ const cr=mat(0xffc9ba,{shine:90}); limb(g,'legL',-.24,.9,.4,.9,0x3b3533,0x2c2726); limb(g,'legR',.24,.9,.4,.9,0x3b3533,0x2c2726); const b=piv(g,'body',0,.92,0); b.rotation.x=.14;
    part(b,G.taper(),mat(0x7c3f38),[0,.44,0],[1.24,.9,.82],[Math.PI,0,0]); part(b,G.taper(),mat(0x5d2f2b),[0,-.12,0],[.98,.5,.8]); for(let i=0;i<4;i++) part(b,G.ball(),mat(C.brass),[.12,.12+i*.2,.36],[.09,.09,.06]); part(b,G.ring(),mat(C.iron),[0,.4,0],[1.36,1.2,2],[1.2,0,.4]);
    crys(b,cr,-.6,.92,-.05,.8,0,.6); crys(b,cr,-.36,1.02,-.2,.95,-.4,.2); crys(b,cr,-.74,.62,-.1,.5,0,1.2); part(b,G.dome(),mat(C.iron),[.56,.72,0],[.6,.5,.62],[0,0,-.4]);
    const h=piv(b,'head',0,.92,.08); part(h,G.gem(),mat(0xff9d7e,{glow:.9}),[0,.18,0],[.34,.52,.34]); for(let i=0;i<6;i++){ const a=i/6*6.283; part(h,G.box(),mat(C.iron),[Math.cos(a)*.27,.2,Math.sin(a)*.27],[.045,.62,.045]); } part(h,G.cyl(),mat(C.iron),[0,-.08,0],[.64,.08,.64]); part(h,G.taper(),mat(C.dark),[0,.62,0],[.56,.36,.56]); part(h,G.cyl(),mat(C.dark),[0,.5,0],[.86,.06,.86]); glow(h,0xff8c66,1.6,0,.2,0,.6);
    limb(b,'armL',-.66,.62,.34,.96,0x7c3f38,0x2c2726); const r=limb(b,'armR',.66,.62,.34,.96,0x7c3f38,0x2c2726), w=piv(r,'wep',0,-.9,.08); w.rotation.x=1.2; part(w,G.cyl(),mat(C.wood),[0,.4,0],[.1,1.9,.1]); part(w,G.cyl(),mat(C.brass),[0,1.35,0],[.62,.7,.62]); part(w,G.gem(),mat(0xffb08f,{glow:.7}),[0,1.75,0],[.4,.4,.4]); },
  mother(g){ const sh=mat(0x3f8d88),dk=mat(0x1f4d4e),cr=mat(0xbff7ee,{shine:90}),b=piv(g,'body',0,.62,0); part(b,G.ball(),dk,[0,0,0],[1.7,.6,1.5]); part(b,G.dome(),sh,[0,.08,-.05],[1.9,1.9,1.7]); part(b,G.ring(),mat(0xf0b9a8),[0,.12,-.05],[1.86,1.66,1.6],[1.57,0,0]);
    for(let i=0;i<9;i++){ const a=i/9*6.283; crys(b,cr,Math.cos(a)*.62,.72,Math.sin(a)*.56-.05,.42,Math.sin(a)*.7,-Math.cos(a)*.7); }
    for(let i=0;i<8;i++){ const a=i/8*6.283,t=piv(b,'t'+i,Math.cos(a)*.26,.98,Math.sin(a)*.26-.05); t.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6); part(t,G.cone(),mat(0xf0b9a8),[0,.34,0],[.14,.8,.14]); part(t,G.ball(),mat(0x9ffff0,{glow:1}),[0,.74,0],[.12,.12,.12]); }
    const h=piv(b,'head',0,.04,.74); for(let i=0;i<4;i++) part(h,G.ball(),mat(0xdffff6,{glow:1.2}),[-.27+i*.18,.1+(i%3?.06:0),.02],[.12,.12,.08]); for(const s of [-1,1]) part(h,G.cone(),cr,[s*.12,-.12,.08],[.1,.34,.1],[2.6,0,s*.3]); glow(b,0x6ff0dc,2.6,0,1.1,0,.45);
    for(const s of [-1,1]){ const a=piv(b,s<0?'armL':'armR',s*.8,.02,.42); part(a,G.cyl(),dk,[s*.12,0,.2],[.2,.6,.2],[1.3,0,s*-.3]); part(a,G.ball(),sh,[s*.14,.06,.66],[.6,.46,.76]); part(a,G.cone(),cr,[s*.28,.06,1.08],[.2,.56,.2],[1.57,0,0]); part(a,G.cone(),cr,[-s*.02,.06,1.04],[.17,.46,.17],[1.57,0,0]);
      const l=piv(g,s<0?'legL':'legR',s*.72,.6,0); for(let i=-1;i<2;i++) part(l,G.cone(),dk,[s*.38,-.2,i*.42-.1],[.15,.95,.15],[i*.3,0,s*2.5]); } },
  bell(g){ const br=mat(0x9a7a45),dk=mat(0x5e4a2c),b=piv(g,'body',0,.75,0); part(b,G.taper(),br,[0,.75,0],[1.5,1.2,1.5]); part(b,G.taper(),br,[0,.12,0],[2,.36,2]); part(b,G.dome(),br,[0,1.34,0],[.92,.7,.92]); part(b,G.cyl(),dk,[0,.32,0],[1.7,.08,1.7]); part(b,G.cyl(),dk,[0,1.08,0],[1.16,.08,1.16]); part(b,G.ring(),dk,[0,1.8,0],[.5,.5,1.2]);
    for(let i=0;i<7;i++){ const a=i/7*6.283+.3; crys(b,mat(0xf7ead2,{shine:90}),Math.cos(a)*.78,.45+(i%3)*.3,Math.sin(a)*.78,.44,Math.sin(a)*1.1,-Math.cos(a)*1.1); }
    const h=piv(b,'head',0,.72,.6); part(h,G.ball(),mat(0x1c1510),[0,0,0],[.66,.52,.3]); part(h,G.ball(),mat(0xffe08a,{glow:1.3}),[0,0,.1],[.3,.36,.2]); glow(h,0xffc860,1.7,0,0,.2,.6);
    const c=piv(b,'clap',0,.2,0); part(c,G.cyl(),dk,[0,-.2,0],[.1,.6,.1]); part(c,G.ball(),mat(0xffd27a,{glow:.8}),[0,-.52,0],[.36,.36,.36]);
    for(const s of [-1,1]){ const a=piv(b,s<0?'armL':'armR',s*.8,.9,.1); for(let i=0;i<5;i++) part(a,G.ring(),mat(C.iron),[s*(.14+i*.06),-.1-i*.2,.05*i],[.26,.34,.9],[0,i%2?1.57:0,0]); part(a,G.gem(),mat(0xf7ead2),[s*.42,-1.1,.3],[.34,.6,.34],[2.8,0,0]); } }
};
const SCALE = { overseer:2.1, mother:2, bell:1.75 };
function monsterModel(k){ const m=model('mon'+k,g=>BUILD[k](g)); m.g.scale.setScalar(SCALE[k]||1); return m; }

/* ---------- props ---------- */
const PROPS = {
  barrel(g){ part(g,G.cyl(),mat(0x7d583b),[0,.5,0],[.8,1,.8]); part(g,G.cyl(),mat(C.iron),[0,.24,0],[.85,.09,.85]); part(g,G.cyl(),mat(C.iron),[0,.78,0],[.85,.09,.85]); part(g,G.cyl(),mat(C.salt),[0,1,0],[.66,.05,.66]); },
  chest(g){ part(g,G.box(),mat(0x6d4a33),[0,.3,0],[1.2,.6,.76]); for(const s of [-.46,0,.46]) part(g,G.box(),mat(C.brass),[s,.3,0],[.1,.62,.8]); const l=piv(g,'lid',0,.6,-.38); part(l,G.box(),mat(0x7d583b),[0,.12,.38],[1.24,.24,.8]); part(l,G.box(),mat(C.brass),[0,.06,.8],[.24,.26,.07]); },
  lamp(g){ part(g,G.cyl(),mat(C.iron),[0,.1,0],[.5,.2,.5]); part(g,G.box(),mat(C.wood),[0,1,0],[.14,1.9,.14]); part(g,G.box(),mat(C.wood),[.2,1.85,0],[.6,.1,.1]); part(g,G.cyl(),mat(C.iron),[.42,1.72,0],[.3,.06,.3]); part(g,G.cyl(),mat(C.iron),[.42,1.32,0],[.3,.06,.3]); },
  crystal(g){ for(const [x,z,s,a,b] of [[0,0,1.1,0,0],[.36,.1,.75,.1,-.5],[-.34,.16,.66,.2,.5],[.08,.4,.55,.7,0],[-.1,-.32,.7,-.5,.1]]) part(g,G.gem(),mat(0xffffff),[x,s*.45,z],[s*.42,s,s*.42],[a,s*9,b]); },
  cart(g){ part(g,G.box(),mat(C.iron),[0,.62,0],[1,.56,1.5]); part(g,G.box(),mat(C.dark),[0,.92,0],[1.12,.08,1.62]); for(let i=0;i<7;i++) part(g,G.gem(),mat(C.salt),[(i%3-1)*.28,.98,(i%4-1.5)*.32],[.34,.36,.34],[i,i*2,i]); for(const x of [-.5,.5]) for(const z of [-.45,.45]) part(g,G.cyl(),mat(C.dark),[x,.24,z],[.46,.1,.46],[0,0,1.57]); },
  shrine(g){ part(g,G.cyl(),mat(0x9b9186),[0,.14,0],[1.5,.28,1.5]); part(g,G.taper(),mat(0xb9ab99),[0,.62,0],[.6,.8,.6]); part(g,G.dome(),mat(0xb9ab99),[0,1.22,0],[1,.5,1],[Math.PI,0,0]); },
  stairs(g){ for(let i=0;i<5;i++) part(g,G.box(),mat(0x8d8378),[0,.02-i*.0,.9-i*.42],[1.9,.12+(4-i)*.02,.36]); part(g,G.box(),mat(0x0c0a0a),[0,.06,-.35],[1.7,.06,1.9]); for(const s of [-1,1]){ part(g,G.box(),mat(C.wood),[s*1.05,1.1,-1],[.24,2.2,.24]); part(g,G.box(),mat(0x6b5f56),[s*1.08,.2,0],[.24,.4,2.2]); } part(g,G.box(),mat(C.wood),[0,2.2,-1],[2.5,.26,.28]); },
  lift(g){ for(const x of [-1.3,1.3]) for(const z of [-1.3,1.3]) part(g,G.box(),mat(C.wood),[x*(1),2.6,z],[.24,5.4,.24],[z*-.07,0,x*.07]); part(g,G.box(),mat(C.wood),[0,5.2,0],[2.8,.24,2.8]); part(g,G.cyl(),mat(C.iron),[0,5.9,0],[1.6,.16,1.6],[1.57,0,0]); part(g,G.cyl(),mat(C.wood),[0,5.9,0],[1.1,.2,1.1],[1.57,0,0]); part(g,G.box(),mat(C.iron),[0,.16,0],[2.1,.3,2.1]); for(const x of [-1,1]) for(const z of [-1,1]) part(g,G.box(),mat(C.brass),[x,1.2,z],[.08,2.1,.08]); part(g,G.box(),mat(C.brass),[0,2.25,0],[2.1,.1,2.1]); part(g,G.cyl(),mat(C.dark),[0,4,0],[.05,3.6,.05]); for(const y of [1.6,3.2]) part(g,G.box(),mat(C.wood),[0,y,-1.42],[3,.14,.12],[0,0,.5]); },
  house(g){ part(g,G.box(),mat(0xb8ada0),[0,1.4,0],[5.4,2.8,3.4]); part(g,G.box(),mat(0x6d767a),[0,.25,0],[5.6,.5,3.6]); for(const x of [-2.65,-.9,.9,2.65]) part(g,G.box(),mat(C.wood),[x,1.5,1.72],[.18,2.7,.1]); part(g,G.box(),mat(C.wood),[0,2.75,1.72],[5.5,.2,.12]); part(g,G.roof(),mat(0x4d6367),[0,2.75,0],[4.4,1.9,6],[0,1.57,0]); part(g,G.box(),mat(C.leather),[0,1,1.74],[1,2,.1]); for(const x of [-1.8,1.8]){ part(g,G.box(),mat(0xffcf8a,{glow:.9}),[x,1.6,1.73],[.8,.8,.06]); part(g,G.box(),mat(C.wood),[x,1.6,1.78],[.07,.86,.05]); part(g,G.box(),mat(C.wood),[x,1.6,1.78],[.86,.07,.05]); } part(g,G.box(),mat(0x7f7a74),[1.7,4.2,-.4],[.7,1.8,.7]); },
  stall(g){ part(g,G.box(),mat(C.wood),[0,.5,0],[2.6,1,.9]); for(const x of [-1.3,1.3]) part(g,G.box(),mat(C.wood),[x,1.3,-.5],[.12,2.6,.12]); for(let i=0;i<5;i++) part(g,G.box(),mat(i%2?C.salt:0xb8604f),[-1.16+i*.58,2.5,0],[.58,.07,1.7],[.3,0,0]); part(g,G.ball(),mat(C.rose),[-.8,1.15,0],[.3,.3,.3]); part(g,G.cyl(),mat(C.oil),[-.2,1.2,.1],[.22,.4,.22]); part(g,G.box(),mat(C.brass),[.6,1.14,0],[.5,.24,.4]); },
  forge(g){ part(g,G.box(),mat(0x6d767a),[0,.5,0],[1.6,1,1.3]); part(g,G.box(),mat(0xff9a5c,{glow:1.1}),[0,1.02,0],[1.1,.08,.8]); part(g,G.taper(),mat(0x59666b),[0,2,-.3],[1.4,1.4,1]); part(g,G.cyl(),mat(C.wood),[1.7,.3,.3],[.6,.6,.6]); part(g,G.box(),mat(C.iron),[1.7,.75,.3],[.8,.24,.36]); glow(g,0xff8c4c,3,0,1.2,.2,.5); },
  salt(g){ part(g,G.cone(),mat(0xf6ebe4),[0,.7,0],[2.8,1.4,2.8]); part(g,G.cone(),mat(0xeed9d0),[1,.4,.5],[1.7,.8,1.7]); part(g,G.box(),mat(C.wood),[-.7,.9,.6],[.07,1.7,.07],[.3,0,.4]); },
  boat(g){ part(g,G.ball(),mat(0x7d583b),[0,.3,0],[1.3,.8,3.2]); part(g,G.box(),mat(0x3a2a20),[0,.56,0],[.86,.3,2.2]); part(g,G.box(),mat(C.salt),[0,.66,.3],[1.1,.08,.3]); },
  fire(g){ for(let i=0;i<8;i++){ const a=i/8*6.283; part(g,G.ball(),mat(0x6d767a),[Math.cos(a)*.6,.12,Math.sin(a)*.6],[.34,.28,.34]); } for(let i=0;i<4;i++) part(g,G.cyl(),mat(C.leather),[0,.24,0],[.14,1,.14],[1.2,i*.8,0]); for(const [x,z,s] of [[0,0,1],[.16,.1,.7],[-.15,.08,.75]]) part(g,G.cone(),mat(0xff8a3c,{glow:1}),[x,.3+s*.35,z],[.34*s,s*.95,.34*s]); glow(g,0xff8c3c,4,0,.7,0,.5); },
  bones(g){ for(let i=0;i<5;i++) part(g,G.cyl(),mat(C.bone),[Math.sin(i*2)*.4,.05,Math.cos(i*3)*.4],[.07,.5,.07],[1.57,0,i*1.3]); part(g,G.ball(),mat(C.bone),[.1,.14,.1],[.28,.28,.32]); }
};
const prop = k => model('prop'+k,g=>PROPS[k](g));

/* ---------- movement of the models ---------- */
function animate(e,dt,t){
  const p=e.mod.p,k=e.kind,w=e.walk||0; e.ph=(e.ph||0)+dt*(e.hero?11:k==='crust'?17:8)*w; const s=Math.sin(e.ph)*w;
  if(p.legL&&k!=='crust'&&k!=='mother'){ p.legL.rotation.x=s*.8; p.legR.rotation.x=-s*.8; } else if(p.legL){ p.legL.rotation.y=s*.35; p.legR.rotation.y=s*.35; }
  const a=e.anim||0; // 0..1 through a strike
  const lift = a? (a<.45? a/.45 : 1-(a-.45)/.55) : 0, blow = a? (a<.45? -a/.45*1.9 : -1.9+Math.min(1,(a-.45)/.16)*2.8) : 0;
  if(k==='shard'){ p.armL.rotation.x=-s*.8; p.armR.rotation.x=s*.8; p.body.rotation.x=a?.14*lift:0; p.head.rotation.x=a?.5*lift:Math.sin(t*2)*.05; return; }
  if(k==='polyp'||k==='mother'||k==='drift') for(let i=0;i<8;i++){ const q=p['t'+i]; if(!q) break; const b=q.userData.b||(q.userData.b=[q.rotation.x,q.rotation.z]); q.rotation.x=b[0]*(1-lift*.6)+Math.sin(t*2.2+i)*.14; q.rotation.z=b[1]*(1-lift*.6)+Math.cos(t*2+i)*.14; }
  if(k==='polyp'){ p.body.scale.set(1-lift*.08,1+lift*.16,1-lift*.08); return; }
  if(k==='drift'){ p.body.position.y=1.35+Math.sin(t*2+e.seed)*.16; const q=1+Math.sin(t*4+e.seed)*.06+lift*.15; p.body.scale.set(q,2-q,q); return; }
  if(k==='bell'){ p.body.position.y=.95+Math.sin(t*1.5)*.12; p.body.rotation.z=Math.sin(t*1.7)*.08+(a?Math.sin(a*12)*.2:0); p.clap.rotation.z=Math.sin(t*3)*.6; p.armL.rotation.x=-lift*1.6; p.armR.rotation.x=-lift*1.6; return; }
  if(k==='crust'||k==='mother'){ p.body.position.y=(k==='crust'?.42:.62)+Math.abs(s)*.05; p.armL.rotation.y=.2+blow*.4; p.armR.rotation.y=-.2-blow*.4; p.armL.rotation.x=p.armR.rotation.x=-lift*.8; return; }
  if(p.orbit){ p.orbit.rotation.y=t*1.5; p.body.position.y=.24+Math.sin(t*2)*.07; p.armR.rotation.x=-lift*2.6; p.armL.rotation.x=-.9; return; }
  if(p.body&&e.hero) p.body.position.y=.92+Math.abs(s)*.06+Math.sin(t*2.2)*.012;
  if(!p.armL) return;
  p.armL.rotation.x=-s*.6; p.armR.rotation.x=s*.45-.15;
  if(e.hero==='harpooner'){ p.armR.rotation.x=-.35+s*.1-lift*1.1; p.armL.rotation.x=-.5-lift*1; p.wep.rotation.x=1.35+lift*.2; }
  else if(e.hero==='lampwright'){ p.armR.rotation.x=-.45+s*.12-lift*1; p.wep.rotation.x=.5+lift*.6; p.armL.rotation.x=-s*.5-lift*1.5; }
  else if(a){ p.armR.rotation.x=blow-.3; p.armL.rotation.x=blow*.8; if(e.hero) p.body.rotation.y=(a<.45?.5*a/.45:.5-Math.min(1,(a-.45)/.2)*.9)*(a>.85?(1-a)/.15:1); }
  else if(e.hero) p.body.rotation.y=0;
}

/* ---------- sound ---------- */
const Snd = { on:true, ctx:null,
  start(){ if(this.ctx||!this.on) return; try{ const A=this.ctx=new (window.AudioContext||window.webkitAudioContext)(); this.out=A.createGain(); this.out.gain.value=.5; const c=A.createDynamicsCompressor(); this.out.connect(c); c.connect(A.destination); const n=A.sampleRate,b=this.nb=A.createBuffer(1,n,n),d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
      this.dl=A.createDelay(1); this.dl.delayTime.value=.42; const f=A.createGain(); f.gain.value=.45; this.dl.connect(f); f.connect(this.dl); this.dl.connect(this.out); this.bed(); }catch(e){ this.ctx=null; } },
  bed(){ const A=this.ctx,s=A.createBufferSource(); s.buffer=this.nb; s.loop=true; const f=A.createBiquadFilter(); f.type='lowpass'; f.frequency.value=170; const g=A.createGain(); g.gain.value=.13; s.connect(f); f.connect(g); g.connect(this.out); s.start(); this.note(); },
  note(){ clearTimeout(this.nt); this.nt=setTimeout(()=>{ if(this.ctx&&this.on&&!document.hidden){ const sc=this.town?[196,220,261.6,293.7,392]:[73.4,82.4,110,116.5,146.8,155.6]; const n=sc[Math.random()*sc.length|0]; this.tone(n,n,2.6,'sine',.09,1); if(Math.random()<.4) this.tone(n*1.5,n*1.5,2,'triangle',.03,1); } this.note(); },1600+Math.random()*3200); },
  tone(a,b,d,type='sine',v=.2,wet=0,at=0){ if(!this.ctx||!this.on) return; const A=this.ctx,t=A.currentTime+at,o=A.createOscillator(),g=A.createGain(); o.type=type; o.frequency.setValueAtTime(a,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+d); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v,t+Math.min(.06,d*.2)); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(this.out); if(wet) g.connect(this.dl); o.start(t); o.stop(t+d+.05); },
  hiss(f,d,v=.2,q=1,type='bandpass'){ if(!this.ctx||!this.on) return; const A=this.ctx,t=A.currentTime,s=A.createBufferSource(); s.buffer=this.nb; const b=A.createBiquadFilter(); b.type=type; b.frequency.setValueAtTime(f,t); b.frequency.exponentialRampToValueAtTime(f*.4,t+d); b.Q.value=q; const g=A.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(b); b.connect(g); g.connect(this.out); s.start(t,Math.random()*.5,d+.05); },
  last:{}, play(k){ const n=performance.now(); if(n-(this.last[k]||0)<45) return; this.last[k]=n; const s=this;
    ({ swing(){s.hiss(900,.16,.16)}, hit(){s.hiss(420,.12,.4,.8);s.tone(130,60,.12,'triangle',.3)}, crit(){s.hiss(1400,.16,.4);s.tone(220,60,.2,'square',.12)}, shoot(){s.hiss(2600,.09,.2,2);s.tone(420,180,.08,'triangle',.14)}, fire(){s.hiss(700,.26,.26,.6);s.tone(300,120,.2,'sawtooth',.05)}, boom(){s.hiss(300,.6,.7,.5,'lowpass');s.tone(90,30,.5,'sine',.5)}, hurt(){s.tone(170,85,.18,'sawtooth',.13);s.hiss(300,.1,.3)}, die(){s.hiss(1200,.35,.2,1.5);s.tone(240,50,.35,'triangle',.16)}, coin(){s.tone(1300,1300,.07,'triangle',.09);s.tone(1750,1750,.12,'triangle',.08,0,.05)}, item(){s.tone(520,520,.1,'triangle',.12);s.tone(780,780,.18,'triangle',.1,1,.08)}, relic(){[392,494,587,784].forEach((f,i)=>s.tone(f,f,.7,'triangle',.13,1,i*.1))}, drink(){s.tone(300,620,.16,'sine',.2);s.tone(380,800,.16,'sine',.16,0,.12)}, level(){[262,330,392,523,659].forEach((f,i)=>s.tone(f,f,.6,'triangle',.15,1,i*.08))}, click(){s.tone(640,480,.05,'triangle',.08)}, no(){s.tone(170,140,.12,'square',.05)}, toll(){[98,196,247,331].forEach((f,i)=>s.tone(f,f*.99,3,'sine',.2/(i+1),1))}, crack(){s.hiss(1800,.2,.35,1);s.hiss(500,.2,.3)}, step(){s.hiss(260,.06,.05,1)} })[k]?.(); }
};
