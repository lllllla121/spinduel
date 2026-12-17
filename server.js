// Spinduel — 1v1 roulette party game server. Zero dependencies: `node server.js`
const http = require('http');
const fs = require('fs');
const path = require('path');
const { attach } = require('./lib/ws');
const D = require('./lib/data');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const WIN_TARGET = Number(process.env.WIN_TARGET) || 3;   // first to 3 round wins
const MAX_ROUNDS = Number(process.env.MAX_ROUNDS) || 9;
const SPIN_MS = 8000;          // wheel spin + mode intro before a round starts
const RESULT_MS = 6500;        // time the round result is shown

const MODES = ['rare', 'wordle', 'circle', 'beat', 'logo', 'draw', 'react'];

// ---------------------------------------------------------------- static files
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  let file = path.normalize(path.join(PUBLIC, url === '/' ? 'index.html' : url));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) file = path.join(PUBLIC, 'index.html'); // SPA fallback (for /room/CODE links)
    const ext = path.extname(file);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
    });
    fs.createReadStream(file).pipe(res);
  });
});

// ---------------------------------------------------------------- helpers
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickN = (arr, n) => shuffle(arr.slice()).slice(0, n);
const AVATARS = ['🦊', '🐙', '🐸', '🦄', '🐼', '🐯', '🤖', '👾', '🐲', '🦈', '🐧', '🦉', '🐵', '🍕', '🌵', '👻'];

const players = new Map();
const rooms = new Map();    // code -> room
let queue = [];
let nextId = 1;

function send(p, obj) { if (p && p.ws && p.ws.open) p.ws.send(JSON.stringify(obj)); }
function broadcast(room, obj) { room.players.forEach((p) => send(p, obj)); }
function opp(room, p) { return room.players.find((x) => x !== p); }
function ev(room, obj) { broadcast(room, { t: 'ev', ...obj }); }
function toOpp(room, p, obj) { send(opp(room, p), { t: 'ev', ...obj }); }
function pub(p) { return { id: p.id, name: p.name, avatar: p.avatar }; }

function later(room, ms, fn) {
  const t = setTimeout(() => { if (!room.dead) fn(); }, ms);
  room.timers.push(t);
  return t;
}
function clearTimers(room) { room.timers.forEach(clearTimeout); room.timers = []; }

function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 4 }, () => A[rnd(A.length)]).join(''); } while (rooms.has(c));
  return c;
}

function newRoom(isPrivate) {
  const room = { code: makeCode(), private: isPrivate, players: [], score: {}, round: 0, bag: [], cur: null, timers: [], over: false, dead: false, rematch: new Set() };
  rooms.set(room.code, room);
  return room;
}

function killRoom(room) {
  room.dead = true;
  clearTimers(room);
  rooms.delete(room.code);
  room.players.forEach((p) => { if (p.room === room) p.room = null; });
}

// ---------------------------------------------------------------- match flow
function startMatch(room) {
  clearTimers(room);
  room.score = {}; room.round = 0; room.bag = []; room.cur = null; room.over = false; room.rematch.clear();
  room.players.forEach((p) => { room.score[p.id] = 0; });
  room.players.forEach((p) => send(p, { t: 'matchStart', you: pub(p), opp: pub(opp(room, p)), target: WIN_TARGET, code: room.private ? room.code : null }));
  later(room, 1800, () => nextRound(room));
}

const FORCE = (process.env.FORCE_MODES || '').split(',').filter((m) => MODES.includes(m)); // testing aid
function pickMode(room) {
  if (FORCE.length) return FORCE[(room.round - 1) % FORCE.length];
  if (!room.bag.length) {
    room.bag = shuffle(MODES.slice());
    if (room.cur && room.bag[0] === room.cur.mode) room.bag.push(room.bag.shift()); // no back-to-back repeats
  }
  return room.bag.shift();
}

function nextRound(room) {
  if (room.over) return;
  room.round++;
  const mode = pickMode(room);
  const cur = { mode, done: false, started: false, s: {} };
  room.cur = cur;
  broadcast(room, { t: 'spin', round: room.round, mode, modes: MODES, spinMs: SPIN_MS });
  later(room, SPIN_MS, () => { cur.started = true; IMPL[mode].start(room, cur); });
}

function roundStart(room, cur, payload, dur) {
  broadcast(room, { t: 'roundStart', mode: cur.mode, payload, dur: dur || 0 });
}

