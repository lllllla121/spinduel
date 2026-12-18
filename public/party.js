/* Spinduel Party Mode — client. Reuses the mini-games from modes*.js. */
(function () {
  const { MODES, MODE_INFO, esc, h, sfx } = SD;
  const $ = (s) => document.querySelector(s);
  const AVATARS = ['🦊', '🐙', '🐸', '🦄', '🐼', '🐯', '🤖', '👾', '🐲', '🦈', '🐧', '🦉', '🐵', '🍕', '🌵', '👻'];
  const EMOTES = ['👋', '😂', '😮', '😤', '🔥', '🫡', 'GG'];
  const GAMES = ['rare', 'flap', 'stack', 'odd', 'aim', 'simon', 'fruit', 'beat', 'circle', 'react', 'logo', 'hilo', 'spell', 'geo', 'wordle', 'draw', 'blocks'];
  const TEAM = [{ name: 'Red', icon: '🔴', c: '#ff4d6d' }, { name: 'Blue', icon: '🔵', c: '#29e3ff' }];
  const REACTS = ['👋', '😂', '🔥', '🎉', '😤', '😱', 'GG'];
  // Rules worded for a group instead of 1v1.
  const RULES = {
    flap: 'Click, tap or SPACE to flap through the gaps. Everyone gets the same pipes — fly furthest.',
    stack: 'Tap to drop each sliding block. Any overhang gets sliced off. Tallest tower wins.',
    odd: 'Tap the one square that is a slightly different color. 30 seconds — most levels wins.',
    aim: 'Hit 20 targets as fast as you can. Every miss adds half a second. Fastest time wins.',
    simon: 'Watch the color pattern, then repeat it. It gets longer every time. Longest pattern wins.',
    fruit: 'Swipe through the fruit, avoid the bombs. Same fruit for everyone — highest score in 30 seconds.',
    beat: 'Hit the arrows as they reach the top. Use ← ↓ ↑ → or D F J K (tap on phone). Highest score wins.',
    circle: 'Draw the most perfect circle you can in one stroke. 3 tries, your best counts.',
    react: 'Wait for green, then tap as fast as you can. 3 tries — lowest average wins. Tapping early costs you a full second.',
    rare: 'Krillion! Answer each prompt — the rarer your (correct) answer, the more points. You see the best answer from the rest of the party.',
    logo: 'Name the logo as it comes into focus. 6 logos — right answers score, faster answers score more.',
    hilo: 'Is the second thing higher or lower? 8 questions — speed bonus for quick right answers.',
    spell: 'Turn your sound on! Listen to each word and spell it. Right and fast scores most.',
    geo: 'Drop a pin where the city is. 5 cities — the closer your pin, the more points.',
    wordle: 'Everyone gets the same secret word. Fewest guesses wins (then fastest).',
    draw: 'Memorise the picture, then redraw it from memory. Best match wins.',
    blocks: 'Block Drop free-for-all! Clearing 2+ lines sends junk to a random rival. Last one standing ranks highest.',
  };
  const RIVAL = { id: -1, name: 'Top rival', avatar: '👑' };
  const MEDAL = ['🥇', '🥈', '🥉'];
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

  const S = { me: { id: null, name: '', avatar: '' }, players: [], host: null, code: null, state: 'home', modeObj: null, timers: [], board: {}, rounds: 5, gameState: 'lobby' };

  function toast(msg, ms = 2600) { const t = h(`<div class="toast">${esc(msg)}</div>`); $('#toasts').appendChild(t); setTimeout(() => t.remove(), ms); }
  const later = (ms, fn) => { const t = setTimeout(fn, ms); S.timers.push(t); return t; };
  const clearPhase = () => { S.timers.forEach(clearTimeout); S.timers = []; };
  function show(name) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'scr-' + name)); S.screen = name; window.scrollTo(0, 0); }
  const pl = (id) => S.players.find((p) => p.id === id) || { name: '?', avatar: '❔', id };

  // ---------------------------------------------------------------- socket
  let ws, retry = 0;
  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/party');
    ws.onopen = () => { retry = 0; $('#conn').hidden = true; hello(); const c = new URLSearchParams(location.search).get('code'); if (c && !S.code) { send({ t: 'join', code: c }); history.replaceState(null, '', location.pathname); } };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } onMsg(m); };
    ws.onclose = () => {
      $('#conn').hidden = false;
      if (S.screen !== 'home') { endModeObj(); clearPhase(); S.code = null; show('home'); toast('Disconnected from the party'); }
      setTimeout(connect, Math.min(8000, 800 * 2 ** retry++));
    };
  }
  const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const hello = () => send({ t: 'hello', name: S.me.name, avatar: S.me.avatar, lvl: SD.profile ? SD.profile.level().lvl : 0 });

  function onMsg(m) {
    switch (m.t) {
      case 'welcome': S.me.id = m.id; if (!S.me.name) { S.me.name = m.name; } break;
      case 'lobby': onLobby(m); break;
      case 'joined': if (m.id !== S.me.id) { toast(`${m.avatar} ${m.name} joined`); sfx.good(); } break;
      case 'left': toast(`${m.avatar} ${m.name} left`); break;
      case 'error': toast(m.msg); break;
      case 'home': S.code = null; show('home'); break;
      case 'aborted': endModeObj(); clearPhase(); toast(m.msg, 4000); S.gameState = 'lobby'; show('lobby'); break;
      case 'spin': onSpin(m); break;
      case 'roundStart': onRoundStart(m); break;
      case 'ev': if (S.modeObj && S.modeObj.ev) { try { S.modeObj.ev(m); } catch (e) { /* rival display only */ } } break;
      case 'board': renderBoard(m.rows); break;
      case 'roundEnd': onRoundEnd(m); break;
      case 'gameEnd': onGameEnd(m); break;
      case 'emote': floatEmote(m); break;
      case 'chat': addChat(m); break;
      case 'chatLog': $('#chat-log').innerHTML = ''; m.msgs.forEach((x) => addChat(x, true)); break;
      case 'nameRejected': toast('That name isn’t allowed — pick a different one', 3600); S.me.name = ''; store.set('sd-name', ''); $('#name').value = ''; break;
    }
  }

  // ---------------------------------------------------------------- home
  function initHome() {
    S.me.name = store.get('sd-name') || '';
    S.me.avatar = store.get('sd-avatar') || AVATARS[Math.floor(Math.random() * AVATARS.length)];
    $('#name').value = S.me.name;
    $('#avatars').innerHTML = AVATARS.map((a) => `<button type="button" data-a="${a}" class="${a === S.me.avatar ? 'sel' : ''}">${a}</button>`).join('');
    $('#avatars').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      S.me.avatar = b.dataset.a; store.set('sd-avatar', S.me.avatar);
      document.querySelectorAll('#avatars button').forEach((x) => x.classList.toggle('sel', x === b)); sfx.click(); hello();
    });
    const sync = () => { const v = $('#name').value.trim().slice(0, 16); if (v) { S.me.name = v; store.set('sd-name', v); } hello(); };
    $('#name').addEventListener('change', sync);
    $('#btn-create').addEventListener('click', () => { if (!ws || ws.readyState !== 1) return toast('Still connecting…'); sync(); sfx.click(); send({ t: 'create' }); });
    $('#join-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = $('#join-code').value.trim().toUpperCase();
      if (code.length !== 4) return toast('Codes are 4 characters');
      sync(); sfx.click(); send({ t: 'join', code });
    });
    $('#join-code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    $('#party-games').innerHTML = GAMES.map((g) => { const i = MODE_INFO[g]; return `<div class="mode-card" style="--c:${i.c}"><div class="mi">${i.icon}</div><h3>${i.name}</h3><div class="tag">${i.tag}</div><p>${RULES[g]}</p></div>`; }).join('');

    // host settings: teams + game pool
    $('#team-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { sfx.click(); send({ t: 'teams', on: b.dataset.t === '1' }); } });
    $('#pool').addEventListener('click', (e) => {
      const b = e.target.closest('.pool-g'); if (!b) return;
      const on = new Set(S.pool || GAMES);
      if (on.has(b.dataset.g)) on.delete(b.dataset.g); else on.add(b.dataset.g);
      if (!on.size) return toast('Keep at least one game switched on');
      sfx.click(); send({ t: 'pool', games: [...on] });
    });
    $('#pool-all').addEventListener('click', () => { sfx.click(); send({ t: 'pool', games: S.allGames || GAMES }); });
    $('#lobby-teams').addEventListener('click', (e) => { const b = e.target.closest('[data-join]'); if (b) { sfx.click(); send({ t: 'team', n: Number(b.dataset.join) }); } });
    // chat + reactions
    $('#react-bar').innerHTML = REACTS.map((e) => `<button type="button" data-e="${e}">${e === 'GG' ? '<b>GG</b>' : e}</button>`).join('');
    $('#react-bar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) send({ t: 'emote', e: b.dataset.e }); });
    $('#chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#chat-in').value.trim(); if (!v) return;
      send({ t: 'chat', text: v }); $('#chat-in').value = '';
    });

    // lobby controls
    const copy = (txt, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(msg), () => toast(txt)); };
    $('#btn-copy-code').addEventListener('click', () => copy(S.code, 'Code copied'));
    $('#btn-copy-link').addEventListener('click', () => copy(`${location.origin}/party.html?code=${S.code}`, 'Invite link copied'));
    $('#rounds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { send({ t: 'rounds', n: Number(b.dataset.n) }); sfx.click(); } });
    $('#btn-start').addEventListener('click', () => { sfx.click(); send({ t: 'start' }); });
    $('#btn-leave').addEventListener('click', () => { send({ t: 'leave' }); });
    $('#btn-again').addEventListener('click', () => { S.gameState = 'lobby'; show('lobby'); });
    $('#emotes').innerHTML = EMOTES.map((e) => `<button data-e="${e}" aria-label="emote">${e === 'GG' ? '<b style="font-size:15px">GG</b>' : e}</button>`).join('');
    $('#emotes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) send({ t: 'emote', e: b.dataset.e }); });
    const mute = $('#mute'); const sm = () => (mute.textContent = SD.isMuted() ? '🔇' : '🔊'); sm();
    mute.addEventListener('click', () => { SD.setMuted(!SD.isMuted()); sm(); });
  }

  // ---------------------------------------------------------------- lobby
  function onLobby(m) {
    const wasIn = !!S.code;
    S.code = m.code; S.players = m.players; S.host = m.host; S.rounds = m.rounds; S.teams = !!m.teams; S.pool = m.pool; S.allGames = m.games;
    $('#room-code').textContent = m.code;
    $('#lobby-count').textContent = `${m.players.length} / ${m.max} players`;
    const isHost = m.host === S.me.id;
    $('#lobby-players').innerHTML = m.players.map((p) => `<div class="lp ${p.id === S.me.id ? 'me' : ''}">${p.id === m.host ? '<span class="crown" title="Host">👑</span>' : ''}<div class="av">${p.avatar}</div><div class="nm">${esc(p.name)}${p.id === S.me.id ? ' (you)' : ''}</div></div>`).join('')
      + Array.from({ length: Math.max(0, Math.min(3, m.max - m.players.length)) }, () => '<div class="lp empty">waiting…</div>').join('');
    $('#lobby-host').hidden = !isHost; $('#lobby-wait').hidden = isHost;
    $('#rounds-lbl').textContent = m.rounds;
    // teams
    $('#lobby-players').hidden = S.teams; $('#lobby-teams').hidden = !S.teams;
    document.querySelectorAll('#team-seg button').forEach((b) => b.classList.toggle('sel', (b.dataset.t === '1') === S.teams));
    $('#mode-lbl-wait').textContent = S.teams ? ' · 🔴 Teams 🔵' : '';
    if (S.teams) {
      $('#lobby-teams').innerHTML = TEAM.map((t, n) => {
        const ps = m.players.filter((p) => p.team === n);
        const mine = (m.players.find((p) => p.id === S.me.id) || {}).team === n;
        return `<div class="team-col" style="--tc:${t.c}"><div class="team-h">${t.icon} ${t.name} <span class="muted">${ps.length}</span></div>
          ${ps.map((p) => `<div class="tp ${p.id === S.me.id ? 'me' : ''}">${p.id === m.host ? '👑' : ''}<span class="av">${p.avatar}</span><span class="nm">${esc(p.name)}${p.id === S.me.id ? ' (you)' : ''}</span></div>`).join('') || '<div class="tp empty muted">nobody yet</div>'}
          ${mine ? '<div class="team-you">you’re on this team</div>' : `<button class="btn team-join" data-join="${n}">Join ${t.name}</button>`}</div>`;
      }).join('');
    }
    // game pool
    const pool = new Set(m.pool || GAMES), all = m.games || GAMES;
    const chips = (cls) => all.map((g) => `<button type="button" class="pool-g ${pool.has(g) ? '' : 'off'}" data-g="${g}" style="--c:${MODE_INFO[g].c}" ${cls}>${MODE_INFO[g].icon} ${esc(MODE_INFO[g].short || MODE_INFO[g].name)}</button>`).join('');
    $('#pool').innerHTML = chips('');
    $('#pool-count').textContent = `(${pool.size} of ${all.length})`;
    $('#pool-view').innerHTML = isHost ? '' : `<div class="lbl">Games on the reel (${pool.size})</div>` + all.filter((g) => pool.has(g)).map((g) => `<span class="pool-g" style="--c:${MODE_INFO[g].c}">${MODE_INFO[g].icon} ${esc(MODE_INFO[g].short || MODE_INFO[g].name)}</span>`).join('');
    document.querySelectorAll('#rounds button').forEach((b) => b.classList.toggle('sel', Number(b.dataset.n) === m.rounds));
    const btn = $('#btn-start');
    const teamsOk = !S.teams || [0, 1].every((n) => m.players.some((p) => p.team === n));
    btn.disabled = m.players.length < 2 || !teamsOk;
    btn.textContent = m.players.length < 2 ? 'Need at least 2 players' : !teamsOk ? 'Both teams need a player' : `Start party · ${m.players.length} players${S.teams ? ' · teams' : ''}`;
    if (m.state === 'lobby' && (S.screen === 'home' || !wasIn)) { show('lobby'); sfx.whoosh && sfx.whoosh(); }
    if (S.gameState === 'lobby' && m.state === 'lobby' && S.screen === 'game') show('lobby');
  }

  // ---------------------------------------------------------------- side board
  function renderBoard(rows) {
    const el = $('#board'); if (!el) return;
    if (rows) S.liveRows = rows;
    const live = S.liveRows || [];
    const list = S.players.map((p) => ({ p, r: live.find((x) => x.id === p.id), total: (S.totals || {})[p.id] || 0 }));
    list.sort((a, b) => b.total - a.total);
    const teamHead = S.teams ? `<div class="team-score">${TEAM.map((t, n) => `<span style="--tc:${t.c}">${t.icon} ${t.name} <b>${(S.teamTotals || [0, 0])[n]}</b></span>`).join('')}</div>` : '';
    el.innerHTML = teamHead + `<h4>PLAYERS · POINTS</h4>` + list.map(({ p, r, total }, i) => `<div class="br ${p.id === S.me.id ? 'me' : ''} ${r && r.done ? 'done' : ''}" data-id="${p.id}" ${S.teams && p.team != null ? `style="box-shadow:inset 3px 0 0 ${TEAM[p.team].c}"` : ''}><span class="rk">${total}</span><span class="bav">${p.avatar}</span><span class="bn"><b>${esc(p.name)}${p.id === S.me.id ? ' (you)' : ''}</b><span>${r ? esc(r.s) : i === 0 && total ? 'leading' : '…'}</span></span></div>`).join('');
  }

  // ---------------------------------------------------------------- rounds
  function ctx() { return { stage: $('#stage'), send: (d) => send({ t: 'input', d }), me: { ...S.me, ...pl(S.me.id) }, opp: RIVAL, toast }; }
  function endModeObj() { if (S.modeObj && S.modeObj.end) { try { S.modeObj.end(); } catch (e) { console.error(e); } } S.modeObj = null; }

  function onSpin(m) {
    clearPhase(); endModeObj();
    if (m.round === 1) { S.totals = {}; S.players.forEach((p) => (S.totals[p.id] = 0)); S.teamTotals = [0, 0]; }
    S.gameState = 'playing'; S.liveRows = null;
    show('game');
    $('#round-lbl').textContent = `Round ${m.round} / ${m.rounds}`; $('#mode-lbl').textContent = 'Picking a game…';
    renderBoard();
    // slot-machine reel
    const list = []; for (let i = 0; i < 26; i++) list.push(m.games[(i + Math.floor(Math.random() * m.games.length)) % m.games.length]);
    list.push(m.game);
    $('#stage').innerHTML = `<div class="reel"><div class="reel-win"><div class="reel-strip" id="strip">${list.map((g) => `<div class="reel-item"><i>${MODE_INFO[g].icon}</i>${MODE_INFO[g].name}</div>`).join('')}</div></div><div class="muted">The reel decides…</div></div>`;
    const strip = $('#strip'), H = 120, end = (list.length - 1) * H, DUR = 2600, t0 = performance.now();
    let lastIdx = -1;
    sfx.whoosh && sfx.whoosh();
    const frame = (now) => {
      if (!document.body.contains(strip)) return;
      const p = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - p, 4), y = end * e;
      strip.style.transform = `translateY(${-y}px)`;
      const idx = Math.floor(y / H + 0.5); if (idx !== lastIdx) { lastIdx = idx; sfx.tick && sfx.tick(); }
      if (p < 1) requestAnimationFrame(frame); else later(350, () => intro(m));
    };
    requestAnimationFrame(frame);
  }

  function intro(m) {
    const info = MODE_INFO[m.game];
    $('#mode-lbl').textContent = info.name; sfx.win();
    $('#stage').innerHTML = `<div class="intro" style="--c:${info.c}"><div class="big-ico">${info.icon}</div><div class="tag">${info.tag} · everyone plays</div><h2>${info.name}</h2><p>${RULES[m.game]}</p><div class="count" id="count"></div></div>`;
    const endAt = performance.now() + Math.max(1200, m.ms - 2600 - 350 - 150);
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
    show('game');
    $('#mode-lbl').textContent = MODE_INFO[m.game].name;
    const stage = $('#stage'); stage.innerHTML = '';
    S.modeObj = Object.create(MODES[m.game]);
    try { S.modeObj.start(ctx(), m.payload, m.dur); } catch (e) { console.error(e); stage.innerHTML = '<div class="center-col">Something went wrong in this game.</div>'; }
  }

  const placeLbl = (n) => (n <= 3 ? MEDAL[n - 1] : `${n}th`);
  function rowsHtml(rows, key) {
    return rows.map((r, i) => `<div class="pr ${r.id === S.me.id ? 'me' : ''}" style="animation-delay:${i * 0.08}s"><span class="pl">${placeLbl(r.place)}</span><span class="pav">${r.avatar}</span><span class="pn"><b>${esc(r.name)}${r.id === S.me.id ? ' (you)' : ''}</b><span>${esc(r.show || '')}</span></span>${key === 'round' ? `<span class="pp">+${r.pts}</span>` : '<span></span>'}<span class="pt">${r.total}</span></div>`).join('');
  }

  function onRoundEnd(m) {
    endModeObj(); clearPhase();
    S.totals = {}; m.rows.forEach((r) => (S.totals[r.id] = r.total));
    if (m.teams) S.teamTotals = m.teams.map((t) => t.total);
    S.liveRows = null; renderBoard();
    const mine = m.rows.find((r) => r.id === S.me.id);
    const info = MODE_INFO[m.game];
    const title = mine ? (mine.place === 1 ? 'You won the round! 🎉' : `You came ${placeLbl(mine.place)}`) : 'Round over';
    $('#stage').innerHTML = `<div class="result ${mine && mine.place === 1 ? 'won' : 'draw'}"><div class="round-lbl">${info.icon} ${info.name} · round ${m.round} of ${m.rounds}</div><h2>${title}</h2>
      ${m.note ? `<div class="muted">${esc(m.note)}</div>` : ''}
      ${m.teams ? `<div class="team-round">${m.teams.map((t) => `<span style="--tc:${TEAM[t.n].c}">${TEAM[t.n].icon} ${TEAM[t.n].name} <b>+${t.pts}</b> <small>(${t.total})</small></span>`).join('')}</div>` : ''}
      <div class="ptable">${rowsHtml(m.rows, 'round')}</div><div class="next-up">${m.last ? 'Final results coming up…' : 'Next game coming up…'}</div></div>`;
    if (mine && mine.place === 1) sfx.good(); else sfx.click();
  }

  function onGameEnd(m) {
    endModeObj(); clearPhase();
    S.gameState = 'lobby';
    const top = m.rows.slice(0, 3);
    const order = [1, 0, 2].filter((i) => top[i]);
    $('#podium').innerHTML = order.map((i) => { const r = top[i]; return `<div class="pod p${r.place > 3 ? 3 : r.place}"><div class="pav" style="animation-delay:${0.2 + (2 - i) * 0.25}s">${r.avatar}</div><div class="pnm">${esc(r.name)}</div><div class="pts">${r.total} pts</div><div class="blk">${r.place}</div></div>`; }).join('');
    $('#final-list').innerHTML = rowsHtml(m.rows.map((r) => ({ ...r, show: '' })), 'final');
    const mine = m.rows.find((r) => r.id === S.me.id);
    const winners = m.rows.filter((r) => r.place === 1);
    $('#end-title').textContent = mine && mine.place === 1 ? (winners.length > 1 ? 'You tied for 1st! 🏆' : 'You win the party! 🏆') : `${winners.map((w) => w.name).join(' & ')} ${winners.length > 1 ? 'win' : 'wins'} the party!`;
    let iWon = mine && mine.place === 1;
    const tf = $('#team-final');
    tf.hidden = !m.teams;
    if (m.teams) {
      const [a, b] = m.teams, myTeam = mine ? mine.team : null;
      const win = a.total === b.total ? null : a.total > b.total ? a.n : b.n;
      tf.innerHTML = `<div class="tf-big">${win === null ? '🤝 The teams tied!' : `${TEAM[win].icon} Team ${TEAM[win].name} wins!`}</div><div class="team-round">${m.teams.map((t) => `<span style="--tc:${TEAM[t.n].c}">${TEAM[t.n].icon} ${TEAM[t.n].name} <b>${t.total}</b></span>`).join('')}</div>`;
      $('#end-title').textContent = win === null ? 'It’s a team tie!' : myTeam === win ? 'Your team wins! 🏆' : `Team ${TEAM[win].name} wins the party!`;
      iWon = win !== null && myTeam === win;
    }
    $('#party-xp').innerHTML = '';
    if (mine && SD.profile) {
      const r = SD.profile.addXp(iWon ? 60 : mine.place <= 3 ? 35 : 20);
      $('#party-xp').innerHTML = `<div class="muted">+${r.xp} XP · level ${r.lvl}</div>${r.up ? `<div class="lvl-up">⬆️ LEVEL UP! You're now level ${r.lvl} — ${esc(r.title)}</div>` : ''}`;
      hello();
    }
    show('end');
    if (iWon) { sfx.win(); confetti(); } else sfx.lose();
  }

  function confetti() {
    const box = $('#confetti'); const cols = ['#29e3ff', '#ff4fd8', '#3dff9a', '#ffe600', '#7c5cff', '#ff8a3d'];
    for (let i = 0; i < 120; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = 2 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * 0.6 + 's';
      box.appendChild(c); setTimeout(() => c.remove(), 5500);
    }
  }

  function addChat(m, quiet) {
    const log = $('#chat-log'); if (!log) return;
    const e = log.querySelector('.chat-empty'); if (e) e.remove();
    const line = h(`<div class="chat-line ${m.from === S.me.id ? 'me' : ''}"><span class="cav">${m.avatar}</span><span><b>${esc(m.name)}</b> ${esc(m.text)}</span></div>`);
    log.appendChild(line);
    while (log.children.length > 40) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    if (!quiet && m.from !== S.me.id) { SD.tone(880, 0.05, 'sine', 0.06); if (S.screen !== 'lobby') toast(`${m.avatar} ${m.name}: ${m.text}`); }
  }

  function floatEmote(m) {
    const p = pl(m.from);
    const row = document.querySelector(`#board .br[data-id="${m.from}"]`);
    const r = row && S.screen === 'game' ? row.getBoundingClientRect() : { left: window.innerWidth / 2 - 20, top: window.innerHeight - 140, width: 40 };
    const e = h(`<div class="float-emote">${m.e === 'GG' ? '<b style="font-size:22px">GG</b>' : esc(m.e)}<span style="font-size:16px;margin-left:4px">${p.avatar}</span></div>`);
    e.style.left = r.left + r.width / 2 - 20 + 'px'; e.style.top = r.top + 'px';
    document.body.appendChild(e); setTimeout(() => e.remove(), 1900);
  }

  initHome();
  connect();
})();
