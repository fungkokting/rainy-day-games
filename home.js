/* Adds the "All games" button to a game's own menu.
   Inside the app it tells the home screen to close the game. Opened by itself, it is a plain link back. */
(function () {
  const me = document.currentScript, a = document.createElement('a');
  a.href = '../../index.html'; a.setAttribute('aria-label', 'All games'); a.title = 'All games';
  a.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>';
  a.style.cssText = 'display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:12px;background:#141414d9;color:#fff;pointer-events:auto;touch-action:manipulation;' + (me.dataset.css || 'position:absolute;top:14px;right:14px;z-index:5');
  a.addEventListener('click', e => { if (parent !== self) { e.preventDefault(); parent.postMessage('rainy-day:home', '*'); } });
  const box = document.querySelector(me.dataset.into); if ('first' in me.dataset) box.prepend(a); else box.append(a);
})();