function endRound(room, cur, winner, detail) {
  if (cur.done || room.cur !== cur) return;
  cur.done = true;
  if (winner) room.score[winner]++;
  broadcast(room, { t: 'roundEnd', mode: cur.mode, winner: winner || null, detail: detail || {}, score: room.score, round: room.round });
  const leader = Object.entries(room.score).sort((a, b) => b[1] - a[1]);
  const champ = leader[0][1] >= WIN_TARGET ? leader[0][0] : null;
  if (champ || room.round >= MAX_ROUNDS) {
    const w = champ || (leader[0][1] > leader[1][1] ? leader[0][0] : null);
    later(room, RESULT_MS, () => {
      room.over = true;
      broadcast(room, { t: 'matchEnd', winner: w ? Number(w) : null, score: room.score });
    });
  } else {
    later(room, RESULT_MS, () => nextRound(room));
  }
}

// Compare a numeric stat; higher wins (or lower if lowerWins). Returns winner id or null.
function compare(room, stat, lowerWins) {
  const [a, b] = room.players;
  const va = stat[a.id] ?? (lowerWins ? Infinity : -Infinity);
  const vb = stat[b.id] ?? (lowerWins ? Infinity : -Infinity);
  if (va === vb) return null;
  return (lowerWins ? va < vb : va > vb) ? a.id : b.id;
}
const both = (room, obj) => room.players.every((p) => obj[p.id] !== undefined);
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };

