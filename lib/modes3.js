// Third batch of game modes (server side). Loaded by server.js.
const D3 = require('./data3');

const names = ['blocks', 'pen', 'simon', 'hang', 'c4', 'geo', 'fruit'];

// Real-word check for Hangman: a ~275k-word English list, loaded once when the server starts.
let DICT = null;
function loadDict(tries = 0) {
  fetch('https://cdn.jsdelivr.net/npm/an-array-of-english-words@2/index.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
    .then((a) => { DICT = new Set(a.filter((w) => w.length >= 4 && w.length <= 10)); console.log('hangman dictionary loaded:', DICT.size, 'words'); })
    .catch((e) => { console.error('hangman dictionary failed to load:', e.message); if (tries < 6) setTimeout(() => loadDict(tries + 1), 20000 * (tries + 1)).unref(); });
}
if (typeof fetch === 'function') loadDict();
// Used only until the list has loaded: blocks obvious keyboard mashing.
const looksReal = (w) => /[aeiouy]/.test(w) && !/(.)\1\1/.test(w) && !/[bcdfghjklmnpqrstvwxz]{5}/.test(w) && !/[aeiou]{4}/.test(w);
const isWord = (w) => (DICT ? DICT.has(w) : looksReal(w));

function create(h) {
  const { send, ev, toOpp, roundStart, endRound, later, compare, both, num, rnd, pickN } = h;
  const ids = (room) => room.players.map((p) => p.id);
  const idx = (room, p) => room.players.indexOf(p);
  const other = (room, p) => room.players.find((x) => x !== p);

  // Same seeded level for both, played locally; {live} relayed, {final} once.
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
          return toOpp(room, p, { k: 'opp', live });
        }
        if (d.final && typeof d.final === 'object' && cur.s.final[p.id] === undefined) {
          const f = {}; for (const k of opts.finalKeys) f[k] = num(d.final[k], -1e6, 1e6);
          cur.s.final[p.id] = f;
          toOpp(room, p, { k: 'oppDone', final: f });
          if (both(room, cur.s.final)) later(room, 700, () => this.finish(room, cur));
        }
      },
      finish(room, cur) {
        const sc = {};
        for (const id of ids(room)) { const f = cur.s.final[id]; sc[id] = f ? opts.rank(f) : -Infinity; }
        endRound(room, cur, compare(room, sc), { final: cur.s.final });
      },
    };
  }

  const IMPL = {
    // ---------------------------------------------------------- BLOCK DROP BATTLE
    blocks: {
      start(room, cur) {
        cur.s = { out: {}, lines: {} };
        ids(room).forEach((id) => (cur.s.lines[id] = 0));
        roundStart(room, cur, { seed: rnd(1e9), dur: 120000 }, 120000);
        later(room, 124000, () => this.finish(room, cur, null));
      },
      input(room, cur, p, d) {
        const s = cur.s;
        if (d.attack) { const n = Math.max(1, Math.min(4, Math.floor(num(d.attack, 1, 4)))); return toOpp(room, p, { k: 'garbage', n }); }
        if (d.live && typeof d.live === 'object') {
          const board = typeof d.live.board === 'string' ? d.live.board.slice(0, 200).replace(/[^0-8]/g, '0') : '';
          s.lines[p.id] = num(d.live.lines, 0, 9999);
          return toOpp(room, p, { k: 'opp', board, lines: s.lines[p.id] });
        }
        if (d.out && !s.out[p.id]) {
          s.out[p.id] = true; s.lines[p.id] = num(d.lines, 0, 9999);
          toOpp(room, p, { k: 'oppOut' });
          const o = other(room, p);
          later(room, 900, () => this.finish(room, cur, s.out[o.id] ? null : o.id));
        }
      },
      finish(room, cur, winner) {
        const s = cur.s;
        if (winner === null && !Object.keys(s.out).length) winner = compare(room, s.lines);
        endRound(room, cur, winner, { lines: s.lines, out: s.out });
      },
    },

    // ---------------------------------------------------------- PENALTY SHOOTOUT
    pen: {
      start(room, cur) {
        const s = (cur.s = { turn: -1, first: rnd(2), kicks: [0, 0], goals: [0, 0], picks: {}, log: [] });
        roundStart(room, cur, { kicks: 5, order: [room.players[s.first].id, room.players[1 - s.first].id] });
        later(room, 600, () => this.next(room, cur));
      },
      decided(s) {
        if (s.turn < 9) {
          const remA = 5 - s.kicks[0], remB = 5 - s.kicks[1];
          return s.goals[0] > s.goals[1] + remB || s.goals[1] > s.goals[0] + remA;
        }
        return s.kicks[0] === s.kicks[1] && s.goals[0] !== s.goals[1];
      },
      next(room, cur) {
        const s = cur.s; if (cur.done) return;
        if (s.turn >= 0 && this.decided(s)) return this.finish(room, cur);
        s.turn++;
        if (s.turn >= 16) return this.finish(room, cur);
        s.shooter = (s.first + s.turn) % 2; s.picks = {}; s.revealed = false;
        const i = s.turn;
        ev(room, { k: 'turn', i, shooter: room.players[s.shooter].id, dur: 4500, sudden: s.turn >= 10 });
        later(room, 4800, () => this.reveal(room, cur, i));
      },
      input(room, cur, p, d) {
        const s = cur.s;
        if (d.i !== s.turn || s.picks[p.id] !== undefined || s.revealed) return;
        s.picks[p.id] = Math.max(0, Math.min(2, Math.floor(num(d.pick, 0, 2))));
        toOpp(room, p, { k: 'oppPicked' });
        if (both(room, s.picks)) later(room, 250, () => this.reveal(room, cur, s.turn));
      },
      reveal(room, cur, i) {
        const s = cur.s;
        if (cur.done || s.turn !== i || s.revealed) return;
        s.revealed = true;
        const sh = room.players[s.shooter], kp = room.players[1 - s.shooter];
        const shot = s.picks[sh.id] ?? rnd(3), dive = s.picks[kp.id] ?? rnd(3);
        const goal = shot !== dive;
        s.kicks[s.shooter]++; if (goal) s.goals[s.shooter]++;
        const goals = { [room.players[0].id]: s.goals[0], [room.players[1].id]: s.goals[1] };
        s.log.push({ shooter: sh.id, goal });
        ev(room, { k: 'result', i, shooter: sh.id, shot, dive, goal, goals, log: s.log });
        later(room, 2700, () => this.next(room, cur));
      },
      finish(room, cur) {
        const s = cur.s;
        const goals = { [room.players[0].id]: s.goals[0], [room.players[1].id]: s.goals[1] };
        endRound(room, cur, compare(room, goals), { goals, log: s.log });
      },
    },

    // ---------------------------------------------------------- SIMON SAYS
    simon: localMode({ dur: 60000, liveKeys: ['lv'], finalKeys: ['lv', 't'], rank: (f) => f.lv * 1e6 - f.t }),

    // ---------------------------------------------------------- HANGMAN DUEL
    hang: {
      start(room, cur) {
        const s = (cur.s = { phase: 'pick', word: {}, g: {} });
        ids(room).forEach((id) => (s.g[id] = { guessed: [], wrong: 0, solved: false, out: false, at: 0 }));
        roundStart(room, cur, { pickDur: 15000, guessDur: 60000, lives: 6 });
        later(room, 15500, () => this.begin(room, cur));
      },
      mask(word, guessed) { return [...word].map((c) => (guessed.includes(c) ? c : '_')).join(''); },
      begin(room, cur) {
        const s = cur.s; if (s.phase !== 'pick' || cur.done) return;
        s.phase = 'guess'; s.t0 = Date.now();
        room.players.forEach((p) => { if (!s.word[p.id]) s.word[p.id] = D3.HANG_WORDS[rnd(D3.HANG_WORDS.length)]; });
        room.players.forEach((p) => {
          const target = s.word[other(room, p).id];
          send(p, { t: 'ev', k: 'start', len: target.length, mask: this.mask(target, []), myWord: s.word[p.id], dur: 60000, lives: 6 });
        });
        later(room, 60500, () => this.finish(room, cur));
      },
      input(room, cur, p, d) {
        const s = cur.s;
        if (s.phase === 'pick') {
          const w = String(d.word || '').toLowerCase().trim();
          if (!/^[a-z]{4,10}$/.test(w)) return send(p, { t: 'ev', k: 'reject', reason: 'Use one word, 4–10 letters, no spaces' });
          if (!isWord(w)) return send(p, { t: 'ev', k: 'reject', reason: `“${w}” isn’t in the dictionary — pick a real word` });
          s.word[p.id] = w; send(p, { t: 'ev', k: 'picked', word: w }); toOpp(room, p, { k: 'oppPicked' });
          if (both(room, s.word)) later(room, 600, () => this.begin(room, cur));
          return;
        }
        if (s.phase !== 'guess') return;
        const L = String(d.letter || '').toLowerCase();
        const st = s.g[p.id];
        if (!/^[a-z]$/.test(L) || st.solved || st.out || st.guessed.includes(L)) return;
        st.guessed.push(L);
        const target = s.word[other(room, p).id];
        if (!target.includes(L)) st.wrong++;
        const mask = this.mask(target, st.guessed);
        if (!mask.includes('_')) { st.solved = true; st.at = Date.now() - s.t0; }
        if (st.wrong >= 6) { st.out = true; st.at = Date.now() - s.t0; }
        send(p, { t: 'ev', k: 'me', mask, guessed: st.guessed, wrong: st.wrong, solved: st.solved, out: st.out, word: st.out ? target : undefined });
        toOpp(room, p, { k: 'opp', mask, wrong: st.wrong, solved: st.solved, out: st.out });
        if (room.players.every((x) => s.g[x.id].solved || s.g[x.id].out)) later(room, 900, () => this.finish(room, cur));
      },
      finish(room, cur) {
        const s = cur.s; if (s.phase === 'pick') return this.begin(room, cur);
        s.phase = 'done';
        const sc = {}, stats = {}, words = {};
        room.players.forEach((p) => {
          const st = s.g[p.id], target = s.word[other(room, p).id];
          const found = [...target].filter((c) => st.guessed.includes(c)).length / target.length;
          sc[p.id] = st.solved ? 1e9 - st.wrong * 1e7 - st.at : found * 1e6 - st.wrong;
          stats[p.id] = { solved: st.solved, wrong: st.wrong, found: Math.round(found * 100) };
          words[p.id] = target; // the word this player had to guess
        });
        endRound(room, cur, compare(room, sc), { stats, words });
      },
    },

    // ---------------------------------------------------------- CONNECT 4 BLITZ
    c4: {
      start(room, cur) {
        cur.s = { b: Array(42).fill(0), turn: rnd(2), moves: 0, last: -1 };
        roundStart(room, cur, { one: room.players[0].id });
        later(room, 400, () => this.prompt(room, cur));
      },
      prompt(room, cur) {
        const s = cur.s, m = s.moves;
        ev(room, { k: 'state', b: s.b, turn: room.players[s.turn].id, dur: 5000, last: s.last });
        later(room, 5200, () => { if (!cur.done && s.moves === m) { const ok = [0, 1, 2, 3, 4, 5, 6].filter((c) => s.b[c] === 0); this.drop(room, cur, ok[rnd(ok.length)], true); } });
      },
      input(room, cur, p, d) {
        const s = cur.s;
        if (s.over || idx(room, p) !== s.turn) return;
        const c = Math.floor(num(d.col, -1, 6));
        if (c < 0 || s.b[c] !== 0) return;
        this.drop(room, cur, c, false);
      },
      drop(room, cur, c, auto) {
        const s = cur.s; if (cur.done || s.over) return;
        let r = 5; while (r >= 0 && s.b[r * 7 + c]) r--;
        if (r < 0) return;
        const v = s.turn + 1; s.b[r * 7 + c] = v; s.last = r * 7 + c; s.moves++;
        const line = this.win(s.b, r, c, v);
        if (line) { s.over = true; ev(room, { k: 'state', b: s.b, turn: null, last: s.last, line }); return later(room, 1200, () => endRound(room, cur, room.players[s.turn].id, { line, b: s.b, auto })); }
        if (s.moves >= 42) { s.over = true; ev(room, { k: 'state', b: s.b, turn: null, last: s.last }); return later(room, 1000, () => endRound(room, cur, null, { b: s.b })); }
        s.turn ^= 1;
        this.prompt(room, cur);
      },
      win(b, r, c, v) {
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const cells = [r * 7 + c];
          for (const sgn of [1, -1]) {
            let rr = r + dr * sgn, cc = c + dc * sgn;
            while (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 && b[rr * 7 + cc] === v) { cells.push(rr * 7 + cc); rr += dr * sgn; cc += dc * sgn; }
          }
          if (cells.length >= 4) return cells;
        }
        return null;
      },
    },

    // ---------------------------------------------------------- PIN THE CITY
    geo: {
      start(room, cur) {
        const s = cur.s;
        s.qs = pickN(D3.CITIES, 5); s.i = -1; s.totals = {}; ids(room).forEach((id) => (s.totals[id] = 0));
        roundStart(room, cur, { n: 5 });
        later(room, 500, () => this.next(room, cur));
      },
      next(room, cur) {
        const s = cur.s; if (cur.done) return;
        s.i++;
        if (s.i >= s.qs.length) return endRound(room, cur, compare(room, s.totals), { totals: s.totals });
        s.ans = {}; s.revealed = false;
        const [name, country] = s.qs[s.i], i = s.i;
        ev(room, { k: 'q', i, city: name, country, dur: 13000 });
        later(room, 13400, () => this.reveal(room, cur, i));
      },
      input(room, cur, p, d) {
        const s = cur.s;
        if (d.i !== s.i || s.ans[p.id] || s.revealed) return;
        const lat = num(d.lat, -90, 90), lon = num(d.lon, -180, 180);
        const [, , clat, clon] = s.qs[s.i];
        const R = 6371, toR = Math.PI / 180;
        const a = Math.sin(((clat - lat) * toR) / 2) ** 2 + Math.cos(lat * toR) * Math.cos(clat * toR) * Math.sin(((clon - lon) * toR) / 2) ** 2;
        const km = Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
        s.ans[p.id] = { lat, lon, km, pts: Math.round(1000 * Math.exp(-km / 1500)) };
        toOpp(room, p, { k: 'oppAnswered' });
        if (both(room, s.ans)) later(room, 300, () => this.reveal(room, cur, s.i));
      },
      reveal(room, cur, i) {
        const s = cur.s;
        if (cur.done || s.i !== i || s.revealed) return;
        s.revealed = true;
        ids(room).forEach((id) => { if (!s.ans[id]) s.ans[id] = { km: null, pts: 0 }; s.totals[id] += s.ans[id].pts; });
        const [, , lat, lon] = s.qs[i];
        ev(room, { k: 'reveal', i, lat, lon, picks: s.ans, totals: s.totals });
        later(room, 3400, () => this.next(room, cur));
      },
    },

    // ---------------------------------------------------------- FRUIT SLASH
    fruit: localMode({ dur: 30000, liveKeys: ['s'], finalKeys: ['s'], rank: (f) => f.s }),
  };
  // Upgraded Rare Answers (more prompts + Wikipedia check) replaces the original version.
  IMPL.rare = require('./rare2').create(h);
  return IMPL;
}

module.exports = { names, create };
