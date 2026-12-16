// Content for the third batch of game modes. Edit freely.

// ---------- PIN THE CITY ---------- [name, country, latitude, longitude]
const CITIES = [
  ['Tokyo', 'Japan', 35.68, 139.69], ['New York', 'USA', 40.71, -74.01], ['London', 'UK', 51.51, -0.13],
  ['Paris', 'France', 48.86, 2.35], ['Sydney', 'Australia', -33.87, 151.21], ['Rio de Janeiro', 'Brazil', -22.91, -43.17],
  ['Cairo', 'Egypt', 30.04, 31.24], ['Moscow', 'Russia', 55.76, 37.62], ['Mumbai', 'India', 19.08, 72.88],
  ['Beijing', 'China', 39.9, 116.41], ['Los Angeles', 'USA', 34.05, -118.24], ['Mexico City', 'Mexico', 19.43, -99.13],
  ['Buenos Aires', 'Argentina', -34.6, -58.38], ['Cape Town', 'South Africa', -33.92, 18.42], ['Nairobi', 'Kenya', -1.29, 36.82],
  ['Lagos', 'Nigeria', 6.52, 3.38], ['Istanbul', 'Turkey', 41.01, 28.98], ['Dubai', 'UAE', 25.2, 55.27],
  ['Singapore', 'Singapore', 1.35, 103.82], ['Bangkok', 'Thailand', 13.76, 100.5], ['Seoul', 'South Korea', 37.57, 126.98],
  ['Toronto', 'Canada', 43.65, -79.38], ['Vancouver', 'Canada', 49.28, -123.12], ['Chicago', 'USA', 41.88, -87.63],
  ['Miami', 'USA', 25.76, -80.19], ['Lima', 'Peru', -12.05, -77.04], ['Bogotá', 'Colombia', 4.71, -74.07],
  ['Santiago', 'Chile', -33.45, -70.67], ['Reykjavík', 'Iceland', 64.15, -21.94], ['Oslo', 'Norway', 59.91, 10.75],
  ['Rome', 'Italy', 41.9, 12.5], ['Madrid', 'Spain', 40.42, -3.7], ['Berlin', 'Germany', 52.52, 13.4],
  ['Athens', 'Greece', 37.98, 23.73], ['New Delhi', 'India', 28.61, 77.21], ['Jakarta', 'Indonesia', -6.21, 106.85],
  ['Manila', 'Philippines', 14.6, 120.98], ['Auckland', 'New Zealand', -36.85, 174.76], ['Honolulu', 'USA', 21.31, -157.86],
  ['Anchorage', 'USA', 61.22, -149.9], ['Havana', 'Cuba', 23.11, -82.37], ['Tehran', 'Iran', 35.69, 51.39],
  ['Kyiv', 'Ukraine', 50.45, 30.52], ['Lisbon', 'Portugal', 38.72, -9.14], ['Perth', 'Australia', -31.95, 115.86],
];

// ---------- HANGMAN DUEL ---------- used when a player doesn't pick a word in time
const HANG_WORDS = ['rocket', 'planet', 'guitar', 'pirate', 'jungle', 'castle', 'dragon', 'wizard', 'puzzle', 'banana',
  'window', 'galaxy', 'pumpkin', 'penguin', 'volcano', 'diamond', 'thunder', 'mermaid', 'tornado', 'popcorn', 'unicorn',
  'hamster', 'octopus', 'rainbow', 'chicken', 'monster', 'backpack', 'elephant', 'dinosaur', 'sandwich', 'skeleton',
  'airplane', 'treasure', 'vampire', 'snowman', 'cactus', 'zombie', 'island', 'candle', 'marble'];

module.exports = { CITIES, HANG_WORDS };