// ---------------------------------------------------------------- game modes
const IMPL = {
  // 1. RARE ANSWERS — Krillion-style: rarer valid answers score more
  rare: {
    start(room, cur) {
      const s = cur.s;
      s.prompts = pickN(D.RARE_PROMPTS.map((_, i) => i), 3);
      s.i = -1; s.totals = {}; room.players.forEach((p) => (s.totals[p.id] = 0));
      roundStart(room, cur, { n: 3 });
      later(room, 400, () => this.next(room, cur));
    },
    next(room, cur) {
      const s = cur.s;
      if (cur.done) return;
      s.i++;
      if (s.i >= s.prompts.length) return endRound(room, cur, compare(room, s.totals), { totals: s.totals });
      s.ans = {}; s.revealed = false;
      const i = s.i;
      ev(room, { k: 'prompt', i, q: D.RARE_PROMPTS[s.prompts[i]].q, dur: 20000 });
      later(room, 20600, () => this.reveal(room, cur, i));
    },
    input(room, cur, p, d) {
      const s = cur.s;
      if (d.i !== s.i || s.ans[p.id] || s.revealed) return;
      const answer = String(d.answer || '').slice(0, 40);
      const j = D.judgeRare(s.prompts[s.i], answer);
      if (!j) return send(p, { t: 'ev', k: 'reject', answer });
      s.ans[p.id] = { answer: j.canon, tier: j.tier, tierName: D.TIER_NAMES[j.tier], pts: D.TIER_POINTS[j.tier] };
      send(p, { t: 'ev', k: 'locked', ...s.ans[p.id] });
      toOpp(room, p, { k: 'oppLocked' });
      if (both(room, s.ans)) later(room, 600, () => this.reveal(room, cur, s.i));
    },
    reveal(room, cur, i) {
      const s = cur.s;
      if (cur.done || s.i !== i || s.revealed) return;
      s.revealed = true;
      room.players.forEach((p) => {
        if (!s.ans[p.id]) s.ans[p.id] = { answer: null, tier: null, pts: 0 };
        s.totals[p.id] += s.ans[p.id].pts;
      });
      ev(room, { k: 'reveal', i, res: s.ans, totals: s.totals });
      later(room, 3800, () => this.next(room, cur));
    },
  },

  // 2. WORD DUEL — same secret word, first to solve wins
  wordle: {
    start(room, cur) {
      const s = cur.s;
      s.word = D.WORDS[rnd(D.WORDS.length)];
      s.g = {}; s.best = {};
      room.players.forEach((p) => { s.g[p.id] = []; s.best[p.id] = 0; });
      roundStart(room, cur, { max: 6 }, 120000);
      later(room, 121000, () => this.finish(room, cur));
    },
    input(room, cur, p, d) {
      const s = cur.s;
      const g = String(d.guess || '').toLowerCase();
      if (!/^[a-z]{5}$/.test(g) || s.g[p.id].length >= 6) return;
      if (!/[aeiouy]/.test(g)) return send(p, { t: 'ev', k: 'reject', reason: 'Needs a vowel' });
      const marks = D.wordleMarks(g, s.word);
      s.g[p.id].push(g);
      const sc = marks.reduce((a, m) => a + (m === 'g' ? 2 : m === 'y' ? 1 : 0), 0);
      s.best[p.id] = Math.max(s.best[p.id], sc);
      send(p, { t: 'ev', k: 'fb', guess: g, marks });
      toOpp(room, p, { k: 'oppfb', marks });
      if (marks.every((m) => m === 'g')) return endRound(room, cur, p.id, { word: s.word, solved: p.id, tries: s.g[p.id].length });
      if (room.players.every((x) => s.g[x.id].length >= 6)) this.finish(room, cur);
    },
    finish(room, cur) {
      const s = cur.s;
      endRound(room, cur, compare(room, s.best), { word: s.word, best: s.best });
    },
  },

  // 3. PERFECT CIRCLE — best of 3 attempts
  circle: {
    start(room, cur) {
      cur.s.best = {}; cur.s.tries = {};
      roundStart(room, cur, { tries: 3 }, 25000);
      later(room, 26500, () => this.finish(room, cur));
    },
    input(room, cur, p, d) {
      const s = cur.s;
      s.tries[p.id] = s.tries[p.id] || 0;
      if (s.tries[p.id] >= 3) return;
      s.tries[p.id]++;
      s.best[p.id] = Math.max(s.best[p.id] || 0, num(d.score, 0, 100));
      toOpp(room, p, { k: 'opp', best: s.best[p.id], tries: s.tries[p.id] });
      if (room.players.every((x) => (s.tries[x.id] || 0) >= 3)) later(room, 900, () => this.finish(room, cur));
    },
    finish(room, cur) { endRound(room, cur, compare(room, cur.s.best), { best: cur.s.best }); },
  },

  // 4. BEAT BATTLE — rhythm arrows, same chart for both
  beat: {
    start(room, cur) {
      cur.s.final = {};
      roundStart(room, cur, { seed: rnd(1e9) }, 42000);
      later(room, 45000, () => this.finish(room, cur));
    },
    input(room, cur, p, d) {
      if (d.live !== undefined) return toOpp(room, p, { k: 'opp', score: num(d.live, 0, 1e6), combo: num(d.combo, 0, 9999) });
      if (d.final && cur.s.final[p.id] === undefined) {
        cur.s.final[p.id] = { score: num(d.final.score, 0, 1e6), acc: num(d.final.acc, 0, 100), combo: num(d.final.combo, 0, 9999) };
        if (both(room, cur.s.final)) this.finish(room, cur);
      }
    },
    finish(room, cur) {
      const sc = {}; for (const id in cur.s.final) sc[id] = cur.s.final[id].score;
      endRound(room, cur, compare(room, sc), { final: cur.s.final });
    },
  },

  // 5. NAME THE LOGO — 6 quick-fire logos, speed bonus
  logo: {
    start(room, cur) {
      const s = cur.s;
      s.qs = pickN(D.LOGOS, 6).map(([slug, name]) => {
        const others = pickN(D.LOGOS.filter((l) => l[1] !== name), 3).map((l) => l[1]);
        const options = shuffle([name, ...others]);
        return { slug, name, options, answer: options.indexOf(name) };
      });
      s.i = -1; s.totals = {}; room.players.forEach((p) => (s.totals[p.id] = 0));
      roundStart(room, cur, { n: s.qs.length });
      later(room, 400, () => this.next(room, cur));
    },
    next(room, cur) {
      const s = cur.s;
      if (cur.done) return;
      s.i++;
      if (s.i >= s.qs.length) return endRound(room, cur, compare(room, s.totals), { totals: s.totals });
      s.ans = {}; s.revealed = false; s.t0 = Date.now();
      const q = s.qs[s.i], i = s.i;
      ev(room, { k: 'q', i, slug: q.slug, options: q.options, dur: 10000 });
      later(room, 10400, () => this.reveal(room, cur, i));
    },
    input(room, cur, p, d) {
      const s = cur.s;
      if (d.i !== s.i || s.ans[p.id] || s.revealed) return;
      const q = s.qs[s.i];
      const choice = num(d.choice, 0, 3);
      const dt = Date.now() - s.t0;
      const correct = choice === q.answer;
      s.ans[p.id] = { choice, correct, pts: correct ? 100 + Math.max(0, Math.round(100 * (1 - dt / 10000))) : 0 };
      toOpp(room, p, { k: 'oppPicked' });
      if (both(room, s.ans)) later(room, 300, () => this.reveal(room, cur, s.i));
    },
    reveal(room, cur, i) {
      const s = cur.s;
      if (cur.done || s.i !== i || s.revealed) return;
      s.revealed = true;
      room.players.forEach((p) => {
        if (!s.ans[p.id]) s.ans[p.id] = { choice: -1, correct: false, pts: 0 };
        s.totals[p.id] += s.ans[p.id].pts;
      });
      const q = s.qs[i];
      ev(room, { k: 'reveal', i, answer: q.answer, name: q.name, picks: s.ans, totals: s.totals });
      later(room, 2300, () => this.next(room, cur));
    },
  },

  // 6. DRAW FROM MEMORY — memorize, redraw, auto-scored
  draw: {
    start(room, cur) {
      cur.s.sub = {};
      cur.s.seed = rnd(1e9);
      roundStart(room, cur, { seed: cur.s.seed, show: 5000, draw: 25000 }, 30000);
      later(room, 35000, () => this.finish(room, cur));
    },
    input(room, cur, p, d) {
      if (cur.s.sub[p.id]) return;
      const img = typeof d.img === 'string' && d.img.startsWith('data:image/') && d.img.length < 300000 ? d.img : null;
      cur.s.sub[p.id] = { score: num(d.score, 0, 100), img };
      toOpp(room, p, { k: 'oppDone' });
      if (both(room, cur.s.sub)) this.finish(room, cur);
    },
    finish(room, cur) {
      const sc = {}; for (const id in cur.s.sub) sc[id] = cur.s.sub[id].score;
      endRound(room, cur, compare(room, sc), { seed: cur.s.seed, sub: cur.s.sub });
    },
  },

  // 7. REACTION TIME — best of 3 trials
  react: {
    start(room, cur) {
      cur.s.final = {};
      const delays = [0, 0, 0].map(() => 1400 + rnd(3200));
      roundStart(room, cur, { delays }, 40000);
      later(room, 42000, () => this.finish(room, cur));
    },
    input(room, cur, p, d) {
      const fix = (arr) => (Array.isArray(arr) ? arr.slice(0, 3).map((v) => (v === -1 ? -1 : num(v, 60, 5000))) : []);
      if (d.progress) return toOpp(room, p, { k: 'opp', times: fix(d.progress) });
      if (d.final && !cur.s.final[p.id]) {
        cur.s.final[p.id] = fix(d.final);
        if (both(room, cur.s.final)) later(room, 600, () => this.finish(room, cur));
      }
    },
    finish(room, cur) {
      const [a, b] = room.players;
      const T = (id) => { const t = cur.s.final[id] || []; return [0, 1, 2].map((k) => (t[k] === undefined || t[k] === -1 ? 9999 : t[k])); };
      const ta = T(a.id), tb = T(b.id);
      const wins = { [a.id]: 0, [b.id]: 0 };
      for (let k = 0; k < 3; k++) { if (ta[k] < tb[k]) wins[a.id]++; else if (tb[k] < ta[k]) wins[b.id]++; }
      let w = compare(room, wins);
      if (!w) w = compare(room, { [a.id]: ta.reduce((x, y) => x + y), [b.id]: tb.reduce((x, y) => x + y) }, true);
      endRound(room, cur, w, { times: { [a.id]: cur.s.final[a.id] || [], [b.id]: cur.s.final[b.id] || [] }, wins });
    },
  },
};

