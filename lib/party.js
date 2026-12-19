// Party Mode: one room for 2–8 players, run over its own WebSocket at /party.
// Every round everyone plays the same mini-game at once; places earn points; most points after N rounds wins.
const { EventEmitter } = require('events');
const { cleanName, censor } = require('./filter');
const D = require('./data');
const D2 = require('./data2');
const D3 = require('./data3');
const RARE = require('./rare2');

const MAX_PLAYERS = 8;
const SPIN_MS = 6500;     // reel + rules before each round
const RESULT_MS = 7000;   // round results on screen
const PTS = [10, 7, 5, 4, 3, 2, 1, 0];

const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
const pick = (obj, keys) => { const o = {}; for (const k of keys) o[k] = num(obj[k], -1e6, 1e6); return o; };
const pickN = (arr, n) => shuffle(arr.slice()).slice(0, n);
const TEAM_NAMES = ['Red', 'Blue'];

// Server-paced question rounds (everyone gets the same questions at the same time).
// Each player's mini-game sees their own answer plus the "Top rival" (id -1): the other player with the most points.
function quiz(o) {
  return {
    dur: o.n * (o.qdur + o.revealMs) + 2000, quiz: true,
    payload: (st) => { st.qs = o.make(); st.totals = {}; return o.payload ? o.payload(st) : { n: o.n }; },
    run(api) {
      const { st } = api;
      const ask = (i) => {
        if (i >= st.qs.length) { api.ids().forEach((id) => (st.final[id] = { v: st.totals[id] || 0, show: `${st.totals[id] || 0} pts` })); return api.finishSoon(); }
        st.i = i; st.ans = {}; st.revealed = false; st.t0 = Date.now();
        api.all({ t: 'ev', k: o.askKey || 'q', i, dur: o.qdur, ...o.publicQ(st.qs[i]) });
        st.timer = api.later(o.qdur + 400, () => reveal(i));
      };
      const reveal = (i) => {
        if (st.revealed || st.i !== i) return;
        st.revealed = true;
        api.ids().forEach((id) => { if (!st.ans[id]) st.ans[id] = o.empty(); st.totals[id] = (st.totals[id] || 0) + st.ans[id].pts; st.score[id] = st.totals[id]; st.show[id] = `${st.totals[id]} pts`; });
        api.each((id) => {
          const others = api.ids().filter((x) => x !== id);
          const rival = o.rivalByAnswer ? others.sort((a, b) => st.ans[b].pts - st.ans[a].pts)[0] : others.sort((a, b) => (st.totals[b] || 0) - (st.totals[a] || 0))[0];
          const picks = { [id]: st.ans[id], [-1]: rival !== undefined ? st.ans[rival] : o.empty() };
          const totals = { [id]: st.totals[id], [-1]: rival !== undefined ? st.totals[rival] : 0 };
          return { t: 'ev', k: 'reveal', i, [o.picksKey || 'picks']: picks, totals, ...o.answer(st.qs[i]) };
        });
        api.later(o.revealMs, () => ask(i + 1));
      };
      api.later(400, () => ask(0));
      st.reveal = reveal;
    },
    input(st, id, d, api) {
      if (!st.ans || st.i === undefined || d.i !== st.i || st.ans[id] || st.revealed || (st.busy && st.busy[id])) return;
      const q = st.qs[st.i];
      const done = (rec) => {
        if (!rec) return api.to(id, { t: 'ev', k: 'reject', answer: String(d.answer || '').slice(0, 40) });
        st.ans[id] = rec; st.show[id] = `${st.totals[id] || 0} pts · answered ✓`;
        if (o.locked) api.to(id, { t: 'ev', k: 'locked', ...o.locked(rec) }); else api.to(id, { t: 'ev', k: 'locked' });
        if (api.ids().every((x) => st.ans[x])) api.later(400, () => st.reveal(st.i));
      };
      if (o.judgeAsync) {
        const i = st.i;
        st.busy = st.busy || {}; st.busy[id] = true;
        o.judgeAsync(q, d).then((rec) => { st.busy[id] = false; if (st.i === i && !st.revealed && !st.ans[id]) done(rec); }).catch(() => { st.busy[id] = false; });
        return;
      }
      const rec = o.judge(q, d, Date.now() - st.t0);
      if (rec === null) return api.to(id, { t: 'ev', k: 'reject' });
      done(rec);
    },
  };
}
const speedPts = (ok, dt, dur, bonus) => (ok ? 100 + Math.max(0, Math.round(bonus * (1 - dt / dur))) : 0);


