/* Spinduel extras: levels & stats (saved in this browser), practice picker, share card, install-as-app. */
(function () {
  const SD = (window.SD = window.SD || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s) => document.querySelector(s);
  const KEY = 'sd-profile';

  // ---------------------------------------------------------------- levels & stats
  const TITLES = [[1, 'Rookie Spinner'], [3, 'Wheel Warmer'], [5, 'Duelist'], [8, 'Sharpshooter'], [12, 'Roulette Royal'], [16, 'Grandmaster'], [20, 'Legend of the Wheel'], [30, 'Spin God']];
  const blank = () => ({ xp: 0, matches: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, botWins: 0, roundsWon: 0, roundsPlayed: 0, games: {} });
  function load() { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return blank(); } }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage blocked */ } }
  const need = (lvl) => 100 + (lvl - 1) * 40;
  function levelOf(xp) {
    let lvl = 1, rest = xp;
    while (rest >= need(lvl)) { rest -= need(lvl); lvl++; }
    const title = TITLES.filter(([l]) => lvl >= l).pop()[1];
    return { lvl, cur: rest, need: need(lvl), title };
  }
  function bestWorst(p) {
    const list = Object.entries(p.games).map(([k, g]) => ({ k, n: g.w + g.l + g.d, rate: g.w / Math.max(1, g.w + g.l + g.d) })).filter((g) => g.n >= 2);
    list.sort((a, b) => b.rate - a.rate || b.n - a.n);
    return { best: list[0], worst: list.length > 1 ? list[list.length - 1] : null };
  }

  const profile = {
    get: load,
    level: () => levelOf(load().xp),
    // a finished round (not in practice): result 'w' | 'l' | 'd'
    round(mode, result, worth, vsBot) {
      const p = load();
      const g = (p.games[mode] = p.games[mode] || { w: 0, l: 0, d: 0 });
      g[result]++;
      p.roundsPlayed++;
      if (result === 'w') p.roundsWon++;
      const xp = Math.round((result === 'w' ? 20 * (worth || 1) : 5) * (vsBot ? 0.5 : 1));
      p.xp += xp; save(p);
      return xp;
    },
    addXp(n) {
      const p = load(), before = levelOf(p.xp).lvl;
      p.xp += Math.max(0, Math.round(n)); save(p);
      const after = levelOf(p.xp);
      return { xp: n, up: after.lvl > before, ...after };
    },
    match(result, vsBot) {
      const p = load(), before = levelOf(p.xp).lvl;
      p.matches++;
      if (result === 'w') { p.wins++; p.streak = Math.max(1, p.streak + 1); if (vsBot) p.botWins++; }
      else if (result === 'l') { p.losses++; p.streak = Math.min(-1, p.streak - 1); }
      else { p.draws++; p.streak = 0; }
      p.bestStreak = Math.max(p.bestStreak, p.streak);
      const xp = Math.round((result === 'w' ? 60 : result === 'd' ? 30 : 20) * (vsBot ? 0.5 : 1));
      p.xp += xp; save(p);
      const after = levelOf(p.xp);
      return { xp, up: after.lvl > before, ...after };
    },
  };
  SD.profile = profile;

  function bar(l) { return `<div class="xpbar"><i style="width:${Math.round((l.cur / l.need) * 100)}%"></i></div>`; }
  function renderChip() {
    const el = $('#lvl-chip'); if (!el) return;
    const l = profile.level();
    el.innerHTML = `<span class="lvl-num">LV ${l.lvl}</span><span class="lvl-mid"><b>${l.title}</b>${bar(l)}<small>${l.cur} / ${l.need} XP</small></span><span class="lvl-stats">📊 Stats</span>`;
  }
  SD.renderLevel = renderChip;

  // ---------------------------------------------------------------- modal helper
  function modal(html, cls = '') {
    const back = document.createElement('div');
    back.className = 'xm-back';
    back.innerHTML = `<div class="xm-card card ${cls}" role="dialog" aria-modal="true"><button class="xm-x" aria-label="Close">✕</button>${html}</div>`;
    document.body.appendChild(back);
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('.xm-x')) close(); });
    document.addEventListener('keydown', onKey);
    return { el: back, close };
  }
  SD.modal = modal;

  function openStats() {
    const p = load(), l = levelOf(p.xp), bw = bestWorst(p), info = SD.MODE_INFO || {};
    const rate = p.matches ? Math.round((p.wins / p.matches) * 100) + '%' : '—';
    const streak = p.streak > 0 ? `🔥 ${p.streak} win${p.streak > 1 ? 's' : ''}` : p.streak < 0 ? `🥶 ${-p.streak} loss${p.streak < -1 ? 'es' : ''}` : '—';
    const gname = (g) => (g && info[g.k] ? `${info[g.k].icon} ${info[g.k].name}` : '—');
    const games = Object.entries(p.games).map(([k, g]) => ({ k, ...g, n: g.w + g.l + g.d })).sort((a, b) => b.n - a.n);
    const m = modal(`
      <div class="st-head"><div class="st-lvl">LV<b>${l.lvl}</b></div><div><h2>${l.title}</h2>${bar(l)}<div class="muted">${l.cur} / ${l.need} XP to level ${l.lvl + 1} · ${p.xp} XP total</div></div></div>
      <div class="st-grid">
        <div><b>${p.matches}</b><span>Duels played</span></div>
        <div><b>${p.wins}</b><span>Duels won</span></div>
        <div><b>${rate}</b><span>Win rate</span></div>
        <div><b>${streak}</b><span>Current streak</span></div>
        <div><b>${p.bestStreak > 0 ? '🔥 ' + p.bestStreak : '—'}</b><span>Best win streak</span></div>
        <div><b>${p.roundsWon}/${p.roundsPlayed}</b><span>Rounds won</span></div>
        <div class="wide"><b>${gname(bw.best)}</b><span>Best game${bw.best ? ` · ${Math.round(bw.best.rate * 100)}% of rounds won` : ' (play more rounds)'}</span></div>
        <div class="wide"><b>${gname(bw.worst)}</b><span>Nemesis game${bw.worst ? ` · ${Math.round(bw.worst.rate * 100)}% won` : ''}</span></div>
      </div>
      ${games.length ? `<h3 class="st-sub">Every game you've played</h3><div class="st-games">${games.map((g) => `<div class="st-g"><span>${info[g.k] ? info[g.k].icon + ' ' + esc(info[g.k].name) : esc(g.k)}</span><span class="st-wl"><i style="width:${(g.w / g.n) * 100}%"></i></span><span class="muted">${g.w}W ${g.l}L${g.d ? ' ' + g.d + 'D' : ''}</span></div>`).join('')}</div>` : '<p class="muted" style="text-align:center">Play a duel to start filling this in!</p>'}
      <p class="muted st-note">Stats are saved in this browser only. Bot duels give half XP; practice gives none.</p>
      <button class="btn ghost st-reset">Reset my stats</button>`, 'stats');
    m.el.querySelector('.st-reset').addEventListener('click', () => { if (confirm('Reset your level and all stats? This can’t be undone.')) { save(blank()); renderChip(); m.close(); } });
  }
  SD.openStats = openStats;

  // ---------------------------------------------------------------- practice picker
  SD.openPractice = function (onPick) {
    const info = SD.MODE_INFO || {}, order = SD.MODE_ORDER || Object.keys(info);
    const m = modal(`<h2 style="margin:0 0 4px">🎯 Practice</h2><p class="muted" style="margin:0 0 14px">Pick any game and play it against a practice bot. No score, no XP — just warm up.</p>
      <div class="pr-grid">${order.map((k) => `<button class="pr-g" data-k="${k}" style="--c:${info[k].c}"><i>${info[k].icon}</i><span>${esc(info[k].name)}</span></button>`).join('')}</div>`, 'practice');
    m.el.querySelector('.pr-grid').addEventListener('click', (e) => { const b = e.target.closest('.pr-g'); if (b) { m.close(); onPick(b.dataset.k); } });
  };

  // ---------------------------------------------------------------- share card
  SD.shareResult = function (r) {
    // r: { me:{name,avatar}, opp:{name,avatar}, my, their, rounds:[{mode, win:'me'|'opp'|null}] }
    const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#16123a'); bg.addColorStop(1, '#0a0a18');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    [['#7c5cff', 150, 90, 380], ['#ff4fd8', 1080, 560, 420], ['#29e3ff', 640, 330, 260]].forEach(([c, x, y, rad]) => {
      const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, c + '55'); rg.addColorStop(1, c + '00'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    });
    const won = r.my > r.their, draw = r.my === r.their;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.font = '800 34px "Bricolage Grotesque", system-ui, sans-serif'; g.fillText('🎡 SPINDUEL', W / 2, 62);
    g.font = '800 54px "Bricolage Grotesque", system-ui, sans-serif';
    const head = draw ? 'It’s a draw!' : won ? 'Victory!' : 'So close…';
    const tg = g.createLinearGradient(W / 2 - 200, 0, W / 2 + 200, 0); tg.addColorStop(0, '#29e3ff'); tg.addColorStop(1, '#ff4fd8'); g.fillStyle = tg; g.fillText(head, W / 2, 140);
    const side = (x, p, col, score) => {
      g.fillStyle = col + '26'; g.beginPath(); g.roundRect ? g.roundRect(x - 110, 200, 220, 220, 44) : g.rect(x - 110, 200, 220, 220); g.fill();
      g.font = '130px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillStyle = '#fff'; g.fillText(p.avatar, x, 316);
      g.font = '700 34px "Outfit", system-ui, sans-serif'; g.fillStyle = '#f4f3ff'; g.fillText(p.name.slice(0, 16), x, 462);
      g.font = '800 120px "Bricolage Grotesque", system-ui, sans-serif'; g.fillStyle = col; g.fillText(String(score), x < W / 2 ? x + 250 : x - 250, 316);
    };
    side(220, r.me, '#29e3ff', r.my); side(W - 220, r.opp, '#ff4fd8', r.their);
    g.font = '800 64px "Bricolage Grotesque", system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('–', W / 2, 316);
    const info = SD.MODE_INFO || {};
    const rounds = (r.rounds || []).slice(0, 9), gap = 74, x0 = W / 2 - ((rounds.length - 1) * gap) / 2;
    rounds.forEach((rd, i) => {
      const x = x0 + i * gap, col = rd.win === 'me' ? '#29e3ff' : rd.win === 'opp' ? '#ff4fd8' : '#a19fc4';
      g.fillStyle = col + '33'; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(x, 535, 30, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = '30px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillStyle = '#fff'; g.fillText((info[rd.mode] || {}).icon || '🎲', x, 537);
    });
    g.font = '600 24px "Outfit", system-ui, sans-serif'; g.fillStyle = '#a19fc4'; g.fillText(location.host, W / 2, 600);

    const text = draw ? `${r.me.name} and ${r.opp.name} drew ${r.my}–${r.their} on Spinduel 🎡 Play me: ${location.origin}`
      : won ? `I beat ${r.opp.name} ${r.my}–${r.their} on Spinduel 🎡 Think you can beat me? ${location.origin}`
        : `${r.opp.name} beat me ${r.their}–${r.my} on Spinduel 🎡 I want a rematch! ${location.origin}`;
    const url = cv.toDataURL('image/png');
    const m = modal(`<h2 style="margin:0 0 12px">📤 Share your result</h2><img class="sh-img" src="${url}" alt="Result card"><p class="sh-text">${esc(text)}</p>
      <div class="row sh-row"><button class="btn primary sh-share">Share</button><button class="btn sh-copy">Copy text</button><a class="btn sh-save" download="spinduel-result.png" href="${url}">Save image</a></div>`, 'share');
    const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Copied! Paste it anywhere'), () => toast('Couldn’t copy — select the text instead'));
    m.el.querySelector('.sh-copy').addEventListener('click', copy);
    const shareBtn = m.el.querySelector('.sh-share');
    cv.toBlob((blob) => {
      const file = blob && typeof File === 'function' ? new File([blob], 'spinduel-result.png', { type: 'image/png' }) : null;
      const can = navigator.share && (!file || !navigator.canShare || navigator.canShare({ files: [file] }));
      if (!can) { shareBtn.hidden = true; return; }
      shareBtn.addEventListener('click', () => navigator.share(file && navigator.canShare && navigator.canShare({ files: [file] }) ? { files: [file], text } : { text, url: location.origin }).catch(() => {}));
    });
  };
  function toast(msg) { const box = $('#toasts'); if (!box) return; const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.appendChild(t); setTimeout(() => t.remove(), 2600); }

  // ---------------------------------------------------------------- install as an app
  let deferred = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function showInstall(on) { document.querySelectorAll('.install-btn').forEach((b) => (b.hidden = !on)); }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; showInstall(true); });
  window.addEventListener('appinstalled', () => { deferred = null; showInstall(false); toast('Spinduel installed! 🎉'); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.install-btn')) return;
    if (deferred) { deferred.prompt(); deferred.userChoice.finally(() => { deferred = null; showInstall(false); }); return; }
    modal(`<h2 style="margin:0 0 10px">📲 Add Spinduel to your home screen</h2>
      ${isIOS ? '<ol class="ins-steps"><li>Open this page in <b>Safari</b></li><li>Tap the <b>Share</b> button <span class="ins-ico">⬆️</span></li><li>Scroll down and tap <b>Add to Home Screen</b></li><li>Tap <b>Add</b> — done!</li></ol>'
        : '<ol class="ins-steps"><li>Open your browser menu <span class="ins-ico">⋮</span></li><li>Tap <b>Install app</b> or <b>Add to Home screen</b></li><li>Confirm — Spinduel opens like a normal app</li></ol>'}`, 'install');
  });
  function initInstall() { if (!standalone() && (isIOS || deferred)) showInstall(true); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});

  function init() {
    renderChip();
    const chip = $('#lvl-chip'); if (chip) chip.addEventListener('click', openStats);
    initInstall();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