// ---------------------------------------------------------------- lobby
function leaveEverything(p, reason) {
  queue = queue.filter((x) => x !== p);
  const room = p.room;
  if (!room) return;
  p.room = null;
  const other = opp(room, p);
  if (room.players.length < 2 || !other) { killRoom(room); return; }
  killRoom(room);
  send(other, { t: 'oppLeft', reason: reason || 'left' });
}

function joinRoom(room, p) {
  room.players.push(p); p.room = room;
  if (room.players.length === 2) {
    rooms.delete(room.code);  // full: no longer joinable by code
    startMatch(room);
  }
}

function onMessage(p, msg) {
  let m; try { m = JSON.parse(msg); } catch (e) { return; }
  if (!m || typeof m.t !== 'string') return;
  switch (m.t) {
    case 'hello':
      p.name = String(m.name || '').replace(/[<>]/g, '').trim().slice(0, 16) || p.name;
      p.avatar = AVATARS.includes(m.avatar) ? m.avatar : p.avatar;
      break;
    case 'queue': {
      if (p.room) return;
      if (queue.includes(p)) return;
      queue = queue.filter((x) => x.ws.open);
      const other = queue.shift();
      if (other) {
        const room = newRoom(false);
        joinRoom(room, other); joinRoom(room, p);
      } else { queue.push(p); send(p, { t: 'queued' }); }
      break;
    }
    case 'leaveQueue': queue = queue.filter((x) => x !== p); break;
    case 'create': {
      if (p.room) leaveEverything(p);
      queue = queue.filter((x) => x !== p);
      const room = newRoom(true);
      joinRoom(room, p);
      send(p, { t: 'room', code: room.code });
      break;
    }
    case 'join': {
      const code = String(m.code || '').toUpperCase().trim();
      const room = rooms.get(code);
      if (!room || !room.private || room.players.length !== 1) return send(p, { t: 'error', msg: `No open room with code ${code || '—'}` });
      if (room.players[0] === p) return;
      if (p.room) leaveEverything(p);
      queue = queue.filter((x) => x !== p);
      joinRoom(room, p);
      break;
    }
    case 'leave': leaveEverything(p); break;
    case 'input': {
      const room = p.room;
      if (!room || !room.cur || room.cur.done || !room.cur.started || typeof m.d !== 'object' || !m.d) return;
      IMPL[room.cur.mode].input(room, room.cur, p, m.d);
      break;
    }
    case 'emote': {
      const room = p.room;
      const now = Date.now();
      if (!room || now - (p.lastEmote || 0) < 900) return;
      p.lastEmote = now;
      const e = String(m.e || '').slice(0, 8);
      broadcast(room, { t: 'emote', from: p.id, e });
      break;
    }
    case 'rematch': {
      const room = p.room;
      if (!room || !room.over) return;
      room.rematch.add(p.id);
      broadcast(room, { t: 'rematchStatus', ready: [...room.rematch] });
      if (room.rematch.size === 2) startMatch(room);
      break;
    }
  }
}

