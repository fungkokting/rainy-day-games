/* Small shared helpers for the newer games: saving, sound and seeded random numbers. */
(function () {
  let ac = null, out = null, buf = null, muted = false;
  const Kit = {
    store(key, def) { let d = def; try { d = Object.assign(def, JSON.parse(localStorage.getItem(key) || '{}')); } catch (e) {} return [d, () => { try { localStorage.setItem(key, JSON.stringify(d)); } catch (e) {} }]; },
    rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    today() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
    calm: matchMedia('(prefers-reduced-motion:reduce)').matches,
    get ac() { return ac; }, get out() { return out; }, get noise() { return buf; },
    audio() { // call from a tap or key press
      if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .6; out.connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const b = buf.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } return ac;
    },
    mute(m) { muted = !!m; if (out) out.gain.value = m ? 0 : .6; },
    tone(f, to, d, v, type, at) { if (!ac) return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .03); },
    hiss(f, to, d, v, type, at) { if (!ac) return; const t = at || ac.currentTime, n = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = buf; q.type = type || 'bandpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(q).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + d + .02); },
    buzz(p) { if (!muted && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
  window.Kit = Kit;
})();