// ---------------------------------------------------------------- games
// Each game: dur, payload(), input(st, id, d), live score for the side board (higher = doing better),
// and a final { v, show } per player. `lower` = lower v wins.
function local(dur, liveKeys, finalKeys, liveScore, liveShow, rank, show, opts = {}) {
  return {
    dur, lower: !!opts.lower,
    payload: () => ({ seed: rnd(1e9), dur }),
    input(st, id, d) {
      if (d.live && typeof d.live === 'object') {
        const live = pick(d.live, liveKeys);
        st.opp[id] = { live }; st.score[id] = liveScore(live); st.show[id] = liveShow(live);
        return;
      }
      if (d.final && typeof d.final === 'object' && !st.final[id]) {
        const f = pick(d.final, finalKeys);
        st.final[id] = { v: rank(f), show: show(f) }; st.show[id] = show(f) + ' ✓';
      }
    },
    fallback: opts.fallback,
  };
}

const GAMES = {
  flap: local(45000, ['y', 'd', 'alive'], ['d'], (l) => l.d, (l) => `${l.d} m${l.alive ? '' : ' 💥'}`, (f) => f.d, (f) => `${f.d} m`,
    { fallback: (st, id) => st.opp[id] && { v: st.opp[id].live.d, show: `${st.opp[id].live.d} m` } }),
  stack: local(40000, ['h'], ['h', 'w'], (l) => l.h, (l) => `${l.h} blocks`, (f) => f.h * 10000 + f.w, (f) => `${f.h} blocks`,
    { fallback: (st, id) => st.opp[id] && { v: st.opp[id].live.h * 10000, show: `${st.opp[id].live.h} blocks` } }),
  odd: local(30000, ['lv'], ['lv'], (l) => l.lv, (l) => `level ${l.lv}`, (f) => f.lv, (f) => `level ${f.lv}`,
    { fallback: (st, id) => st.opp[id] && { v: st.opp[id].live.lv, show: `level ${st.opp[id].live.lv}` } }),
  aim: local(30000, ['hits'], ['t', 'hits', 'miss'], (l) => l.hits, (l) => `${l.hits}/20`, (f) => f.t, (f) => `${f.t.toFixed(2)}s · ${f.hits}/20`, { lower: true }),
  simon: local(60000, ['lv'], ['lv', 't'], (l) => l.lv, (l) => `${l.lv} steps`, (f) => f.lv * 1e6 - f.t, (f) => `${f.lv} steps`,
    { fallback: (st, id) => st.opp[id] && { v: st.opp[id].live.lv * 1e6 - 1e5, show: `${st.opp[id].live.lv} steps` } }),
  fruit: local(30000, ['s'], ['s'], (l) => l.s, (l) => `${l.s} pts`, (f) => f.s, (f) => `${f.s} pts`,
    { fallback: (st, id) => st.opp[id] && { v: st.opp[id].live.s, show: `${st.opp[id].live.s} pts` } }),

  beat: {
    dur: 42000,
    payload: () => ({ seed: rnd(1e9) }),
    input(st, id, d) {
      if (d.live !== undefined && !d.final) {
        const score = num(d.live, 0, 1e6), combo = num(d.combo, 0, 9999);
        st.opp[id] = { score, combo }; st.score[id] = score; st.show[id] = `${score} pts`;
        return;
      }
      if (d.final && typeof d.final === 'object' && !st.final[id]) {
        const score = num(d.final.score, 0, 1e6), acc = num(d.final.acc, 0, 100);
        st.final[id] = { v: score, show: `${score} pts · ${Math.round(acc)}%` }; st.show[id] = `${score} pts ✓`;
      }
    },
    fallback: (st, id) => st.opp[id] && { v: st.opp[id].score, show: `${st.opp[id].score} pts` },
  },

  circle: {
    dur: 25000,
    payload: () => ({ tries: 3 }),
    input(st, id, d) {
      if (st.final[id]) return;
      st.tries[id] = (st.tries[id] || 0) + 1;
      if (st.tries[id] > 3) return;
      st.best[id] = Math.max(st.best[id] || 0, num(d.score, 0, 100));
      st.opp[id] = { best: st.best[id], tries: st.tries[id] }; st.score[id] = st.best[id]; st.show[id] = `${st.best[id].toFixed(1)}% (${st.tries[id]}/3)`;
      if (st.tries[id] >= 3) st.final[id] = { v: st.best[id], show: `${st.best[id].toFixed(1)}%` };
    },
    fallback: (st, id) => st.best[id] !== undefined && { v: st.best[id], show: `${st.best[id].toFixed(1)}%` },
  },

  react: {
    dur: 40000, lower: true,
    payload: () => ({ delays: [0, 0, 0].map(() => 1400 + rnd(3200)) }),
    input(st, id, d) {
      const fix = (arr) => (Array.isArray(arr) ? arr.slice(0, 3).map((v) => (v === -1 ? -1 : num(v, 60, 5000))) : []);
      const avg = (t) => { const v = [0, 1, 2].map((k) => (t[k] === undefined || t[k] === -1 ? 1000 : t[k])); return Math.round((v[0] + v[1] + v[2]) / 3); };
      if (d.progress) {
        const times = fix(d.progress);
        st.opp[id] = { times }; st.score[id] = -avg(times); st.show[id] = times.map((t) => (t === -1 ? 'early' : t)).join(' · ');
        return;
      }
      if (d.final && !st.final[id]) {
        const times = fix(d.final), a = avg(times);
        st.final[id] = { v: a, show: `avg ${a} ms` }; st.show[id] = `avg ${a} ms ✓`;
      }
    },
  },
};
// ---- question games
GAMES.rare = quiz({
  n: 3, qdur: 20000, revealMs: 3800, askKey: 'prompt', picksKey: 'res', rivalByAnswer: true,
  make: () => pickN(RARE.ALL.map((_, i) => i), 3),
  publicQ: (pi) => ({ q: RARE.ALL[pi].q }),
  empty: () => ({ answer: null, tier: null, pts: 0 }),
  judgeAsync: async (pi, d) => {
    const answer = String(d.answer || '').slice(0, 40);
    const j = RARE.judgeList(pi, answer) || (await RARE.judgeWiki(pi, answer));
    return j ? { answer: j.canon, tier: j.tier, tierName: D.TIER_NAMES[j.tier], pts: D.TIER_POINTS[j.tier] } : null;
  },
  locked: (r) => r,
  answer: () => ({}),
});
GAMES.logo = quiz({
  n: 6, qdur: 10000, revealMs: 2300,
  make: () => pickN(D.LOGOS, 6).map(([slug, name]) => { const options = shuffle([name, ...pickN(D.LOGOS.filter((l) => l[1] !== name), 3).map((l) => l[1])]); return { slug, name, options, answer: options.indexOf(name) }; }),
  payload: () => ({ n: 6 }),
  publicQ: (q) => ({ slug: q.slug, options: q.options }),
  empty: () => ({ choice: -1, correct: false, pts: 0 }),
  judge: (q, d, dt) => { const choice = num(d.choice, 0, 3); const correct = choice === q.answer; return { choice, correct, pts: speedPts(correct, dt, 10000, 100) }; },
  answer: (q) => ({ answer: q.answer, name: q.name }),
});
GAMES.hilo = quiz({
  n: 8, qdur: 8000, revealMs: 2400,
  make: () => Array.from({ length: 8 }, () => {
    const c = D2.HL[rnd(D2.HL.length)]; let a, b, g = 0;
    do { [a, b] = pickN(c.items, 2); } while (Math.max(a[1], b[1]) / Math.min(a[1], b[1]) < 1.2 && ++g < 50);
    return { c, a, b };
  }),
  payload: () => ({ n: 8 }),
  publicQ: (q) => ({ cat: q.c.cat, a: q.a[0], av: q.c.fmt(q.a[1]), b: q.b[0] }),
  empty: () => ({ ok: false, pts: 0 }),
  judge: (q, d, dt) => { if (d.pick !== 'higher' && d.pick !== 'lower') return null; const ok = (q.b[1] > q.a[1]) === (d.pick === 'higher'); return { ok, pts: speedPts(ok, dt, 8000, 60), a: d.pick }; },
  answer: (q) => ({ bv: q.c.fmt(q.b[1]), higher: q.b[1] > q.a[1] }),
});
GAMES.spell = quiz({
  n: 6, qdur: 16000, revealMs: 2800,
  make: () => pickN(D2.SPELL, 6),
  payload: () => ({ n: 6 }),
  publicQ: (q) => ({ w: Buffer.from(q[0]).toString('base64'), def: q[1], len: q[0].length }),
  empty: () => ({ ok: false, pts: 0 }),
  judge: (q, d, dt) => { const t = String(d.text || '').trim().toLowerCase(); if (!t) return null; const ok = t === q[0]; return { ok, pts: speedPts(ok, dt, 16000, 60), a: t.slice(0, 30) }; },
  answer: (q) => ({ word: q[0] }),
});
GAMES.geo = quiz({
  n: 5, qdur: 13000, revealMs: 3400,
  make: () => pickN(D3.CITIES, 5),
  payload: () => ({ n: 5 }),
  publicQ: ([city, country]) => ({ city, country }),
  empty: () => ({ km: null, pts: 0 }),
  judge: (q, d) => {
    const lat = num(d.lat, -90, 90), lon = num(d.lon, -180, 180), [, , clat, clon] = q, R = 6371, r = Math.PI / 180;
    const a = Math.sin(((clat - lat) * r) / 2) ** 2 + Math.cos(lat * r) * Math.cos(clat * r) * Math.sin(((clon - lon) * r) / 2) ** 2;
    const km = Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
    return { lat, lon, km, pts: Math.round(1000 * Math.exp(-km / 1500)) };
  },
  answer: (q) => ({ lat: q[2], lon: q[3] }),
});