attach(server, '/ws', (ws) => {
  const p = { id: nextId++, ws, name: 'Player' + (100 + rnd(900)), avatar: AVATARS[rnd(AVATARS.length)], room: null, msgCount: 0, msgWindow: Date.now() };
  players.set(p.id, p);
  send(p, { t: 'welcome', id: p.id, name: p.name, avatar: p.avatar, online: players.size });
  ws.on('message', (msg) => {
    const now = Date.now();
    if (now - p.msgWindow > 1000) { p.msgWindow = now; p.msgCount = 0; }
    if (++p.msgCount > 80) return; // flood guard
    try { onMessage(p, msg); } catch (e) { console.error('handler error', e); }
  });
  ws.on('close', () => { leaveEverything(p, 'disconnected'); players.delete(p.id); });
});

setInterval(() => {
  const payload = JSON.stringify({ t: 'online', n: players.size });
  players.forEach((p) => p.ws.open && p.ws.send(payload));
}, 10000).unref();

server.listen(PORT, () => console.log(`Spinduel running on http://localhost:${PORT}`));
const EXTRA = require('./lib/modes2'); MODES.push(...EXTRA.names); Object.assign(IMPL, EXTRA.create({ send, ev, toOpp, roundStart, endRound, later, compare, both, num, rnd, pickN, shuffle })); FORCE.splice(0, FORCE.length, ...(process.env.FORCE_MODES || '').split(',').filter((m) => MODES.includes(m)));
const EXTRA3 = require('./lib/modes3'); MODES.push(...EXTRA3.names); Object.assign(IMPL, EXTRA3.create({ send, ev, toOpp, roundStart, endRound, later, compare, both, num, rnd, pickN, shuffle })); FORCE.splice(0, FORCE.length, ...(process.env.FORCE_MODES || '').split(',').filter((m) => MODES.includes(m)));
require('./lib/party')({ server, attach, AVATARS });
