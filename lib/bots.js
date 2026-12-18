// Bot opponents for 1v1 (offered when the random queue is empty, and used for Practice).
// A bot is a normal player object whose "socket" hands every server message to its brain.
// It answers through the same input path as a real player, so the game rules stay the same.
const D = require('./data');
const D3 = require('./data3');
const RARE = require('./rare2');

const NAMES = ['Gizmo', 'Bleep', 'Sprocket', 'Clank', 'Widget', 'Pixel', 'Bolt', 'Rusty', 'Chip', 'Nova', 'Zappy', 'Cog'];
const rnd = (n) => Math.floor(Math.random() * n);
const rr = (a, b) => a + Math.random() * (b - a);
const pickOne = (a) => a[rnd(a.length)];
const first = (ans) => String(ans).split('|')[0];
const FREQ = 'etaoinsrhldcumfpgwybvkxjqz';

module.exports = function makeBots({ deliver, MODES }) {
  let nextBotId = 1e6;

  function make(skill) {
    const bot = {
      id: nextBotId++, bot: true, name: 'Bot ' + pickOne(NAMES), avatar: '🤖', room: null, lvl: 0,
      skill: skill ?? rr(0.35, 0.75), timers: [], alive: true,
    };
    const say = (obj) => { if (bot.alive) deliver(bot, obj); };
    const input = (d) => say({ t: 'input', d });
    const after = (ms, fn) => { const t = setTimeout(() => { if (bot.alive) fn(); }, ms); bot.timers.push(t); return t; };
    const every = (ms, fn) => { const t = setInterval(() => { if (bot.alive) fn(); }, ms); bot.timers.push(t); return t; };
    const stop = () => { bot.timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); bot.timers = []; bot.brain = null; };
    bot.kill = () => { stop(); bot.alive = false; };
    bot.ws = {
      open: true,
      send(json) {
        let m; try { m = JSON.parse(json); } catch (e) { return; }
        try { onMsg(m); } catch (e) { console.error('bot error', e); }
      },
    };

    function onMsg(m) {
      const room = bot.room;
      if (!room) return;
      switch (m.t) {
        case 'banPhase': after(rr(1500, 4000), () => say({ t: 'ban', mode: pickOne(MODES) })); break;
        case 'spin': stop(); break;
        case 'roundStart': {
          stop();
          const cur = room.cur, B = BRAINS[m.mode];
          if (!B || !cur) return;
          const api = { bot, room, cur, input, after, every, skill: bot.skill, payload: m.payload, alive: () => bot.alive && room.cur === cur && !cur.done };
          bot.brain = { B, api };
          if (B.start) B.start(api, m.payload);
          break;
        }
        case 'ev': if (bot.brain && bot.brain.B.ev && bot.brain.api.alive()) bot.brain.B.ev(bot.brain.api, m); break;
        case 'roundEnd':
          stop();
          if (m.winner === bot.id && Math.random() < 0.3) after(900, () => say({ t: 'emote', e: pickOne(['😎', '🔥', '😂']) }));
          break;
        case 'matchEnd': stop(); after(1500, () => say({ t: 'emote', e: 'GG' })); break;
        case 'rematchStatus': if (!m.ready.includes(bot.id)) after(rr(600, 1500), () => say({ t: 'rematch' })); break;
        case 'emote': if (m.from !== bot.id && m.e === 'GG' && Math.random() < 0.6) after(rr(700, 1600), () => say({ t: 'emote', e: 'GG' })); break;
      }
    }
    return bot;
  }

  // ---------------------------------------------------------------- brains (one per mini-game)
  const quiz = (pickAnswer, lo, hi) => ({
    ev(a, m) {
      if (m.k !== 'q') return;
      const i = m.i;
      a.after(rr(lo, hi) * (1.25 - a.skill * 0.5), () => { if (a.alive() && a.cur.s.i === i) a.input({ i, ...pickAnswer(a, a.cur.s.qs[i], m) }); });
    },
  });
  // "Everyone plays the same level" games: fake a run that ends at `endAt` seconds with `final`.
  const localRun = (plan) => ({
    start(a) {
      const p = plan(a);
      const t0 = Date.now();
      a.every(500, () => {
        const t = (Date.now() - t0) / 1000;
        if (t >= p.endAt) return;
        const live = p.live(t / p.endAt, t);
        if (live) a.input({ live });
      });
      a.after(p.endAt * 1000, () => { if (p.last) a.input({ live: p.last }); a.input({ final: p.final }); });
    },
  });

  const BRAINS = {
    rare: {
      ev(a, m) {
        if (m.k !== 'prompt' || Math.random() > 0.92) return;
        const i = m.i;
        a.after(rr(4000, 14000), () => {
          if (!a.alive() || a.cur.s.i !== i) return;
          const P = RARE.ALL[a.cur.s.prompts[i]];
          const L = (t) => (Array.isArray(P[t]) ? P[t] : String(P[t] || '').split(',')).map((x) => x.trim()).filter(Boolean);
          const roll = Math.random() * (0.6 + a.skill * 0.5);
          const tier = roll > 0.85 && L('r').length ? 'r' : roll > 0.55 && L('u').length ? 'u' : 'c';
          const list = L(tier).length ? L(tier) : L('c');
          if (list.length) a.input({ i, answer: first(pickOne(list)) });
        });
      },
    },
    wordle: {
      start(a) {
        a.cands = D.WORDS.slice(); a.tries = 0;
        a.guess = () => {
          if (!a.alive() || a.tries >= 6 || !a.cands.length) return;
          const sloppy = Math.random() > 0.55 + a.skill * 0.4;
          a.last = sloppy ? pickOne(D.WORDS) : pickOne(a.cands);
          a.tries++;
          a.input({ guess: a.last });
        };
        a.after(rr(6000, 11000), a.guess);
      },
      ev(a, m) {
        if (m.k !== 'fb') return;
        const key = m.marks.join('');
        a.cands = a.cands.filter((w) => D.wordleMarks(m.guess, w).join('') === key);
        a.after(rr(7000, 15000) * (1.3 - a.skill * 0.5), a.guess);
      },
    },
    circle: { start(a) { [0, 1, 2].forEach((k) => a.after(3500 + k * rr(4000, 6000), () => a.input({ score: Math.min(97, 60 + a.skill * 28 + rr(-6, 8)) }))); } },
    beat: {
      start(a) {
        const final = Math.round((9000 + a.skill * 15000) * rr(0.85, 1.12));
        const t0 = Date.now(), END = 34;
        a.every(1000, () => { const p = Math.min(1, (Date.now() - t0) / 1000 / END); a.input({ live: Math.round(final * p * p), combo: rnd(30) }); });
        a.after(END * 1000, () => a.input({ final: { score: final, acc: Math.round(55 + a.skill * 40), combo: Math.round(10 + a.skill * 50) } }));
      },
    },
    logo: quiz((a, q) => ({ choice: Math.random() < 0.45 + a.skill * 0.45 ? q.answer : pickOne([0, 1, 2, 3].filter((x) => x !== q.answer)) }), 1500, 6500),
    draw: { start(a) { a.after(rr(14000, 27000), () => a.input({ score: Math.min(95, 32 + a.skill * 45 + rr(-5, 10)), img: null })); } },
    react: {
      start(a) {
        const times = [0, 1, 2].map(() => (Math.random() < 0.07 ? -1 : Math.round(205 + (1 - a.skill) * 140 + rr(0, 70))));
        [1, 2, 3].forEach((n) => a.after(4000 * n + rr(0, 1500), () => a.input(n < 3 ? { progress: times.slice(0, n) } : { final: times })));
      },
    },
    pong: {
      start(a) {
        let y = 250, aim = 250;
        const side = a.room.players.indexOf(a.bot);
        const speed = 7 + a.skill * 8; // px per 30ms step
        a.every(160, () => {
          const s = a.cur.s; if (!s.ball) return;
          const b = s.ball, coming = side === 0 ? b.vx < 0 : b.vx > 0;
          aim = coming ? b.y + rr(-1, 1) * (1 - a.skill) * 90 : s.H / 2 + rr(-30, 30);
        });
        a.every(30, () => {
          const s = a.cur.s; if (!s.H) return;
          y += Math.max(-speed, Math.min(speed, aim - y));
          a.input({ y: Math.round(y) });
        });
      },
    },
    tug: {
      start(a) {
        const rate = 5.5 + a.skill * 5; let acc = 0;
        a.after(3000, () => a.every(100, () => { acc += rate * 0.1 * rr(0.6, 1.4); const n = Math.floor(acc); if (n > 0) { acc -= n; a.input({ n }); } }));
      },
    },
    hilo: quiz((a, q) => { const right = q.b[1] > q.a[1] ? 'higher' : 'lower'; return { pick: Math.random() < 0.55 + a.skill * 0.35 ? right : right === 'higher' ? 'lower' : 'higher' }; }, 1500, 5000),
    spell: quiz((a, q) => {
      const w = q[0];
      if (Math.random() < 0.5 + a.skill * 0.4) return { text: w };
      const k = rnd(w.length - 1);
      return { text: w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2) };
    }, 4500, 11000),
    flap: localRun((a) => {
      const full = Math.random() < 0.12 * a.skill;
      const endAt = full ? 45 : rr(5, 18 + a.skill * 26);
      const d = Math.round(endAt * 1.7 * 10) / 10;
      return { endAt, live: (p, t) => ({ y: Math.round(250 + Math.sin(t * 3) * 70), d: Math.round(t * 1.7 * 10) / 10, alive: 1 }), last: { y: 300, d, alive: 0 }, final: { d } };
    }),
    stack: localRun((a) => {
      const h = Math.round(5 + a.skill * 14 + rr(0, 5));
      const endAt = Math.min(38, h * rr(1.5, 2.1));
      return { endAt, live: (p) => ({ h: Math.floor(h * p) }), final: { h, w: Math.round(rr(30, 110)) } };
    }),
    odd: localRun((a) => { const lv = Math.round(7 + a.skill * 13 + rr(0, 4)); return { endAt: 30.2, live: (p) => ({ lv: Math.max(1, Math.floor(lv * p)) }), final: { lv } }; }),
    aim: localRun((a) => {
      const t = Math.round((12.5 + (1 - a.skill) * 9 + rr(0, 3)) * 100) / 100;
      return { endAt: t, live: (p) => ({ hits: Math.floor(20 * p) }), final: { t, hits: 20, miss: rnd(3) } };
    }),
    simon: localRun((a) => {
      const lv = Math.round(4 + a.skill * 7 + rr(0, 3));
      let T = 0; for (let k = 1; k <= lv + 1; k++) T += k * 0.55 + 1.6;
      const endAt = Math.min(58, T);
      return { endAt, live: (p) => ({ lv: Math.floor(lv * p) }), final: { lv, t: Math.round(endAt * 1000) } };
    }),
    fruit: localRun((a) => { const s = Math.round(14 + a.skill * 30 + rr(0, 8)); return { endAt: 30.2, live: (p) => ({ s: Math.floor(s * p) }), final: { s } }; }),
    wiki: {
      start(a, p) {
        const reach = Math.random() < 0.35 + a.skill * 0.45;
        const at = rr(45000, 140000) * (1.3 - a.skill * 0.5);
        let clicks = 0;
        a.every(rr(9000, 16000), () => { clicks++; a.input({ at: 'Bot is clicking around…', clicks }); });
        if (reach && at < 145000) a.after(at, () => { const c = Math.max(3, clicks + 1); a.input({ reached: true, title: p.to, clicks: c, path: [p.from, '… (bot route)', p.to] }); });
      },
    },
    blocks: {
      start(a) {
        let height = 0, lines = 0;
        const holes = [];
        const board = () => {
          let s = '';
          for (let r = 0; r < 20; r++) {
            const fromBottom = 19 - r;
            if (fromBottom >= height) { s += '0000000000'; continue; }
            if (!holes[fromBottom]) holes[fromBottom] = rnd(10);
            for (let c = 0; c < 10; c++) s += c === holes[fromBottom] ? '0' : String(1 + ((c + fromBottom) % 7));
          }
          return s;
        };
        a.extra = (n) => { height += n; };
        a.after(3000, () => a.every(1400, () => {
          if (!a.alive()) return;
          if (Math.random() < 0.55) height++;
          if (height > 3 && Math.random() < 0.25 + a.skill * 0.35) {
            const c = Math.min(height, 1 + (Math.random() < a.skill * 0.4 ? rnd(3) : 0));
            height -= c; lines += c; holes.splice(0, c);
            if (c >= 2) a.input({ attack: c - 1 });
          }
          if (height >= 20) return a.input({ out: true, lines });
          a.input({ live: { board: board(), lines } });
        }));
      },
      ev(a, m) { if (m.k === 'garbage' && a.extra) a.extra(m.n); },
    },
    pen: { ev(a, m) { if (m.k === 'turn') { const i = m.i; a.after(rr(900, 3200), () => a.input({ i, pick: rnd(3) })); } } },
    hang: {
      start(a) { a.after(rr(2500, 6000), () => a.input({ word: pickOne(D3.HANG_WORDS) })); },
    },
    c4: {
      ev(a, m) {
        if (m.k !== 'state' || m.turn !== a.bot.id) return;
        const b = m.b.slice(), me = a.room.players.indexOf(a.bot) + 1, them = 3 - me;
        a.after(rr(700, 2300), () => { if (a.alive()) a.input({ col: c4move(b, me, them, a.skill) }); });
      },
    },
    geo: quiz((a, q) => {
      const [, , lat, lon] = q;
      const err = (1 - a.skill) * 2600 * rr(0.3, 1.3) + rr(50, 500), ang = Math.random() * Math.PI * 2;
      const dLat = (err / 111) * Math.cos(ang), dLon = (err / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)))) * Math.sin(ang);
      return { lat: Math.max(-85, Math.min(85, lat + dLat)), lon: ((lon + dLon + 540) % 360) - 180 };
    }, 3000, 9000),
  };
  // Hangman letter picking: match the mask against a word list, else go by letter frequency.
  BRAINS.hang.ev = function (a, m) {
    const pickLetter = () => {
      const used = new Set(a.guessed);
      const re = new RegExp('^' + a.mask.replace(/_/g, `[^${[...used].join('') || '#'}]`) + '$');
      const fits = Math.random() < 0.35 + a.skill * 0.5 ? D3.HANG_WORDS.filter((w) => w.length === a.mask.length && re.test(w)) : [];
      if (fits.length) {
        const count = {};
        fits.forEach((w) => new Set(w).forEach((c) => { if (!used.has(c)) count[c] = (count[c] || 0) + 1; }));
        const best = Object.entries(count).sort((x, y) => y[1] - x[1])[0];
        if (best) return best[0];
      }
      return [...FREQ].find((c) => !used.has(c));
    };
    const go = () => a.after(rr(1300, 2600), () => { if (a.alive()) { const L = pickLetter(); if (L) a.input({ letter: L }); } });
    if (m.k === 'start') { a.mask = m.mask; a.guessed = []; go(); }
    if (m.k === 'me') { a.mask = m.mask; a.guessed = m.guessed; if (!m.solved && !m.out) go(); }
  };

  function c4move(b, me, them, skill) {
    const open = [0, 1, 2, 3, 4, 5, 6].filter((c) => b[c] === 0);
    const drop = (c, v) => { let r = 5; while (r >= 0 && b[r * 7 + c]) r--; if (r < 0) return -1; b[r * 7 + c] = v; return r; };
    const undo = (c, r) => { b[r * 7 + c] = 0; };
    const wins = (r, c, v) => [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => {
      let n = 1;
      for (const s of [1, -1]) { let rr2 = r + dr * s, cc = c + dc * s; while (rr2 >= 0 && rr2 < 6 && cc >= 0 && cc < 7 && b[rr2 * 7 + cc] === v) { n++; rr2 += dr * s; cc += dc * s; } }
      return n >= 4;
    });
    const finds = (v) => open.find((c) => { const r = drop(c, v); const w = wins(r, c, v); undo(c, r); return w; });
    const win = finds(me); if (win !== undefined && Math.random() < 0.6 + skill * 0.4) return win;
    const block = finds(them); if (block !== undefined && Math.random() < 0.45 + skill * 0.5) return block;
    // avoid handing the opponent a win right above our move
    const safe = open.filter((c) => { const r = drop(c, me); let ok = true; if (r > 0) { const r2 = drop(c, them); if (r2 >= 0) { ok = !wins(r2, c, them); undo(c, r2); } } undo(c, r); return ok; });
    const pool = safe.length ? safe : open;
    const w = pool.map((c) => 4 - Math.abs(3 - c) + Math.random() * 3);
    return pool[w.indexOf(Math.max(...w))];
  }

  return { make };
};