// ---- Word Duel for a crowd: same word for everyone, fewest guesses (then fastest) wins
GAMES.wordle = {
  dur: 120000,
  payload: (st) => { st.word = D.WORDS[rnd(D.WORDS.length)]; st.g = {}; st.t0 = Date.now() + 0; return { max: 6 }; },
  input(st, id, d, api) {
    if (st.final[id]) return;
    const g = String(d.guess || '').toLowerCase();
    const mine = (st.g[id] = st.g[id] || { n: 0, best: 0 });
    if (!/^[a-z]{5}$/.test(g) || mine.n >= 6) return;
    if (!/[aeiouy]/.test(g)) return api.to(id, { t: 'ev', k: 'reject', reason: 'Needs a vowel' });
    const marks = D.wordleMarks(g, st.word);
    mine.n++;
    mine.best = Math.max(mine.best, marks.reduce((a, m) => a + (m === 'g' ? 2 : m === 'y' ? 1 : 0), 0));
    api.to(id, { t: 'ev', k: 'fb', guess: g, marks });
    st.score[id] = marks.every((m) => m === 'g') ? 100 - mine.n : mine.best;
    if (marks.every((m) => m === 'g')) { st.final[id] = { v: 1e9 - mine.n * 1e7 - (Date.now() - st.t0), show: `solved in ${mine.n}` }; st.show[id] = `solved in ${mine.n} ✓`; }
    else if (mine.n >= 6) { st.final[id] = { v: mine.best, show: `not solved · ${mine.best} pts` }; st.show[id] = 'out of guesses'; }
    else st.show[id] = `${mine.n}/6 guesses`;
  },
  fallback: (st, id) => st.g && st.g[id] && { v: st.g[id].best, show: `not solved · ${st.g[id].best} pts` },
  reveal: (st) => ({ word: st.word }),
};

