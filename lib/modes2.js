// Second batch of game modes (server side). Loaded by server.js.
const D2 = require('./data2');

const names = ['pong', 'tug', 'hilo', 'spell', 'flap', 'stack', 'odd', 'aim', 'wiki'];

function create(h) {
  const { send, ev, toOpp, roundStart, endRound, later, compare, both, num, rnd, pickN, shuffle } = h;
  const ids = (room) => room.players.map((p) => p.id);
  const idx = (room, p) => room.players.indexOf(p);
  const tick = (room, ms, fn) => { const t = setInterval(() => { if (!room.dead) fn(); }, ms); room.timers.push(t); return t; };

  // Shared shape for "everyone plays the same seeded level locally" modes.
  // Clients send {live:{...}} (relayed to the opponent) and {final:{score,...}} once.
  function localMode(opts) {
    return {
      start(room, cur) {
        cur.s.final = {};
        roundStart(room, cur, { seed: rnd(1e9), dur: opts.dur }, opts.dur);
        later(room, opts.dur + 4500, () => this.finish(room, cur));
      },
      input(room, cur, p, d) {
        if (d.live && typeof d.live === 'object') {
          const live = {}; for (const k of opts.liveKeys) live[k] = num(d.live[k], -1e6, 1e6);
          cur.s.live = cur.s.live || {}; cur.s.live[p.id] = live;
          toOpp(room, p, { k: 'opp', live });
          if (opts.onLive) opts.onLive.call(this, room, cur, p, live);
          return;
        }
        if (d.final && typeof d.final === 'object' && cur.s.final[p.id] === undefined) {
          const f = {}; for (const k of opts.finalKeys) f[k] = num(d.final[k], -1e6, 1e6);
          cur.s.final[p.id] = f;
          toOpp(room, p, { k: 'oppDone', final: f });
          if (opts.onFinal) opts.onFinal.call(this, room, cur, p, f);
          if (both(room, cur.s.final)) later(room, 700, () => this.finish(room, cur));
        }
      },
      finish(room, cur) {
        const sc = {};
        for (const id of ids(room)) { const f = cur.s.final[id]; sc[id] = f ? opts.rank(f) : (opts.lowerWins ? Infinity : -Infinity); }
        endRound(room, cur, compare(room, sc, opts.lowerWins), { final: cur.s.final });
      },
    };
  }

  // Server-paced quiz rounds (same shape as Name the Logo).
  function quizMode(opts) {
    return {
      start(room, cur) {
        const s = cur.s;
        s.qs = opts.make(); s.i = -1; s.totals = {}; ids(room).forEach((id) => (s.totals[id] = 0));
        roundStart(room, cur, { n: s.qs.length });
        later(room, 500, () => this.next(room, cur));
      },
      next(room, cur) {
        const s = cur.s;
        if (cur.done) return;
        s.i++;
        if (s.i >= s.qs.length) return endRound(room, cur, compare(room, s.totals), { totals: s.totals });
        s.ans = {}; s.revealed = false; s.t0 = Date.now();
        const i = s.i;
        ev(room, { k: 'q', i, dur: opts.dur, ...opts.publicQ(s.qs[i]) });
        later(room, opts.dur + 400, () => this.reveal(room, cur, i));
      },
      input(room, cur, p, d) {
        const s = cur.s;
        if (d.i !== s.i || s.ans[p.id] || s.revealed) return;
        const q = s.qs[s.i];
        const ok = opts.check(q, d);
        if (ok === null) return send(p, { t: 'ev', k: 'reject' }); // malformed, let them retry
        const dt = Date.now() - s.t0;
        s.ans[p.id] = { ok, pts: ok ? 100 + Math.max(0, Math.round(opts.bonus * (1 - dt / opts.dur))) : 0, a: opts.echo ? opts.echo(d) : undefined };
        send(p, { t: 'ev', k: 'locked' });
        toOpp(room, p, { k: 'oppAnswered' });
        if (both(room, s.ans)) later(room, 300, () => this.reveal(room, cur, s.i));
      },
      reveal(room, cur, i) {
        const s = cur.s;
        if (cur.done || s.i !== i || s.revealed) return;
        s.revealed = true;
        ids(room).forEach((id) => { if (!s.ans[id]) s.ans[id] = { ok: false, pts: 0 }; s.totals[id] += s.ans[id].pts; });
        ev(room, { k: 'reveal', i, picks: s.ans, totals: s.totals, ...opts.answer(s.qs[i]) });
        later(room, opts.revealMs || 2400, () => this.next(room, cur));
      },
    };
  }

  const IMPL = {
    // ---------------------------------------------------------- PONG (server-authoritative)
    pong: {
      start(room, cur) {
        const W = 800, H = 500, PH = 96, PW = 14, R = 9, X0 = 28, X1 = W - 28 - PW;
        const s = (cur.s = { W, H, PH, py: [H / 2, H / 2], sc: [0, 0], pause: 1200, sp: 430, ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 } });
        const serve = (dir) => { s.sp = 430; const a = (Math.random() - 0.5) * 0.9; s.ball = { x: W / 2, y: H / 2, vx: Math.cos(a) * s.sp * dir, vy: Math.sin(a) * s.sp }; };
        s.serveDir = Math.random() < 0.5 ? -1 : 1;
        roundStart(room, cur, { left: room.players[0].id, W, H, PH, PW, R, target: 3 }, 60000);
        s.endAt = Date.now() + 60000;
        let last = Date.now(), n = 0;
        s.iv = tick(room, 1000 / 60, () => {
          if (cur.done) return clearInterval(s.iv);
          const now = Date.now(); let dt = Math.min(0.05, (now - last) / 1000); last = now;
          if (s.pause > 0) { s.pause -= dt * 1000; if (s.pause <= 0) serve(s.serveDir); }
          else {
            const b = s.ball;
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
            if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy); }
            const hit = (side) => {
              const py = s.py[side], px = side === 0 ? X0 : X1;
              const within = b.y > py - PH / 2 - R && b.y < py + PH / 2 + R;
              if (side === 0 && b.vx < 0 && b.x - R <= px + PW && b.x - R >= px - 12 && within) return true;
              if (side === 1 && b.vx > 0 && b.x + R >= px && b.x + R <= px + PW + 12 && within) return true;
              return false;
            };
            for (const side of [0, 1]) {
              if (hit(side)) {
                const off = Math.max(-1, Math.min(1, (b.y - s.py[side]) / (PH / 2)));
                s.sp = Math.min(1150, s.sp * 1.07);
                const a = off * 0.95, dir = side === 0 ? 1 : -1;
                b.vx = Math.cos(a) * s.sp * dir; b.vy = Math.sin(a) * s.sp;
                b.x = side === 0 ? X0 + PW + R : X1 - R;
                ev(room, { k: 'hit' });
              }
            }
            if (b.x < -30 || b.x > W + 30) {
              const scorer = b.x < 0 ? 1 : 0;
              s.sc[scorer]++; s.serveDir = scorer === 0 ? 1 : -1; s.pause = 1000;
              s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
              ev(room, { k: 'point', sc: s.sc });
              if (s.sc[scorer] >= 3) return this.finish(room, cur);
            }
          }
          if (now > s.endAt) return this.finish(room, cur);
          if (++n % 2 === 0) { const b = s.ball; ev(room, { k: 's', b: [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy)], p: s.py.map(Math.round), sc: s.sc }); }
        });
      },
      input(room, cur, p, d) {
        const i = idx(room, p); if (i < 0) return;
        const s = cur.s;
        s.py[i] = num(d.y, s.PH / 2, s.H - s.PH / 2);
      },
      finish(room, cur) {
        const s = cur.s; clearInterval(s.iv);
        const [a, b] = ids(room);
        endRound(room, cur, compare(room, { [a]: s.sc[0], [b]: s.sc[1] }), { sc: s.sc, left: a });
      },
    },

    // ---------------------------------------------------------- TUG OF WAR (mash to pull)
    tug: {
      start(room, cur) {
        const s = (cur.s = { rope: 0, taps: {}, win: {} });
        ids(room).forEach((id) => { s.taps[id] = 0; s.win[id] = { t: Date.now(), n: 0 }; });
        roundStart(room, cur, { left: room.players[0].id }, 20000);
        s.go = Date.now() + 3000; // 3-2-1 on the client
        s.iv = tick(room, 100, () => {
          if (cur.done) return clearInterval(s.iv);
          ev(room, { k: 'rope', r: Math.round(s.rope * 10) / 10 });
          if (Date.now() > s.go + 20000) this.finish(room, cur);
        });
      },
      input(room, cur, p, d) {
        const s = cur.s; if (Date.now() < s.go) return;
        const w = s.win[p.id], now = Date.now();
        if (now - w.t > 1000) { w.t = now; w.n = 0; }
        let n = Math.max(0, Math.min(6, Math.floor(num(d.n, 0, 6))));
        n = Math.min(n, 20 - w.n); if (n <= 0) return; // hard cap: 20 taps/sec
        w.n += n; s.taps[p.id] += n;
        s.rope += (idx(room, p) === 0 ? -1 : 1) * n * 1.25;
        if (Math.abs(s.rope) >= 100) this.finish(room, cur);
      },
      finish(room, cur) {
        const s = cur.s; clearInterval(s.iv);
        const [a, b] = ids(room);
        const w = Math.abs(s.rope) < 2 ? null : s.rope < 0 ? a : b;
        endRound(room, cur, w, { rope: s.rope, taps: s.taps, left: a });
      },
    },

    // ---------------------------------------------------------- HIGHER OR LOWER
    hilo: quizMode({
      dur: 8000, bonus: 60,
      make() {
        const out = [];
        for (let i = 0; i < 8; i++) {
          const c = D2.HL[rnd(D2.HL.length)];
          let a, b, guard = 0;
          do { [a, b] = pickN(c.items, 2); } while (Math.max(a[1], b[1]) / Math.min(a[1], b[1]) < 1.2 && ++guard < 50);
          out.push({ ci: D2.HL.indexOf(c), a, b });
        }
        return out;
      },
      publicQ(q) { const c = D2.HL[q.ci]; return { cat: c.cat, a: q.a[0], av: c.fmt(q.a[1]), b: q.b[0] }; },
      check(q, d) { if (d.pick !== 'higher' && d.pick !== 'lower') return null; return (q.b[1] > q.a[1]) === (d.pick === 'higher'); },
      echo: (d) => d.pick,
      answer(q) { const c = D2.HL[q.ci]; return { bv: c.fmt(q.b[1]), higher: q.b[1] > q.a[1] }; },
    }),

    // ---------------------------------------------------------- SPELLING BEE
    spell: quizMode({
      dur: 16000, bonus: 60, revealMs: 2800,
      make() { return pickN(D2.SPELL, 6); },
      publicQ(q) { return { w: Buffer.from(q[0]).toString('base64'), def: q[1], len: q[0].length }; },
      check(q, d) { const t = String(d.text || '').trim().toLowerCase(); if (!t) return null; return t === q[0]; },
      echo: (d) => String(d.text || '').slice(0, 30),
      answer(q) { return { word: q[0] }; },
    }),

    // ---------------------------------------------------------- FLAP OFF (same pipes, ghost opponent)
    flap: localMode({
      dur: 45000, liveKeys: ['y', 'd', 'alive'], finalKeys: ['d'],
      rank: (f) => f.d,
      onLive(room, cur, p, live) {
        // If the other player already crashed and this one has flown further, end it right away.
        const o = room.players.find((x) => x !== p);
        const of = cur.s.final[o.id];
        if (of && cur.s.final[p.id] === undefined && live.d > of.d + 0.01) {
          cur.s.final[p.id] = { d: live.d };
          later(room, 400, () => this.finish(room, cur));
        }
      },
    }),

    // ---------------------------------------------------------- STACK UP
    stack: localMode({ dur: 40000, liveKeys: ['h'], finalKeys: ['h', 'w'], rank: (f) => f.h * 10000 + f.w }),

    // ---------------------------------------------------------- ODD COLOR OUT
    odd: localMode({ dur: 30000, liveKeys: ['lv'], finalKeys: ['lv'], rank: (f) => f.lv }),

    // ---------------------------------------------------------- AIM DUEL (lower time wins)
    aim: localMode({ dur: 30000, liveKeys: ['hits'], finalKeys: ['t', 'hits', 'miss'], lowerWins: true, rank: (f) => f.t }),

    // ---------------------------------------------------------- WIKI RACE
    wiki: {
      start(room, cur) {
        const [from, to] = D2.WIKI[rnd(D2.WIKI.length)];
        cur.s = { from, to, done: {} };
        roundStart(room, cur, { from, to }, 150000);
        later(room, 151500, () => this.finish(room, cur, null));
      },
      input(room, cur, p, d) {
        const s = cur.s;
        const norm = (t) => String(t || '').replace(/_/g, ' ').trim().toLowerCase();
        if (d.at) return toOpp(room, p, { k: 'opp', at: String(d.at).slice(0, 120), clicks: num(d.clicks, 0, 999) });
        if (d.reached && norm(d.title) === norm(s.to)) {
          const path = Array.isArray(d.path) ? d.path.slice(0, 60).map((x) => String(x).slice(0, 120)) : [];
          s.done[p.id] = { clicks: num(d.clicks, 0, 999), path };
          this.finish(room, cur, p.id);
        }
      },
      finish(room, cur, winner) {
        const s = cur.s;
        endRound(room, cur, winner, { from: s.from, to: s.to, done: s.done });
      },
    },
  };
  return IMPL;
}

module.exports = { names, create };
