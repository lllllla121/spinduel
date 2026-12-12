/* Spinduel — shared helpers + the 7 mini-game clients */
(function () {
  const SD = (window.SD = {});

  // ------------------------------------------------------------ helpers
  SD.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  SD.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  SD.rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  SD.fmt = (n, d = 0) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });

  SD.MODE_INFO = {
    rare:   { short: 'Rare', name: 'Rare Answers',     tag: 'Krillion-style', icon: '🦐', c: '#29e3ff', rules: '3 prompts, 20 seconds each. Obvious answers barely score. The rarer your (valid) answer, the more points.' },
    wordle: { short: 'Word Duel', name: 'Word Duel',        tag: 'Wordle-style',   icon: '🔤', c: '#3dff9a', rules: 'You both chase the same secret 5-letter word. First to crack it wins the round.' },
    circle: { short: 'Circle', name: 'Perfect Circle',   tag: 'Steady hands',   icon: '⭕', c: '#ff8a3d', rules: 'Draw the most perfect circle you can in one stroke. 3 tries, your best counts.' },
    beat:   { short: 'Beat', name: 'Beat Battle',      tag: 'Rhythm duel',    icon: '🎤', c: '#ff4fd8', rules: 'Hit the arrows as they reach the top. Use ← ↓ ↑ → or D F J K (tap on phone). Higher score wins.' },
    logo:   { short: 'Logo', name: 'Name the Logo',    tag: 'Quick-fire',     icon: '🏷️', c: '#ffd23f', rules: '6 blurry logos sharpen over time. Pick the brand — faster correct answers score more.' },
    draw:   { short: 'Memory', name: 'Draw from Memory', tag: 'Memory',         icon: '🎨', c: '#a77bff', rules: 'Study the picture for 5 seconds. Then redraw it — shapes, spots and colors all count.' },
    react:  { short: 'Reaction', name: 'Reaction Time',    tag: 'Best of 3',      icon: '⚡', c: '#ff4d6d', rules: 'Wait for green, then click or tap as fast as you can. Win 2 of 3 trials. Clicking early = fail.' },
  };

  // ------------------------------------------------------------ sound
  let ac = null, muted = false;
  try { muted = localStorage.getItem('sd-muted') === '1'; } catch (e) {}
  SD.audio = () => {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  SD.isMuted = () => muted;
  SD.setMuted = (m) => { muted = m; try { localStorage.setItem('sd-muted', m ? '1' : '0'); } catch (e) {} };
  SD.tone = (freq, dur = 0.1, type = 'sine', vol = 0.15, when = 0, slideTo) => {
    if (muted) return; const a = SD.audio(); if (!a) return;
    const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  };
  SD.sfx = {
    click: () => SD.tone(600, 0.05, 'square', 0.05),
    tick: () => SD.tone(1400, 0.03, 'square', 0.04),
    good: () => { SD.tone(660, 0.1, 'triangle', 0.15); SD.tone(990, 0.15, 'triangle', 0.12, 0.08); },
    bad: () => SD.tone(220, 0.25, 'sawtooth', 0.08, 0, 110),
    count: () => SD.tone(880, 0.08, 'sine', 0.15),
    go: () => SD.tone(1320, 0.18, 'sine', 0.18),
    win: () => [523, 659, 784, 1047].forEach((f, i) => SD.tone(f, 0.22, 'triangle', 0.16, i * 0.1)),
    lose: () => [392, 330, 262].forEach((f, i) => SD.tone(f, 0.3, 'triangle', 0.13, i * 0.14)),
    whoosh: () => SD.tone(200, 0.4, 'sawtooth', 0.04, 0, 900),
  };

  // ------------------------------------------------------------ shared UI bits
  SD.timer = (stage, ms) => {
    const el = SD.h('<div class="timer"><i></i></div>');
    stage.appendChild(el);
    const anim = el.firstChild.animate([{ transform: 'scaleX(1)', backgroundPosition: '0% 0' }, { transform: 'scaleX(0)', backgroundPosition: '100% 0' }], { duration: ms, fill: 'forwards', easing: 'linear' });
    return { stop() { anim.pause(); }, remove() { el.remove(); } };
  };
  SD.vs = (ctx, rows) => `<div class="vs-table">
      <div class="l"><b>${ctx.me.avatar} ${SD.esc(ctx.me.name)}</b></div><div></div><div class="r"><b>${SD.esc(ctx.opp.name)} ${ctx.opp.avatar}</b></div>
      ${rows.map(([k, a, b]) => `<div class="v me l">${a}</div><div class="k">${k}</div><div class="v opp r">${b}</div>`).join('')}
    </div>`;
  const setupCanvas = (cv, w, h) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return g;
  };
  const pointerPos = (cv, e, w, h) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h]; };

  const MODES = (SD.MODES = {});

  // ============================================================ 1. RARE ANSWERS
  const TIER = { c: ['Shallow', 10], u: ['Reef', 25], r: ['Twilight', 50], l: ['Abyss', 100] };
  const tierBadge = (t) => (t ? `<span class="tier t-${t}">${TIER[t][0]} +${TIER[t][1]}</span>` : `<span class="tier t-x">No answer +0</span>`);
  MODES.rare = {
    start(ctx, p) {
      this.ctx = ctx;
      ctx.stage.innerHTML = `
        <div class="g-head"><span class="g-title" id="ra-n">Prompt 1/${p.n}</span>
          <span class="chip" id="ra-tot">You <b id="ra-me">0</b> · <b id="ra-op">0</b> Opp</span></div>
        <div class="center-col">
          <div class="tiers">${['c', 'u', 'r', 'l'].map((t) => `<span class="tier t-${t}">${TIER[t][0]} ${TIER[t][1]}</span>`).join('')}</div>
          <div class="prompt" id="ra-q">Get ready…</div>
          <form class="ans-form" id="ra-form"><input class="input" id="ra-in" placeholder="Type a rare answer…" autocomplete="off" maxlength="40" disabled /><button class="btn primary" disabled id="ra-go">Lock in</button></form>
          <div class="status" id="ra-st"></div>
          <span class="chip opp" id="ra-opp">Opponent is thinking…</span>
          <div id="ra-rev" class="reveal-row"></div>
        </div>`;
      const form = ctx.stage.querySelector('#ra-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = this.inp.value.trim();
        if (!v || this.locked) return;
        ctx.send({ i: this.i, answer: v });
      });
      this.inp = ctx.stage.querySelector('#ra-in');
    },
    ev(m) {
      const S = this.ctx.stage, q = (s) => S.querySelector(s);
      if (m.k === 'prompt') {
        this.i = m.i; this.locked = false;
        if (this.tm) this.tm.remove();
        this.tm = SD.timer(S, m.dur);
        q('#ra-n').textContent = `Prompt ${m.i + 1}/3`;
        q('#ra-q').textContent = m.q;
        q('#ra-rev').innerHTML = ''; q('#ra-st').innerHTML = '';
        q('#ra-opp').textContent = 'Opponent is thinking…'; q('#ra-opp').classList.remove('ok');
        this.inp.disabled = false; q('#ra-go').disabled = false; this.inp.value = ''; this.inp.focus();
        q('#ra-form').style.display = '';
        SD.sfx.whoosh();
      } else if (m.k === 'reject') {
        q('#ra-form').classList.remove('shake'); void q('#ra-form').offsetWidth; q('#ra-form').classList.add('shake');
        q('#ra-st').textContent = `“${m.answer}” isn't on our list — try another!`;
        this.inp.select(); SD.sfx.bad();
      } else if (m.k === 'locked') {
        this.locked = true; this.inp.disabled = true; q('#ra-go').disabled = true;
        q('#ra-st').innerHTML = `Locked in: <b style="text-transform:capitalize">${SD.esc(m.answer)}</b> ${tierBadge(m.tier)}`;
        SD.sfx.good();
      } else if (m.k === 'oppLocked') {
        q('#ra-opp').textContent = 'Opponent locked in ✓'; q('#ra-opp').classList.add('ok');
      } else if (m.k === 'reveal') {
        if (this.tm) this.tm.stop();
        this.inp.disabled = true; q('#ra-go').disabled = true; q('#ra-form').style.display = 'none'; q('#ra-st').innerHTML = '';
        const mine = m.res[this.ctx.me.id], theirs = m.res[this.ctx.opp.id];
        const box = (who, r, cls) => `<div class="reveal-box ${cls}"><div class="who">${who}</div><div class="ans">${r.answer ? SD.esc(r.answer) : '—'}</div>${tierBadge(r.tier)}</div>`;
        q('#ra-rev').innerHTML = box('You', mine, 'me') + box(SD.esc(this.ctx.opp.name), theirs, 'opp');
        q('#ra-me').textContent = m.totals[this.ctx.me.id]; q('#ra-op').textContent = m.totals[this.ctx.opp.id];
      }
    },
    end() { if (this.tm) this.tm.stop(); },
    result(ctx, d) { return SD.vs(ctx, [['Points', d.totals[ctx.me.id] ?? 0, d.totals[ctx.opp.id] ?? 0]]); },
  };

  // ============================================================ 2. WORD DUEL
  MODES.wordle = {
    start(ctx, p, dur) {
      this.ctx = ctx; this.row = 0; this.cur = ''; this.busy = false; this.oppRow = 0; this.keys = {};
      const tiles = Array.from({ length: 6 }, () => `<div class="wrow">${'<div class="tile"></div>'.repeat(5)}</div>`).join('');
      const mini = '<i></i>'.repeat(30);
      const rows = ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫'];
      ctx.stage.innerHTML = `
        <div class="g-head"><span class="g-title">Crack the word first</span><span class="chip" id="wd-st">6 guesses</span></div>
        <div class="wd">
          <div class="wd-main">
            <div class="wgrid" id="wd-grid">${tiles}</div>
            <div class="kb">${rows.map((r) => `<div class="kb-row">${[...r].map((k) => `<button class="key ${k === '⏎' || k === '⌫' ? 'wide' : ''}" data-k="${k}">${k === '⏎' ? 'ENTER' : k}</button>`).join('')}</div>`).join('')}</div>
          </div>
          <div class="opp-panel"><span class="chip opp">${ctx.opp.avatar} ${SD.esc(ctx.opp.name)}</span><div class="mini" id="wd-mini">${mini}</div></div>
        </div>`;
      this.tm = SD.timer(ctx.stage, dur);
      this.onKey = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') this.press('⏎');
        else if (e.key === 'Backspace') this.press('⌫');
        else if (/^[a-zA-Z]$/.test(e.key)) this.press(e.key.toLowerCase());
      };
      window.addEventListener('keydown', this.onKey);
      ctx.stage.querySelectorAll('.key').forEach((b) => b.addEventListener('click', () => this.press(b.dataset.k)));
    },
    tiles(r) { return this.ctx.stage.querySelectorAll('#wd-grid .wrow')[r].children; },
    press(k) {
      if (this.busy || this.row >= 6 || this.done) return;
      if (k === '⌫') this.cur = this.cur.slice(0, -1);
      else if (k === '⏎') {
        if (this.cur.length < 5) return this.shake();
        this.busy = true; this.ctx.send({ guess: this.cur }); return;
      } else if (this.cur.length < 5) { this.cur += k; SD.sfx.tick(); }
      const t = this.tiles(this.row);
      for (let i = 0; i < 5; i++) { t[i].textContent = this.cur[i] || ''; t[i].classList.toggle('filled', !!this.cur[i]); }
    },
    shake() { const r = this.ctx.stage.querySelectorAll('#wd-grid .wrow')[this.row]; r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); },
    ev(m) {
      const S = this.ctx.stage;
      if (m.k === 'reject') { this.busy = false; this.shake(); SD.sfx.bad(); this.ctx.toast(m.reason || 'Try another word'); }
      if (m.k === 'fb') {
        const t = this.tiles(this.row);
        const rank = { b: 1, y: 2, g: 3 };
        m.marks.forEach((mk, i) => setTimeout(() => {
          t[i].textContent = m.guess[i]; t[i].classList.add('flip', mk); SD.tone(500 + i * 80, 0.06, 'triangle', 0.08);
          const key = S.querySelector(`.key[data-k="${m.guess[i]}"]`);
          if (key && (rank[mk] > (rank[this.keys[m.guess[i]]] || 0))) { key.classList.remove('b', 'y', 'g'); key.classList.add(mk); this.keys[m.guess[i]] = mk; }
        }, i * 140));
        this.row++; this.cur = '';
        setTimeout(() => { this.busy = false; }, 700);
        S.querySelector('#wd-st').textContent = `${6 - this.row} guesses left`;
      }
      if (m.k === 'oppfb') {
        const cells = S.querySelectorAll('#wd-mini i');
        m.marks.forEach((mk, i) => cells[this.oppRow * 5 + i] && cells[this.oppRow * 5 + i].classList.add(mk));
        this.oppRow++;
      }
    },
    end() { this.done = true; window.removeEventListener('keydown', this.onKey); if (this.tm) this.tm.stop(); },
    result(ctx, d) {
      const word = `<div class="wrow" style="display:inline-grid">${[...d.word].map((c) => `<div class="tile g">${c}</div>`).join('')}</div>`;
      const who = d.solved ? (d.solved === ctx.me.id ? `You solved it in ${d.tries}!` : `${SD.esc(ctx.opp.name)} solved it in ${d.tries}`) : 'Nobody solved it — closest guess wins';
      return `<div class="muted">The word was</div>${word}<div>${who}</div>`;
    },
  };

  // ============================================================ 3. PERFECT CIRCLE
  MODES.circle = {
    start(ctx, p, dur) {
      this.ctx = ctx; this.tries = 0; this.best = 0; this.done = false;
      ctx.stage.innerHTML = `
        <div class="g-head"><span class="g-title">One stroke · 3 tries</span>
          <span class="chip me">Best <b id="ci-best">—</b></span><span class="chip opp" id="ci-opp">Opp best —</span></div>
        <div class="center-col">
          <div class="cv-wrap circle-wrap"><canvas id="ci-cv"></canvas><div class="cv-hint" id="ci-hint">Draw a circle ✍️</div><div class="cv-score" id="ci-score"></div></div>
          <div class="tries" id="ci-tries"><i></i><i></i><i></i></div>
          <div class="status" id="ci-st"></div>
        </div>`;
      this.tm = SD.timer(ctx.stage, dur);
      const W = 460, cv = ctx.stage.querySelector('#ci-cv'), g = setupCanvas(cv, W, W);
      this.cv = cv; this.g = g; this.W = W;
      let pts = null;
      const q = (s) => ctx.stage.querySelector(s);
      this.drawGuide();
      cv.addEventListener('pointerdown', (e) => {
        if (this.done || this.tries >= 3) return;
        cv.setPointerCapture(e.pointerId);
        pts = [pointerPos(cv, e, W, W)];
        q('#ci-hint').style.opacity = 0; q('#ci-score').textContent = ''; q('#ci-st').textContent = '';
        this.drawGuide();
      });
      cv.addEventListener('pointermove', (e) => {
        if (!pts) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const ce of evs) {
          const pt = pointerPos(cv, ce, W, W), last = pts[pts.length - 1];
          g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(pt[0], pt[1]); g.stroke();
          pts.push(pt);
        }
      });
      const up = () => { if (!pts) return; const p2 = pts; pts = null; this.evaluate(p2); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    },
    drawGuide() {
      const g = this.g, W = this.W;
      g.clearRect(0, 0, W, W);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(W / 2, W / 2, 4, 0, 7); g.fill();
    },
    evaluate(pts) {
      const q = (s) => this.ctx.stage.querySelector(s);
      const fail = (msg) => { q('#ci-st').textContent = msg; SD.sfx.bad(); this.drawGuide(); };
      if (pts.length < 20) return fail('Keep going — draw a full circle!');
      let cx = 0, cy = 0; pts.forEach(([x, y]) => { cx += x; cy += y; }); cx /= pts.length; cy /= pts.length;
      const rs = pts.map(([x, y]) => Math.hypot(x - cx, y - cy));
      const avg = rs.reduce((a, b) => a + b) / rs.length;
      if (avg < 45) return fail('Too small — go bigger!');
      let turn = 0;
      for (let i = 1; i < pts.length; i++) {
        let d = Math.atan2(pts[i][1] - cy, pts[i][0] - cx) - Math.atan2(pts[i - 1][1] - cy, pts[i - 1][0] - cx);
        if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; turn += d;
      }
      turn = Math.abs(turn) / (2 * Math.PI);
      if (turn < 0.88) return fail('Close the loop — draw all the way round!');
      if (turn > 1.35) return fail('Just one lap, please!');
      const err = rs.reduce((a, r) => a + Math.abs(r - avg), 0) / rs.length / avg;
      let score = Math.max(0, 100 * (1 - err * 4.2));
      score = Math.round(score * 10) / 10;
      // recolor stroke by error
      const g = this.g; this.drawGuide(); g.lineWidth = 6; g.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) {
        const e = Math.min(1, Math.abs(rs[i] - avg) / avg / 0.12);
        g.strokeStyle = `hsl(${140 - e * 140}, 90%, 58%)`;
        g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
      }
      g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, avg, 0, 7); g.stroke(); g.setLineDash([]);
      this.tries++; this.best = Math.max(this.best, score);
      q('#ci-score').textContent = score.toFixed(1) + '%';
      q('#ci-score').style.color = `hsl(${score * 1.3}, 90%, 62%)`;
      q('#ci-best').textContent = this.best.toFixed(1) + '%';
      q('#ci-tries').children[this.tries - 1].classList.add('used');
      q('#ci-st').textContent = this.tries >= 3 ? 'All tries used — waiting for opponent…' : score > 90 ? 'Wow, nearly perfect!' : 'Nice! Try to beat it.';
      score > 85 ? SD.sfx.good() : SD.sfx.click();
      this.ctx.send({ score });
    },
    ev(m) { if (m.k === 'opp') this.ctx.stage.querySelector('#ci-opp').textContent = `Opp best ${m.best.toFixed(1)}% (${m.tries}/3)`; },
    end() { this.done = true; if (this.tm) this.tm.stop(); },
    result(ctx, d) { const f = (v) => (v === undefined ? '—' : v.toFixed(1) + '%'); return SD.vs(ctx, [['Best circle', f(d.best[ctx.me.id]), f(d.best[ctx.opp.id])]]); },
  };

  // ============================================================ 4. BEAT BATTLE
  const LANE_COL = ['#ff4fd8', '#29e3ff', '#3dff9a', '#ffd23f'];
  const LANE_ROT = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
  const LANE_KEYS = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, d: 0, f: 1, j: 2, k: 3, D: 0, F: 1, J: 2, K: 3 };
  const ARROW = [[0, -1], [0.95, -0.05], [0.4, -0.05], [0.4, 0.92], [-0.4, 0.92], [-0.4, -0.05], [-0.95, -0.05]];
  function drawArrow(g, x, y, size, lane, fill, stroke, glow) {
    g.save(); g.translate(x, y); g.rotate(LANE_ROT[lane]);
    const s = size / 2;
    g.beginPath(); ARROW.forEach(([px, py], i) => (i ? g.lineTo(px * s, py * s) : g.moveTo(px * s, py * s))); g.closePath();
    g.lineJoin = 'round';
    if (glow) { g.shadowColor = glow; g.shadowBlur = 22; }
    if (fill) { g.fillStyle = fill; g.fill(); }
    g.shadowBlur = 0;
    if (stroke) { g.lineWidth = 4; g.strokeStyle = stroke; g.stroke(); }
    g.restore();
  }
  SD.beatChart = (seed) => {
    const R = SD.rng(seed);
    const bpm = 118 + Math.floor(R() * 26), beat = 60 / bpm;
    const bars = Math.floor(29 / (4 * beat));
    const notes = []; let prev = 0;
    for (let b = 1; b < bars; b++) {
      const dens = 0.3 + 0.45 * (b / bars);
      for (let s = 0; s < 8; s++) {
        if (R() > (s % 2 === 0 ? dens * 1.35 : dens * 0.8)) continue;
        const t = (b * 4 + s / 2) * beat;
        let lane = R() < 0.4 ? (prev + (R() < 0.5 ? 1 : 3)) % 4 : Math.floor(R() * 4);
        notes.push({ t, lane }); prev = lane;
        if (b > bars / 2 && R() < 0.08) notes.push({ t, lane: (lane + 2) % 4 });
      }
    }
    return { bpm, beat, bars, notes };
  };
  MODES.beat = {
    start(ctx, p) {
      this.ctx = ctx; this.done = false;
      const ch = (this.chart = SD.beatChart(p.seed));
      ctx.stage.innerHTML = `
        <div class="beat">
          <div class="tug-labels"><span style="color:var(--me)">${ctx.me.avatar} <b id="bt-me">0</b></span><span id="bt-combo" class="muted"></span><span style="color:var(--opp)"><b id="bt-op">0</b> ${ctx.opp.avatar}</span></div>
          <div class="tug"><i id="bt-tug"></i></div>
          <canvas class="beat-cv" id="bt-cv"></canvas>
          <div class="lane-btns">${[0, 1, 2, 3].map((l) => `<button data-l="${l}" style="color:${LANE_COL[l]}">${['◀', '▼', '▲', '▶'][l]}</button>`).join('')}</div>
          <div class="muted" style="font-size:14px">← ↓ ↑ → &nbsp;or&nbsp; D F J K</div>
        </div>`;
      const W = 420, H = 430, cv = ctx.stage.querySelector('#bt-cv');
      this.g = setupCanvas(cv, W, H); this.W = W; this.H = H;
      this.a = SD.audio();
      const clock = () => (this.a ? this.a.currentTime : performance.now() / 1000);
      this.clock = clock;
      this.t0 = clock() + 3; // 3s count-in
      this.notes = ch.notes.map((n) => ({ ...n, hit: false, missed: false }));
      this.score = 0; this.combo = 0; this.maxCombo = 0; this.judged = 0; this.accSum = 0; this.oppScore = 0;
      this.flash = [0, 0, 0, 0]; this.popups = [];
      this.scheduleMusic();
      this.onKey = (e) => { if (e.repeat) return; const l = LANE_KEYS[e.key]; if (l !== undefined) { e.preventDefault(); this.hit(l); } };
      window.addEventListener('keydown', this.onKey);
      ctx.stage.querySelectorAll('.lane-btns button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.hit(+b.dataset.l); }));
      cv.addEventListener('pointerdown', (e) => { const [x] = pointerPos(cv, e, W, H); this.hit(Math.max(0, Math.min(3, Math.floor(x / (W / 4))))); });
      this.liveIv = setInterval(() => ctx.send({ live: Math.round(this.score), combo: this.combo }), 700);
      const loop = () => { if (this.done) return; this.frame(); this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
    },
    scheduleMusic() {
      const a = this.a; if (!a || SD.isMuted()) return;
      const ch = this.chart, t0 = this.t0, beat = ch.beat;
      const master = (this.master = a.createGain()); master.gain.value = 0.55; master.connect(a.destination);
      const noise = a.createBuffer(1, a.sampleRate * 0.1, a.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const env = (node, t, v, d) => { const g = a.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); node.connect(g).connect(master); return g; };
      const roots = [110, 87.31, 130.81, 98];
      const lanePitch = [440, 523.25, 587.33, 659.25];
      const end = t0 + ch.bars * 4 * beat;
      for (let k = -4; ; k++) {
        const t = t0 + k * beat; if (t > end) break;
        if (k < 0) { const o = a.createOscillator(); o.frequency.value = 1000; env(o, t, 0.15, 0.08); o.start(t); o.stop(t + 0.1); continue; }
        const kick = a.createOscillator(); kick.frequency.setValueAtTime(150, t); kick.frequency.exponentialRampToValueAtTime(42, t + 0.14); env(kick, t, 0.9, 0.18); kick.start(t); kick.stop(t + 0.2);
        const hs = a.createBufferSource(); hs.buffer = noise; const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; hs.connect(hp); env(hp, t + beat / 2, 0.22, 0.05); hs.start(t + beat / 2);
        if (k % 2 === 1) { const sn = a.createBufferSource(); sn.buffer = noise; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; sn.connect(bp); env(bp, t, 0.35, 0.12); sn.start(t); }
        const bass = a.createOscillator(); bass.type = 'sawtooth'; bass.frequency.value = roots[Math.floor(k / 4) % 4]; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; bass.connect(lp); env(lp, t, 0.22, beat * 0.9); bass.start(t); bass.stop(t + beat);
      }
      for (const n of ch.notes) {
        const t = t0 + n.t, o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = lanePitch[n.lane];
        env(o, t, 0.08, 0.16); o.start(t); o.stop(t + 0.2);
      }
    },
    hit(lane) {
      if (this.done) return;
      this.flash[lane] = 1;
      const now = this.clock() - this.t0;
      let best = null;
      for (const n of this.notes) { if (n.lane !== lane || n.hit || n.missed) continue; const d = Math.abs(n.t - now); if (d < 0.15 && (!best || d < Math.abs(best.t - now))) best = n; }
      if (!best) { // pressing with no arrow there breaks your combo (stops key-mashing)
        this.score = Math.max(0, this.score - 25); this.combo = 0;
        this.popups.push({ text: 'Miss', col: '#ff4d6d', lane, life: 0.6 });
        return;
      }
      best.hit = true;
      const d = Math.abs(best.t - now);
      const [name, pts, w, col] = d <= 0.05 ? ['SICK!', 350, 1, '#3dff9a'] : d <= 0.1 ? ['Good', 200, 0.7, '#29e3ff'] : ['Bad', 50, 0.3, '#ffd23f'];
      this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += pts * (1 + Math.min(this.combo, 50) / 100);
      this.judged++; this.accSum += w;
      this.popups.push({ text: name, col, lane, life: 1 });
    },
    frame() {
      const g = this.g, W = this.W, H = this.H, now = this.clock() - this.t0, RY = 70, SPEED = 380, lw = W / 4;
      g.clearRect(0, 0, W, H);
      for (let l = 0; l < 4; l++) { g.fillStyle = l % 2 ? 'rgba(255,255,255,.025)' : 'rgba(255,255,255,.045)'; g.fillRect(l * lw, 0, lw, H); }
      // receptors
      for (let l = 0; l < 4; l++) {
        const x = l * lw + lw / 2; this.flash[l] *= 0.85;
        drawArrow(g, x, RY, 62 + this.flash[l] * 10, l, this.flash[l] > 0.1 ? LANE_COL[l] + 'aa' : 'rgba(255,255,255,.06)', 'rgba(255,255,255,.55)', this.flash[l] > 0.2 ? LANE_COL[l] : null);
      }
      // notes
      for (const n of this.notes) {
        if (n.hit) continue;
        if (!n.missed && now - n.t > 0.15) { n.missed = true; this.combo = 0; this.judged++; this.popups.push({ text: 'Miss', col: '#ff4d6d', lane: n.lane, life: 1 }); }
        const y = RY + (n.t - now) * SPEED;
        if (y > H + 40 || y < -40) continue;
        drawArrow(g, n.lane * lw + lw / 2, y, 58, n.lane, n.missed ? 'rgba(255,255,255,.15)' : LANE_COL[n.lane], 'rgba(0,0,0,.35)', n.missed ? null : LANE_COL[n.lane]);
      }
      // popups
      g.textAlign = 'center'; g.font = '800 22px "Bricolage Grotesque", sans-serif';
      this.popups = this.popups.filter((p) => (p.life -= 0.025) > 0);
      for (const p of this.popups) { g.globalAlpha = p.life; g.fillStyle = p.col; g.fillText(p.text, p.lane * lw + lw / 2, RY + 70 + (1 - p.life) * 30); }
      g.globalAlpha = 1;
      if (now < 0) {
        g.fillStyle = '#fff'; g.font = '800 90px "Bricolage Grotesque", sans-serif';
        g.fillText(Math.ceil(-now), W / 2, H / 2 + 30);
      }
      const q = (s) => this.ctx.stage.querySelector(s);
      q('#bt-me').textContent = SD.fmt(this.score);
      q('#bt-combo').textContent = this.combo > 2 ? `${this.combo} combo` : '';
      const tot = this.score + this.oppScore; q('#bt-tug').style.width = (tot ? (this.score / tot) * 100 : 50) + '%';
      const last = this.notes.length ? this.notes[this.notes.length - 1].t : 0;
      if (now > last + 1.3 && !this.sent) {
        this.sent = true;
        const acc = this.notes.length ? (this.accSum / this.notes.length) * 100 : 0;
        this.ctx.send({ final: { score: Math.round(this.score), acc: Math.round(acc * 10) / 10, combo: this.maxCombo } });
        this.ctx.toast('Song over — waiting for opponent…');
      }
    },
    ev(m) { if (m.k === 'opp') { this.oppScore = m.score; this.ctx.stage.querySelector('#bt-op').textContent = SD.fmt(m.score); } },
    end() {
      this.done = true; cancelAnimationFrame(this.raf); clearInterval(this.liveIv); window.removeEventListener('keydown', this.onKey);
      if (this.master) { try { this.master.gain.setTargetAtTime(0, this.a.currentTime, 0.05); setTimeout(() => this.master.disconnect(), 400); } catch (e) {} }
    },
    result(ctx, d) {
      const a = d.final[ctx.me.id] || {}, b = d.final[ctx.opp.id] || {};
      return SD.vs(ctx, [['Score', SD.fmt(a.score), SD.fmt(b.score)], ['Accuracy', a.acc !== undefined ? a.acc + '%' : '—', b.acc !== undefined ? b.acc + '%' : '—'], ['Max combo', a.combo ?? '—', b.combo ?? '—']]);
    },
  };

  // ============================================================ 5. NAME THE LOGO
  MODES.logo = {
    start(ctx, p) {
      this.ctx = ctx; this.n = p.n;
      ctx.stage.innerHTML = `
        <div class="g-head"><span class="g-title" id="lg-n">Logo 1/${p.n}</span><span class="chip">You <b id="lg-me">0</b> · <b id="lg-op">0</b> Opp</span></div>
        <div class="center-col"><div class="logo-card" id="lg-card"></div><div class="opts" id="lg-opts"></div><div class="status" id="lg-st"></div></div>`;
    },
    ev(m) {
      const S = this.ctx.stage, q = (s) => S.querySelector(s);
      if (m.k === 'q') {
        this.i = m.i; this.picked = -1;
        if (this.tm) this.tm.remove(); this.tm = SD.timer(S, m.dur);
        q('#lg-n').textContent = `Logo ${m.i + 1}/${this.n}`; q('#lg-st').textContent = '';
        const card = q('#lg-card'); card.innerHTML = '';
        const img = new Image(); img.alt = 'Mystery logo'; img.draggable = false;
        img.onload = () => requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('clear')));
        img.onerror = () => { card.innerHTML = '<div class="fallback">Logo failed to load — take a guess!</div>'; };
        img.src = `https://cdn.jsdelivr.net/npm/simple-icons/icons/${encodeURIComponent(m.slug)}.svg`;
        card.appendChild(img);
        q('#lg-opts').innerHTML = m.options.map((o, i) => `<button class="opt" data-i="${i}">${SD.esc(o)}</button>`).join('');
        q('#lg-opts').querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
          if (this.picked >= 0) return;
          this.picked = +b.dataset.i; b.classList.add('picked'); SD.sfx.click();
          q('#lg-opts').querySelectorAll('.opt').forEach((x) => (x.disabled = true));
          this.ctx.send({ i: this.i, choice: this.picked });
        }));
      } else if (m.k === 'oppPicked') {
        q('#lg-st').textContent = 'Opponent has answered!';
      } else if (m.k === 'reveal') {
        if (this.tm) this.tm.stop();
        const btns = q('#lg-opts').querySelectorAll('.opt');
        btns.forEach((b) => (b.disabled = true));
        const img = q('#lg-card img'); if (img) { img.style.transition = 'filter .3s'; img.classList.add('clear'); }
        btns[m.answer].classList.add('right');
        const mine = m.picks[this.ctx.me.id], theirs = m.picks[this.ctx.opp.id];
        if (mine.choice >= 0 && !mine.correct) btns[mine.choice].classList.add('wrong');
        if (theirs.choice >= 0) btns[theirs.choice].insertAdjacentHTML('beforeend', `<span class="opp-tag">${this.ctx.opp.avatar}</span>`);
        q('#lg-st').innerHTML = mine.correct ? `<span class="pts-pop">+${mine.pts}</span>` : `It was <b>${SD.esc(m.name)}</b>`;
        mine.correct ? SD.sfx.good() : SD.sfx.bad();
        q('#lg-me').textContent = m.totals[this.ctx.me.id]; q('#lg-op').textContent = m.totals[this.ctx.opp.id];
      }
    },
    end() { if (this.tm) this.tm.stop(); },
    result(ctx, d) { return SD.vs(ctx, [['Points', d.totals[ctx.me.id] ?? 0, d.totals[ctx.opp.id] ?? 0]]); },
  };

  // ============================================================ 6. DRAW FROM MEMORY
  const PAL = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#111827'];
  const DW = 300, LW = 9;
  SD.drawTarget = (seed) => {
    const R = SD.rng(seed), types = ['circle', 'square', 'triangle', 'line'];
    const n = R() < 0.5 ? 3 : 4, shapes = [];
    const cols = [0, 1, 2, 3, 4];
    for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
    for (let k = 0; k < n; k++) {
      let best = null;
      for (let tries = 0; tries < 60; tries++) {
        const s = 52 + R() * 38, x = 28 + s / 2 + R() * (DW - 56 - s), y = 28 + s / 2 + R() * (DW - 56 - s);
        const ok = shapes.every((o) => Math.hypot(o.x - x, o.y - y) > (o.s + s) / 2 + 14);
        best = { type: types[Math.floor(R() * 4)], col: cols[k], x, y, s, rot: R() * Math.PI };
        if (ok) break;
      }
      shapes.push(best);
    }
    return shapes;
  };
  const shapePath = (g, sh) => {
    g.save(); g.translate(sh.x, sh.y); g.beginPath();
    const r = sh.s / 2;
    if (sh.type === 'circle') g.arc(0, 0, r, 0, Math.PI * 2);
    else if (sh.type === 'square') { g.rotate(sh.rot); g.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7); }
    else if (sh.type === 'triangle') { g.rotate(sh.rot); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
    else { g.rotate(sh.rot); g.moveTo(-r * 1.1, 0); g.lineTo(r * 1.1, 0); }
    g.restore();
  };
  SD.renderTarget = (g, shapes, only) => {
    g.lineWidth = LW; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const sh of shapes) { if (only !== undefined && sh.col !== only) continue; g.strokeStyle = PAL[sh.col]; shapePath(g, sh); g.stroke(); }
  };
  const renderStrokes = (g, strokes, only) => {
    g.lineWidth = LW; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const st of strokes) {
      if (only !== undefined && st.col !== only) continue;
      g.strokeStyle = PAL[st.col]; g.beginPath();
      st.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      if (st.pts.length === 1) g.lineTo(st.pts[0][0] + 0.1, st.pts[0][1]);
      g.stroke();
    }
  };
  function scoreDrawing(shapes, strokes) {
    const G = 60, sc = G / DW;
    const oc = document.createElement('canvas'); oc.width = oc.height = G; const g = oc.getContext('2d');
    const mask = (fn) => { g.clearRect(0, 0, G, G); g.save(); g.scale(sc, sc); fn(g); g.restore(); const d = g.getImageData(0, 0, G, G).data; const m = new Uint8Array(G * G); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 90 ? 1 : 0; return m; };
    const dil = (m, r = 3) => { const o = new Uint8Array(G * G); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { if (!m[y * G + x]) continue; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < G && Y < G && dx * dx + dy * dy <= r * r) o[Y * G + X] = 1; } } return o; };
    const sum = (m) => m.reduce((a, b) => a + b, 0);
    const inter = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] & b[i]; return s; };
    const f1 = (p, r) => (p + r ? (2 * p * r) / (p + r) : 0);
    if (!strokes.length) return 0;
    let tTot = 0, tHit = 0, dTot = 0, dHit = 0;
    for (let c = 0; c < PAL.length; c++) {
      const T = mask((x) => SD.renderTarget(x, shapes, c)), Dm = mask((x) => renderStrokes(x, strokes, c));
      const ts = sum(T), ds = sum(Dm); if (!ts && !ds) continue;
      tTot += ts; dTot += ds; tHit += inter(T, dil(Dm)); dHit += inter(Dm, dil(T));
    }
    const colorF = f1(dTot ? dHit / dTot : 0, tTot ? tHit / tTot : 0);
    const TA = mask((x) => SD.renderTarget(x, shapes)), DA = mask((x) => renderStrokes(x, strokes));
    const shapeF = f1(sum(DA) ? inter(DA, dil(TA)) / sum(DA) : 0, inter(TA, dil(DA)) / sum(TA));
    return Math.round((0.65 * colorF + 0.35 * shapeF) * 1000) / 10;
  }
  MODES.draw = {
    start(ctx, p) {
      this.ctx = ctx; this.shapes = SD.drawTarget(p.seed); this.strokes = []; this.col = this.shapes[0].col; this.phase = 'memo'; this.submitted = false;
      ctx.stage.innerHTML = `
        <div class="g-head"><span class="g-title" id="dr-t">Memorize this!</span><span class="chip opp" id="dr-opp">Opponent drawing…</span></div>
        <div class="center-col">
          <div class="cv-wrap paper"><canvas id="dr-cv"></canvas><div class="memo-count" id="dr-cnt">5</div></div>
          <div class="tools" id="dr-tools" style="visibility:hidden">
            ${PAL.map((c, i) => `<button class="swatch" data-c="${i}" style="background:${c}" aria-label="color"></button>`).join('')}
            <button class="btn" id="dr-undo">↶ Undo</button><button class="btn" id="dr-clear">Clear</button><button class="btn primary" id="dr-done">Submit</button>
          </div>
        </div>`;
      const cv = (this.cv = ctx.stage.querySelector('#dr-cv')); this.g = setupCanvas(cv, DW, DW);
      SD.renderTarget(this.g, this.shapes);
      this.tm = SD.timer(ctx.stage, p.show);
      let left = Math.round(p.show / 1000); const cnt = ctx.stage.querySelector('#dr-cnt');
      this.iv = setInterval(() => { left--; cnt.textContent = left; if (left <= 0) clearInterval(this.iv); }, 1000);
      this.to = setTimeout(() => this.beginDraw(p.draw), p.show);
      let cur = null;
      cv.addEventListener('pointerdown', (e) => { if (this.phase !== 'draw') return; cv.setPointerCapture(e.pointerId); cur = { col: this.col, pts: [pointerPos(cv, e, DW, DW)] }; this.strokes.push(cur); this.redraw(); });
      cv.addEventListener('pointermove', (e) => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach((ce) => cur.pts.push(pointerPos(cv, ce, DW, DW))); this.redraw(); });
      const up = () => { cur = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      const q = (s) => ctx.stage.querySelector(s);
      ctx.stage.querySelectorAll('.swatch').forEach((b) => b.addEventListener('click', () => { this.col = +b.dataset.c; this.markSwatch(); }));
      q('#dr-undo').addEventListener('click', () => { this.strokes.pop(); this.redraw(); });
      q('#dr-clear').addEventListener('click', () => { this.strokes = []; this.redraw(); });
      q('#dr-done').addEventListener('click', () => this.submit());
    },
    markSwatch() { this.ctx.stage.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('sel', +b.dataset.c === this.col)); },
    redraw() { this.g.clearRect(0, 0, DW, DW); renderStrokes(this.g, this.strokes); },
    beginDraw(ms) {
      if (this.submitted) return;
      this.phase = 'draw'; this.redraw(); SD.sfx.go();
      const q = (s) => this.ctx.stage.querySelector(s);
      q('#dr-cnt').remove(); q('#dr-t').textContent = 'Now redraw it!'; q('#dr-tools').style.visibility = 'visible'; this.markSwatch();
      this.tm.remove(); this.tm = SD.timer(this.ctx.stage, ms);
      this.to = setTimeout(() => this.submit(), ms - 150);
    },
    submit() {
      if (this.submitted || this.phase !== 'draw') return;
      this.submitted = true; this.phase = 'done'; clearTimeout(this.to);
      const score = scoreDrawing(this.shapes, this.strokes);
      const oc = document.createElement('canvas'); oc.width = oc.height = 150; const g = oc.getContext('2d');
      g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, 150, 150); g.scale(0.5, 0.5); renderStrokes(g, this.strokes);
      this.ctx.send({ score, img: oc.toDataURL('image/png') });
      const q = (s) => this.ctx.stage.querySelector(s);
      q('#dr-tools').innerHTML = `<span class="chip me">Your score: <b>${score.toFixed(1)}%</b></span> <span class="muted">Waiting for opponent…</span>`;
      SD.sfx.good();
    },
    ev(m) { if (m.k === 'oppDone') { const c = this.ctx.stage.querySelector('#dr-opp'); c.textContent = 'Opponent submitted ✓'; c.classList.add('ok'); } },
    end() { clearTimeout(this.to); clearInterval(this.iv); if (this.tm) this.tm.stop(); if (this.phase === 'draw') this.submit(); },
    result(ctx, d) {
      const id = 'tg' + Math.random().toString(36).slice(2, 7);
      setTimeout(() => { const cv = document.getElementById(id); if (!cv) return; const g = setupCanvas(cv, DW, DW); g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, DW, DW); SD.renderTarget(g, SD.drawTarget(d.seed)); }, 0);
      const fig = (s, who) => `<figure>${s && s.img ? `<img src="${s.img}" alt="">` : '<div style="aspect-ratio:1;border-radius:14px;background:#2a2a48;display:grid;place-items:center" class="muted">no drawing</div>'}<figcaption>${who}<br><b>${s ? s.score.toFixed(1) + '%' : '—'}</b></figcaption></figure>`;
      return `<div class="draw-results"><figure><canvas id="${id}"></canvas><figcaption>Original<br><b>&nbsp;</b></figcaption></figure>${fig(d.sub[ctx.me.id], 'You')}${fig(d.sub[ctx.opp.id], SD.esc(ctx.opp.name))}</div>`;
    },
  };

  // ============================================================ 7. REACTION TIME
  MODES.react = {
    start(ctx, p) {
      this.ctx = ctx; this.delays = p.delays; this.k = 0; this.times = []; this.state = 'idle'; this.done = false;
      ctx.stage.innerHTML = `
        <div class="react-pad ready" id="rx-pad"><div class="rp-big" id="rx-big">Get ready</div><div class="rp-sub" id="rx-sub">Trial 1 of 3</div></div>
        <div class="trials" id="rx-tr"><div class="muted">You</div><div class="cell" data-m="0"></div><div class="cell" data-m="1"></div><div class="cell" data-m="2"></div>
          <div class="muted">${ctx.opp.avatar}</div><div class="cell" data-o="0"></div><div class="cell" data-o="1"></div><div class="cell" data-o="2"></div></div>`;
      this.pad = ctx.stage.querySelector('#rx-pad');
      this.onTap = (e) => { if (e.type === 'keydown') { if (e.code !== 'Space' && e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; } this.tap(); };
      this.pad.addEventListener('pointerdown', this.onTap);
      window.addEventListener('keydown', this.onTap);
      this.next();
    },
    set(cls, big, sub) { this.pad.className = 'react-pad ' + cls; this.ctx.stage.querySelector('#rx-big').textContent = big; this.ctx.stage.querySelector('#rx-sub').textContent = sub || ''; },
    next() {
      if (this.done) return;
      if (this.k >= 3) { this.state = 'over'; this.set('res', 'Done!', 'Waiting for opponent…'); this.ctx.send({ final: this.times }); return; }
      this.state = 'ready'; this.set('ready', 'Get ready…', `Trial ${this.k + 1} of 3`);
      this.to = setTimeout(() => {
        this.state = 'wait'; this.set('wait', 'Wait for green…', 'Don\'t click yet!');
        this.to = setTimeout(() => {
          this.state = 'go'; this.goAt = performance.now(); this.set('go', 'CLICK!', ''); SD.sfx.go();
          this.to = setTimeout(() => { if (this.state === 'go') this.record(3000); }, 3000);
        }, this.delays[this.k]);
      }, 1000);
    },
    record(ms) {
      this.state = 'res'; clearTimeout(this.to);
      this.times.push(ms);
      const cell = this.ctx.stage.querySelector(`[data-m="${this.k}"]`);
      cell.textContent = ms === -1 ? 'early' : ms + ' ms';
      if (ms === -1) { this.set('early', 'Too soon!', 'That trial is a fail'); SD.sfx.bad(); }
      else { this.set('res', ms + ' ms', ms < 220 ? 'Lightning! ⚡' : ms < 300 ? 'Quick!' : 'Okay…'); SD.sfx.good(); }
      this.ctx.send({ progress: this.times });
      this.k++;
      this.to = setTimeout(() => this.next(), 1400);
    },
    tap() {
      if (this.state === 'wait') { this.record(-1); }
      else if (this.state === 'go') { this.record(Math.round(performance.now() - this.goAt)); }
    },
    ev(m) { if (m.k === 'opp') m.times.forEach((t, i) => { const c = this.ctx.stage.querySelector(`[data-o="${i}"]`); if (c) c.textContent = t === -1 ? 'early' : t + ' ms'; }); },
    end() { this.done = true; clearTimeout(this.to); this.pad.removeEventListener('pointerdown', this.onTap); window.removeEventListener('keydown', this.onTap); },
    result(ctx, d) {
      const a = d.times[ctx.me.id] || [], b = d.times[ctx.opp.id] || [];
      const v = (t) => (t === undefined ? '—' : t === -1 ? 'early' : t + ' ms');
      const rows = [0, 1, 2].map((k) => {
        const x = a[k] === undefined || a[k] === -1 ? 9999 : a[k], y = b[k] === undefined || b[k] === -1 ? 9999 : b[k];
        return [`Trial ${k + 1}`, (x < y ? '🏅 ' : '') + v(a[k]), v(b[k]) + (y < x ? ' 🏅' : '')];
      });
      return SD.vs(ctx, rows);
    },
  };
})();
