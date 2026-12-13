/* Spinduel — second batch of mini-games (client). Needs modes.js loaded first. */
(function () {
  const { MODES, MODE_INFO, esc, h, sfx } = SD;

  SD.MODE_ORDER = ['rare', 'wordle', 'circle', 'beat', 'logo', 'draw', 'react', 'pong', 'tug', 'hilo', 'spell', 'flap', 'stack', 'odd', 'aim', 'wiki'];
  Object.assign(MODE_INFO, {
    pong:  { short: 'Pong',   name: 'Pong Duel',       tag: 'Real-time',    icon: '🏓', c: '#7dd3fc', rules: 'Move your paddle with the mouse, your finger, W/S or ↑/↓. First to 3 points wins.' },
    tug:   { short: 'Tug',    name: 'Tug of War',      tag: 'Mash!',        icon: '🪢', c: '#f59e0b', rules: 'Click, tap or smash SPACE as fast as you can to drag the rope over to your side.' },
    hilo:  { short: 'Hi/Lo',  name: 'Higher or Lower', tag: 'Trivia',       icon: '📈', c: '#34d399', rules: 'Is the second thing higher or lower than the first? 8 rounds — faster correct answers score more.' },
    spell: { short: 'Spell',  name: 'Spelling Bee',    tag: 'Listen & type', icon: '🐝', c: '#facc15', rules: 'Turn your sound on! Listen to each word and spell it. 6 words — speed counts.' },
    flap:  { short: 'Flap',   name: 'Flap Off',        tag: "Don't crash",  icon: '🐤', c: '#fb7185', rules: 'Click, tap or SPACE to flap through the gaps. Same pipes for both of you — fly furthest to win.' },
    stack: { short: 'Stack',  name: 'Stack Up',        tag: 'Timing',       icon: '🧱', c: '#a78bfa', rules: 'Tap to drop each sliding block. Any overhang gets sliced off. Tallest tower wins.' },
    odd:   { short: 'Odd',    name: 'Odd Color Out',   tag: 'Sharp eyes',   icon: '🟪', c: '#f472b6', rules: 'Tap the one square that is a slightly different color. 30 seconds — most levels wins.' },
    aim:   { short: 'Aim',    name: 'Aim Duel',        tag: 'Precision',    icon: '🎯', c: '#60a5fa', rules: 'Hit 20 targets as fast as you can. Every miss adds half a second.' },
    wiki:  { short: 'Wiki',   name: 'Wiki Race',       tag: 'Link hopping', icon: '📚', c: '#cbd5e1', rules: 'Get from one Wikipedia page to another by clicking links only. First to arrive wins.' },
  });

  // ------------------------------------------------------------ styles for the new modes
  const css = `
  .m2-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}
  .m2-cv{width:min(100%,760px);border-radius:16px;background:#07071a;border:1px solid var(--line);touch-action:none;display:block}
  .m2-tall{width:min(100%,420px);aspect-ratio:420/560;height:auto}
  .m2-bar{display:flex;justify-content:space-between;align-items:center;width:min(100%,760px);font-family:var(--mono);font-size:14px;gap:8px;flex-wrap:wrap}
  .m2-big{font-family:var(--display);font-weight:800;font-size:clamp(28px,5vw,44px)}
  .m2-me{color:var(--me)} .m2-opp{color:var(--opp)}
  .m2-over{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font-family:var(--display);font-weight:800;font-size:96px;color:#fff;text-shadow:0 6px 30px rgba(0,0,0,.6);z-index:4}
  .tug-track{position:relative;width:min(100%,720px);height:120px;border-radius:20px;background:linear-gradient(90deg,rgba(41,227,255,.14),rgba(255,255,255,.03) 45%,rgba(255,255,255,.03) 55%,rgba(255,79,216,.14));border:1px solid var(--line);overflow:hidden}
  .tug-track .mid{position:absolute;left:50%;top:10px;bottom:10px;border-left:2px dashed rgba(255,255,255,.35)}
  .tug-track .zone{position:absolute;top:0;bottom:0;width:12%}
  .tug-rope{position:absolute;left:-10%;right:-10%;top:54px;height:12px;border-radius:6px;background:repeating-linear-gradient(115deg,#c89b5d 0 10px,#9c6f36 10px 20px);box-shadow:0 3px 8px rgba(0,0,0,.5);transition:transform .1s linear}
  .tug-knot{position:absolute;left:50%;top:-22px;width:0;height:0;transform:translateX(-50%)}
  .tug-knot b{position:absolute;left:-14px;top:0;width:28px;height:56px;border-radius:6px;background:linear-gradient(#ff4d6d,#b3123b);box-shadow:0 0 18px rgba(255,77,109,.7)}
  .tug-av{position:absolute;top:28px;font-size:46px}
  .mash{width:min(100%,520px);height:150px;border-radius:24px;border:0;cursor:pointer;font-family:var(--display);font-weight:800;font-size:40px;color:#0a0a18;background:linear-gradient(135deg,#ffd23f,#ff8a3d);box-shadow:0 10px 0 #b35a12,0 20px 40px -10px rgba(255,138,61,.6);user-select:none;touch-action:manipulation;transition:transform .05s}
  .mash:active,.mash.hit{transform:translateY(6px);box-shadow:0 4px 0 #b35a12}
  .hl-cards{display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center;width:min(100%,720px)}
  .hl-card{padding:22px 16px;border-radius:20px;background:rgba(255,255,255,.06);border:1px solid var(--line);text-align:center;min-height:170px;display:flex;flex-direction:column;justify-content:center;gap:8px}
  .hl-card .nm{font-family:var(--display);font-weight:800;font-size:24px;line-height:1.1}
  .hl-card .vl{font-family:var(--mono);font-size:22px;color:var(--gold)}
  .hl-btns{display:flex;gap:12px}
  .hl-btns .btn{min-width:160px;height:58px;font-size:18px}
  .hl-btns .btn.sel{outline:3px solid var(--cyan)}
  .sp-box{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
  .sp-box i{width:26px;height:34px;border-bottom:3px solid rgba(255,255,255,.35)}
  .odd-grid{display:grid;gap:6px;width:min(100%,440px);aspect-ratio:1}
  .odd-grid button{border:0;border-radius:10px;cursor:pointer;padding:0}
  .aim-area{position:relative;width:100%;height:440px;border-radius:18px;background:radial-gradient(circle at 50% 50%,rgba(96,165,250,.08),rgba(0,0,0,.3));border:1px solid var(--line);cursor:crosshair;overflow:hidden;touch-action:manipulation}
  .aim-t{position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:radial-gradient(circle,#fff 0 18%,#ff4d6d 19% 38%,#fff 39% 58%,#ff4d6d 59% 100%);box-shadow:0 0 20px rgba(255,77,109,.6);animation:zoomIn .12s}
  .wk-top{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;width:100%}
  .wk-goal{font-family:var(--display);font-weight:800;font-size:20px}
  .wk-goal b{color:var(--gold)}
  .wk-page{width:100%;height:410px;overflow:auto;padding:4px 18px 18px;border-radius:14px;background:#fbfaf7;color:#202122;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.55}
  .wk-page h1{font-family:Georgia,serif;font-weight:400;font-size:30px;border-bottom:1px solid #a2a9b1;margin:12px 0 8px}
  .wk-page h2{font-family:Georgia,serif;font-weight:400;font-size:22px;border-bottom:1px solid #c8ccd1;margin:18px 0 6px}
  .wk-page h3{font-size:17px;margin:14px 0 4px}
  .wk-page a.wl{color:#3366cc;cursor:pointer;text-decoration:none}
  .wk-page a.wl:hover{text-decoration:underline}
  .wk-page a.wl.find{background:#ffe066;color:#000;border-radius:3px}
  .wk-page a.wl.target{background:#c6f6d5;font-weight:700}
  .wk-path{font-family:var(--mono);font-size:12px;color:var(--muted);width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  `;
  document.head.appendChild(h(`<style>${css}</style>`));

  // ------------------------------------------------------------ helpers
  const setupCanvas = (cv, w, hh) => { const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = hh * dpr; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g; };
  const pos = (cv, e, w, hh) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * hh]; };
  const q = (ctx, s) => ctx.stage.querySelector(s);
  const myIdx = (ctx, leftId) => (leftId === ctx.me.id ? 0 : 1);
  // 3-2-1 overlay; resolves when it hits GO
  function countdown(ctx, secs = 3) {
    return new Promise((res) => {
      const ov = h('<div class="m2-over"></div>'); ctx.stage.appendChild(ov);
      let n = secs; const step = () => { if (n > 0) { ov.textContent = n; sfx.count(); n--; ctx._cd = setTimeout(step, 1000); } else { ov.textContent = 'GO!'; sfx.go(); res(); ctx._cd = setTimeout(() => ov.remove(), 450); } };
      step();
    });
  }
  // Shared skeleton for "same seeded level, played locally" modes
  function local(name) {
    return {
      _live(obj) { const now = performance.now(); if (now - (this._lt || 0) < 140) return; this._lt = now; this.ctx.send({ live: obj }); },
      _final(obj) { if (this._sent) return; this._sent = true; this.ctx.send({ final: obj }); },
    };
  }

  // ============================================================ PONG
  MODES.pong = {
    start(ctx, p) {
      this.ctx = ctx; this.p = p; this.mi = myIdx(ctx, p.left); this.done = false;
      this.st = { b: [p.W / 2, p.H / 2, 0, 0], p: [p.H / 2, p.H / 2], sc: [0, 0], at: performance.now() };
      this.myY = p.H / 2; this.keys = {};
      ctx.stage.innerHTML = `<div class="m2-col">
        <div class="m2-bar"><span class="m2-me">${ctx.me.avatar} You <b id="pg-a" class="m2-big">0</b></span><span class="muted">first to 3</span><span class="m2-opp"><b id="pg-b" class="m2-big">0</b> ${esc(ctx.opp.name)} ${ctx.opp.avatar}</span></div>
        <canvas class="m2-cv" id="pg-cv" style="aspect-ratio:${p.W}/${p.H}"></canvas>
        <div class="muted" style="font-size:14px">Mouse / finger, W S or ↑ ↓</div></div>`;
      const cv = (this.cv = q(ctx, '#pg-cv')); this.g = setupCanvas(cv, p.W, p.H);
      const move = (e) => { const [, y] = pos(cv, e, p.W, p.H); this.myY = Math.max(p.PH / 2, Math.min(p.H - p.PH / 2, y)); };
      cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); move(e); });
      this.kd = (e) => { if (['w', 's', 'W', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) { this.keys[e.key.toLowerCase()] = 1; e.preventDefault(); } };
      this.ku = (e) => { delete this.keys[e.key.toLowerCase()]; };
      window.addEventListener('keydown', this.kd); window.addEventListener('keyup', this.ku);
      let last = performance.now(), lastSent = 0, sentY = -1;
      const loop = (now) => {
        if (this.done) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const k = this.keys, v = 620 * dt;
        if (k.w || k.arrowup) this.myY -= v; if (k.s || k.arrowdown) this.myY += v;
        this.myY = Math.max(p.PH / 2, Math.min(p.H - p.PH / 2, this.myY));
        if (now - lastSent > 33 && Math.abs(sentY - this.myY) > 0.5) { lastSent = now; sentY = this.myY; ctx.send({ y: Math.round(this.myY) }); }
        this.draw(now); this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    },
    draw(now) {
      const g = this.g, p = this.p, st = this.st, W = p.W, H = p.H;
      const mx = (x) => (this.mi === 0 ? x : W - x);
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#07071a'; g.fillRect(0, 0, W, H);
      g.setLineDash([10, 14]); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
      const paddle = (x, y, col) => { g.shadowColor = col; g.shadowBlur = 20; g.fillStyle = col; g.beginPath(); g.roundRect(x, y - p.PH / 2, p.PW, p.PH, 7); g.fill(); g.shadowBlur = 0; };
      paddle(28, this.myY, '#29e3ff');
      paddle(W - 28 - p.PW, st.p[1 - this.mi], '#ff4fd8');
      const dt = Math.min(0.1, (now - st.at) / 1000);
      let bx = st.b[0] + st.b[2] * dt, by = st.b[1] + st.b[3] * dt;
      if (by < p.R) by = 2 * p.R - by; if (by > H - p.R) by = 2 * (H - p.R) - by;
      g.shadowColor = '#fff'; g.shadowBlur = 16; g.fillStyle = '#fff'; g.beginPath(); g.arc(mx(bx), by, p.R, 0, 7); g.fill(); g.shadowBlur = 0;
      if (st.b[2] === 0 && st.b[3] === 0) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 22px "Bricolage Grotesque", sans-serif'; g.textAlign = 'center'; g.fillText('get ready…', W / 2, H / 2 - 30); }
    },
    ev(m) {
      if (m.k === 's') { this.st = { b: m.b, p: m.p, sc: m.sc, at: performance.now() }; this.score(m.sc); }
      if (m.k === 'hit') SD.tone(520, 0.05, 'square', 0.08);
      if (m.k === 'point') { this.score(m.sc); SD.tone(300, 0.2, 'triangle', 0.12); }
    },
    score(sc) { q(this.ctx, '#pg-a').textContent = sc[this.mi]; q(this.ctx, '#pg-b').textContent = sc[1 - this.mi]; },
    end() { this.done = true; cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.kd); window.removeEventListener('keyup', this.ku); },
    result(ctx, d) { const mi = myIdx(ctx, d.left); return SD.vs(ctx, [['Points', d.sc[mi], d.sc[1 - mi]]]); },
  };

  // ============================================================ TUG OF WAR
  MODES.tug = {
    start(ctx, p) {
      this.ctx = ctx; this.mi = myIdx(ctx, p.left); this.n = 0; this.total = 0; this.done = false; this.live = false;
      ctx.stage.innerHTML = `<div class="m2-col" style="justify-content:center;gap:22px">
        <div class="tug-track"><div class="zone" style="left:0;background:rgba(41,227,255,.18)"></div><div class="zone" style="right:0;background:rgba(255,79,216,.18)"></div><div class="mid"></div>
          <div class="tug-rope" id="tg-rope"><div class="tug-knot"><b></b></div></div>
          <span class="tug-av" style="left:14px">${ctx.me.avatar}</span><span class="tug-av" style="right:14px">${ctx.opp.avatar}</span></div>
        <button class="mash" id="tg-btn">MASH!</button>
        <div class="m2-bar" style="justify-content:center;gap:24px"><span class="m2-me">You: <b id="tg-cps">0</b> taps/sec</span><span class="muted">pull the red marker to your side</span></div></div>`;
      const btn = q(ctx, '#tg-btn');
      this.times = [];
      const tap = () => { if (!this.live || this.done) return; this.n++; this.total++; this.times.push(performance.now()); btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 40); SD.tone(180 + Math.random() * 60, 0.03, 'square', 0.04); };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
      this.kd = (e) => { if (e.repeat) return; if (e.code === 'Space' || e.key === 'Enter' || /^[a-z]$/i.test(e.key)) { e.preventDefault(); tap(); } };
      window.addEventListener('keydown', this.kd);
      this.iv = setInterval(() => {
        if (this.n > 0) { const k = Math.min(6, this.n); this.n -= k; ctx.send({ n: k }); }
        const now = performance.now(); this.times = this.times.filter((t) => now - t < 1000);
        q(ctx, '#tg-cps').textContent = this.times.length;
      }, 100);
      countdown(ctx).then(() => { this.live = true; this.tm = SD.timer(ctx.stage, 20000); });
    },
    ev(m) { if (m.k === 'rope') { const r = this.mi === 0 ? m.r : -m.r; q(this.ctx, '#tg-rope').style.transform = `translateX(${r * 3.2}px)`; } },
    end() { this.done = true; clearInterval(this.iv); clearTimeout(this.ctx._cd); window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) { return SD.vs(ctx, [['Taps', d.taps[ctx.me.id] ?? 0, d.taps[ctx.opp.id] ?? 0], ['Taps/sec', ((d.taps[ctx.me.id] || 0) / 20).toFixed(1), ((d.taps[ctx.opp.id] || 0) / 20).toFixed(1)]]); },
  };

  // ============================================================ HIGHER OR LOWER
  MODES.hilo = {
    start(ctx, p) {
      this.ctx = ctx; this.n = p.n;
      ctx.stage.innerHTML = `<div class="g-head"><span class="g-title" id="hl-n">Round 1/${p.n}</span><span class="chip">You <b id="hl-me">0</b> · <b id="hl-op">0</b> Opp</span></div>
        <div class="center-col"><div class="g-title" id="hl-cat"></div>
          <div class="hl-cards"><div class="hl-card"><div class="nm" id="hl-a"></div><div class="vl" id="hl-av"></div></div><div class="m2-big muted">vs</div><div class="hl-card"><div class="nm" id="hl-b"></div><div class="vl" id="hl-bv">?</div></div></div>
          <div class="hl-btns"><button class="btn" id="hl-hi">▲ Higher</button><button class="btn" id="hl-lo">▼ Lower</button></div>
          <div class="status" id="hl-st"></div></div>`;
      const pick = (v) => { if (this.locked) return; this.locked = true; this.pick = v; q(ctx, v === 'higher' ? '#hl-hi' : '#hl-lo').classList.add('sel'); ['#hl-hi', '#hl-lo'].forEach((s) => (q(ctx, s).disabled = true)); sfx.click(); ctx.send({ i: this.i, pick: v }); };
      q(ctx, '#hl-hi').addEventListener('click', () => pick('higher')); q(ctx, '#hl-lo').addEventListener('click', () => pick('lower'));
      this.kd = (e) => { if (e.key === 'ArrowUp') pick('higher'); if (e.key === 'ArrowDown') pick('lower'); };
      window.addEventListener('keydown', this.kd);
    },
    ev(m) {
      const c = this.ctx;
      if (m.k === 'q') {
        this.i = m.i; this.locked = false;
        if (this.tm) this.tm.remove(); this.tm = SD.timer(c.stage, m.dur);
        q(c, '#hl-n').textContent = `Round ${m.i + 1}/${this.n}`; q(c, '#hl-cat').textContent = m.cat;
        q(c, '#hl-a').textContent = m.a; q(c, '#hl-av').textContent = m.av; q(c, '#hl-b').textContent = m.b; q(c, '#hl-bv').textContent = '?';
        ['#hl-hi', '#hl-lo'].forEach((s) => { const b = q(c, s); b.disabled = false; b.classList.remove('sel', 'right', 'wrong'); b.style.background = ''; });
        q(c, '#hl-st').textContent = `Does ${m.b} have a higher or lower ${m.cat.toLowerCase()}?`;
      } else if (m.k === 'oppAnswered') { q(c, '#hl-st').textContent = 'Opponent has answered!'; }
      else if (m.k === 'reveal') {
        if (this.tm) this.tm.stop();
        q(c, '#hl-bv').textContent = m.bv;
        const right = q(c, m.higher ? '#hl-hi' : '#hl-lo'); right.style.background = 'rgba(61,255,154,.25)';
        const mine = m.picks[c.me.id], theirs = m.picks[c.opp.id];
        q(c, '#hl-st').innerHTML = `${mine.ok ? `<span class="pts-pop">+${mine.pts}</span>` : 'Not quite!'} &nbsp; <span class="m2-opp">${c.opp.avatar} ${theirs.ok ? 'got it' : 'missed'}</span>`;
        mine.ok ? sfx.good() : sfx.bad();
        q(c, '#hl-me').textContent = m.totals[c.me.id]; q(c, '#hl-op').textContent = m.totals[c.opp.id];
      }
    },
    end() { window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) { return SD.vs(ctx, [['Points', d.totals[ctx.me.id] ?? 0, d.totals[ctx.opp.id] ?? 0]]); },
  };

  // ============================================================ SPELLING BEE
  const speak = (word) => {
    if (!('speechSynthesis' in window)) return false;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(word); u.lang = 'en-US'; u.rate = 0.8; speechSynthesis.speak(u); return true; } catch (e) { return false; }
  };
  MODES.spell = {
    start(ctx, p) {
      this.ctx = ctx; this.n = p.n;
      ctx.stage.innerHTML = `<div class="g-head"><span class="g-title" id="sp-n">Word 1/${p.n}</span><span class="chip">You <b id="sp-me">0</b> · <b id="sp-op">0</b> Opp</span></div>
        <div class="center-col"><button class="btn primary" id="sp-say" style="height:64px;font-size:20px">🔊 Hear the word</button>
          <div class="muted" id="sp-def" style="font-size:18px;max-width:46ch"></div><div class="sp-box" id="sp-box"></div>
          <form class="ans-form" id="sp-form"><input class="input" id="sp-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the spelling…" disabled /><button class="btn primary">Lock in</button></form>
          <div class="status" id="sp-st"></div></div>`;
      q(ctx, '#sp-say').addEventListener('click', () => { if (this.word && !speak(this.word)) this.noVoice(); });
      q(ctx, '#sp-form').addEventListener('submit', (e) => { e.preventDefault(); const v = q(ctx, '#sp-in').value.trim(); if (!v || this.locked) return; this.locked = true; q(ctx, '#sp-in').disabled = true; ctx.send({ i: this.i, text: v }); sfx.click(); q(ctx, '#sp-st').textContent = 'Locked in — waiting…'; });
    },
    noVoice() { const s = [...this.word].sort(() => Math.random() - 0.5).join(' ').toUpperCase(); q(this.ctx, '#sp-st').innerHTML = `Your browser can't speak — scrambled letters: <b>${esc(s)}</b>`; },
    ev(m) {
      const c = this.ctx;
      if (m.k === 'q') {
        this.i = m.i; this.locked = false; this.word = atob(m.w);
        if (this.tm) this.tm.remove(); this.tm = SD.timer(c.stage, m.dur);
        q(c, '#sp-n').textContent = `Word ${m.i + 1}/${this.n}`; q(c, '#sp-def').textContent = `“${m.def}”`;
        q(c, '#sp-box').innerHTML = '<i></i>'.repeat(m.len); q(c, '#sp-st').textContent = '';
        const inp = q(c, '#sp-in'); inp.disabled = false; inp.value = ''; inp.focus();
        setTimeout(() => { if (!speak(this.word)) this.noVoice(); }, 350);
      } else if (m.k === 'reject') { this.locked = false; q(c, '#sp-in').disabled = false; }
      else if (m.k === 'oppAnswered') { if (!this.locked) q(c, '#sp-st').textContent = 'Opponent has answered!'; }
      else if (m.k === 'reveal') {
        if (this.tm) this.tm.stop();
        q(c, '#sp-in').disabled = true;
        const mine = m.picks[c.me.id], theirs = m.picks[c.opp.id];
        q(c, '#sp-box').innerHTML = [...m.word].map((ch) => `<i style="border-color:var(--lime);font-family:var(--display);font-weight:800;font-size:24px;text-align:center;font-style:normal;text-transform:uppercase">${esc(ch)}</i>`).join('');
        q(c, '#sp-st').innerHTML = `${mine.ok ? `<span class="pts-pop">+${mine.pts}</span>` : `You wrote <s>${esc(mine.a || '—')}</s>`} &nbsp; <span class="m2-opp">${c.opp.avatar} ${theirs.ok ? 'spelled it ✓' : esc(theirs.a || 'no answer')}</span>`;
        mine.ok ? sfx.good() : sfx.bad();
        q(c, '#sp-me').textContent = m.totals[c.me.id]; q(c, '#sp-op').textContent = m.totals[c.opp.id];
      }
    },
    end() { if (this.tm) this.tm.stop(); try { speechSynthesis.cancel(); } catch (e) {} },
    result(ctx, d) { return SD.vs(ctx, [['Points', d.totals[ctx.me.id] ?? 0, d.totals[ctx.opp.id] ?? 0]]); },
  };

  // ============================================================ FLAP OFF
  MODES.flap = Object.assign(local(), {
    start(ctx, p) {
      this.ctx = ctx; this.done = false; this.alive = true; this.started = false;
      const W = 420, H = 560; this.W = W; this.H = H;
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar" style="width:min(100%,420px)"><span class="m2-me">You <b id="fl-d">0</b> m</span><span class="m2-opp" id="fl-op">${ctx.opp.avatar} 0 m</span></div>
        <div style="position:relative;width:min(100%,420px)"><canvas class="m2-cv m2-tall" id="fl-cv" style="width:100%"></canvas></div><div class="muted" style="font-size:14px">Click · tap · SPACE</div></div>`;
      const cv = q(ctx, '#fl-cv'); this.g = setupCanvas(cv, W, H);
      const R = SD.rng(p.seed); this.pipes = [];
      for (let i = 0; i < 80; i++) { const gap = Math.max(118, 168 - i * 2); this.pipes.push({ x: 520 + i * 230, gy: 110 + R() * (H - 220 - 60), gap }); }
      this.bird = { y: H / 2, v: 0 }; this.wx = 0; this.opp = { y: H / 2, alive: 1 };
      const flap = () => { if (this.started && this.alive) { this.bird.v = -420; SD.tone(700, 0.05, 'triangle', 0.06); } };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); flap(); });
      this.kd = (e) => { if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !e.repeat) { e.preventDefault(); flap(); } };
      window.addEventListener('keydown', this.kd);
      countdown(ctx).then(() => { this.started = true; this.t0 = performance.now(); this.tm = SD.timer(ctx.stage, p.dur); });
      let acc = 0, last = performance.now();
      const STEP = 1 / 120;
      const loop = (now) => {
        if (this.done) return;
        acc += Math.min(0.1, (now - last) / 1000); last = now;
        while (acc >= STEP) { this.step(STEP); acc -= STEP; }
        if (this.started && this.alive && now - this.t0 > p.dur) this.die(true);
        this.draw(); this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    },
    dist() { return Math.round(this.wx / 10) / 10; },
    step(dt) {
      if (!this.started || !this.alive) return;
      const b = this.bird, H = this.H;
      b.v += 1500 * dt; b.y += b.v * dt; this.wx += 170 * dt;
      const bx = 110 + this.wx, r = 13;
      if (b.y < r || b.y > H - 40 - r) return this.die();
      for (const pp of this.pipes) {
        if (pp.x > bx + 40) break; if (pp.x + 64 < bx - 40) continue;
        if (bx + r > pp.x && bx - r < pp.x + 64 && (b.y - r < pp.gy || b.y + r > pp.gy + pp.gap)) return this.die();
      }
      this._live({ y: Math.round(b.y), d: this.dist(), alive: 1 });
    },
    die(timeUp) {
      if (!this.alive) return; this.alive = false;
      if (!timeUp) { SD.tone(160, 0.3, 'sawtooth', 0.12, 0, 60); this.ctx.toast(`Crashed at ${this.dist()} m`); }
      this.ctx.send({ live: { y: Math.round(this.bird.y), d: this.dist(), alive: 0 } });
      this._final({ d: this.dist() });
    },
    draw() {
      const g = this.g, W = this.W, H = this.H;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b1240'); sky.addColorStop(1, '#3b1c6b'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      for (const pp of this.pipes) {
        const x = pp.x - this.wx; if (x > W + 10) break; if (x < -80) continue;
        const pg = g.createLinearGradient(x, 0, x + 64, 0); pg.addColorStop(0, '#2fd17a'); pg.addColorStop(1, '#13804a'); g.fillStyle = pg;
        g.fillRect(x, 0, 64, pp.gy); g.fillRect(x, pp.gy + pp.gap, 64, H - pp.gy - pp.gap - 40);
        g.fillStyle = '#3dff9a'; g.fillRect(x - 5, pp.gy - 18, 74, 18); g.fillRect(x - 5, pp.gy + pp.gap, 74, 18);
      }
      g.fillStyle = '#1a0f33'; g.fillRect(0, H - 40, W, 40); g.fillStyle = '#ff4fd8'; g.fillRect(0, H - 40, W, 3);
      const bird = (y, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(110, y, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(116, y - 4, 5, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(118, y - 4, 2.2, 0, 7); g.fill(); g.fillStyle = '#ffb020'; g.beginPath(); g.moveTo(122, y + 1); g.lineTo(132, y + 4); g.lineTo(122, y + 7); g.fill(); g.globalAlpha = 1; };
      if (this.opp.alive) bird(this.opp.y, '#ff4fd8', 0.4);
      bird(this.bird.y, this.alive ? '#ffd23f' : '#777', 1);
      q(this.ctx, '#fl-d').textContent = this.dist();
    },
    ev(m) {
      if (m.k === 'opp') { this.opp = m.live; q(this.ctx, '#fl-op').textContent = `${this.ctx.opp.avatar} ${m.live.d} m${m.live.alive ? '' : ' 💥'}`; }
      if (m.k === 'oppDone') q(this.ctx, '#fl-op').textContent = `${this.ctx.opp.avatar} crashed at ${m.final.d} m 💥`;
    },
    end() { this.done = true; cancelAnimationFrame(this.raf); clearTimeout(this.ctx._cd); window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) { const f = (x) => (x ? x.d + ' m' : '—'); return SD.vs(ctx, [['Distance', f(d.final[ctx.me.id]), f(d.final[ctx.opp.id])]]); },
  });

  // ============================================================ STACK UP
  MODES.stack = Object.assign(local(), {
    start(ctx, p) {
      this.ctx = ctx; this.done = false; this.over = false; this.started = false;
      const W = 420, H = 560; this.W = W; this.H = H; this.BH = 26;
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar" style="width:min(100%,420px)"><span class="m2-me">You <b id="st-h">0</b></span><span class="m2-opp" id="st-op">${ctx.opp.avatar} 0</span></div>
        <div style="position:relative;width:min(100%,420px)"><canvas class="m2-cv m2-tall" id="st-cv" style="width:100%"></canvas></div><div class="muted" style="font-size:14px">Click · tap · SPACE to drop</div></div>`;
      const cv = q(ctx, '#st-cv'); this.g = setupCanvas(cv, W, H);
      this.hue = Math.floor(SD.rng(p.seed)() * 360);
      this.tower = [{ x: 100, w: 220 }]; this.falling = [];
      this.newBlock();
      const drop = () => this.drop();
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
      this.kd = (e) => { if ((e.code === 'Space' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); drop(); } };
      window.addEventListener('keydown', this.kd);
      countdown(ctx).then(() => { this.started = true; this.t0 = performance.now(); this.tm = SD.timer(ctx.stage, p.dur); });
      let last = performance.now(); this.cam = 0;
      const loop = (now) => {
        if (this.done) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (this.started && !this.over) {
          const b = this.cur; b.x += b.dir * b.sp * dt;
          if (b.x < -b.w * 0.6) { b.x = -b.w * 0.6; b.dir = 1; } if (b.x > W - b.w * 0.4) { b.x = W - b.w * 0.4; b.dir = -1; }
          if (now - this.t0 > p.dur) this.finish();
        }
        this.falling.forEach((f) => { f.vy += 900 * dt; f.y += f.vy * dt; }); this.falling = this.falling.filter((f) => f.y < 2000);
        const target = Math.max(0, (this.tower.length - 12) * this.BH); this.cam += (target - this.cam) * Math.min(1, dt * 6);
        this.draw(); this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    },
    newBlock() { const top = this.tower[this.tower.length - 1], lvl = this.tower.length; this.cur = { x: lvl % 2 ? -top.w * 0.6 : this.W - top.w * 0.4, w: top.w, dir: lvl % 2 ? 1 : -1, sp: Math.min(560, 210 + lvl * 14) }; },
    drop() {
      if (!this.started || this.over) return;
      const top = this.tower[this.tower.length - 1], b = this.cur;
      let x = b.x, w = b.w;
      if (Math.abs(x - top.x) < 6) { x = top.x; w = Math.min(220, top.w + 3); SD.tone(880, 0.1, 'triangle', 0.12); this.ctx.toast('PERFECT!', 600); }
      else {
        const l = Math.max(x, top.x), r = Math.min(x + w, top.x + top.w);
        if (r - l <= 0) { this.falling.push({ x, w, y: this.yOf(this.tower.length), vy: 0, hue: this.tower.length }); return this.finish(); }
        if (x < top.x) this.falling.push({ x, w: top.x - x, y: this.yOf(this.tower.length), vy: 0, hue: this.tower.length });
        else this.falling.push({ x: r, w: x + w - r, y: this.yOf(this.tower.length), vy: 0, hue: this.tower.length });
        x = l; w = r - l; SD.tone(420 + this.tower.length * 12, 0.06, 'square', 0.06);
      }
      this.tower.push({ x, w }); this.newBlock();
      q(this.ctx, '#st-h').textContent = this.tower.length - 1;
      this._live({ h: this.tower.length - 1 });
    },
    finish() { if (this.over) return; this.over = true; this._final({ h: this.tower.length - 1, w: Math.round(this.tower[this.tower.length - 1].w) }); this.ctx.toast(`Tower: ${this.tower.length - 1} blocks`); },
    yOf(i) { return this.H - 60 - (i + 1) * this.BH; },
    draw() {
      const g = this.g, W = this.W, H = this.H, BH = this.BH;
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, `hsl(${this.hue + this.tower.length * 6},45%,14%)`); bg.addColorStop(1, '#07071a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.save(); g.translate(0, this.cam);
      const block = (x, y, w, i, a = 1) => { g.globalAlpha = a; const hh = (this.hue + i * 9) % 360; g.fillStyle = `hsl(${hh},70%,58%)`; g.fillRect(x, y, w, BH - 2); g.fillStyle = `hsl(${hh},80%,72%)`; g.fillRect(x, y, w, 6); g.fillStyle = `hsl(${hh},60%,40%)`; g.fillRect(x, y + BH - 8, w, 6); g.globalAlpha = 1; };
      this.tower.forEach((t, i) => block(t.x, this.yOf(i), t.w, i));
      if (!this.over) block(this.cur.x, this.yOf(this.tower.length), this.cur.w, this.tower.length);
      this.falling.forEach((f) => block(f.x, f.y, f.w, f.hue, 0.7));
      g.restore();
    },
    ev(m) {
      if (m.k === 'opp') q(this.ctx, '#st-op').textContent = `${this.ctx.opp.avatar} ${m.live.h}`;
      if (m.k === 'oppDone') q(this.ctx, '#st-op').textContent = `${this.ctx.opp.avatar} ${m.final.h} (done)`;
    },
    end() { this.done = true; cancelAnimationFrame(this.raf); clearTimeout(this.ctx._cd); window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); if (!this.over && this.started) this.finish(); },
    result(ctx, d) { const f = (x) => (x ? x.h + ' blocks' : '—'); return SD.vs(ctx, [['Tower', f(d.final[ctx.me.id]), f(d.final[ctx.opp.id])]]); },
  });

  // ============================================================ ODD COLOR OUT
  MODES.odd = Object.assign(local(), {
    start(ctx, p) {
      this.ctx = ctx; this.lv = 0; this.R = SD.rng(p.seed); this.over = false; this.lock = false;
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar" style="width:min(100%,440px)"><span class="m2-me">Level <b id="od-l">0</b></span><span class="m2-opp" id="od-op">${ctx.opp.avatar} 0</span></div>
        <div class="odd-grid" id="od-g"></div></div>`;
      this.grid = q(ctx, '#od-g');
      this.grid.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('button'); if (!b || this.over || this.lock || !this.started) return;
        if (b.dataset.odd) { this.lv++; q(ctx, '#od-l').textContent = this.lv; SD.tone(500 + this.lv * 20, 0.06, 'triangle', 0.1); this._live({ lv: this.lv }); this.level(); }
        else { this.lock = true; this.grid.classList.add('shake'); sfx.bad(); this.grid.style.opacity = 0.5; setTimeout(() => { this.lock = false; this.grid.classList.remove('shake'); this.grid.style.opacity = 1; }, 900); }
      });
      this.level(true);
      countdown(ctx).then(() => { this.started = true; this.level(); this.tm = SD.timer(ctx.stage, p.dur); this.to = setTimeout(() => this.finish(), p.dur); });
    },
    level(blank) {
      const n = Math.min(8, 2 + Math.floor(this.lv / 2)), R = this.R;
      const hue = Math.floor(R() * 360), sat = 50 + R() * 30, lig = 42 + R() * 18, d = Math.max(3.2, 22 - this.lv * 1.3) * (R() < 0.5 ? 1 : -1);
      const odd = Math.floor(R() * n * n);
      this.grid.style.gridTemplateColumns = `repeat(${n},1fr)`;
      this.grid.innerHTML = Array.from({ length: n * n }, (_, i) => `<button ${i === odd ? 'data-odd="1"' : ''} style="background:${blank ? '#222' : `hsl(${hue},${sat}%,${i === odd ? lig + d : lig}%)`}" aria-label="tile"></button>`).join('');
    },
    finish() { if (this.over) return; this.over = true; this._final({ lv: this.lv }); this.ctx.toast(`Reached level ${this.lv}`); },
    ev(m) { if (m.k === 'opp') q(this.ctx, '#od-op').textContent = `${this.ctx.opp.avatar} ${m.live.lv}`; },
    end() { clearTimeout(this.to); clearTimeout(this.ctx._cd); if (this.tm) this.tm.stop(); if (this.started) this.finish(); },
    result(ctx, d) { const f = (x) => (x ? 'level ' + x.lv : '—'); return SD.vs(ctx, [['Reached', f(d.final[ctx.me.id]), f(d.final[ctx.opp.id])]]); },
  });

  // ============================================================ AIM DUEL
  MODES.aim = Object.assign(local(), {
    start(ctx, p) {
      this.ctx = ctx; this.hits = 0; this.miss = 0; this.over = false; this.N = 20;
      const R = SD.rng(p.seed); this.pts = Array.from({ length: this.N }, () => [0.06 + R() * 0.88, 0.08 + R() * 0.84]);
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar"><span class="m2-me">Hits <b id="am-h">0</b>/20 · misses <b id="am-m">0</b></span><span id="am-t" class="m2-big">0.00s</span><span class="m2-opp" id="am-op">${ctx.opp.avatar} 0/20</span></div>
        <div class="aim-area" id="am-a"></div></div>`;
      const area = (this.area = q(ctx, '#am-a'));
      area.addEventListener('pointerdown', (e) => {
        if (!this.started || this.over) return;
        if (e.target.classList.contains('aim-t')) { this.hits++; SD.tone(900, 0.04, 'square', 0.06); q(ctx, '#am-h').textContent = this.hits; this._live({ hits: this.hits }); if (this.hits >= this.N) this.finish(); else this.show(); }
        else { this.miss++; q(ctx, '#am-m').textContent = this.miss; SD.tone(200, 0.06, 'sawtooth', 0.05); }
      });
      countdown(ctx).then(() => { this.started = true; this.t0 = performance.now(); this.show(); this.to = setTimeout(() => this.finish(), p.dur); this.clock(); });
    },
    show() { const [x, y] = this.pts[this.hits]; this.area.innerHTML = `<div class="aim-t" style="left:${x * 100}%;top:${y * 100}%"></div>`; },
    clock() { if (this.over) return; q(this.ctx, '#am-t').textContent = ((performance.now() - this.t0) / 1000).toFixed(2) + 's'; this.raf = requestAnimationFrame(() => this.clock()); },
    finish() {
      if (this.over) return; this.over = true; clearTimeout(this.to); this.area.innerHTML = '';
      const el = (performance.now() - this.t0) / 1000;
      const t = this.hits >= this.N ? el + this.miss * 0.5 : 30 + (this.N - this.hits) * 1.5 + this.miss * 0.5;
      this.score = Math.round(t * 100) / 100;
      q(this.ctx, '#am-t').textContent = this.score.toFixed(2) + 's';
      this._final({ t: this.score, hits: this.hits, miss: this.miss });
    },
    ev(m) { if (m.k === 'opp') q(this.ctx, '#am-op').textContent = `${this.ctx.opp.avatar} ${m.live.hits}/20`; if (m.k === 'oppDone') q(this.ctx, '#am-op').textContent = `${this.ctx.opp.avatar} done: ${m.final.t.toFixed(2)}s`; },
    end() { cancelAnimationFrame(this.raf); clearTimeout(this.to); clearTimeout(this.ctx._cd); if (this.started) this.finish(); },
    result(ctx, d) { const f = (x) => (x ? x.t.toFixed(2) + 's' : '—'); const g = (x) => (x ? `${x.hits}/20 · ${x.miss} miss` : '—'); return SD.vs(ctx, [['Time', f(d.final[ctx.me.id]), f(d.final[ctx.opp.id])], ['Hits', g(d.final[ctx.me.id]), g(d.final[ctx.opp.id])]]); },
  });

  // ============================================================ WIKI RACE
  const STOP = /^(references|notes|external links|further reading|bibliography|sources|citations|footnotes)$/i;
  const normT = (t) => String(t || '').replace(/_/g, ' ').trim().toLowerCase();
  function wikiToNodes(html, onLink, target) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('table,style,script,sup,.reference,.mw-references-wrap,.reflist,.navbox,.thumb,figure,.infobox,.metadata,.mw-empty-elt,.noprint,.mw-editsection,img,.shortdescription,.sidebar').forEach((n) => n.remove());
    const out = document.createDocumentFragment();
    const BLOCK = ['P', 'UL', 'OL', 'LI', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'DL', 'DD', 'DT', 'DIV', 'SECTION'];
    const INLINE = ['B', 'I', 'EM', 'STRONG', 'SPAN', 'SMALL'];
    let stopped = false;
    const walk = (src, dst) => {
      for (const n of src.childNodes) {
        if (stopped) return;
        if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.textContent)); continue; }
        if (n.nodeType !== 1) continue;
        const tag = n.tagName;
        if (tag === 'H2' && STOP.test(n.textContent.trim())) { stopped = true; return; }
        if (tag === 'A') {
          const href = n.getAttribute('href') || '';
          const m = href.match(/^(?:\.|)\/wiki\/([^#?]+)/);
          let title = m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null;
          if (title && !title.includes(':') && title !== 'Main Page') {
            const a = document.createElement('a'); a.className = 'wl' + (normT(title) === normT(target) ? ' target' : ''); a.dataset.t = title; a.textContent = n.textContent;
            a.addEventListener('click', (e) => { e.preventDefault(); onLink(title); });
            dst.appendChild(a);
          } else dst.appendChild(document.createTextNode(n.textContent));
          continue;
        }
        if (BLOCK.includes(tag) || INLINE.includes(tag)) {
          const el = document.createElement(tag === 'DIV' || tag === 'SECTION' ? 'div' : tag);
          walk(n, el); if (el.textContent.trim()) dst.appendChild(el);
          continue;
        }
        walk(n, dst);
      }
    };
    walk(doc.body, out);
    return out;
  }
  MODES.wiki = {
    start(ctx, p) {
      this.ctx = ctx; this.to = p.to; this.clicks = 0; this.path = [p.from]; this.done = false; this.won = false;
      ctx.stage.innerHTML = `<div class="m2-col" style="gap:10px">
        <div class="wk-top"><div class="wk-goal">${esc(p.from)} → <b>${esc(p.to)}</b></div><span class="chip me">Clicks <b id="wk-c">0</b></span><span class="chip opp" id="wk-op">${ctx.opp.avatar} 0 clicks</span></div>
        <div class="wk-top"><input class="input" id="wk-f" placeholder="Find a link on this page…" style="flex:1;padding:10px 14px" autocomplete="off" /></div>
        <div class="wk-page" id="wk-p"><p>Loading…</p></div>
        <div class="wk-path" id="wk-path"></div></div>`;
      this.tm = SD.timer(ctx.stage, 150000);
      q(ctx, '#wk-f').addEventListener('input', (e) => this.find(e.target.value));
      this.load(p.from, true);
    },
    find(text) {
      const page = q(this.ctx, '#wk-p'), t = text.trim().toLowerCase(); let first = null;
      page.querySelectorAll('a.wl').forEach((a) => { const hit = t.length > 1 && a.textContent.toLowerCase().includes(t); a.classList.toggle('find', hit); if (hit && !first) first = a; });
      if (first) first.scrollIntoView({ block: 'center' });
    },
    async load(title, first) {
      const page = q(this.ctx, '#wk-p'); page.innerHTML = `<p style="color:#666">Loading <b>${esc(title)}</b>…</p>`;
      const url = `https://en.wikipedia.org/w/api.php?action=parse&format=json&origin=*&redirects=1&prop=text&disableeditsection=1&disabletoc=1&page=${encodeURIComponent(title)}`;
      try {
        const r = await fetch(url); const j = await r.json();
        if (this.done) return;
        if (!j.parse) throw new Error('no page');
        const real = j.parse.title;
        page.innerHTML = ''; const h1 = document.createElement('h1'); h1.textContent = real; page.appendChild(h1);
        page.appendChild(wikiToNodes(j.parse.text['*'], (t) => this.go(t), this.to));
        page.scrollTop = 0; q(this.ctx, '#wk-f').value = '';
        this.path[this.path.length - 1] = real;
        q(this.ctx, '#wk-path').textContent = this.path.join(' → ');
        if (normT(real) === normT(this.to)) { this.won = true; sfx.win(); page.insertAdjacentHTML('afterbegin', '<p style="background:#c6f6d5;padding:10px;border-radius:8px;font-family:sans-serif"><b>You made it!</b></p>'); this.ctx.send({ reached: true, title: real, clicks: this.clicks, path: this.path }); }
        else if (!first) this.ctx.send({ at: real, clicks: this.clicks });
      } catch (e) {
        if (this.done) return;
        page.innerHTML = `<p style="color:#b00">Couldn't load “${esc(title)}”. <a class="wl" id="wk-retry">Try again</a></p>`;
        q(this.ctx, '#wk-retry').addEventListener('click', () => this.load(title, first));
      }
    },
    go(title) {
      if (this.done || this.won) return;
      this.clicks++; q(this.ctx, '#wk-c').textContent = this.clicks; this.path.push(title); sfx.click();
      this.load(title);
    },
    ev(m) { if (m.k === 'opp') q(this.ctx, '#wk-op').textContent = `${this.ctx.opp.avatar} ${m.clicks} clicks · ${m.at}`; },
    end() { this.done = true; if (this.tm) this.tm.stop(); },
    result(ctx, d) {
      const row = (id) => { const x = d.done[id]; return x ? `${x.clicks} clicks<br><span class="muted" style="font-size:13px;font-family:var(--mono)">${x.path.map(esc).join(' → ')}</span>` : 'didn’t arrive'; };
      return `<div class="muted">${esc(d.from)} → <b style="color:var(--gold)">${esc(d.to)}</b></div>${SD.vs(ctx, [['Result', row(ctx.me.id), row(ctx.opp.id)]])}`;
    },
  };
})();
