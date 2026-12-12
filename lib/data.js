// Content for the game modes. Edit freely — add prompts, words or logos.

// ---------- RARE ANSWERS (Krillion-style) ----------
// Tiers: c = common (10), u = uncommon (25), r = rare (50), l = legendary (100)
// "a|b" means a and b are accepted spellings of the same answer.
const RARE_PROMPTS = [
  { q: 'Name a fruit', c: 'apple,banana,orange,strawberry,grape,mango,pineapple,watermelon',
    u: 'peach,pear,cherry,blueberry,kiwi,lemon,lime,raspberry,plum,coconut,grapefruit,papaya,cantaloupe,apricot,blackberry,pomegranate',
    r: 'fig,nectarine,guava,passion fruit|passionfruit,lychee|litchi,dragon fruit|dragonfruit|pitaya,persimmon,tangerine,clementine,cranberry,date,honeydew,avocado,tomato,mandarin,kumquat,gooseberry',
    l: 'durian,rambutan,mangosteen,jackfruit,starfruit|star fruit|carambola,quince,loquat,soursop,feijoa,cherimoya,salak,longan,ugli fruit,mulberry,elderberry,boysenberry,huckleberry,physalis,tamarind,breadfruit,plantain,acai,yuzu,pawpaw' },
  { q: 'Name a country in Europe', c: 'france,germany,spain,italy,england,united kingdom|uk|britain|great britain',
    u: 'portugal,greece,ireland,netherlands|holland,switzerland,sweden,norway,poland,russia,belgium,austria,denmark,scotland,ukraine,finland',
    r: 'iceland,czech republic|czechia,hungary,romania,croatia,serbia,bulgaria,wales,slovakia,slovenia,estonia,latvia,lithuania,belarus,albania,luxembourg,bosnia|bosnia and herzegovina,monaco,malta,cyprus,turkey',
    l: 'andorra,liechtenstein,san marino,vatican city|vatican|holy see,moldova,montenegro,north macedonia|macedonia,kosovo' },
  { q: 'Name an animal that lives in the ocean', c: 'shark,whale,dolphin,fish,octopus,jellyfish',
    u: 'seal,turtle|sea turtle,crab,starfish|sea star,squid,lobster,stingray|ray,orca|killer whale,clownfish,seahorse,eel,shrimp',
    r: 'walrus,manatee,sea lion,sea urchin,narwhal,swordfish,tuna,barracuda,manta ray,hammerhead|hammerhead shark,pufferfish|blowfish,coral,anemone|sea anemone,sea otter,krill,plankton,oyster,clam,mussel,beluga',
    l: 'dugong,nudibranch,anglerfish,cuttlefish,sea cucumber,sea slug,oarfish,sunfish|mola,blobfish,hagfish,lamprey,isopod,vampire squid,sea pig,coelacanth,marlin,wrasse,grouper,moray|moray eel,barnacle,nautilus,lanternfish,sea dragon|leafy sea dragon,sea spider' },
  { q: 'Name a sport', c: 'soccer|football,basketball,baseball,tennis,american football,hockey|ice hockey',
    u: 'golf,volleyball,swimming,cricket,rugby,boxing,badminton,track|track and field|athletics,wrestling,skiing,gymnastics,table tennis|ping pong,lacrosse,softball',
    r: 'cycling,surfing,skateboarding,snowboarding,fencing,rowing,archery,water polo,handball,karate,judo,mma,bowling,darts,diving,figure skating,polo,curling',
    l: 'sepak takraw,hurling,kabaddi,bandy,korfball,pickleball,squash,bobsled|bobsleigh,luge,skeleton,biathlon,jai alai,quidditch,ultimate frisbee|ultimate,netball,croquet,sumo,triathlon,decathlon,canoeing,kayaking,orienteering,shuffleboard,cornhole,racquetball,dodgeball,chess boxing,underwater hockey' },
  { q: 'Name a color', c: 'red,blue,green,yellow,purple,orange,black,white,pink',
    u: 'brown,gray|grey,teal,turquoise,violet,indigo,magenta,cyan,gold,silver,navy,maroon,beige',
    r: 'lavender,crimson,scarlet,lime,olive,coral,peach,burgundy,tan,mint,salmon,aqua,ivory,khaki,lilac,mauve,amber,emerald,ruby,sapphire,charcoal,cream',
    l: 'chartreuse,vermilion,cerulean,periwinkle,puce,fuchsia,ochre,sienna,umber,taupe,mahogany,cobalt,viridian,celadon,aubergine,sepia,ecru,cerise,heliotrope,gamboge,carmine,wenge,zaffre,vantablack,eggshell' },
  { q: 'Name a planet, moon or dwarf planet', c: 'earth,mars,jupiter,saturn,moon',
    u: 'venus,mercury,neptune,uranus,pluto',
    r: 'titan,europa,io,ganymede,callisto,phobos,deimos,ceres,triton,enceladus,charon',
    l: 'eris,haumea,makemake,sedna,miranda,oberon,titania,ariel,umbriel,mimas,rhea,dione,tethys,iapetus,hyperion,phoebe,nereid,proteus,amalthea,gonggong,quaoar,orcus' },
  { q: 'Name a vegetable', c: 'carrot,broccoli,potato,lettuce,tomato,onion,corn',
    u: 'spinach,cucumber,pepper|bell pepper,celery,cabbage,pea|peas,green beans|beans|green bean,cauliflower,zucchini,mushroom,garlic,pumpkin,sweet potato',
    r: 'asparagus,kale,eggplant|aubergine,radish,beet|beetroot,brussels sprouts|brussels sprout|brussel sprouts,artichoke,leek,squash,okra,turnip,parsnip,yam,bok choy',
    l: 'kohlrabi,rutabaga|swede,jicama,celeriac,fennel,chard|swiss chard,endive,radicchio,arugula|rocket,watercress,daikon,taro,cassava,salsify,romanesco,shallot,scallion,collard greens|collards,mustard greens,edamame,bamboo shoots,lotus root,burdock,fiddlehead,sunchoke|jerusalem artichoke,chayote,bitter melon' },
  { q: 'Name a musical instrument', c: 'guitar,piano,drums|drum,violin,flute',
    u: 'trumpet,saxophone|sax,bass|bass guitar,cello,clarinet,harp,ukulele,keyboard,trombone,harmonica,tuba,xylophone,banjo',
    r: 'oboe,bassoon,french horn|horn,viola,double bass,accordion,tambourine,triangle,mandolin,bagpipes,synthesizer|synth,organ,recorder,piccolo,cymbals,marimba,glockenspiel,kazoo',
    l: 'theremin,sitar,didgeridoo,hurdy gurdy,lute,harpsichord,bouzouki,balalaika,shamisen,koto,erhu,tabla,djembe,steelpan|steel drum,kalimba,ocarina,zither,dulcimer,sousaphone,euphonium,celesta,cajon,guzheng,oud,bodhran,bandoneon,mellophone,vibraphone,castanets,cowbell' },
  { q: 'Name a dog breed', c: 'labrador|labrador retriever|lab,golden retriever,german shepherd,bulldog,poodle,chihuahua,pug',
    u: 'beagle,husky|siberian husky,rottweiler,dachshund,corgi,pitbull|pit bull,boxer,shih tzu,dalmatian,border collie,great dane,yorkie|yorkshire terrier',
    r: 'doberman,french bulldog,pomeranian,maltese,bichon frise|bichon,cocker spaniel,greyhound,saint bernard|st bernard,mastiff,akita,shiba inu|shiba,chow chow,samoyed,bernese mountain dog,australian shepherd,collie,schnauzer,jack russell,bloodhound,basset hound,whippet,newfoundland,cavalier king charles spaniel,weimaraner,pointer,sheepdog|old english sheepdog',
    l: 'xoloitzcuintli|xolo,basenji,komondor,puli,borzoi,saluki,vizsla,ridgeback|rhodesian ridgeback,leonberger,kuvasz,affenpinscher,papillon,keeshond,schipperke,lagotto romagnolo,otterhound,bergamasco,catahoula,malinois|belgian malinois,shar pei,pekingese,lhasa apso,tibetan mastiff,dogue de bordeaux,cane corso,dingo,chinook,briard,beauceron,azawakh' },
  { q: 'Name a dinosaur (or prehistoric reptile)', c: 't rex|trex|tyrannosaurus|tyrannosaurus rex,triceratops,velociraptor|raptor,stegosaurus,brachiosaurus',
    u: 'pterodactyl,spinosaurus,ankylosaurus,diplodocus,brontosaurus,allosaurus,parasaurolophus',
    r: 'iguanodon,pachycephalosaurus,dilophosaurus,carnotaurus,apatosaurus,giganotosaurus,archaeopteryx,compsognathus,gallimimus,deinonychus,pteranodon,mosasaurus,plesiosaurus,argentinosaurus,therizinosaurus,utahraptor,baryonyx,oviraptor,styracosaurus,protoceratops',
    l: 'microraptor,maiasaura,troodon,coelophysis,herrerasaurus,edmontosaurus,corythosaurus,amargasaurus,kentrosaurus,dreadnoughtus,suchomimus,yutyrannus,nodosaurus,borealopelta,sinosauropteryx,irritator,majungasaurus,ceratosaurus,megalosaurus,mamenchisaurus,psittacosaurus,pachyrhinosaurus,quetzalcoatlus,eoraptor,nigersaurus' },
  { q: 'Name a pizza topping', c: 'pepperoni,cheese,mushroom,sausage,olive|olives,pineapple',
    u: 'ham,bacon,onion,green pepper|peppers|pepper|green peppers,chicken,spinach,tomato,jalapeno,beef,basil',
    r: 'anchovy|anchovies,artichoke,garlic,salami,mozzarella,feta,prosciutto,sun dried tomato|sun dried tomatoes,bbq chicken,meatball,corn,arugula,ricotta,parmesan,pesto,egg',
    l: 'truffle,caper|capers,fig|figs,goat cheese,eggplant,broccoli,shrimp,tuna,kale,potato,pear,honey,chorizo,nduja,gorgonzola,clam|clams,zucchini,banana pepper|banana peppers,pickle|pickles,hot honey,buffalo chicken,kimchi,brussels sprouts,walnut|walnuts,salmon' },
  { q: 'Name something you find in a kitchen', c: 'fridge|refrigerator,oven,stove,sink,microwave,toaster,knife',
    u: 'spoon,fork,plate,cup,pan,pot,blender,dishwasher,kettle,bowl,cutting board,spatula,table',
    r: 'whisk,ladle,colander,cabinet,cupboard,apron,oven mitt,tongs,grater,peeler,rolling pin,freezer,coffee maker,measuring cup,mug,can opener,timer,sponge',
    l: 'mandoline,zester,mortar and pestle|mortar,pestle,sieve,garlic press,pizza cutter,salad spinner,baster,ramekin,trivet,dutch oven,wok,skillet,cleaver,food processor,stand mixer,thermometer,funnel,corkscrew,nutcracker,breadbox,spice rack,pressure cooker,air fryer,rice cooker,slow cooker,splatter guard' },
  { q: 'Name a US state', c: 'california,texas,florida,new york',
    u: 'ohio,washington,georgia,nevada,arizona,illinois,michigan,colorado,hawaii,alaska,oregon,pennsylvania,new jersey,virginia,massachusetts',
    r: 'north carolina,south carolina,tennessee,kentucky,louisiana,alabama,mississippi,utah,minnesota,wisconsin,indiana,missouri,oklahoma,kansas,iowa,nebraska,maryland,connecticut,maine',
    l: 'vermont,new hampshire,rhode island,delaware,west virginia,montana,idaho,wyoming,north dakota,south dakota,new mexico,arkansas' },
  { q: 'Name a bird', c: 'eagle,pigeon,parrot,penguin,owl,crow,chicken',
    u: 'robin,sparrow,hawk,duck,flamingo,seagull|gull,blue jay,cardinal,hummingbird,ostrich,swan,turkey,peacock,goose,woodpecker',
    r: 'falcon,pelican,toucan,crane,heron,raven,vulture,stork,emu,kiwi,magpie,finch,canary,dove,kingfisher,albatross,puffin,cockatoo,macaw,condor,swallow,starling,quail',
    l: 'shoebill,cassowary,hoatzin,kakapo,lyrebird,secretary bird,bowerbird,oxpecker,booby|blue footed booby,frigatebird,nightjar,potoo,tern,plover,sandpiper,warbler,wren,nuthatch,grebe,cormorant,ibis,spoonbill,hornbill,roadrunner,kookaburra,bee eater,oriole,tanager,lorikeet,quetzal,rhea,dodo' },
  { q: 'Name a type of cheese', c: 'cheddar,mozzarella,swiss,american,parmesan',
    u: 'brie,gouda,feta,provolone,pepper jack,monterey jack,cream cheese,blue cheese,ricotta,colby',
    r: 'camembert,gruyere,havarti,goat cheese|chevre,mascarpone,manchego,gorgonzola,halloumi,cottage cheese,stilton,roquefort,edam,emmental,burrata,muenster,pecorino,asiago,paneer,queso fresco',
    l: 'taleggio,comte,raclette,jarlsberg,limburger,epoisses,reblochon,fontina,wensleydale,red leicester,double gloucester,caerphilly,leerdammer,oaxaca,cotija,labneh,stracciatella,scamorza,gjetost|brunost,casu marzu,port salut,boursin,cambozola,appenzeller' },
  { q: 'Name a video game console', c: 'playstation|ps1,xbox,nintendo switch|switch,wii,playstation 5|ps5,playstation 4|ps4',
    u: 'nintendo ds|ds,game boy|gameboy,nes,snes|super nintendo,xbox 360,nintendo 64|n64,playstation 2|ps2,playstation 3|ps3,xbox one,steam deck',
    r: 'gamecube,wii u,3ds,psp,ps vita|vita,sega genesis|genesis|mega drive,game boy advance|gba,game boy color,xbox series x,switch 2,dreamcast,atari 2600|atari',
    l: 'sega saturn|saturn,virtual boy,n gage,neo geo,turbografx|turbografx 16|pc engine,3do,atari jaguar|jaguar,colecovision,intellivision,magnavox odyssey|odyssey,game gear,master system,ouya,wonderswan,atari lynx|lynx,playdate,cd i,pippin,nomad,sega cd,32x,vectrex' },
];

