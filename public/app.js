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
    token: null, resuming: false, practice: null, bans: [], chaos: null, history: [], awayIv: null,
  };
  const CHAOS_INFO = {
    double: { icon: '💥', name: 'Double points', desc: 'This round is worth 2 wins!' },
    quake: { icon: '🫨', name: 'Earthquake', desc: 'The screen won’t stop shaking.' },
    disco: { icon: '🪩', name: 'Disco', desc: 'Colours go wild for this round.' },
    blur: { icon: '🌫️', name: 'Foggy', desc: 'Everything is a little blurry.' },
    tiny: { icon: '🔍', name: 'Tiny screen', desc: 'The game shrinks to mini size.' },
  };
  const sstore = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  // ---------------------------------------------------------- utils
  function toast(msg, ms = 2600) {
    const t = h(`<div class="toast">${esc(msg)}</div>`);
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, ms);
  }
  function show(name) {
    S.screen = name;
    if (name === 'home' || name === 'end') sstoreSet('sd-inmatch', '');
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'scr-' + name));
    window.scrollTo({ top: 0 });
  }
  const sstoreSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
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
      if (was && (S.screen === 'match' || S.screen === 'end') && !S.practice && S.token && !S.resuming) {
        // keep the match on screen: the server holds our seat for 30 seconds
        S.resuming = true; endModeObj(); clearPhase();
        if (S.screen === 'match') { $('#stage').innerHTML = `<div class="center-col"><div style="font-size:52px">📡</div><h2>Reconnecting…</h2><p class="muted">Your seat is saved for 30 seconds.</p></div>`; }
        S.resumeTimer = setTimeout(() => { if (S.resuming) { S.resuming = false; show('home'); toast('Couldn’t reconnect in time — the match was lost'); } }, 36000);
      } else if (was && S.screen !== 'home') { endModeObj(); clearPhase(); show('home'); toast('Disconnected from the server'); }
      setTimeout(connect, 1500);
    };
  }
  function send(obj) { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify(obj)); }
  function hello() { send({ t: 'hello', name: S.me.name, avatar: S.me.avatar, lvl: SD.profile ? SD.profile.level().lvl : 0 }); }

  // ---------------------------------------------------------- message handling
  function handle(m) {
    switch (m.t) {
      case 'welcome':
        $('#online').textContent = m.online;
        if (S.resuming && S.token) { S.freshToken = m.token; S.freshId = m.id; send({ t: 'resume', token: S.token }); break; }
        S.me.id = m.id; S.token = m.token; sstore.set('sd-token', m.token);
        if (!S.me.name) { S.me.name = m.name; $('#name').placeholder = m.name; }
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
      case 'resumed': onResumed(m); break;
      case 'resumeFail':
        clearTimeout(S.resumeTimer); S.resuming = false; S.me.id = S.freshId; S.token = S.freshToken; hello();
        endModeObj(); clearPhase(); show('home'); toast('Couldn’t get back into the match — it ended or the server restarted', 4200);
        break;
      case 'oppAway': {
        $('#pc-opp').classList.add('away'); toast(`${S.opp ? S.opp.name : 'Opponent'} lost connection — waiting ${m.secs}s for them…`, 4000);
        let left = m.secs; clearInterval(S.awayIv);
        const tag = $('#opp-name'); S.awayIv = setInterval(() => { left--; if (left <= 0 || !$('#pc-opp').classList.contains('away')) return clearInterval(S.awayIv); tag.textContent = `${S.opp.name} · reconnecting ${left}s`; }, 1000);
        break;
      }
      case 'oppBack': clearInterval(S.awayIv); $('#pc-opp').classList.remove('away'); if (S.opp) $('#opp-name').textContent = S.opp.name; toast(`${S.opp ? S.opp.name : 'Opponent'} is back!`); break;
      case 'nameRejected': toast('That name isn’t allowed — pick a different one', 3600); S.me.name = ''; store.set('sd-name', ''); $('#name').value = ''; break;
      case 'banPhase': onBanPhase(m); break;
      case 'banned': if (m.from !== S.me.id) { const o = $('#ban-opp'); if (o) { o.textContent = `${S.opp.avatar} ${S.opp.name} has banned a game ✓`; o.classList.add('ok'); } } break;
      case 'bans': onBans(m); break;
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
    $('#btn-bot').addEventListener('click', () => { sfx.click(); clearInterval(S.queueIv); send({ t: 'bot' }); });
    $('#btn-practice').addEventListener('click', () => {
      if (!S.connected) return toast('Still connecting…');
      syncName(); sfx.click();
      SD.openPractice((mode) => send({ t: 'practice', mode }));
    });
    $('#btn-share').addEventListener('click', () => {
      sfx.click();
      SD.shareResult({ me: S.me, opp: S.opp, my: S.score[S.me.id] || 0, their: S.score[S.opp.id] || 0, rounds: S.history.map((r) => ({ mode: r.mode, win: r.winner === S.me.id ? 'me' : r.winner === S.opp.id ? 'opp' : null })) });
    });
    $('#btn-cancel-room').addEventListener('click', () => { send({ t: 'leave' }); show('home'); });
    const link = () => `${location.origin}/?room=${S.roomCode}`;
    const copy = (txt, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(msg), () => toast(txt)); };
    $('#btn-copy-code').addEventListener('click', () => copy(S.roomCode, 'Code copied!'));
    $('#btn-copy-link').addEventListener('click', () => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Spinduel', text: `Duel me on Spinduel! Code ${S.roomCode}`, url: link() }).catch(() => {});
      else copy(link(), 'Invite link copied!');
    });

    $('#btn-rematch').addEventListener('click', () => { S.myRematch = true; send({ t: 'rematch' }); $('#btn-rematch').disabled = true; $('#btn-rematch').textContent = 'Waiting for opponent…'; });
    $('#btn-new').addEventListener('click', () => {
      send({ t: 'leave' });
      if (S.practice) { show('home'); SD.openPractice((mode) => send({ t: 'practice', mode })); } else send({ t: 'queue' });
    });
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
    $('#bot-offer').hidden = true;
    const tick = () => {
      const s = Math.floor((Date.now() - S.queueStart) / 1000); $('#queue-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (s >= 12 && $('#bot-offer').hidden) { $('#bot-offer').hidden = false; sfx.good(); }
    };
    tick(); S.queueIv = setInterval(tick, 1000);
  }

  // ---------------------------------------------------------- match
  function pips(el, n) { el.innerHTML = Array.from({ length: S.target }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); }
  function renderHud() {
    const badge = (p) => (p.bot ? '<span class="lv-badge bot">BOT</span>' : p.lvl ? `<span class="lv-badge">LV ${p.lvl}</span>` : '');
    $('#me-av').textContent = S.me.avatar; $('#me-name').innerHTML = esc(S.me.name) + ' (you)' + badge(S.me);
    $('#opp-av').textContent = S.opp.avatar; $('#opp-name').innerHTML = esc(S.opp.name) + badge(S.opp);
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
    S.practice = m.practice || null; S.bans = []; S.history = []; S.resuming = false; clearInterval(S.awayIv); $('#pc-opp').classList.remove('away');
    document.body.classList.toggle('in-practice', !!S.practice);
    if (!S.practice) sstore.set('sd-inmatch', '1');
    renderHud(); show('match');
    $('#round-lbl').textContent = S.practice ? 'Practice' : 'Match found'; $('#mode-lbl').textContent = S.practice ? MODE_INFO[S.practice].name : 'Get ready';
    $('#btn-rematch').disabled = false; $('#btn-rematch').textContent = S.practice ? '🔁 Play again' : 'Rematch';
    $('#btn-new').textContent = S.practice ? '🎯 Pick another game' : 'New opponent';
    $('#btn-share').hidden = !!S.practice;
    if (S.practice) { $('#stage').innerHTML = `<div class="center-col"><div style="font-size:60px">🎯</div><h2>Practice: ${MODE_INFO[S.practice].icon} ${esc(MODE_INFO[S.practice].name)}</h2><p class="muted">vs ${S.opp.avatar} ${esc(S.opp.name)} · nothing counts, just have fun</p></div>`; return; }
    $('#stage').innerHTML = `
      <div class="center-col" style="gap:26px">
        <div style="display:flex;align-items:center;gap:clamp(16px,6vw,60px)">
          <div style="text-align:center"><div class="av" style="width:110px;height:110px;font-size:62px;border-radius:30px;background:rgba(41,227,255,.15);margin:auto;animation:zoomIn .5s">${S.me.avatar}</div><div style="margin-top:10px;font-weight:700">${esc(S.me.name)}</div></div>
          <div class="score-big grad" style="font-size:64px">VS</div>
          <div style="text-align:center"><div class="av" style="width:110px;height:110px;font-size:62px;border-radius:30px;background:rgba(255,79,216,.15);margin:auto;animation:zoomIn .5s .15s both">${S.opp.avatar}</div><div style="margin-top:10px;font-weight:700">${esc(S.opp.name)}</div></div>
        </div>
        <div class="muted">First to ${S.target} round wins${S.opp.bot ? ' · vs a bot (half XP)' : ''}</div>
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
      const isBanned = S.bans.includes(MODE_ORDER[i]);
      if (isBanned) { g.fillStyle = 'rgba(8,8,20,.72)'; g.fill(); }
      g.save(); g.translate(cx, cy); g.rotate(mid);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const many = n > 9;
      g.font = (many ? '22px' : '34px') + ' system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      g.save(); g.translate(R * (many ? 0.84 : 0.74), 0); g.rotate(Math.PI / 2); g.fillText(info.icon, 0, 0); g.restore();
      g.fillStyle = '#fff'; g.font = many ? '800 13px "Bricolage Grotesque", sans-serif' : '800 17px "Bricolage Grotesque", sans-serif';
      g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6;
      g.translate(R * (many ? 0.56 : 0.45), 0); g.fillText(isBanned ? '🚫' : info.short || info.name, 0, 0);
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
    S.mode = m.mode; S.chaos = m.chaos || null; if (m.bans) S.bans = m.bans;
    setChaos(null);
    $('#round-lbl').textContent = S.practice ? 'Practice' : `Round ${m.round}`; $('#mode-lbl').textContent = 'Spinning…';
    const stage = $('#stage');
    const ch = S.chaos && CHAOS_INFO[S.chaos];
    stage.innerHTML = `<div class="spin-wrap">${ch ? `<div class="chaos-banner"><b>⚡ CHAOS ROUND ⚡</b><span>${ch.icon} ${ch.name} — ${ch.desc}</span></div>` : ''}<div class="wheel-box"><div class="wheel-pointer" id="ptr"></div><canvas id="wheel"></canvas></div><div class="spin-caption">The wheel decides…</div></div>`;
    if (ch) SD.tone(180, 0.5, 'sawtooth', 0.1, 0, 520);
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
    const ch = S.chaos && CHAOS_INFO[S.chaos];
    stage.innerHTML = `<div class="intro" style="--c:${info.c}">${ch ? `<div class="chaos-tag">⚡ ${ch.icon} ${ch.name}</div>` : ''}<div class="big-ico">${info.icon}</div><div class="tag">${info.tag}</div><h2>${info.name}</h2><p>${info.rules}</p><div class="count" id="count"></div></div>`;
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
    setChaos(S.chaos);
    if (S.chaos) $('#mode-lbl').textContent = `${info.name} · ${CHAOS_INFO[S.chaos].icon} ${CHAOS_INFO[S.chaos].name}`;
    S.modeObj = Object.create(MODES[m.mode]);
    try { S.modeObj.start(ctx(), m.payload, m.dur); } catch (e) { console.error(e); stage.innerHTML = '<div class="center-col">Something went wrong in this mode.</div>'; }
  }

  function onRoundEnd(m) {
    const obj = S.modeObj;
    endModeObj(); clearPhase(); setChaos(null);
    const prevMe = S.score[S.me.id] || 0, prevOpp = S.score[S.opp.id] || 0;
    S.score = m.score;
    const won = m.winner === S.me.id, lost = m.winner === S.opp.id;
    S.history.push({ mode: m.mode, winner: m.winner });
    let xp = 0;
    if (!S.practice && SD.profile) xp = SD.profile.round(m.mode, won ? 'w' : lost ? 'l' : 'd', m.worth, S.opp.bot);
    const cls = won ? 'won' : lost ? 'lost' : 'draw';
    const two = m.worth === 2 ? ' (+2!)' : '';
    const title = won ? `Round won${two}! 🎉` : lost ? `${esc(S.opp.name)} takes it${two}` : 'Draw — no point';
    let detail = '';
    try { detail = MODES[m.mode].result(ctx(), m.detail || {}); } catch (e) { console.error(e); }
    const decided = (S.score[S.me.id] >= S.target || S.score[S.opp.id] >= S.target);
    $('#stage').innerHTML = `<div class="result ${cls}"><div class="round-lbl">${MODE_INFO[m.mode].icon} ${MODE_INFO[m.mode].name}</div><h2>${title}</h2>${detail}<div class="next-up">${xp ? `<span class="xp-pop">+${xp} XP</span> · ` : ''}${S.practice ? 'Practice round over…' : decided ? 'Match point decided…' : 'Next spin coming up…'}</div></div>`;
    renderHud();
    if (won) { [0, 1].slice(0, m.worth || 1).forEach((k) => { const i = $('#me-pips').children[prevMe + k]; if (i) i.classList.add('pop'); }); sfx.good(); }
    if (lost) { [0, 1].slice(0, m.worth || 1).forEach((k) => { const i = $('#opp-pips').children[prevOpp + k]; if (i) i.classList.add('pop'); }); sfx.bad(); }
    void obj;
  }

  function onMatchEnd(m) {
    clearPhase(); endModeObj(); setChaos(null); S.over = true;
    const won = m.winner === S.me.id, draw = m.winner === null;
    $('#end-emoji').textContent = S.practice ? '🎯' : draw ? '🤝' : won ? '🏆' : '😤';
    $('#end-title').textContent = S.practice ? (draw ? 'Practice: a draw' : won ? 'You beat the practice bot!' : 'The practice bot got you') : draw ? "It's a draw!" : won ? 'You win the duel!' : `${S.opp.name} wins`;
    $('#end-score').innerHTML = `<span style="color:var(--me)">${m.score[S.me.id] || 0}</span> – <span style="color:var(--opp)">${m.score[S.opp.id] || 0}</span>`;
    $('#end-sub').textContent = S.practice ? `${MODE_INFO[S.practice].icon} ${MODE_INFO[S.practice].name} · practice doesn't count` : `vs ${S.opp.avatar} ${S.opp.name}`;
    $('#end-xp').innerHTML = '';
    if (!S.practice && SD.profile) {
      const r = SD.profile.match(won ? 'w' : draw ? 'd' : 'l', S.opp.bot);
      const roundsXp = S.history.length; void roundsXp;
      $('#end-xp').innerHTML = `<div class="end-lvl"><span class="lvl-num">LV ${r.lvl}</span><div style="flex:1"><div class="xpbar"><i style="width:${Math.round((r.cur / r.need) * 100)}%"></i></div><small class="muted">+${r.xp} XP for the duel · ${r.cur}/${r.need} to level ${r.lvl + 1}</small></div></div>${r.up ? `<div class="lvl-up">⬆️ LEVEL UP! You're now level ${r.lvl} — ${esc(r.title)}</div>` : ''}`;
      if (SD.renderLevel) SD.renderLevel();
      hello();
    }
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
      $('#end-xp').innerHTML = '';
      if (!S.practice && S.history.length && SD.profile) { const r = SD.profile.match('w', S.opp.bot); $('#end-xp').innerHTML = `<div class="muted" style="margin-top:6px">+${r.xp} XP — counted as a win</div>${r.up ? `<div class="lvl-up">⬆️ LEVEL UP! You're now level ${r.lvl}</div>` : ''}`; if (SD.renderLevel) SD.renderLevel(); }
      $('#btn-rematch').disabled = true; $('#btn-rematch').textContent = 'Opponent left';
      show('end'); confetti();
    }
  }

  // ---- bans: each player removes one game before the first spin
  function onBanPhase(m) {
    clearPhase(); endModeObj();
    $('#round-lbl').textContent = 'Before we spin'; $('#mode-lbl').textContent = 'Ban a game';
    const stage = $('#stage');
    stage.innerHTML = `<div class="ban-wrap"><h2>🚫 Ban one game</h2><p class="muted">Pick the game you least want to play. It's taken off the wheel for this duel.</p>
      <div class="ban-grid">${MODE_ORDER.filter((k) => m.modes.includes(k)).map((k) => `<button class="ban-g" data-k="${k}" style="--c:${MODE_INFO[k].c}"><i>${MODE_INFO[k].icon}</i><span>${esc(MODE_INFO[k].short || MODE_INFO[k].name)}</span></button>`).join('')}</div>
      <div class="ban-st"><span id="ban-me">Tap a game to ban it</span><span id="ban-opp">${S.opp.avatar} ${esc(S.opp.name)} is choosing…</span></div></div>`;
    S.banTimer = SD.timer(stage, m.dur);
    const grid = stage.querySelector('.ban-grid');
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('.ban-g'); if (!b || grid.classList.contains('locked')) return;
      grid.classList.add('locked'); b.classList.add('picked'); sfx.bad();
      send({ t: 'ban', mode: b.dataset.k });
      $('#ban-me').textContent = `You banned ${MODE_INFO[b.dataset.k].icon} ${MODE_INFO[b.dataset.k].name}`;
    });
  }
  function onBans(m) {
    if (S.banTimer) { S.banTimer.stop && S.banTimer.stop(); S.banTimer = null; }
    S.bans = Object.values(m.bans);
    const row = (id, who) => { const k = m.bans[id]; return `<div class="ban-res ${id === S.me.id ? 'me' : 'opp'}"><span class="who">${who}</span>${k ? `<span class="g">${MODE_INFO[k].icon} ${esc(MODE_INFO[k].name)}</span>` : '<span class="g muted">no ban</span>'}</div>`; };
    $('#stage').innerHTML = `<div class="center-col ban-done"><h2>Off the wheel 🚫</h2>${row(S.me.id, 'You banned')}${row(S.opp.id, `${esc(S.opp.name)} banned`)}<p class="muted">Spinning in a moment…</p></div>`;
    sfx.whoosh && sfx.whoosh();
  }

  // ---- chaos rounds: a visual twist on the whole stage
  function setChaos(k) {
    const st = $('#stage');
    Object.keys(CHAOS_INFO).forEach((c) => st.classList.remove('chaos-' + c));
    if (k) st.classList.add('chaos-' + k);
  }

  // ---- rejoin after a dropped connection
  function onResumed(m) {
    clearTimeout(S.resumeTimer); S.resuming = false;
    S.me = { ...S.me, ...m.you }; S.opp = m.opp; S.score = m.score; S.target = m.target; S.practice = m.practice || null;
    hello(); renderHud(); toast('You’re back in the match! 🎉');
    if (m.over) {
      const my = S.score[S.me.id] || 0, their = S.score[S.opp.id] || 0;
      onMatchEnd({ winner: my > their ? S.me.id : their > my ? S.opp.id : null, score: S.score });
      return;
    }
    show('match'); sstore.set('sd-inmatch', '1');
    $('#round-lbl').textContent = `Round ${m.round || 1}`;
    $('#stage').innerHTML = `<div class="center-col"><div style="font-size:52px">✅</div><h2>You're back!</h2><p class="muted">${m.inRound ? 'This round is already running — you’ll jump back in on the next spin.' : m.phase === 'ban' ? 'Bans are being picked — the wheel spins next.' : 'Next spin coming up…'}</p></div>`;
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
  S.token = sstore.get('sd-token');
  // Reloaded the page mid-match? Try to take the seat back.
  if (S.token && sstore.get('sd-inmatch') === '1') { S.resuming = true; toast('Rejoining your match…', 3000); S.resumeTimer = setTimeout(() => { S.resuming = false; }, 15000); }
  connect();
})();
