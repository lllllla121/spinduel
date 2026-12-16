/* Spinduel — third batch of mini-games (client). Needs modes.js + modes2.js loaded first. */
(function () {
  const { MODES, MODE_INFO, esc, h, sfx } = SD;

  SD.MODE_ORDER = (SD.MODE_ORDER || []).concat(['blocks', 'pen', 'simon', 'hang', 'c4', 'geo', 'fruit']);
  Object.assign(MODE_INFO, {
    blocks: { short: 'Blocks',    name: 'Block Drop Battle', tag: 'Garbage war', icon: '🧩', c: '#22d3ee', rules: 'Clear 2+ lines at once to send junk rows to your opponent. ← → move, ↑ rotate, ↓ drop faster, SPACE slam. Last one standing wins.' },
    pen:    { short: 'Penalty',   name: 'Penalty Shootout',  tag: 'Mind games',  icon: '⚽', c: '#4ade80', rules: 'Take turns shooting and saving. Pick left, middle or right — if the keeper picks the same, it’s saved. 5 kicks each.' },
    simon:  { short: 'Simon',     name: 'Simon Says',        tag: 'Memory',      icon: '🔴', c: '#f87171', rules: 'Watch the color pattern, then repeat it. It gets one step longer every time. Last one to slip up wins.' },
    hang:   { short: 'Hangman',   name: 'Hangman Duel',      tag: 'Word vs word', icon: '💀', c: '#e879f9', rules: 'Secretly pick a word for your opponent, then guess theirs letter by letter. Fewest wrong guesses wins.' },
    c4:     { short: 'Connect 4', name: 'Connect 4 Blitz',   tag: 'Turn-based',  icon: '🔵', c: '#fbbf24', rules: 'Drop discs to get four in a row — across, down or diagonal. You only get 5 seconds per move!' },
    geo:    { short: 'Geo',       name: 'Pin the City',      tag: 'Geography',   icon: '🌍', c: '#38bdf8', rules: 'Click where the city is on the world map. 5 cities — the closer your pin, the more points.' },
    fruit:  { short: 'Fruit',     name: 'Fruit Slash',       tag: 'Swipe!',      icon: '🍉', c: '#fb923c', rules: 'Swipe through the fruit, avoid the bombs. Same fruit for both of you — highest score in 30 seconds wins.' },
  });

  const css = `
  .m3-row{display:flex;gap:18px;align-items:flex-start;justify-content:center;flex-wrap:wrap;width:100%}
  .m3-panel{display:flex;flex-direction:column;gap:10px;align-items:center;font-family:var(--mono);font-size:14px}
  .m3-cv{border-radius:12px;background:#07071a;border:1px solid var(--line);display:block;touch-action:none}
  .m3-pad{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .m3-pad button{width:58px;height:52px;border-radius:12px;border:1px solid var(--line);background:var(--glass2);font-size:20px;touch-action:manipulation}
  @media (hover:hover) and (pointer:fine){.m3-pad.touch{display:none}}
  .pen-picks{display:flex;gap:10px}
  .pen-picks .btn{min-width:120px;height:56px;font-size:17px}
  .pen-picks .btn.sel{outline:3px solid var(--cyan)}
  .pen-log{display:grid;grid-template-columns:auto repeat(5,22px);gap:6px;align-items:center;font-family:var(--mono);font-size:13px}
  .pen-log i{width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,.1);display:grid;place-items:center;font-style:normal;font-size:12px}
  .pen-log i.g{background:#22c55e} .pen-log i.x{background:#ef4444}
  .simon{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(100%,360px);aspect-ratio:1}
  .simon button{border:0;border-radius:24px;cursor:pointer;opacity:.38;transition:opacity .08s,transform .08s;touch-action:manipulation}
  .simon button.lit{opacity:1;transform:scale(1.04);box-shadow:0 0 40px currentColor}
  .simon button:disabled{cursor:default}
  .hg-word{font-family:var(--display);font-weight:800;font-size:clamp(28px,6vw,46px);letter-spacing:.3em;text-transform:uppercase;padding-left:.3em}
  .hg-kb{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;max-width:560px}
  .hg-kb button{width:38px;height:44px;border-radius:9px;border:0;background:rgba(255,255,255,.14);font-weight:800;text-transform:uppercase;cursor:pointer}
  .hg-kb button.hit{background:#22c55e} .hg-kb button.miss{background:#3a3a5a;opacity:.6}
  .c4{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:10px;border-radius:18px;background:linear-gradient(#2a3fb0,#1b2a85);width:min(100%,460px);box-shadow:0 14px 40px rgba(0,0,0,.5)}
  .c4 .col{display:grid;grid-template-rows:repeat(6,1fr);gap:6px;cursor:pointer;border-radius:12px;padding:2px}
  .c4.myturn .col:hover{background:rgba(255,255,255,.12)}
  .c4 i{aspect-ratio:1;border-radius:50%;background:#0b1240;box-shadow:inset 0 3px 6px rgba(0,0,0,.6)}
  .c4 i.me{background:radial-gradient(circle at 35% 30%,#c9fbff,#29e3ff 45%,#0aa3c2)} .c4 i.op{background:radial-gradient(circle at 35% 30%,#ffd1f4,#ff4fd8 45%,#b8179a)}
  .c4 i.new{animation:c4drop .35s cubic-bezier(.3,1.4,.6,1)} .c4 i.win{outline:4px solid #fff;outline-offset:-2px}
  @keyframes c4drop{from{transform:translateY(-320%)}}
  .geo-wrap{position:relative;width:min(100%,820px)}
  .geo-wrap canvas{width:100%;display:block;border-radius:14px;cursor:crosshair;touch-action:manipulation}
  `;
  document.head.appendChild(h(`<style>${css}</style>`));

  const setupCanvas = (cv, w, hh) => { const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = hh * dpr; cv.style.aspectRatio = `${w}/${hh}`; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g; };
  const pos = (cv, e, w, hh) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * hh]; };
  const q = (ctx, s) => ctx.stage.querySelector(s);
  function countdown(ctx, secs = 3) {
    return new Promise((res) => {
      const ov = h('<div class="m2-over"></div>'); ctx.stage.appendChild(ov);
      let n = secs; const step = () => { if (n > 0) { ov.textContent = n; sfx.count(); n--; ctx._cd = setTimeout(step, 1000); } else { ov.textContent = 'GO!'; sfx.go(); res(); ctx._cd = setTimeout(() => ov.remove(), 450); } };
      step();
    });
  }
  const live = { _live(obj, gap = 140) { const now = performance.now(); if (now - (this._lt || 0) < gap) return; this._lt = now; this.ctx.send({ live: obj }); }, _final(obj) { if (this._sent) return; this._sent = true; this.ctx.send({ final: obj }); } };

  // ============================================================ BLOCK DROP BATTLE
  const SHAPES = { I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], O: [[1, 1], [1, 1]], T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] };
  const KINDS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const BCOL = [null, '#29e3ff', '#ffd23f', '#b26bff', '#3dff9a', '#ff4d6d', '#4d7cff', '#ff9a3d', '#5b5b78'];
  const rotCW = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse());
  const rotCCW = (m) => m[0].map((_, i) => m.map((r) => r[r.length - 1 - i]));
  MODES.blocks = Object.assign(Object.create(live), {
    start(ctx, p) {
      this.ctx = ctx; this.over = false; this.started = false; this.lines = 0; this.pending = 0;
      const C = 24; this.C = C;
      ctx.stage.innerHTML = `<div class="m3-row">
        <div class="m3-panel"><span class="m2-me">YOU · <b id="bk-l">0</b> lines</span><canvas class="m3-cv" id="bk-cv" style="width:min(240px,62vw)"></canvas>
          <div class="m3-pad touch"><button data-a="l">◀</button><button data-a="r">▶</button><button data-a="rot">⟳</button><button data-a="d">▼</button><button data-a="hd">⤓</button></div></div>
        <div class="m3-panel"><span>NEXT</span><canvas class="m3-cv" id="bk-nx" style="width:80px"></canvas>
          <span class="m2-opp" style="margin-top:14px">${ctx.opp.avatar} <b id="bk-ol">0</b> lines</span><canvas class="m3-cv" id="bk-op" style="width:100px"></canvas>
          <span class="muted" style="font-size:12px;max-width:120px;text-align:center">2 lines → 1 junk<br>3 → 2 · 4 → 4</span></div></div>`;
      this.g = setupCanvas(q(ctx, '#bk-cv'), 10 * C, 20 * C);
      this.gn = setupCanvas(q(ctx, '#bk-nx'), 80, 80);
      this.go = setupCanvas(q(ctx, '#bk-op'), 100, 200);
      this.grid = Array.from({ length: 20 }, () => Array(10).fill(0));
      this.oppBoard = '0'.repeat(200);
      const R = SD.rng(p.seed); this.bag = [];
      this.nextKind = () => { if (!this.bag.length) { const b = KINDS.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } this.bag = b; } return this.bag.shift(); };
      this.queue = [this.nextKind(), this.nextKind()];
      this.spawn();
      const act = (a) => {
        if (!this.started || this.over) return;
        if (a === 'l') this.move(-1, 0); else if (a === 'r') this.move(1, 0); else if (a === 'd') { if (!this.move(0, 1)) this.lock(); }
        else if (a === 'rot') this.rotate(rotCW); else if (a === 'ccw') this.rotate(rotCCW); else if (a === 'hd') { while (this.move(0, 1)); this.lock(); }
        this.draw();
      };
      this.kd = (e) => {
        const map = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'rot', x: 'rot', X: 'rot', z: 'ccw', Z: 'ccw', ' ': 'hd' };
        const a = map[e.key]; if (!a) return; e.preventDefault(); if (e.repeat && (a === 'rot' || a === 'ccw' || a === 'hd')) return; act(a);
      };
      window.addEventListener('keydown', this.kd);
      ctx.stage.querySelectorAll('.m3-pad button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); act(b.dataset.a); }));
      countdown(ctx).then(() => { this.started = true; this.t0 = performance.now(); this.tm = SD.timer(ctx.stage, p.dur); });
      let last = performance.now(), acc = 0;
      const loop = (now) => {
        if (this.done) return;
        const dt = now - last; last = now;
        if (this.started && !this.over) {
          const speed = Math.max(110, 800 * Math.pow(0.94, (now - this.t0) / 10000));
          acc += dt; if (acc >= speed) { acc = 0; if (!this.move(0, 1)) this.lock(); }
          this._live({ board: this.snapshot(), lines: this.lines }, 300);
        }
        this.draw(); this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    },
    spawn() {
      const k = this.queue.shift(); this.queue.push(this.nextKind());
      this.piece = { k, m: SHAPES[k].map((r) => r.slice()), x: k === 'O' ? 4 : 3, y: k === 'I' ? -1 : 0, c: KINDS.indexOf(k) + 1 };
      if (this.collides(this.piece.m, this.piece.x, this.piece.y)) this.topOut();
    },
    collides(m, x, y) {
      for (let r = 0; r < m.length; r++) for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue; const gx = x + c, gy = y + r;
        if (gx < 0 || gx >= 10 || gy >= 20) return true; if (gy >= 0 && this.grid[gy][gx]) return true;
      }
      return false;
    },
    move(dx, dy) { const p = this.piece; if (this.collides(p.m, p.x + dx, p.y + dy)) return false; p.x += dx; p.y += dy; return true; },
    rotate(fn) { const p = this.piece, m = fn(p.m); for (const k of [0, -1, 1, -2, 2]) if (!this.collides(m, p.x + k, p.y)) { p.m = m; p.x += k; return; } },
    lock() {
      const p = this.piece;
      p.m.forEach((row, r) => row.forEach((v, c) => { if (v && p.y + r >= 0) this.grid[p.y + r][p.x + c] = p.c; }));
      if (p.m.some((row, r) => row.some((v) => v && p.y + r < 0))) return this.topOut();
      let cleared = 0;
      for (let r = 19; r >= 0; r--) if (this.grid[r].every((v) => v)) { this.grid.splice(r, 1); this.grid.unshift(Array(10).fill(0)); cleared++; r++; }
      if (cleared) {
        this.lines += cleared; q(this.ctx, '#bk-l').textContent = this.lines;
        SD.tone(500 + cleared * 140, 0.12, 'triangle', 0.14);
        let atk = [0, 0, 1, 2, 4][cleared];
        const cancel = Math.min(atk, this.pending); this.pending -= cancel; atk -= cancel;
        if (atk > 0) this.ctx.send({ attack: atk });
      } else SD.tone(180, 0.03, 'square', 0.04);
      if (this.pending > 0) { this.addGarbage(this.pending); this.pending = 0; }
      if (!this.over) this.spawn();
    },
    addGarbage(n) {
      for (let i = 0; i < n; i++) {
        if (this.grid[0].some((v) => v)) return this.topOut();
        this.grid.shift(); const gap = Math.floor(Math.random() * 10); this.grid.push(Array.from({ length: 10 }, (_, c) => (c === gap ? 0 : 8)));
      }
      SD.tone(120, 0.2, 'sawtooth', 0.08);
    },
    topOut() { if (this.over) return; this.over = true; SD.sfx.lose(); this.ctx.send({ out: 1, lines: this.lines }); this.ctx.toast('Topped out!'); },
    snapshot() {
      const g = this.grid.map((r) => r.slice()), p = this.piece;
      if (p && !this.over) p.m.forEach((row, r) => row.forEach((v, c) => { if (v && p.y + r >= 0 && p.y + r < 20) g[p.y + r][p.x + c] = p.c; }));
      return g.map((r) => r.join('')).join('');
    },
    cell(g, x, y, s, col) { g.fillStyle = col; g.fillRect(x + 1, y + 1, s - 2, s - 2); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 1, y + 1, s - 2, Math.max(2, s * 0.18)); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 1, y + s - 1 - Math.max(2, s * 0.15), s - 2, Math.max(2, s * 0.15)); },
    draw() {
      const g = this.g, C = this.C;
      g.fillStyle = '#07071a'; g.fillRect(0, 0, 10 * C, 20 * C);
      g.strokeStyle = 'rgba(255,255,255,.04)'; for (let x = 1; x < 10; x++) { g.beginPath(); g.moveTo(x * C, 0); g.lineTo(x * C, 20 * C); g.stroke(); }
      this.grid.forEach((row, r) => row.forEach((v, c) => v && this.cell(g, c * C, r * C, C, BCOL[v])));
      const p = this.piece;
      if (p && !this.over) {
        let gy = p.y; while (!this.collides(p.m, p.x, gy + 1)) gy++;
        p.m.forEach((row, r) => row.forEach((v, c) => { if (v && gy + r >= 0) { g.strokeStyle = BCOL[p.c]; g.globalAlpha = 0.4; g.strokeRect((p.x + c) * C + 2, (gy + r) * C + 2, C - 4, C - 4); g.globalAlpha = 1; } }));
        p.m.forEach((row, r) => row.forEach((v, c) => { if (v && p.y + r >= 0) this.cell(g, (p.x + c) * C, (p.y + r) * C, C, BCOL[p.c]); }));
      }
      if (this.pending) { g.fillStyle = '#ff4d6d'; g.fillRect(0, (20 - Math.min(20, this.pending)) * C, 4, Math.min(20, this.pending) * C); }
      if (this.over) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 10 * C, 20 * C); g.fillStyle = '#fff'; g.font = '800 26px "Bricolage Grotesque",sans-serif'; g.textAlign = 'center'; g.fillText('TOPPED OUT', 5 * C, 10 * C); }
      const n = this.gn; n.fillStyle = '#07071a'; n.fillRect(0, 0, 80, 80);
      const nk = this.queue[0], nm = SHAPES[nk], s = 16, ox = (80 - nm[0].length * s) / 2, oy = (80 - nm.length * s) / 2;
      nm.forEach((row, r) => row.forEach((v, c) => v && this.cell(n, ox + c * s, oy + r * s, s, BCOL[KINDS.indexOf(nk) + 1])));
      const o = this.go; o.fillStyle = '#07071a'; o.fillRect(0, 0, 100, 200);
      for (let i = 0; i < 200; i++) { const v = +this.oppBoard[i]; if (v) this.cell(o, (i % 10) * 10, Math.floor(i / 10) * 10, 10, BCOL[v]); }
    },
    ev(m) {
      if (m.k === 'garbage') { this.pending += m.n; SD.tone(220, 0.1, 'sawtooth', 0.06); }
      if (m.k === 'opp') { this.oppBoard = m.board.padEnd(200, '0'); q(this.ctx, '#bk-ol').textContent = m.lines; }
      if (m.k === 'oppOut') this.ctx.toast('Opponent topped out!');
    },
    end() { this.done = true; cancelAnimationFrame(this.raf); clearTimeout(this.ctx._cd); window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) {
      const st = (id) => (d.out[id] ? 'topped out' : 'survived');
      return SD.vs(ctx, [['Lines', d.lines[ctx.me.id] ?? 0, d.lines[ctx.opp.id] ?? 0], ['Status', st(ctx.me.id), st(ctx.opp.id)]]);
    },
  });

  // ============================================================ PENALTY SHOOTOUT
  const ZONES = ['Left', 'Middle', 'Right'];
  MODES.pen = {
    start(ctx, p) {
      this.ctx = ctx; this.order = p.order;
      ctx.stage.innerHTML = `<div class="m2-col">
        <div class="m2-bar" style="width:min(100%,640px)"><span class="m2-me">${ctx.me.avatar} You <b id="pn-a" class="m2-big">0</b></span><span class="muted" id="pn-k">Kick 1</span><span class="m2-opp"><b id="pn-b" class="m2-big">0</b> ${ctx.opp.avatar}</span></div>
        <canvas class="m3-cv" id="pn-cv" style="width:min(100%,640px)"></canvas>
        <div class="status" id="pn-st" style="font-size:18px"></div>
        <div class="pen-picks" id="pn-p">${ZONES.map((z, i) => `<button class="btn" data-z="${i}">${['⬅️', '⬆️', '➡️'][i]} ${z}</button>`).join('')}</div>
        <div class="pen-log" id="pn-log"></div></div>`;
      this.g = setupCanvas(q(ctx, '#pn-cv'), 640, 300);
      this.anim = null; this.shooterMe = false;
      const pick = (z) => { if (this.locked || this.i === undefined) return; this.locked = true; ctx.stage.querySelectorAll('#pn-p .btn').forEach((b) => { b.disabled = true; b.classList.toggle('sel', +b.dataset.z === z); }); sfx.click(); ctx.send({ i: this.i, pick: z }); };
      ctx.stage.querySelectorAll('#pn-p .btn').forEach((b) => b.addEventListener('click', () => pick(+b.dataset.z)));
      this.kd = (e) => { const z = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2, a: 0, s: 1, w: 1, d: 2 }[e.key]; if (z !== undefined) pick(z); };
      window.addEventListener('keydown', this.kd);
      this.draw(null, 0);
      this.renderLog([]);
    },
    renderLog(log) {
      const c = this.ctx, row = (id) => log.filter((l) => l.shooter === id).map((l) => `<i class="${l.goal ? 'g' : 'x'}">${l.goal ? '✓' : '✗'}</i>`);
      const pad = (a) => a.concat(Array(Math.max(0, 5 - a.length)).fill('<i></i>')).join('');
      q(c, '#pn-log').innerHTML = `<span class="m2-me">You</span>${pad(row(c.me.id))}<span class="m2-opp">${c.opp.avatar}</span>${pad(row(c.opp.id))}`;
    },
    draw(res, t) {
      const g = this.g, W = 640, H = 300;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0c1a3a'); sky.addColorStop(1, '#123'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f7a3a'; g.fillRect(0, 210, W, 90); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1f7a3a' : '#238443'; g.fillRect(i * 80, 210, 80, 90); }
      const gx = 120, gy = 40, gw = 400, gh = 170;
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; for (let x = gx; x <= gx + gw; x += 16) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy + gh); g.stroke(); } for (let y = gy; y <= gy + gh; y += 16) { g.beginPath(); g.moveTo(gx, y); g.lineTo(gx + gw, y); g.stroke(); }
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(gx, gy + gh); g.lineTo(gx, gy); g.lineTo(gx + gw, gy); g.lineTo(gx + gw, gy + gh); g.stroke();
      const zx = (z) => gx + gw * (z * 0.33 + 0.17);
      const keeperCol = res ? (res.shooter === this.ctx.me.id ? '#ff4fd8' : '#29e3ff') : (this.shooterMe ? '#ff4fd8' : '#29e3ff');
      let kx = W / 2, ky = gy + gh - 60, tilt = 0;
      if (res) { const e = Math.min(1, t / 0.5); kx = W / 2 + (zx(res.dive) - W / 2) * e; tilt = (res.dive - 1) * 0.9 * e; ky -= Math.sin(e * Math.PI) * 18; }
      g.save(); g.translate(kx, ky); g.rotate(tilt); g.fillStyle = keeperCol; g.beginPath(); g.roundRect(-18, -10, 36, 58, 10); g.fill();
      g.fillStyle = '#ffd7b0'; g.beginPath(); g.arc(0, -24, 14, 0, 7); g.fill(); g.strokeStyle = keeperCol; g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-16, 0); g.lineTo(-38, -26); g.moveTo(16, 0); g.lineTo(38, -26); g.stroke(); g.restore();
      let bx = W / 2, by = 268, br = 13;
      if (res) { const e = Math.min(1, t / 0.55); const tx = zx(res.shot), ty = gy + 60 + (res.shot === 1 ? -10 : 20); bx = W / 2 + (tx - W / 2) * e; by = 268 + (ty - 268) * e - Math.sin(e * Math.PI) * 40; br = 13 - e * 4; }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(bx, by, br * 0.35, 0, 7); g.fill();
      if (res && t > 0.6) { g.font = '800 54px "Bricolage Grotesque",sans-serif'; g.textAlign = 'center'; g.fillStyle = res.goal ? '#3dff9a' : '#ffd23f'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 6; const txt = res.goal ? 'GOAL!' : 'SAVED!'; g.strokeText(txt, W / 2, 130); g.fillText(txt, W / 2, 130); }
    },
    ev(m) {
      const c = this.ctx;
      if (m.k === 'turn') {
        this.i = m.i; this.locked = false; this.shooterMe = m.shooter === c.me.id; cancelAnimationFrame(this.raf);
        if (this.tm) this.tm.remove(); this.tm = SD.timer(c.stage, m.dur);
        q(c, '#pn-k').textContent = m.sudden ? 'Sudden death!' : `Kick ${Math.floor(m.i / 2) + 1} of 5`;
        q(c, '#pn-st').innerHTML = this.shooterMe ? '⚽ <b>You shoot!</b> Pick a spot' : '🧤 <b>You\'re in goal!</b> Pick a dive';
        c.stage.querySelectorAll('#pn-p .btn').forEach((b) => { b.disabled = false; b.classList.remove('sel'); });
        this.draw(null, 0);
      } else if (m.k === 'oppPicked') { if (!this.locked) q(c, '#pn-st').innerHTML += ' <span class="muted">— opponent is ready</span>'; }
      else if (m.k === 'result') {
        if (this.tm) this.tm.stop();
        c.stage.querySelectorAll('#pn-p .btn').forEach((b) => (b.disabled = true));
        const t0 = performance.now(); const step = (now) => { const t = (now - t0) / 1000; this.draw(m, t); if (t < 1.4) this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step);
        const good = (m.shooter === c.me.id) === m.goal;
        setTimeout(() => (good ? sfx.good() : sfx.bad()), 450);
        q(c, '#pn-st').textContent = `Shot ${ZONES[m.shot].toLowerCase()} · keeper dived ${ZONES[m.dive].toLowerCase()}`;
        q(c, '#pn-a').textContent = m.goals[c.me.id]; q(c, '#pn-b').textContent = m.goals[c.opp.id];
        this.renderLog(m.log);
      }
    },
    end() { cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) { return SD.vs(ctx, [['Goals', d.goals[ctx.me.id] ?? 0, d.goals[ctx.opp.id] ?? 0]]); },
  };

  // ============================================================ SIMON SAYS
  const SIMON = [['#22c55e', 392], ['#ef4444', 330], ['#eab308', 262], ['#3b82f6', 196]];
  MODES.simon = Object.assign(Object.create(live), {
    start(ctx, p) {
      this.ctx = ctx; this.over = false; this.lv = 3; this.input = false;
      const R = SD.rng(p.seed); this.seq = Array.from({ length: 60 }, () => Math.floor(R() * 4));
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar" style="width:min(100%,360px)"><span class="m2-me">Length <b id="sm-l">3</b></span><span class="m2-opp" id="sm-op">${ctx.opp.avatar} 3</span></div>
        <div class="status" id="sm-st" style="font-size:20px">Watch closely…</div>
        <div class="simon" id="sm-g">${SIMON.map((s, i) => `<button data-i="${i}" style="background:${s[0]};color:${s[0]}" disabled></button>`).join('')}</div></div>`;
      this.btns = [...ctx.stage.querySelectorAll('#sm-g button')];
      this.btns.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(+b.dataset.i); }));
      this.kd = (e) => { const i = { 1: 0, 2: 1, 3: 2, 4: 3, q: 0, w: 1, a: 2, s: 3 }[e.key]; if (i !== undefined) this.press(i); };
      window.addEventListener('keydown', this.kd);
      countdown(ctx).then(() => { this.t0 = performance.now(); this.tm = SD.timer(ctx.stage, p.dur); this.to = setTimeout(() => this.finish(), p.dur); this.play(); });
    },
    flash(i, ms) { const b = this.btns[i]; b.classList.add('lit'); SD.tone(SIMON[i][1], ms / 1000, 'triangle', 0.16); setTimeout(() => b.classList.remove('lit'), ms); },
    play() {
      if (this.over) return;
      this.input = false; this.pos = 0; this.btns.forEach((b) => (b.disabled = true));
      q(this.ctx, '#sm-st').textContent = 'Watch closely…';
      const gap = Math.max(260, 560 - this.lv * 18);
      this.seq.slice(0, this.lv).forEach((v, k) => { this.timers = this.timers || []; this.timers.push(setTimeout(() => this.flash(v, gap * 0.7), 500 + k * gap)); });
      this.timers.push(setTimeout(() => { if (this.over) return; this.input = true; this.btns.forEach((b) => (b.disabled = false)); q(this.ctx, '#sm-st').textContent = 'Your turn!'; }, 500 + this.lv * gap));
    },
    press(i) {
      if (!this.input || this.over) return;
      this.flash(i, 180);
      if (this.seq[this.pos] !== i) { q(this.ctx, '#sm-st').textContent = '❌ Wrong one!'; sfx.bad(); return this.finish(); }
      this.pos++;
      if (this.pos >= this.lv) { this.input = false; this.lv++; q(this.ctx, '#sm-l').textContent = this.lv; this._live({ lv: this.lv - 1 }, 0); q(this.ctx, '#sm-st').textContent = '✅ Nice!'; this.timers.push(setTimeout(() => this.play(), 700)); }
    },
    finish() { if (this.over) return; this.over = true; this.input = false; this.btns.forEach((b) => (b.disabled = true)); clearTimeout(this.to); this._final({ lv: this.lv - 1, t: Math.round(performance.now() - (this.t0 || performance.now())) }); },
    ev(m) { if (m.k === 'opp') q(this.ctx, '#sm-op').textContent = `${this.ctx.opp.avatar} ${m.live.lv + 1}`; if (m.k === 'oppDone') q(this.ctx, '#sm-op').textContent = `${this.ctx.opp.avatar} out at ${m.final.lv}`; },
    end() { (this.timers || []).forEach(clearTimeout); clearTimeout(this.to); clearTimeout(this.ctx._cd); window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); if (this.t0) this.finish(); },
    result(ctx, d) { const f = (x) => (x ? x.lv + ' steps' : '—'); return SD.vs(ctx, [['Longest pattern', f(d.final[ctx.me.id]), f(d.final[ctx.opp.id])]]); },
  });

  // ============================================================ HANGMAN DUEL
  const gallows = (wrong, col) => {
    const parts = ['<circle cx="70" cy="44" r="12"/>', '<line x1="70" y1="56" x2="70" y2="96"/>', '<line x1="70" y1="66" x2="54" y2="84"/>', '<line x1="70" y1="66" x2="86" y2="84"/>', '<line x1="70" y1="96" x2="56" y2="120"/>', '<line x1="70" y1="96" x2="84" y2="120"/>'];
    return `<svg viewBox="0 0 120 140" width="110" height="128" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"><path d="M10 134 H70 M30 134 V8 H70 V32" stroke="rgba(255,255,255,.5)"/>${parts.slice(0, wrong).join('')}</svg>`;
  };
  MODES.hang = {
    start(ctx, p) {
      this.ctx = ctx; this.phase = 'pick';
      ctx.stage.innerHTML = `<div class="center-col" id="hg">
        <div class="prompt" style="font-size:clamp(24px,4vw,36px)">Pick a secret word for your opponent</div>
        <form class="ans-form" id="hg-f"><input class="input" id="hg-in" maxlength="10" autocomplete="off" placeholder="4–10 letters…" /><button class="btn primary">Lock it</button></form>
        <div class="status" id="hg-st">Make it tricky! If you don’t pick one, you get a random word.</div><span class="chip opp" id="hg-op">${ctx.opp.avatar} is choosing…</span></div>`;
      this.tm = SD.timer(ctx.stage, p.pickDur);
      q(ctx, '#hg-f').addEventListener('submit', (e) => { e.preventDefault(); const w = q(ctx, '#hg-in').value.trim(); if (w) ctx.send({ word: w }); });
      q(ctx, '#hg-in').addEventListener('input', (e) => { e.target.value = e.target.value.toLowerCase().replace(/[^a-z]/g, ''); });
      setTimeout(() => { const i = q(ctx, '#hg-in'); if (i) i.focus(); }, 50);
    },
    board() {
      const c = this.ctx;
      c.stage.innerHTML = `<div class="m3-row" style="align-items:center;flex:1">
        <div class="m3-panel" style="gap:14px"><div id="hg-gal">${gallows(0, '#29e3ff')}</div><div class="hg-word" id="hg-w"></div><div class="muted" id="hg-left">6 wrong guesses left</div>
          <div class="hg-kb" id="hg-kb">${'abcdefghijklmnopqrstuvwxyz'.split('').map((l) => `<button data-l="${l}">${l}</button>`).join('')}</div></div>
        <div class="m3-panel opp-panel" style="min-width:200px"><span class="m2-opp">${c.opp.avatar} guessing your word</span><div id="hg-ogal">${gallows(0, '#ff4fd8')}</div><div class="hg-word" id="hg-ow" style="font-size:22px"></div><span class="muted" id="hg-mine"></span></div></div>`;
      c.stage.querySelectorAll('#hg-kb button').forEach((b) => b.addEventListener('click', () => this.guess(b.dataset.l)));
      this.kd = (e) => { if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) this.guess(e.key.toLowerCase()); };
      window.addEventListener('keydown', this.kd);
    },
    guess(l) { if (this.phase !== 'guess' || this.doneMe) return; const b = q(this.ctx, `#hg-kb button[data-l="${l}"]`); if (!b || b.disabled) return; b.disabled = true; this.ctx.send({ letter: l }); },
    ev(m) {
      const c = this.ctx;
      if (m.k === 'reject') { q(c, '#hg-st').textContent = m.reason; sfx.bad(); }
      if (m.k === 'picked') { q(c, '#hg-st').innerHTML = `Locked: <b style="text-transform:uppercase">${esc(m.word)}</b> — waiting for opponent…`; q(c, '#hg-in').disabled = true; sfx.good(); }
      if (m.k === 'oppPicked' && this.phase === 'pick') { const o = q(c, '#hg-op'); o.textContent = `${c.opp.avatar} has picked ✓`; o.classList.add('ok'); }
      if (m.k === 'start') {
        this.phase = 'guess'; if (this.tm) this.tm.remove(); this.board(); this.tm = SD.timer(c.stage, m.dur);
        q(c, '#hg-w').textContent = m.mask; q(c, '#hg-mine').textContent = `your word: ${m.myWord.toUpperCase()}`; q(c, '#hg-ow').textContent = '_'.repeat(m.myWord.length);
      }
      if (m.k === 'me') {
        q(c, '#hg-w').textContent = m.mask; q(c, '#hg-gal').innerHTML = gallows(m.wrong, '#29e3ff');
        q(c, '#hg-left').textContent = m.solved ? '🎉 Solved!' : m.out ? `💀 Out! It was ${String(m.word || '').toUpperCase()}` : `${6 - m.wrong} wrong guesses left`;
        const last = m.guessed[m.guessed.length - 1], b = q(c, `#hg-kb button[data-l="${last}"]`);
        if (b) { const hit = m.mask.includes(last); b.classList.add(hit ? 'hit' : 'miss'); hit ? SD.tone(700, 0.08, 'triangle', 0.1) : sfx.bad(); }
        if (m.solved || m.out) { this.doneMe = true; m.solved ? sfx.win() : sfx.lose(); }
      }
      if (m.k === 'opp') { q(c, '#hg-ow').textContent = m.mask; q(c, '#hg-ogal').innerHTML = gallows(m.wrong, '#ff4fd8'); }
    },
    end() { window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) {
      const s = (id) => { const x = d.stats[id]; return x ? (x.solved ? `solved · ${x.wrong} wrong` : `${x.found}% found`) : '—'; };
      return SD.vs(ctx, [['Word to guess', esc((d.words[ctx.me.id] || '').toUpperCase()), esc((d.words[ctx.opp.id] || '').toUpperCase())], ['Result', s(ctx.me.id), s(ctx.opp.id)]]);
    },
  };

  // ============================================================ CONNECT 4 BLITZ
  MODES.c4 = {
    start(ctx, p) {
      this.ctx = ctx; this.myV = p.one === ctx.me.id ? 1 : 2;
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar" style="width:min(100%,460px)"><span class="m2-me">● You</span><span id="c4-st" class="m2-big" style="font-size:22px">…</span><span class="m2-opp">${ctx.opp.avatar} ●</span></div>
        <div class="c4" id="c4">${Array.from({ length: 7 }, (_, c) => `<div class="col" data-c="${c}">${Array.from({ length: 6 }, (_, r) => `<i data-k="${r * 7 + c}"></i>`).join('')}</div>`).join('')}</div>
        <div class="muted" style="font-size:14px">Click a column or press 1–7</div></div>`;
      const board = q(ctx, '#c4');
      board.querySelectorAll('.col').forEach((col) => col.addEventListener('click', () => this.play(+col.dataset.c)));
      this.kd = (e) => { const n = +e.key; if (n >= 1 && n <= 7) this.play(n - 1); };
      window.addEventListener('keydown', this.kd);
    },
    play(c) { if (!this.myTurn) return; this.myTurn = false; q(this.ctx, '#c4').classList.remove('myturn'); this.ctx.send({ col: c }); sfx.click(); },
    ev(m) {
      if (m.k !== 'state') return;
      const c = this.ctx, cells = []; c.stage.querySelectorAll('#c4 i').forEach((el) => (cells[+el.dataset.k] = el));
      m.b.forEach((v, k) => { const el = cells[k]; el.className = v ? (v === this.myV ? 'me' : 'op') : ''; if (k === m.last && v) el.classList.add('new'); });
      if (m.line) { m.line.forEach((k) => cells[k].classList.add('win')); }
      if (m.last >= 0) SD.tone(m.b[m.last] === this.myV ? 520 : 400, 0.08, 'triangle', 0.1);
      this.myTurn = m.turn === c.me.id;
      q(c, '#c4').classList.toggle('myturn', this.myTurn);
      q(c, '#c4-st').textContent = m.turn == null ? (m.line ? 'Four in a row!' : 'Board full!') : this.myTurn ? 'Your move!' : 'Their move…';
      if (this.tm) this.tm.remove(); if (m.turn != null) this.tm = SD.timer(c.stage, m.dur);
    },
    end() { window.removeEventListener('keydown', this.kd); if (this.tm) this.tm.stop(); },
    result(ctx, d) { return d.line ? `<div class="muted">${d.auto ? 'Won on a timed-out move!' : 'Four in a row'}</div>` : '<div class="muted">The board filled up</div>'; },
  };

  // ============================================================ PIN THE CITY
  let WORLD = null, WORLD_P = null;
  const MAP = { W: 800, H: 320, top: 84, bot: -60 };
  const proj = (lat, lon) => [((lon + 180) / 360) * MAP.W, ((MAP.top - lat) / (MAP.top - MAP.bot)) * MAP.H];
  const unproj = (x, y) => [MAP.top - (y / MAP.H) * (MAP.top - MAP.bot), (x / MAP.W) * 360 - 180];
  function decodeTopo(topo, name) {
    const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
    const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
    const arc = (i) => (i >= 0 ? arcs[i] : arcs[~i].slice().reverse());
    const ring = (r) => r.flatMap((i, k) => (k ? arc(i).slice(1) : arc(i)));
    const polys = [];
    const add = (g) => { if (g.type === 'Polygon') polys.push(g.arcs.map(ring)); else if (g.type === 'MultiPolygon') g.arcs.forEach((pp) => polys.push(pp.map(ring))); else if (g.type === 'GeometryCollection') g.geometries.forEach(add); };
    add(topo.objects[name]);
    return polys;
  }
  function loadWorld() {
    if (!WORLD_P) WORLD_P = fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json').then((r) => r.json()).then((t) => (WORLD = decodeTopo(t, 'land'))).catch(() => (WORLD = []));
    return WORLD_P;
  }
  MODES.geo = {
    start(ctx, p) {
      this.ctx = ctx; this.n = p.n;
      ctx.stage.innerHTML = `<div class="m2-col"><div class="g-head" style="width:100%"><span class="g-title" id="ge-n">City 1/${p.n}</span><span class="chip">You <b id="ge-me">0</b> · <b id="ge-op">0</b> Opp</span></div>
        <div class="m2-big" id="ge-c">Loading map…</div><div class="geo-wrap"><canvas id="ge-cv"></canvas></div><div class="status" id="ge-st">Click the map to drop your pin</div></div>`;
      const cv = q(ctx, '#ge-cv'); this.g = setupCanvas(cv, MAP.W, MAP.H);
      cv.addEventListener('pointerdown', (e) => {
        if (this.locked || this.i === undefined) return;
        const [x, y] = pos(cv, e, MAP.W, MAP.H); const [lat, lon] = unproj(x, y);
        this.locked = true; this.mine = [lat, lon]; this.draw(); sfx.click();
        ctx.send({ i: this.i, lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 });
        q(ctx, '#ge-st').textContent = 'Pin dropped — waiting…';
      });
      loadWorld().then(() => this.draw());
      this.draw();
    },
    draw(rev) {
      const g = this.g, W = MAP.W, H = MAP.H;
      g.fillStyle = '#0d2b4a'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
      for (let lon = -180; lon <= 180; lon += 30) { const [x] = proj(0, lon); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let lat = -60; lat <= 80; lat += 20) { const [, y] = proj(lat, 0); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      if (WORLD) {
        g.fillStyle = '#3f8f5a'; g.strokeStyle = '#2b6b42'; g.lineWidth = 0.8;
        WORLD.forEach((poly) => { g.beginPath(); poly.forEach((ring) => ring.forEach(([lon, lat], k) => { const [x, y] = proj(lat, lon); k ? g.lineTo(x, y) : g.moveTo(x, y); })); g.fill('evenodd'); g.stroke(); });
      }
      const pin = (lat, lon, col, label) => { const [x, y] = proj(lat, lon); g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 12, 8, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y - 8); g.lineTo(x + 5, y - 8); g.closePath(); g.fill(); if (label) { g.font = '700 12px Outfit,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(label, x, y - 24); } };
      if (rev) {
        const [tx, ty] = proj(rev.lat, rev.lon);
        [[rev.picks[this.ctx.me.id], '#29e3ff'], [rev.picks[this.ctx.opp.id], '#ff4fd8']].forEach(([pk, col]) => { if (pk && pk.km != null) { const [x, y] = proj(pk.lat, pk.lon); g.setLineDash([5, 5]); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); g.setLineDash([]); pin(pk.lat, pk.lon, col, pk.km + ' km'); } });
        g.fillStyle = '#ffd23f'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 5 : 12; g.lineTo(tx + Math.cos(a) * r, ty + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.stroke();
      } else if (this.mine) pin(this.mine[0], this.mine[1], '#29e3ff');
    },
    ev(m) {
      const c = this.ctx;
      if (m.k === 'q') {
        this.i = m.i; this.locked = false; this.mine = null; this.draw();
        if (this.tm) this.tm.remove(); this.tm = SD.timer(c.stage, m.dur);
        q(c, '#ge-n').textContent = `City ${m.i + 1}/${this.n}`; q(c, '#ge-c').innerHTML = `📍 ${esc(m.city)} <span class="muted" style="font-size:.5em">${esc(m.country)}</span>`;
        q(c, '#ge-st').textContent = 'Click the map to drop your pin';
      } else if (m.k === 'oppAnswered') { if (!this.locked) q(c, '#ge-st').textContent = 'Opponent has dropped their pin!'; }
      else if (m.k === 'reveal') {
        if (this.tm) this.tm.stop(); this.locked = true; this.draw(m);
        const mine = m.picks[c.me.id], theirs = m.picks[c.opp.id];
        q(c, '#ge-st').innerHTML = `${mine.km != null ? `<span class="pts-pop">+${mine.pts}</span> ${mine.km} km away` : 'No pin!'} &nbsp; <span class="m2-opp">${c.opp.avatar} ${theirs.km != null ? theirs.km + ' km' : 'no pin'}</span>`;
        mine.pts > (theirs.pts || 0) ? sfx.good() : sfx.bad();
        q(c, '#ge-me').textContent = m.totals[c.me.id]; q(c, '#ge-op').textContent = m.totals[c.opp.id];
      }
    },
    end() { if (this.tm) this.tm.stop(); },
    result(ctx, d) { return SD.vs(ctx, [['Points', d.totals[ctx.me.id] ?? 0, d.totals[ctx.opp.id] ?? 0]]); },
  };

  // ============================================================ FRUIT SLASH
  const FRUITS = ['🍉', '🍊', '🍎', '🍋', '🍇', '🍍', '🥝', '🍑'];
  MODES.fruit = Object.assign(Object.create(live), {
    start(ctx, p) {
      this.ctx = ctx; this.score = 0; this.over = false; this.started = false; this.dur = p.dur;
      const W = 640, H = 440; this.W = W; this.H = H;
      ctx.stage.innerHTML = `<div class="m2-col"><div class="m2-bar" style="width:min(100%,640px)"><span class="m2-me">Score <b id="fr-s" class="m2-big">0</b></span><span class="m2-opp" id="fr-op">${ctx.opp.avatar} 0</span></div>
        <div style="position:relative;width:min(100%,640px)"><canvas class="m3-cv" id="fr-cv" style="width:100%;cursor:crosshair"></canvas></div><div class="muted" style="font-size:14px">Hold and swipe across the fruit · avoid 💣</div></div>`;
      const cv = (this.cv = q(ctx, '#fr-cv')); this.g = setupCanvas(cv, W, H);
      const R = SD.rng(p.seed); this.items = []; let t = 0.4;
      while (t < p.dur / 1000 - 1.2) {
        const n = 1 + Math.floor(R() * (t > 15 ? 4 : 3));
        for (let k = 0; k < n; k++) {
          const x0 = 90 + R() * (W - 180), vx = (W / 2 - x0) * (0.25 + R() * 0.35), vy = -(560 + R() * 140);
          this.items.push({ t0: t + k * 0.12, x0, vx, vy, bomb: R() < (t > 10 ? 0.16 : 0.1), e: FRUITS[Math.floor(R() * FRUITS.length)], hit: false });
        }
        t += 0.75 + R() * 0.5 - Math.min(0.3, t / 100);
      }
      this.trail = []; this.fx = []; this.flash = 0;
      let down = false;
      cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); this.trail = [[...pos(cv, e, W, H), performance.now()]]; });
      cv.addEventListener('pointermove', (e) => {
        if (!down && e.pointerType !== 'mouse') return;
        if (!down) return;
        (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach((ce) => { const pt = [...pos(cv, ce, W, H), performance.now()]; const prev = this.trail[this.trail.length - 1]; this.trail.push(pt); if (prev) this.slice(prev, pt); });
      });
      const up = () => { down = false; this.combo = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      countdown(ctx).then(() => { this.started = true; this.t0 = performance.now(); this.tm = SD.timer(ctx.stage, p.dur); });
      const loop = (now) => { if (this.done) return; if (this.started && !this.over && now - this.t0 > this.dur) this.finish(); this.draw(now); this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
    },
    at(it, t) { const dt = t - it.t0; return [it.x0 + it.vx * dt, this.H + 40 + it.vy * dt + 0.5 * 700 * dt * dt]; },
    slice(a, b) {
      if (!this.started || this.over) return;
      const t = (performance.now() - this.t0) / 1000;
      for (const it of this.items) {
        if (it.hit || t < it.t0 || t > it.t0 + 2.6) continue;
        const [x, y] = this.at(it, t);
        const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
        const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
        if (Math.hypot(a[0] + k * dx - x, a[1] + k * dy - y) < 34) {
          it.hit = true;
          if (it.bomb) { this.score = Math.max(0, this.score - 10); this.flash = 1; SD.tone(90, 0.4, 'sawtooth', 0.2, 0, 40); this.fx.push({ x, y, txt: '-10', col: '#ff4d6d', life: 1 }); }
          else { this.combo = (this.combo || 0) + 1; const pts = 1 + (this.combo >= 3 ? 1 : 0); this.score += pts; SD.tone(600 + this.combo * 60, 0.05, 'triangle', 0.1); this.fx.push({ x, y, e: it.e, life: 1, txt: this.combo >= 3 ? `combo +${pts}` : '' , col: '#ffd23f' }); }
          q(this.ctx, '#fr-s').textContent = this.score;
          this._live({ s: this.score }, 200);
        }
      }
    },
    finish() { if (this.over) return; this.over = true; this._final({ s: this.score }); this.ctx.toast(`Final score: ${this.score}`); },
    draw(now) {
      const g = this.g, W = this.W, H = this.H;
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a1608'); bg.addColorStop(1, '#120a04'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,200,140,.06)'; g.lineWidth = 2; for (let y = 30; y < H; y += 46) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 10, W * 0.6, y - 10, W, y + 4); g.stroke(); }
      if (this.started) {
        const t = (now - this.t0) / 1000;
        g.font = '52px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (const it of this.items) { if (it.hit || t < it.t0 || t > it.t0 + 2.6) continue; const [x, y] = this.at(it, t); if (y > H + 60) continue; g.save(); g.translate(x, y); g.rotate((t - it.t0) * (it.vx > 0 ? 2 : -2)); g.fillText(it.bomb ? '💣' : it.e, 0, 0); g.restore(); }
      }
      this.fx = this.fx.filter((f) => (f.life -= 0.02) > 0);
      for (const f of this.fx) {
        g.globalAlpha = f.life;
        if (f.e) { g.font = '40px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif'; const s = (1 - f.life) * 40; g.fillText(f.e, f.x - s, f.y + s * 0.6); g.fillText(f.e, f.x + s, f.y + s * 0.8); g.fillStyle = 'rgba(255,120,80,.35)'; g.beginPath(); g.arc(f.x, f.y, 30 + s, 0, 7); g.fill(); }
        if (f.txt) { g.font = '800 22px "Bricolage Grotesque",sans-serif'; g.fillStyle = f.col; g.fillText(f.txt, f.x, f.y - 40 - (1 - f.life) * 30); }
        g.globalAlpha = 1;
      }
      const tn = performance.now(); this.trail = this.trail.filter((p) => tn - p[2] < 140);
      if (this.trail.length > 1) { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.shadowColor = '#9fe7ff'; g.shadowBlur = 16; for (let i = 1; i < this.trail.length; i++) { g.lineWidth = 2 + (i / this.trail.length) * 6; g.beginPath(); g.moveTo(this.trail[i - 1][0], this.trail[i - 1][1]); g.lineTo(this.trail[i][0], this.trail[i][1]); g.stroke(); } g.shadowBlur = 0; }
      if (this.flash > 0) { g.fillStyle = `rgba(255,40,60,${this.flash * 0.45})`; g.fillRect(0, 0, W, H); this.flash -= 0.04; }
    },
    ev(m) { if (m.k === 'opp') q(this.ctx, '#fr-op').textContent = `${this.ctx.opp.avatar} ${m.live.s}`; if (m.k === 'oppDone') q(this.ctx, '#fr-op').textContent = `${this.ctx.opp.avatar} ${m.final.s} (done)`; },
    end() { this.done = true; cancelAnimationFrame(this.raf); clearTimeout(this.ctx._cd); if (this.tm) this.tm.stop(); if (this.started) this.finish(); },
    result(ctx, d) { const f = (x) => (x ? x.s : '—'); return SD.vs(ctx, [['Score', f(d.final[ctx.me.id]), f(d.final[ctx.opp.id])]]); },
  });
})();
