/* Spinduel — app shell: networking, screens, roulette wheel, HUD */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const { MODE_INFO, MODES, esc, h, sfx } = SD;
  const AVATARS = ['🦊', '🐙', '🐸', '🦄', '🐼', '🐯', '🤖', '👾', '🐲', '🦈', '🐧', '🦉', '🐵', '🍕', '🌵', '👻'];
  const EMOTES = ['👋', '😂', '😮', '😤', '🔥', '🫡', 'GG'];
  const MODE_ORDER = SD.MODE_ORDER || ['rare', 'wordle', 'circle', 'beat', 'logo', 'draw', 'react'];

  const S = {
    ws: null, connected: false, me: { id: 0, name: '', avatar: '🦊' }, opp: null,
    screen: 'home', target: 3, score: {}, mode: null, modeObj: null, wheelRot: 0, pendingJoin: null,
    queueStart: 0, queueIv: null, phaseTimers: [], over: false, myRematch: false,
  };

  // ---------------------------------------------------------- utils
  function toast(msg, ms = 2600) {
    const t = h(`<div class="toast">${esc(msg)}</div>`);
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, ms);
  }
  function show(name) {
    S.screen = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'scr-' + name));
    window.scrollTo({ top: 0 });
  }
  const later = (ms, fn) => { const t = setTimeout(fn, ms); S.phaseTimers.push(t); return t; };
  const clearPhase = () => { S.phaseTimers.forEach(clearTimeout); S.phaseTimers = []; };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  // ---------------------------------------------------------- networking
  function connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    S.ws = ws;
    const slow = setTimeout(() => { if (!S.connected) $('#conn').hidden = false; }, 1200);
    ws.onopen = () => { clearTimeout(slow); S.connected = true; $('#conn').hidden = true; };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } handle(m); };
    ws.onclose = () => {
      clearTimeout(slow);
      const was = S.connected; S.connected = false;
      $('#conn').hidden = false; $('#conn').textContent = 'Connection lost — reconnecting…';
      if (was && S.screen !== 'home') { endModeObj(); clearPhase(); show('home'); toast('Disconnected from the server'); }
      setTimeout(connect, 1500);
    };
  }
  function send(obj) { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify(obj)); }
  function hello() { send({ t: 'hello', name: S.me.name, avatar: S.me.avatar }); }

  // ---------------------------------------------------------- message handling
  function handle(m) {
    switch (m.t) {
      case 'welcome':
        S.me.id = m.id;
        if (!S.me.name) { S.me.name = m.name; $('#name').placeholder = m.name; }
        $('#online').textContent = m.online;
        hello();
        if (S.pendingJoin) { send({ t: 'join', code: S.pendingJoin }); S.pendingJoin = null; }
        break;
      case 'online': $('#online').textContent = m.n; break;
      case 'queued': enterQueue(); break;
      case 'room':
        $('#room-code').textContent = m.code; S.roomCode = m.code; show('room');
        break;
      case 'error': toast(m.msg); if (S.screen !== 'match') show('home'); break;
      case 'matchStart': onMatchStart(m); break;
      case 'spin': onSpin(m); break;
      case 'roundStart': onRoundStart(m); break;
      case 'ev': if (S.modeObj && S.modeObj.ev) S.modeObj.ev(m); break;
      case 'roundEnd': onRoundEnd(m); break;
      case 'matchEnd': onMatchEnd(m); break;
      case 'rematchStatus': {
        if (m.ready.includes(S.opp.id) && !S.myRematch) { toast(`${S.opp.name} wants a rematch!`); $('#btn-rematch').textContent = 'Accept rematch'; }
        break;
      }
      case 'oppLeft': onOppLeft(m); break;
      case 'emote': showEmote(m.from === S.me.id ? 'me' : 'opp', m.e); break;
    }
  }

  // ---------------------------------------------------------- home
  function initHome() {
    S.me.name = store.get('sd-name') || '';
    S.me.avatar = store.get('sd-avatar') || AVATARS[Math.floor(Math.random() * AVATARS.length)];
    $('#name').value = S.me.name;
    const av = $('#avatars');
    av.innerHTML = AVATARS.map((a) => `<button type="button" data-a="${a}" class="${a === S.me.avatar ? 'sel' : ''}" aria-label="avatar ${a}">${a}</button>`).join('');
    av.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      S.me.avatar = b.dataset.a; store.set('sd-avatar', S.me.avatar);
      av.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); sfx.click(); hello();
    });
    $('#name').addEventListener('change', () => { S.me.name = $('#name').value.trim().slice(0, 16); store.set('sd-name', S.me.name); hello(); });

    $('#modes-grid').innerHTML = MODE_ORDER.map((k) => {
      const m = MODE_INFO[k];
      return `<div class="mode-card" style="--c:${m.c}"><div class="mi">${m.icon}</div><span class="tag">${m.tag}</span><h3>${m.name}</h3><p>${m.rules}</p></div>`;
    }).join('');

    const syncName = () => { const v = $('#name').value.trim().slice(0, 16); if (v) { S.me.name = v; store.set('sd-name', v); } hello(); };
    $('#btn-quick').addEventListener('click', () => { if (!S.connected) return toast('Still connecting…'); syncName(); sfx.click(); send({ t: 'queue' }); });
    $('#btn-create').addEventListener('click', () => { if (!S.connected) return toast('Still connecting…'); syncName(); sfx.click(); send({ t: 'create' }); });
    $('#join-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = $('#join-code').value.trim().toUpperCase();
      if (code.length !== 4) return toast('Codes are 4 characters');
      if (!S.connected) return toast('Still connecting…');
      syncName(); send({ t: 'join', code });
    });
    $('#join-code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });

    $('#btn-cancel-queue').addEventListener('click', () => { send({ t: 'leaveQueue' }); clearInterval(S.queueIv); show('home'); });
    $('#btn-cancel-room').addEventListener('click', () => { send({ t: 'leave' }); show('home'); });
    const link = () => `${location.origin}/?room=${S.roomCode}`;
    const copy = (txt, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(msg), () => toast(txt)); };
    $('#btn-copy-code').addEventListener('click', () => copy(S.roomCode, 'Code copied!'));
    $('#btn-copy-link').addEventListener('click', () => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Spinduel', text: `Duel me on Spinduel! Code ${S.roomCode}`, url: link() }).catch(() => {});
      else copy(link(), 'Invite link copied!');
    });

    $('#btn-rematch').addEventListener('click', () => { S.myRematch = true; send({ t: 'rematch' }); $('#btn-rematch').disabled = true; $('#btn-rematch').textContent = 'Waiting for opponent…'; });
    $('#btn-new').addEventListener('click', () => { send({ t: 'leave' }); send({ t: 'queue' }); });
    $('#btn-home').addEventListener('click', () => { send({ t: 'leave' }); show('home'); });
    $('#brand').addEventListener('click', (e) => { e.preventDefault(); if (S.screen === 'match' && !confirm('Leave this match? Your opponent wins.')) return; endModeObj(); clearPhase(); send({ t: 'leave' }); send({ t: 'leaveQueue' }); show('home'); });

    $('#mute').textContent = SD.isMuted() ? '🔇' : '🔊';
    $('#mute').addEventListener('click', () => { SD.setMuted(!SD.isMuted()); $('#mute').textContent = SD.isMuted() ? '🔇' : '🔊'; });

    $('#emotes').innerHTML = EMOTES.map((e) => `<button data-e="${e}" aria-label="emote">${e === 'GG' ? '<b style="font-size:15px">GG</b>' : e}</button>`).join('');
    $('#emotes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) send({ t: 'emote', e: b.dataset.e }); });

    const unlock = () => { SD.audio(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
    window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);

    const params = new URLSearchParams(location.search);
    const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (code.length === 4) { S.pendingJoin = code; $('#join-code').value = code; history.replaceState(null, '', '/'); }
  }

  function enterQueue() {
    show('queue');
    $('#queue-avatar').textContent = S.me.avatar;
    S.queueStart = Date.now();
    clearInterval(S.queueIv);
    const tick = () => { const s = Math.floor((Date.now() - S.queueStart) / 1000); $('#queue-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    tick(); S.queueIv = setInterval(tick, 1000);
  }

  // ---------------------------------------------------------- match
  function pips(el, n) { el.innerHTML = Array.from({ length: S.target }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); }
  function renderHud() {
    $('#me-av').textContent = S.me.avatar; $('#me-name').textContent = S.me.name + ' (you)';
    $('#opp-av').textContent = S.opp.avatar; $('#opp-name').textContent = S.opp.name;
    pips($('#me-pips'), S.score[S.me.id] || 0); pips($('#opp-pips'), S.score[S.opp.id] || 0);
  }
  function ctx() {
    return { stage: $('#stage'), send: (d) => send({ t: 'input', d }), me: S.me, opp: S.opp, toast };
  }
  function endModeObj() { if (S.modeObj && S.modeObj.end) { try { S.modeObj.end(); } catch (e) { console.error(e); } } S.modeObj = null; }

  function onMatchStart(m) {
    clearInterval(S.queueIv); clearPhase(); endModeObj();
    S.me = { ...S.me, ...m.you }; S.opp = m.opp; S.target = m.target; S.over = false; S.myRematch = false;
    S.score = { [S.me.id]: 0, [S.opp.id]: 0 };
    renderHud(); show('match');
    $('#round-lbl').textContent = 'Match found'; $('#mode-lbl').textContent = 'Get ready';
    $('#btn-rematch').disabled = false; $('#btn-rematch').textContent = 'Rematch';
    $('#stage').innerHTML = `
      <div class="center-col" style="gap:26px">
        <div style="display:flex;align-items:center;gap:clamp(16px,6vw,60px)">
          <div style="text-align:center"><div class="av" style="width:110px;height:110px;font-size:62px;border-radius:30px;background:rgba(41,227,255,.15);margin:auto;animation:zoomIn .5s">${S.me.avatar}</div><div style="margin-top:10px;font-weight:700">${esc(S.me.name)}</div></div>
          <div class="score-big grad" style="font-size:64px">VS</div>
          <div style="text-align:center"><div class="av" style="width:110px;height:110px;font-size:62px;border-radius:30px;background:rgba(255,79,216,.15);margin:auto;animation:zoomIn .5s .15s both">${S.opp.avatar}</div><div style="margin-top:10px;font-weight:700">${esc(S.opp.name)}</div></div>
        </div>
        <div class="muted">First to ${S.target} round wins</div>
      </div>`;
    sfx.win();
  }

  // ---- roulette wheel
  function drawWheel(cv, rot) {
    const W = 440, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = W * dpr; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, cy = W / 2, R = 206, n = MODE_ORDER.length, seg = (Math.PI * 2) / n;
    g.clearRect(0, 0, W, W);
    // rim
    g.beginPath(); g.arc(cx, cy, R + 12, 0, Math.PI * 2); g.fillStyle = '#1a1838'; g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke();
    for (let i = 0; i < n; i++) {
      const info = MODE_INFO[MODE_ORDER[i]];
      const mid = rot + i * seg - Math.PI / 2, a0 = mid - seg / 2, a1 = mid + seg / 2;
      const grd = g.createRadialGradient(cx, cy, 20, cx, cy, R);
      grd.addColorStop(0, info.c + '55'); grd.addColorStop(1, info.c + 'dd');
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a1); g.closePath(); g.fillStyle = grd; g.fill();
      g.strokeStyle = 'rgba(10,10,24,.9)'; g.lineWidth = 3; g.stroke();
      g.save(); g.translate(cx, cy); g.rotate(mid);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const many = n > 9;
      g.font = (many ? '22px' : '34px') + ' system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      g.save(); g.translate(R * (many ? 0.84 : 0.74), 0); g.rotate(Math.PI / 2); g.fillText(info.icon, 0, 0); g.restore();
      g.fillStyle = '#fff'; g.font = many ? '800 13px "Bricolage Grotesque", sans-serif' : '800 17px "Bricolage Grotesque", sans-serif';
      g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6;
      g.translate(R * (many ? 0.56 : 0.45), 0); g.fillText(info.short || info.name, 0, 0);
      g.restore();
      // bulbs
      const bx = cx + Math.cos(a0) * (R + 6), by = cy + Math.sin(a0) * (R + 6);
      g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); g.fillStyle = '#ffe9a8'; g.shadowColor = '#ffd23f'; g.shadowBlur = 10; g.fill(); g.shadowBlur = 0;
    }
    // hub
    const hub = g.createLinearGradient(cx - 40, cy - 40, cx + 40, cy + 40); hub.addColorStop(0, '#29e3ff'); hub.addColorStop(1, '#ff4fd8');
    g.beginPath(); g.arc(cx, cy, 44, 0, Math.PI * 2); g.fillStyle = '#0a0a18'; g.fill(); g.lineWidth = 4; g.strokeStyle = hub; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 16px "Bricolage Grotesque", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SPIN', cx, cy);
  }

  function onSpin(m) {
    clearPhase(); endModeObj();
    S.mode = m.mode;
    $('#round-lbl').textContent = `Round ${m.round}`; $('#mode-lbl').textContent = 'Spinning…';
    const stage = $('#stage');
    stage.innerHTML = `<div class="spin-wrap"><div class="wheel-box"><div class="wheel-pointer" id="ptr"></div><canvas id="wheel"></canvas></div><div class="spin-caption">The wheel decides…</div></div>`;
    const cv = $('#wheel'), ptr = $('#ptr');
    const n = MODE_ORDER.length, seg = (Math.PI * 2) / n, idx = MODE_ORDER.indexOf(m.mode);
    const start = S.wheelRot;
    const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const targetBase = norm(-idx * seg + (Math.random() - 0.5) * seg * 0.6);
    const end = start + Math.PI * 2 * 5 + norm(targetBase - norm(start));
    const DUR = 4300, t0 = performance.now();
    let lastSeg = Math.floor(norm(start + seg / 2) / seg);
    drawWheel(cv, start); sfx.whoosh();
    const frame = (now) => {
      if (S.mode !== m.mode || !document.body.contains(cv)) return;
      const p = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - p, 4);
      const rot = start + (end - start) * e;
      drawWheel(cv, rot);
      const sNow = Math.floor(norm(rot + seg / 2) / seg);
      if (sNow !== lastSeg) { lastSeg = sNow; sfx.tick(); ptr.classList.remove('tick'); void ptr.offsetWidth; ptr.classList.add('tick'); }
      if (p < 1) requestAnimationFrame(frame);
      else { S.wheelRot = norm(end); later(450, () => showIntro(m)); }
    };
    requestAnimationFrame(frame);
  }

  function showIntro(m) {
    const info = MODE_INFO[m.mode];
    $('#mode-lbl').textContent = info.name;
    sfx.win();
    const stage = $('#stage');
    stage.innerHTML = `<div class="intro" style="--c:${info.c}"><div class="big-ico">${info.icon}</div><div class="tag">${info.tag}</div><h2>${info.name}</h2><p>${info.rules}</p><div class="count" id="count"></div></div>`;
    const endAt = performance.now() + Math.max(1200, m.spinMs - 4300 - 450 - 150);
    const tick = () => {
      const c = $('#count'); if (!c) return;
      const left = Math.ceil((endAt - performance.now()) / 1000);
      if (left <= 0) { c.textContent = 'GO!'; return; }
      if (c.textContent !== String(left)) { c.textContent = left; if (left <= 3) sfx.count(); }
      later(100, tick);
    };
    tick();
  }

  function onRoundStart(m) {
    clearPhase(); endModeObj();
    const info = MODE_INFO[m.mode];
    $('#mode-lbl').textContent = info.name;
    const stage = $('#stage'); stage.innerHTML = '';
    S.modeObj = Object.create(MODES[m.mode]);
    try { S.modeObj.start(ctx(), m.payload, m.dur); } catch (e) { console.error(e); stage.innerHTML = '<div class="center-col">Something went wrong in this mode.</div>'; }
  }

  function onRoundEnd(m) {
    const obj = S.modeObj;
    endModeObj(); clearPhase();
    const prevMe = S.score[S.me.id] || 0, prevOpp = S.score[S.opp.id] || 0;
    S.score = m.score;
    const won = m.winner === S.me.id, lost = m.winner === S.opp.id;
    const cls = won ? 'won' : lost ? 'lost' : 'draw';
    const title = won ? 'Round won! 🎉' : lost ? `${esc(S.opp.name)} takes it` : 'Draw — no point';
    let detail = '';
    try { detail = MODES[m.mode].result(ctx(), m.detail || {}); } catch (e) { console.error(e); }
    const decided = (S.score[S.me.id] >= S.target || S.score[S.opp.id] >= S.target);
    $('#stage').innerHTML = `<div class="result ${cls}"><div class="round-lbl">${MODE_INFO[m.mode].icon} ${MODE_INFO[m.mode].name}</div><h2>${title}</h2>${detail}<div class="next-up">${decided ? 'Match point decided…' : 'Next spin coming up…'}</div></div>`;
    renderHud();
    if (won) { const i = $('#me-pips').children[prevMe]; if (i) i.classList.add('pop'); sfx.good(); }
    if (lost) { const i = $('#opp-pips').children[prevOpp]; if (i) i.classList.add('pop'); sfx.bad(); }
    void obj;
  }

  function onMatchEnd(m) {
    clearPhase(); endModeObj(); S.over = true;
    const won = m.winner === S.me.id, draw = m.winner === null;
    $('#end-emoji').textContent = draw ? '🤝' : won ? '🏆' : '😤';
    $('#end-title').textContent = draw ? "It's a draw!" : won ? 'You win the duel!' : `${S.opp.name} wins`;
    $('#end-score').innerHTML = `<span style="color:var(--me)">${m.score[S.me.id] || 0}</span> – <span style="color:var(--opp)">${m.score[S.opp.id] || 0}</span>`;
    $('#end-sub').textContent = `vs ${S.opp.avatar} ${S.opp.name}`;
    show('end');
    if (won) { sfx.win(); confetti(); } else if (!draw) sfx.lose();
  }

  function onOppLeft(m) {
    endModeObj(); clearPhase();
    if (S.screen === 'end') {
      toast(`${S.opp ? S.opp.name : 'Opponent'} left`);
      $('#btn-rematch').disabled = true; $('#btn-rematch').textContent = 'Opponent left';
      return;
    }
    if (S.screen === 'match') {
      $('#end-emoji').textContent = '🏳️';
      $('#end-title').textContent = 'Opponent left — you win!';
      $('#end-score').innerHTML = `<span style="color:var(--me)">${S.score[S.me.id] || 0}</span> – <span style="color:var(--opp)">${S.score[S.opp.id] || 0}</span>`;
      $('#end-sub').textContent = m.reason === 'disconnected' ? 'They disconnected.' : 'They left the match.';
      $('#btn-rematch').disabled = true; $('#btn-rematch').textContent = 'Opponent left';
      show('end'); confetti();
    }
  }

  function showEmote(who, e) {
    const b = $(who === 'me' ? '#me-bubble' : '#opp-bubble');
    b.textContent = e; b.classList.add('show'); SD.tone(who === 'me' ? 900 : 700, 0.06, 'sine', 0.08);
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 1800);
  }

  function confetti() {
    const box = $('#confetti'); const cols = ['#29e3ff', '#ff4fd8', '#3dff9a', '#ffd23f', '#7c5cff', '#ff8a3d'];
    for (let i = 0; i < 120; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = 2 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * 0.6 + 's';
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(c); setTimeout(() => c.remove(), 5500);
    }
  }

  initHome();
  connect();
})();
