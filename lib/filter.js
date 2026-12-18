// Bad-word filter for player names and party chat.
// Two lists: STRONG words are caught anywhere inside a name (even with spaces, dots or l33t-speak),
// WHOLE words only count as a separate word, so names like "Classic", "Grape" or "Scunthorpe" stay fine.
const STRONG = [
  'fuck', 'fuk', 'fck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'niga', 'faggot', 'fagot', 'retard', 'whore', 'slut',
  'pussy', 'penis', 'vagina', 'porn', 'nazi', 'hitler', 'wanker', 'twat', 'bollock', 'asshole', 'dildo', 'jizz', 'kike',
  'tranny', 'bastard', 'motherf', 'horny', 'blowjob', 'handjob', 'pedophile', 'paedo', 'molest', 'milf', 'hentai',
  'onlyfans', 'killyourself', 'chink', 'beaner', 'wetback', 'gook', 'raghead', 'towelhead', 'dyke', 'spastic', 'cumshot',
  'titties', 'boobs', 'nudes', 'xxx', 'heil', 'kkk', 'sieg', 'rapist', 'raping',
];
const WHOLE = [
  'ass', 'arse', 'cum', 'tit', 'tits', 'fag', 'fags', 'hoe', 'hoes', 'cock', 'dick', 'rape', 'sex', 'sexy', 'anal', 'spic',
  'coon', 'negro', 'pedo', 'cuck', 'kys', 'nude', 'boob', 'prick', 'damn', 'crap', 'piss', 'wank', 'balls', 'nig', 'thot',
];

const LEET = { 0: 'o', 1: 'i', 2: 'z', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'l', '+': 't', '€': 'e', '£': 'l' };
const base = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0-9@$!|+€£]/g, (c) => LEET[c] || c);
const dedup = (s) => s.replace(/(.)\1+/g, '$1');
const STRONG_D = STRONG.map(dedup).filter((w) => w.length >= 4);
// Innocent words that contain a strong word ("therapist", "Scunthorpe") are removed before checking.
const SAFE = ['scunthorpe', 'shiitake', 'therapist', 'cockatoo', 'peacock', 'hancock', 'hitchcock', 'shitake', 'sussex', 'essex', 'middlesex', 'cockpit', 'dickens', 'grapes', 'skyscraper', 'scraper', 'drape', 'analyst', 'analog', 'cocktail', 'matsushita', 'pussycat', 'titan', 'xxl'];
const WHOLE_SET = new Set(WHOLE);
const two = (s) => s.replace(/(.)\1{2,}/g, '$1$1'); // "asssss" -> "ass", but "bob" stays "bob"

function isBad(text) {
  const b = base(text);
  let squash = b.replace(/[^a-z]/g, '');
  SAFE.forEach((w) => { squash = squash.split(w).join('-'); });
  squash = squash.replace(/-/g, '');
  if (!squash) return false;
  const sd = dedup(squash);
  if (STRONG.some((w) => squash.includes(w)) || STRONG_D.some((w) => sd.includes(w))) return true;
  const words = b.split(/[^a-z]+/).filter(Boolean);
  if (words.some((w) => WHOLE_SET.has(w) || WHOLE_SET.has(two(w)) || WHOLE_SET.has(dedup(w)) && dedup(w).length >= 4)) return true;
  // whole name squashed together, e.g. "a.s.s"
  return WHOLE_SET.has(squash) || WHOLE_SET.has(two(squash));
}

// Returns a safe display name, or null if the name isn't allowed.
function cleanName(name) {
  const n = String(name || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!n) return '';
  return isBad(n) ? null : n;
}

// Stars out bad words in a chat message.
function censor(text) {
  const t = String(text || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  if (!isBad(t)) return t;
  const words = t.split(' ');
  if (!words.some(isBad)) return '★★★'; // spread across words ("f u c k") — hide the whole line
  return words.map((w) => (isBad(w) ? '★'.repeat(Math.min(6, Math.max(3, w.length))) : w)).join(' ');
}

module.exports = { isBad, cleanName, censor };