const TIER_POINTS = { c: 10, u: 25, r: 50, l: 100 };
const TIER_NAMES = { c: 'Shallow', u: 'Reef', r: 'Twilight', l: 'Abyss' };

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(a|an|the) /, '');
}

// Build lookup: prompt index -> Map(normalized -> {tier, canon})
const RARE_INDEX = RARE_PROMPTS.map((p) => {
  const m = new Map();
  for (const tier of ['c', 'u', 'r', 'l']) {
    for (const entry of p[tier].split(',')) {
      const forms = entry.split('|').map(norm);
      const canon = entry.split('|')[0];
      for (const f of forms) {
        const key = f.replace(/ /g, '');
        if (!m.has(key)) m.set(key, { tier, canon });
      }
    }
  }
  return m;
});

function judgeRare(promptIdx, answer) {
  const m = RARE_INDEX[promptIdx];
  const n = norm(answer).replace(/ /g, '');
  if (!n) return null;
  const tries = [n];
  if (n.endsWith('es')) tries.push(n.slice(0, -2));
  if (n.endsWith('s')) tries.push(n.slice(0, -1));
  if (n.endsWith('ies')) tries.push(n.slice(0, -3) + 'y');
  tries.push(n + 's');
  for (const t of tries) if (m.has(t)) return m.get(t);
  return null;
}