// ---- Draw from Memory: everyone draws the same picture; best match wins
GAMES.draw = {
  dur: 30000,
  payload: () => ({ seed: rnd(1e9), show: 5000, draw: 25000 }),
  input(st, id, d) {
    if (st.final[id] || d.score === undefined) return;
    const sc = num(d.score, 0, 100);
    st.final[id] = { v: sc, show: `${sc.toFixed(1)}% match` }; st.show[id] = 'submitted ✓';
  },
};

// ---- Block Drop free-for-all: clears send garbage to a random opponent; last one standing ranks highest
GAMES.blocks = {
  dur: 120000,
  payload: (st) => { st.t0 = Date.now(); st.lines = {}; return { seed: rnd(1e9), dur: 120000 }; },
  input(st, id, d, api) {
    if (st.final[id]) return;
    if (d.attack) {
      const alive = api.ids().filter((x) => x !== id && !st.final[x]);
      if (alive.length) api.to(alive[rnd(alive.length)], { t: 'ev', k: 'garbage', n: Math.max(1, Math.min(4, Math.floor(num(d.attack, 1, 4)))) });
      return;
    }
    if (d.live && typeof d.live === 'object') {
      const board = typeof d.live.board === 'string' ? d.live.board.slice(0, 200).replace(/[^0-8]/g, '0') : '';
      const lines = (st.lines[id] = num(d.live.lines, 0, 9999));
      st.opp[id] = { board, lines }; st.score[id] = lines; st.show[id] = `${lines} lines`;
      return;
    }
    if (d.out) {
      const lines = (st.lines[id] = num(d.lines, 0, 9999)), alive = Date.now() - st.t0;
      st.final[id] = { v: alive * 100 + lines, show: `topped out · ${lines} lines` }; st.show[id] = `💥 out · ${lines} lines`;
    }
  },
  fallback: (st, id) => ({ v: 1e9 + (st.lines[id] || 0), show: `survived · ${st.lines[id] || 0} lines` }),
};

