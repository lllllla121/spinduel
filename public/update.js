/* Spinduel — "what's new" pop-up shown when someone opens the site.
   Shows once per browser for each update. Change UPDATE_ID to show it again after a future update. */
(function () {
  const UPDATE_ID = 'update-bots-levels';
  const NEW_GAMES = [['🤖', 'Bot opponents'], ['🏅', 'Levels & stats'], ['🎯', 'Practice any game'], ['🚫', 'Ban a game'], ['⚡', 'Chaos rounds'], ['📤', 'Share your win'],
    ['🔁', 'Rejoin after a disconnect'], ['🎉', 'Party: teams, chat & 8 more games'], ['📲', 'Install as an app']];

  try { if (localStorage.getItem('sd-seen-update') === UPDATE_ID) return; } catch (e) { /* storage blocked: just show it */ }

  const css = `
  .upd-back{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;background:rgba(5,5,16,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:updFade .25s ease}
  .upd-card{position:relative;width:min(100%,460px);padding:34px 28px 26px;border-radius:26px;text-align:center;background:linear-gradient(160deg,#1a1840,#0f0f26);border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px -20px rgba(124,92,255,.7),0 0 0 1px rgba(255,79,216,.15) inset;animation:updPop .45s cubic-bezier(.2,1.5,.4,1)}
  .upd-card::before{content:'';position:absolute;inset:-2px;border-radius:28px;padding:2px;background:linear-gradient(120deg,var(--cyan),var(--violet),var(--pink),var(--gold),var(--cyan));background-size:300% 100%;animation:updGlow 4s linear infinite;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
  .upd-badge{display:inline-block;padding:5px 12px;border-radius:99px;font:700 12px var(--mono);letter-spacing:.12em;color:#0a0a18;background:var(--gold);transform:rotate(-3deg)}
  .upd-emoji{font-size:54px;margin:12px 0 4px;animation:updBounce 1.6s ease-in-out infinite}
  .upd-title{margin:0 0 18px;font:800 clamp(26px,6vw,36px)/1.1 var(--display);background:linear-gradient(100deg,var(--cyan),#b3a4ff 50%,var(--pink));-webkit-background-clip:text;background-clip:text;color:transparent}
  .upd-list{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:0 0 22px}
  .upd-list span{padding:6px 11px;border-radius:99px;font-size:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);opacity:0;animation:updIn .4s ease forwards}
  .upd-x{position:absolute;top:12px;right:14px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
  .upd-card .btn{width:100%}
  .upd-card .upd-theme{margin-top:10px}
  @keyframes updFade{from{opacity:0}} @keyframes updPop{from{opacity:0;transform:scale(.8) translateY(20px)}}
  @keyframes updGlow{to{background-position:300% 0}} @keyframes updBounce{50%{transform:translateY(-8px) rotate(6deg)}}
  @keyframes updIn{from{opacity:0;transform:translateY(8px)}to{opacity:1}}
  @media (prefers-reduced-motion:reduce){.upd-back *,.upd-back{animation:none!important;opacity:1!important}}`;

  function show() {
    const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    const back = document.createElement('div');
    back.className = 'upd-back';
    back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'upd-title');
    back.innerHTML = `<div class="upd-card">
        <button class="upd-x" aria-label="Close">✕</button>
        <span class="upd-badge">NEW UPDATE</span>
        <div class="upd-emoji">🎉</div>
        <h2 class="upd-title" id="upd-title">vary knew updait, hope ets gud, half phun</h2>
        <div class="upd-list">${NEW_GAMES.map(([i, n], k) => `<span style="animation-delay:${0.25 + k * 0.07}s">${i} ${n}</span>`).join('')}</div>
        <button class="btn primary xl upd-go">Let's go!</button>
        <button class="btn upd-theme">🎯 Try practice mode</button>
      </div>`;
    document.body.appendChild(back);
    const close = () => {
      try { localStorage.setItem('sd-seen-update', UPDATE_ID); } catch (e) { /* ignore */ }
      document.removeEventListener('keydown', onKey);
      back.style.transition = 'opacity .2s'; back.style.opacity = '0';
      setTimeout(() => back.remove(), 200);
    };
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') close(); };
    back.querySelector('.upd-go').addEventListener('click', close);
    back.querySelector('.upd-x').addEventListener('click', close);
    back.querySelector('.upd-theme').addEventListener('click', () => { close(); setTimeout(() => { const t = document.querySelector('#btn-practice'); if (t) t.click(); }, 260); });
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    document.addEventListener('keydown', onKey);
    setTimeout(() => back.querySelector('.upd-go').focus(), 50);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
