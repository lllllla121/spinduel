// Content for the second batch of game modes. Edit freely.

// ---------- HIGHER OR LOWER ----------
// Values are rounded and approximate. Pairs are only ever made from items that differ by 20%+,
// so small inaccuracies can't flip an answer.
const HL = [
  { cat: 'Population', unit: 'million people', fmt: (v) => (v >= 10 ? Math.round(v) : v) + ' million', items: [
    ['India', 1441], ['China', 1425], ['United States', 341], ['Indonesia', 279], ['Pakistan', 245], ['Nigeria', 229],
    ['Brazil', 217], ['Bangladesh', 174], ['Russia', 144], ['Mexico', 129], ['Japan', 123], ['Philippines', 119],
    ['Egypt', 114], ['Vietnam', 99], ['Germany', 84], ['Thailand', 72], ['United Kingdom', 68], ['Italy', 59],
    ['South Korea', 52], ['Spain', 48], ['Argentina', 46], ['Canada', 40], ['Australia', 27], ['Chile', 20],
    ['Netherlands', 18], ['Sweden', 10.6], ['Switzerland', 8.9], ['Norway', 5.5], ['New Zealand', 5.2],
    ['Jamaica', 2.8], ['Iceland', 0.39] ] },
  { cat: 'Height', unit: 'metres', fmt: (v) => v + ' m', items: [
    ['Burj Khalifa', 828], ['Shanghai Tower', 632], ['CN Tower', 553], ['Taipei 101', 508], ['Empire State Building', 443],
    ['Eiffel Tower', 330], ['The Shard', 310], ['Golden Gate Bridge (towers)', 227], ['Space Needle', 184],
    ['Washington Monument', 169], ['Great Pyramid of Giza', 139], ['Sydney Harbour Bridge', 134],
    ['Big Ben (Elizabeth Tower)', 96], ['Leaning Tower of Pisa', 56], ['Niagara Falls (Horseshoe Falls)', 51],
    ['Christ the Redeemer (with pedestal)', 38], ['Angel Falls', 979] ] },
  { cat: 'Top speed', unit: 'km/h', fmt: (v) => v + ' km/h', items: [
    ['Peregrine falcon (diving)', 320], ['Cheetah', 110], ['Pronghorn', 88], ['Lion', 80], ['Greyhound', 72],
    ['Kangaroo', 70], ['Grizzly bear', 56], ['House cat', 48], ['Usain Bolt (top speed)', 44], ['Elephant', 40],
    ['Squirrel', 20], ['Chicken', 14], ['Sloth', 0.27], ['Garden snail', 0.05] ] },
];

// ---------- SPELLING BEE ----------
const SPELL = [
  ['accommodate', 'To provide room or space for someone'], ['rhythm', 'A regular, repeated pattern of sound or movement'],
  ['necessary', 'Needed; required'], ['separate', 'To divide or keep apart'], ['definitely', 'Without any doubt'],
  ['embarrass', 'To make someone feel awkward or ashamed'], ['conscience', 'Your inner sense of right and wrong'],
  ['occurrence', 'Something that happens'], ['privilege', 'A special right or advantage'],
  ['millennium', 'A period of one thousand years'], ['questionnaire', 'A written set of questions'],
  ['mischievous', 'Playfully causing trouble'], ['pharaoh', 'A ruler of ancient Egypt'],
  ['silhouette', 'A dark outline against a lighter background'], ['camouflage', 'A disguise that helps something blend in'],
  ['restaurant', 'A place where you buy and eat meals'], ['february', 'The second month of the year'],
  ['wednesday', 'The day after Tuesday'], ['library', 'A place where you borrow books'],
  ['broccoli', 'A green vegetable with tree-like florets'], ['cinnamon', 'A sweet brown spice made from tree bark'],
  ['pneumonia', 'An infection of the lungs'], ['receive', 'To be given something'], ['believe', 'To accept something as true'],
  ['weird', 'Strange or unusual'], ['neighbor', 'A person who lives near you'], ['beautiful', 'Very pleasing to look at'],
  ['tomorrow', 'The day after today'], ['government', 'The group of people who run a country'],
  ['environment', 'The natural world around us'], ['lightning', 'A flash of electricity in the sky during a storm'],
  ['calendar', 'A chart showing the days and months of a year'], ['guarantee', 'A firm promise'],
  ['humorous', 'Funny'], ['maintenance', 'Keeping something in good working order'],
  ['noticeable', 'Easy to see or notice'], ['occasionally', 'Now and then; sometimes'],
  ['parallel', 'Side by side and never meeting'], ['recommend', 'To suggest something as good'],
  ['schedule', 'A plan that lists times for events'], ['vacuum', 'A space with no air in it'],
  ['xylophone', 'An instrument with wooden bars you hit with mallets'], ['zucchini', 'A long green summer squash'],
  ['handkerchief', 'A small cloth for wiping your nose'], ['chandelier', 'A fancy hanging light with many branches'],
  ['entrepreneur', 'A person who starts their own business'], ['onomatopoeia', 'A word that imitates a sound, like "buzz"'],
  ['bureaucracy', 'A system run by many officials and rules'], ['exaggerate', 'To make something seem bigger than it is'],
  ['acquaintance', 'A person you know a little'], ['psychology', 'The study of the mind and behaviour'],
];

// ---------- WIKI RACE ----------
// [start article, target article] — exact English Wikipedia titles.
const WIKI = [
  ['Pizza', 'Albert Einstein'], ['Cat', 'Roman Empire'], ['Basketball', 'Volcano'], ['Minecraft', 'Ancient Egypt'],
  ['Coffee', 'World War II'], ['Chess', 'Pacific Ocean'], ['Lego', 'Moon'], ['Penguin', 'Leonardo da Vinci'],
  ['Hamburger', 'Jupiter'], ['Skateboarding', 'William Shakespeare'], ['Banana', 'Tokyo'], ['Guitar', 'Mars'],
  ['Chocolate', 'Isaac Newton'], ['Tiger', 'New York City'], ['Bicycle', 'Great Wall of China'],
  ['Dinosaur', 'Internet'], ['Sushi', 'Napoleon'], ['Volcano', 'Olympic Games'], ['Taylor Swift', 'Mount Everest'],
];

module.exports = { HL, SPELL, WIKI };