const GAME_LIST = Object.keys(GAMES);

module.exports = function setupParty({ server, attach, AVATARS }) {
  // Route /party upgrades to our own socket handler; everything else goes to the normal game server.
  const hub = new EventEmitter();
  const old = server.listeners('upgrade');
  server.removeAllListeners('upgrade');
  server.on('upgrade', (req, sock, head) => {
    if ((req.url || '').split('?')[0] === '/party') hub.emit('upgrade', req, sock, head);
    else old.forEach((fn) => fn.call(server, req, sock, head));
  });

  const parties = new Map(); // code -> party
  let nextId = 1;

  const send = (p, o) => { if (p && p.ws && p.ws.open) p.ws.send(JSON.stringify(o)); };
  const bcast = (party, o) => party.players.forEach((p) => send(p, o));
  const pub = (p) => ({ id: p.id, name: p.name, avatar: p.avatar, team: p.team ?? null, lvl: p.lvl || 0 });
  const later = (party, ms, fn) => { const t = setTimeout(() => { if (!party.dead) fn(); }, ms); party.timers.push(t); return t; };
  const clear = (party) => { party.timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); party.timers = []; };

  function code() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let c; do { c = Array.from({ length: 4 }, () => A[rnd(A.length)]).join(''); } while (parties.has(c));
    return c;
  }

  function lobby(party) {
    bcast(party, { t: 'lobby', code: party.code, host: party.host, state: party.state, rounds: party.rounds, players: party.players.map(pub), max: MAX_PLAYERS,
      teams: party.teams, pool: [...party.pool], games: GAME_LIST });
  }
  // Teams: put a player on the smaller team (Red on a tie).
  function autoTeam(party, p) {
    const n = [0, 1].map((t) => party.players.filter((x) => x !== p && x.team === t).length);
    p.team = n[1] < n[0] ? 1 : 0;
  }
  function teamTotals(party, pts) {
    const out = [0, 1].map((n) => ({ n, name: TEAM_NAMES[n], members: party.players.filter((p) => p.team === n).map((p) => p.id), pts: 0 }));
    const biggest = Math.max(1, ...out.map((t) => t.members.length));
    out.forEach((t) => {
      const sum = t.members.reduce((a, id) => a + (pts[id] || 0), 0);
      t.pts = t.members.length ? Math.round((sum * biggest) / t.members.length) : 0; // fair when teams are uneven
    });
    return out;
  }

  function leave(p) {
    const party = p.party; if (!party) return;
    p.party = null; p.team = null;
    party.players = party.players.filter((x) => x !== p);
    if (!party.players.length) { party.dead = true; clear(party); parties.delete(party.code); return; }
    if (party.host === p.id) party.host = party.players[0].id;
    bcast(party, { t: 'left', name: p.name, avatar: p.avatar });
    if (party.state !== 'lobby' && party.players.length < 2) { clear(party); party.state = 'lobby'; bcast(party, { t: 'aborted', msg: 'Everyone else left — back to the lobby' }); }
    else if (party.cur && !party.cur.done && party.players.every((x) => party.cur.st.final[x.id])) later(party, 500, () => finishRound(party));
    lobby(party);
  }

  function startGame(party) {
    clear(party);
    party.state = 'playing'; party.round = 0; party.bag = []; party.totals = {}; party.teamTotals = [0, 0];
    party.players.forEach((p) => (party.totals[p.id] = 0));
    lobby(party);
    nextRound(party);
  }

  function nextRound(party) {
    party.round++;
    const pool = GAME_LIST.filter((g) => party.pool.has(g));
    if (!party.bag.length) { party.bag = shuffle(pool.slice()); if (party.cur && party.bag[0] === party.cur.game && pool.length > 1) party.bag.push(party.bag.shift()); }
    const game = process.env.PARTY_FORCE ? process.env.PARTY_FORCE.split(',')[(party.round - 1) % process.env.PARTY_FORCE.split(',').length] : party.bag.shift();
    const G = GAMES[game];
    const cur = (party.cur = { game, done: false, started: false, st: { opp: {}, score: {}, show: {}, final: {}, tries: {}, best: {} } });
    cur.api = {
      st: cur.st,
      ids: () => party.players.map((p) => p.id),
      later: (ms, fn) => later(party, ms, () => { if (!cur.done) fn(); }),
      all: (o) => bcast(party, o),
      each: (fn) => party.players.forEach((p) => send(p, fn(p.id))),
      to: (id, o) => send(party.players.find((p) => p.id === id), o),
      finishSoon: () => later(party, 1200, () => finishRound(party)),
    };
    bcast(party, { t: 'spin', round: party.round, rounds: party.rounds, game, games: pool, ms: SPIN_MS });
    later(party, SPIN_MS, () => {
      cur.started = true;
      bcast(party, { t: 'roundStart', game, payload: G.payload(cur.st), dur: G.dur });
      if (G.run) G.run(cur.api);
      const iv = setInterval(() => { if (!party.dead && !cur.done) tick(party, cur); }, 400);
      party.timers.push(iv);
      later(party, G.dur + 4500, () => finishRound(party));
    });
  }

  // Side board for everyone + each player's "rival" (the best other player) fed into the mini-game.
  function tick(party, cur) {
    const st = cur.st, G = GAMES[cur.game];
    const rows = party.players.map((p) => ({ id: p.id, s: st.show[p.id] || '—', v: st.score[p.id] ?? -Infinity, done: !!st.final[p.id] }));
    bcast(party, { t: 'board', rows: rows.map(({ id, s, done }) => ({ id, s, done })) });
    party.players.forEach((p) => {
      let best = null;
      rows.forEach((r) => { if (r.id !== p.id && st.opp[r.id] && (!best || r.v > best.v)) best = r; });
      if (best) send(p, { t: 'ev', k: 'opp', ...st.opp[best.id] });
    });
    void G;
  }

  function finishRound(party) {
    const cur = party.cur; if (!cur || cur.done) return;
    cur.done = true;
    const G = GAMES[cur.game], st = cur.st;
    const res = party.players.map((p) => {
      const f = st.final[p.id] || (G.fallback && G.fallback(st, p.id)) || null;
      return { p, v: f ? f.v : null, show: f ? f.show : 'no score' };
    });
    const better = (a, b) => (G.lower ? a < b : a > b);
    res.sort((a, b) => (a.v === null) - (b.v === null) || (a.v === b.v ? 0 : better(a.v, b.v) ? -1 : 1));
    let place = 0;
    res.forEach((r, i) => {
      if (i === 0 || r.v !== res[i - 1].v) place = i + 1;
      r.place = r.v === null ? res.length : place;
      r.pts = r.v === null ? 0 : PTS[r.place - 1] || 0;
      party.totals[r.p.id] = (party.totals[r.p.id] || 0) + r.pts;
    });
    const last = party.round >= party.rounds;
    let teams = null;
    if (party.teams) {
      const pts = {}; res.forEach((r) => (pts[r.p.id] = r.pts));
      teams = teamTotals(party, pts);
      teams.forEach((t) => { party.teamTotals[t.n] += t.pts; t.total = party.teamTotals[t.n]; });
    }
    bcast(party, { t: 'roundEnd', game: cur.game, round: party.round, rounds: party.rounds, last, teams,
      note: G.reveal ? `The word was ${G.reveal(st).word.toUpperCase()}` : null,
      rows: res.map((r) => ({ ...pub(r.p), place: r.place, pts: r.pts, show: r.show, total: party.totals[r.p.id] })) });
    later(party, RESULT_MS, () => (last ? endGame(party) : nextRound(party)));
  }

  function endGame(party) {
    clear(party);
    const rows = party.players.map((p) => ({ ...pub(p), total: party.totals[p.id] || 0 })).sort((a, b) => b.total - a.total);
    let place = 0; rows.forEach((r, i) => { if (i === 0 || r.total !== rows[i - 1].total) place = i + 1; r.place = place; });
    party.state = 'lobby'; party.cur = null;
    const teams = party.teams ? [0, 1].map((n) => ({ n, name: TEAM_NAMES[n], total: party.teamTotals[n] || 0 })) : null;
    bcast(party, { t: 'gameEnd', rows, teams });
    lobby(party);
  }

  function onMessage(p, raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    const party = p.party;
    switch (m.t) {
      case 'hello': {
        const n = cleanName(m.name);
        if (n === null) send(p, { t: 'nameRejected' }); else if (n) p.name = n;
        p.avatar = AVATARS.includes(m.avatar) ? m.avatar : p.avatar;
        p.lvl = Math.max(0, Math.min(999, Math.floor(Number(m.lvl) || 0)));
        if (party) lobby(party);
        break;
      }
      case 'create': {
        if (party) leave(p);
        const np = { code: code(), host: p.id, players: [p], state: 'lobby', rounds: 5, timers: [], dead: false, cur: null, totals: {},
          teams: false, pool: new Set(GAME_LIST), chat: [] };
        parties.set(np.code, np); p.party = np; p.team = null;
        lobby(np);
        break;
      }
      case 'teams':   // host turns team mode on/off
        if (party && party.host === p.id && party.state === 'lobby') {
          party.teams = !!m.on;
          party.players.forEach((x) => (x.team = null));
          if (party.teams) party.players.forEach((x) => autoTeam(party, x));
          lobby(party);
        }
        break;
      case 'team':    // pick your own team
        if (party && party.teams && party.state === 'lobby' && (m.n === 0 || m.n === 1)) { p.team = m.n; lobby(party); }
        break;
      case 'pool': {  // host picks which games can come up
        if (!party || party.host !== p.id || party.state !== 'lobby' || !Array.isArray(m.games)) return;
        const set = new Set(m.games.filter((g) => GAME_LIST.includes(g)));
        if (!set.size) return send(p, { t: 'error', msg: 'Keep at least one game switched on' });
        party.pool = set; party.bag = [];
        lobby(party);
        break;
      }
      case 'chat': {
        const now = Date.now();
        if (!party || now - (p.lastChat || 0) < 1100) return;
        const text = censor(String(m.text || '').slice(0, 120));
        if (!text) return;
        p.lastChat = now;
        const msg = { t: 'chat', from: p.id, name: p.name, avatar: p.avatar, text };
        party.chat.push(msg); if (party.chat.length > 30) party.chat.shift();
        bcast(party, msg);
        break;
      }
      case 'join': {
        const c = String(m.code || '').toUpperCase().trim();
        const np = parties.get(c);
        if (!np) return send(p, { t: 'error', msg: `No party with code ${c || '—'}` });
        if (np === party) return;
        if (np.state !== 'lobby') return send(p, { t: 'error', msg: 'That party is mid-game — try again when this game ends' });
        if (np.players.length >= MAX_PLAYERS) return send(p, { t: 'error', msg: 'That party is full (8 players)' });
        if (party) leave(p);
        np.players.push(p); p.party = np; p.team = null;
        if (np.teams) autoTeam(np, p);
        bcast(np, { t: 'joined', name: p.name, avatar: p.avatar, id: p.id });
        if (np.chat.length) send(p, { t: 'chatLog', msgs: np.chat });
        lobby(np);
        break;
      }
      case 'leave': leave(p); send(p, { t: 'home' }); break;
      case 'rounds':
        if (party && party.host === p.id && party.state === 'lobby') { party.rounds = [3, 5, 7, 9].includes(m.n) ? m.n : 5; lobby(party); }
        break;
      case 'start':
        if (party && party.host === p.id && party.state === 'lobby' && party.players.length >= 2) {
          if (party.teams && [0, 1].some((t) => !party.players.some((x) => x.team === t))) return send(p, { t: 'error', msg: 'Both teams need at least one player' });
          startGame(party);
        }
        break;
      case 'input': {
        const cur = party && party.cur;
        if (!cur || cur.done || !cur.started || typeof m.d !== 'object' || !m.d) return;
        GAMES[cur.game].input(cur.st, p.id, m.d, cur.api);
        if (party.players.every((x) => cur.st.final[x.id])) later(party, 700, () => finishRound(party));
        break;
      }
      case 'emote': {
        const now = Date.now();
        if (!party || now - (p.lastEmote || 0) < 900) return;
        p.lastEmote = now;
        bcast(party, { t: 'emote', from: p.id, e: String(m.e || '').slice(0, 8) });
        break;
      }
    }
  }

  attach(hub, '/party', (ws) => {
    const p = { id: nextId++, ws, name: 'Player' + (100 + rnd(900)), avatar: AVATARS[rnd(AVATARS.length)], party: null, n: 0, w: Date.now() };
    send(p, { t: 'welcome', id: p.id, name: p.name, avatar: p.avatar });
    ws.on('message', (msg) => {
      const now = Date.now();
      if (now - p.w > 1000) { p.w = now; p.n = 0; }
      if (++p.n > 80) return;
      try { onMessage(p, msg); } catch (e) { console.error('party handler error', e); }
    });
    ws.on('close', () => leave(p));
  });
};