// ---------- WORD DUEL (Wordle-style) ----------
const WORDS = (`about above actor acute adapt admit adopt adult after again agent agree ahead alarm album alert alien align alike alive allow alone along alter amber among angel anger angle angry ankle apart apple apply arena argue arise armor array arrow aside asset audio audit avoid awake award aware awful bacon badge badly baker basic basin batch beach beard beast begin being belly below bench berry birth black blade blame blank blast blaze blend bless blind blink block blood bloom board boast bonus boost booth bound brain brake brand brave bread break breed brick bride brief bring broad broke brown brush build bunch burst buyer cabin cable camel candy canoe cargo carry catch cause chain chair chalk champ chaos charm chart chase cheap check cheek cheer chess chest chick chief child chill choir chord civic claim clash class clean clear clerk click cliff climb clock close cloth cloud clown coach coast cobra comet coral couch could count court cover crack craft crane crash crate crazy cream creek crime crisp crowd crown crude cruel crush curve cycle daily dance dealt death debut decay delay dense depth diary dirty disco ditch dizzy dodge doing donut doubt dough draft drain drama drank dream dress dried drift drill drink drive drone eager eagle early earth eight elbow elder elite email empty enemy enjoy enter entry equal error essay event every exact exist extra fable faint fairy faith false fancy feast fence fever fiber field fiery fifty fight final first flame flash fleet flesh float flock flood floor flour fluid flute focus force forge forth forty forum found frame fresh front frost fruit fully funny gamer genre ghost giant given glass globe glory glove goose grace grade grain grand grant grape graph grass great greed green greet grill grind group grove guard guess guest guide habit happy harsh haunt heart heavy hedge hello hippo hobby honey horse hotel hound house human humor hurry ideal image index inner input irony issue ivory jelly jewel joint joker jolly judge juice jumbo kayak knife knock label laser later laugh layer learn lemon level light limit linen liver llama local lodge logic lotus lucky lunar lunch magic major maker mango maple march marsh match mayor medal melon mercy merit metal meter might minor mixer model moist money month moose moral motor mount mouse mouth movie muddy music naive nerve never night ninja noble noise north novel nurse ocean offer often olive onion opera orbit order organ other otter outer owner oxide paint panda panel panic paper party pasta patch pause peace peach pearl pedal penny phase phone photo piano piece pilot pinch pixel pizza place plain plane plant plate plaza point polar porch pouch pound power press price pride prime print prize proof proud prune pulse punch puppy purse quest quick quiet quilt quite quota radar radio raise rally ranch range rapid raven reach react ready realm rebel reign relax reply rhyme rider ridge rifle right rigid rival river roast robin robot rocky rouge rough round route royal rugby ruler rumor rural salad salon sauce scale scare scarf scene scent scoop score scout scrap screw sense serve seven shade shake shape share shark sharp sheep sheet shelf shell shift shine shirt shock shoot shore short shout shrug sight silly since skate skill skirt skull slate sleep slice slide slope smart smell smile smoke snack snake sneak solar solid solve sound south space spare spark speak speed spell spend spice spike spine spoon sport spray squad stack staff stage stain stair stake stamp stand stare start state steak steam steel steep stick still sting stock stone stool storm story stove straw strip stuck study style sugar suite sunny super surge swamp swear sweat sweep sweet swift swing sword table taste teach teeth tempo thank theme thick thief thing think third thorn three throw thumb tiger tight timer tired title toast token tooth topic torch total touch tough tower toxic trace track trade trail train trash treat trend trial tribe trick troop truck truly trunk trust truth tulip tutor twist ultra uncle under union unity until upper upset urban usage usual vague valid value vapor vault venue verse video vigor viral virus visit vital vivid vocal voice wagon waste watch water whale wheat wheel where which while white whole width witch woman world worry worth would wound wrist write wrong yacht yield young youth zebra`).split(/\s+/);

function wordleMarks(guess, answer) {
  const res = Array(5).fill('b');
  const counts = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) res[i] = 'g';
    else counts[answer[i]] = (counts[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === 'g') continue;
    if (counts[guess[i]] > 0) { res[i] = 'y'; counts[guess[i]]--; }
  }
  return res;
}

// ---------- NAME THE LOGO ----------
// Slugs from the open Simple Icons library (simpleicons.org), loaded from a CDN at play time.
const LOGOS = [
  ['spotify', 'Spotify'], ['netflix', 'Netflix'], ['youtube', 'YouTube'], ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'], ['discord', 'Discord'], ['reddit', 'Reddit'], ['snapchat', 'Snapchat'],
  ['pinterest', 'Pinterest'], ['twitch', 'Twitch'], ['steam', 'Steam'], ['android', 'Android'],
  ['google', 'Google'], ['apple', 'Apple'], ['tesla', 'Tesla'], ['bmw', 'BMW'], ['ferrari', 'Ferrari'],
  ['volkswagen', 'Volkswagen'], ['audi', 'Audi'], ['toyota', 'Toyota'], ['honda', 'Honda'], ['shell', 'Shell'],
  ['airbnb', 'Airbnb'], ['uber', 'Uber'], ['github', 'GitHub'], ['whatsapp', 'WhatsApp'], ['telegram', 'Telegram'],
  ['paypal', 'PayPal'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['adidas', 'Adidas'], ['puma', 'Puma'],
  ['mcdonalds', "McDonald's"], ['starbucks', 'Starbucks'], ['burgerking', 'Burger King'], ['kfc', 'KFC'],
  ['ikea', 'IKEA'], ['samsung', 'Samsung'], ['sony', 'Sony'], ['intel', 'Intel'], ['nvidia', 'NVIDIA'],
  ['ubisoft', 'Ubisoft'], ['epicgames', 'Epic Games'], ['roblox', 'Roblox'], ['playstation', 'PlayStation'],
  ['firefoxbrowser', 'Firefox'], ['googlechrome', 'Google Chrome'], ['duolingo', 'Duolingo'], ['nike', 'Nike'],
  ['cocacola', 'Coca-Cola'], ['redbull', 'Red Bull'], ['x', 'X'], ['threads', 'Threads'], ['porsche', 'Porsche'],
  ['lamborghini', 'Lamborghini'], ['chevrolet', 'Chevrolet'], ['ford', 'Ford'], ['nissan', 'Nissan'],
  ['hyundai', 'Hyundai'], ['spacex', 'SpaceX'], ['nasa', 'NASA'], ['unity', 'Unity'], ['blender', 'Blender'],
  ['figma', 'Figma'], ['zoom', 'Zoom'], ['dropbox', 'Dropbox'], ['wikipedia', 'Wikipedia'], ['facebook', 'Facebook'],
  ['messenger', 'Messenger'], ['fortnite', 'Fortnite'],
];

module.exports = { RARE_PROMPTS, TIER_POINTS, TIER_NAMES, judgeRare, WORDS, wordleMarks, LOGOS };
