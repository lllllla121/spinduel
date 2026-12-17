// Rare Answers (Krillion-style), upgraded:
// - lots more prompts, never repeated within a match
// - typo-tolerant list matching
// - answers that aren't on the list are checked against Wikipedia, so almost any
//   correct answer counts (and an unlisted correct answer is rare, so it scores big)
const D = require('./data');

// Tiers: c = common (10), u = uncommon (25), r = rare (50), l = legendary (100). "a|b" = same answer.
// Prompts with Wikipedia patterns need no legendary list: any other correct answer Wikipedia confirms scores as legendary.
// w = patterns a Wikipedia summary must ALL match to accept an unlisted answer; n = patterns that reject it;
// h = words to add in brackets when Wikipedia's page is ambiguous, e.g. "Mercury (planet)".
const NEW = [
  { q: 'Name a mammal', c: 'dog,cat,lion,tiger,elephant,horse,cow,bear,monkey,human',
    u: 'giraffe,zebra,wolf,fox,rabbit,mouse,rat,pig,sheep,goat,deer,kangaroo,koala,panda,gorilla,whale,dolphin,bat,squirrel,hippo|hippopotamus,rhino|rhinoceros,camel,cheetah,leopard',
    r: 'otter,badger,beaver,hedgehog,raccoon,skunk,moose,elk,bison,buffalo,llama,alpaca,sloth,anteater,armadillo,chimpanzee,orangutan,lemur,hyena,jaguar,lynx,mole,porcupine,ferret,weasel,walrus,seal,manatee,platypus,opossum|possum,wombat,meerkat,chipmunk,hamster,gerbil,guinea pig,reindeer|caribou,yak,donkey,mule',
    w: [/mammal|rodent|primate|carnivoran|marsupial|ungulate|\bbats?\b|cetacean|monotreme|\bdeer\b|antelope/, /species|genus|family|order|subfamily|animal/], n: [/film|band|album|song|team|character|company|brand|mascot/], h: ['animal', 'mammal'] },
  { q: 'Name a reptile or amphibian', c: 'snake,lizard,turtle,frog,crocodile,alligator',
    u: 'toad,tortoise,iguana,gecko,chameleon,salamander,newt,python,cobra,rattlesnake,komodo dragon',
    r: 'axolotl,anaconda,boa|boa constrictor,viper,king cobra,gila monster,monitor lizard,bearded dragon,skink,caiman,gharial,tree frog,poison dart frog,bullfrog,sea turtle,box turtle,snapping turtle,garter snake,black mamba|mamba,horned lizard',
    w: [/reptile|amphibian|lizard|snake|turtle|tortoise|frog|toad|salamander|newt|crocodil|squamate|caecilian|serpent/, /species|genus|family|order|animal/], n: [/film|band|album|song|team|character|company|brand/], h: ['animal', 'reptile'] },
  { q: 'Name an insect or bug', c: 'ant,bee,fly,butterfly,spider,mosquito',
    u: 'beetle,ladybug|ladybird,grasshopper,cockroach|roach,wasp,dragonfly,moth,cricket,flea,caterpillar,termite,tick,hornet,firefly',
    r: 'praying mantis|mantis,stick insect|stick bug,centipede,millipede,scorpion,earwig,louse|lice,aphid,cicada,locust,bumblebee,silverfish,stink bug,water strider,weevil,gnat,horsefly,dung beetle,scarab,tarantula,daddy long legs',
    w: [/insect|beetle|arachnid|spider|\bflies\b|\bfly\b|moth|butterfly|\bants?\b|\bbees?\b|wasp|bug|arthropod|centipede|millipede|scorpion|\bmites?\b|\bticks?\b/, /species|genus|family|order|suborder|insect|animal/], n: [/film|band|album|song|team|character|company|software/], h: ['insect'] },
  { q: 'Name a flower', c: 'rose,tulip,daisy,sunflower,lily',
    u: 'orchid,daffodil,lavender,carnation,poppy,dandelion,lotus,violet,marigold,hibiscus,iris,peony,chrysanthemum',
    r: 'magnolia,lilac,jasmine,gardenia,azalea,begonia,dahlia,geranium,hydrangea,pansy,petunia,snapdragon,zinnia,camellia,cherry blossom,bluebell,buttercup,forget me not,morning glory,sweet pea,gladiolus,freesia,aster,cosmos,crocus,hyacinth,lily of the valley',
    w: [/flower|flowering|bloom|blossom|ornamental|garden plant|perennial|annual plant|bulb/], n: [/film|band|album|song|company|character|team/], h: ['flower', 'plant'] },
  { q: 'Name a type of tree', c: 'oak,pine,maple,palm|palm tree,apple tree',
    u: 'birch,willow,cherry tree,christmas tree,spruce,fir,cedar,redwood,elm,ash,banana tree,coconut tree,orange tree',
    r: 'sequoia,beech,poplar,aspen,cypress,sycamore,magnolia,eucalyptus,baobab,bamboo,juniper,hemlock,larch,chestnut,walnut,hickory,dogwood,cottonwood,mahogany,olive tree,lemon tree,fig tree,weeping willow,bonsai',
    w: [/\btrees?\b|conifer|deciduous|evergreen|shrub/, /species|genus|family|plant|tree/], n: [/film|band|album|song|company|character|team/], h: ['tree', 'plant'] },
  { q: 'Name a herb or spice', c: 'salt,pepper,garlic,basil,cinnamon,oregano',
    u: 'paprika,cumin,ginger,thyme,rosemary,parsley,mint,chili|chili powder,nutmeg,turmeric,dill,cilantro|coriander,curry|curry powder,sage,bay leaf',
    r: 'cloves|clove,cardamom,saffron,vanilla,allspice,cayenne,tarragon,chives,fennel,mustard,star anise|anise,lemongrass,marjoram,chipotle,smoked paprika,garam masala,italian seasoning,celery salt,onion powder,garlic powder,red pepper flakes',
    w: [/herb|spice|seasoning|condiment|culinary|flavou?r|aromatic|cooking|herbal tea/], n: [/film|band|album|song|company|character|team|girl/], h: ['spice', 'herb'] },
  { q: 'Name a type of pasta', c: 'spaghetti,macaroni,lasagna|lasagne,penne,ravioli',
    u: 'fettuccine,linguine,rigatoni,tortellini,farfalle|bow tie,fusilli|rotini,angel hair|capellini,ziti,shells|conchiglie,gnocchi',
    r: 'orzo,pappardelle,tagliatelle,cannelloni,manicotti,orecchiette,ditalini,rotelle|wagon wheels,bucatini,vermicelli,campanelle,cavatappi,gemelli,elbow macaroni,stuffed shells,tortelloni,cavatelli',
    w: [/pasta|noodle|dumpling/], n: [/film|band|album|song|company|character|restaurant/], h: ['pasta'] },
  { q: 'Name a dessert', c: 'ice cream,cake,cookie,brownie,pie,cupcake',
    u: 'cheesecake,donut|doughnut,pudding,apple pie,muffin,chocolate cake,milkshake,sundae,banana split,popsicle,cobbler,macaron|macaroon',
    r: 'tiramisu,creme brulee,mousse,flan,gelato,sorbet,baklava,eclair,cannoli,churros|churro,pavlova,trifle,custard,fudge,key lime pie,pecan pie,red velvet cake,carrot cake,smores,shortcake,strawberry shortcake,funnel cake,pumpkin pie,parfait',
    w: [/dessert|cake|pastry|confection|sweet|pudding|pie|cookie|biscuit|ice cream|custard|frozen/, /dessert|food|dish|cake|pastry|confection|sweet|made|baked/], n: [/film|band|album|song|company|character|restaurant|chain/], h: ['dessert', 'food'] },
  { q: 'Name a fast food chain', c: 'mcdonalds,burger king,wendys,kfc,subway,taco bell',
    u: 'chick fil a,pizza hut,dominos,popeyes,five guys,in n out,chipotle,sonic,dairy queen,arbys,starbucks,dunkin|dunkin donuts,panda express,jack in the box,papa johns,little caesars',
    r: 'whataburger,shake shack,culvers,wingstop,raising canes,jersey mikes,jimmy johns,carls jr,hardees,white castle,del taco,el pollo loco,bojangles,church s chicken|churchs,firehouse subs,panera|panera bread,qdoba,zaxbys,krystal,checkers,rallys,a and w,long john silvers,steak n shake,tim hortons,dutch bros',
    w: [/fast[- ]food|fast casual|restaurant chain|restaurant franchise|restaurant company|food chain|coffeehouse chain|chain of (?:\w+ )?(?:restaurants|cafes|stores)|quick service/], n: [/film|band|album|song|character/], h: ['restaurant'] },
  { q: 'Name a candy or chocolate bar', c: 'snickers,kit kat,m and ms|m&ms|m ms,reeses|reeses peanut butter cups,skittles,hersheys',
    u: 'twix,milky way,starburst,sour patch kids,jolly rancher,nerds,butterfinger,3 musketeers,airheads,gummy bears,twizzlers,swedish fish,laffy taffy,lollipop,candy corn,tootsie roll',
    r: 'baby ruth,almond joy,mounds,payday,whoppers,milk duds,junior mints,mike and ike,hot tamales,warheads,pop rocks,smarties,sweet tarts,toblerone,ferrero rocher,kinder bueno,cadbury,dairy milk,lindt,haribo,trolli,peeps,ring pop,push pop,blow pop,runts,dots,good and plenty,york peppermint patty',
    w: [/candy|confection|chocolate|sweets|lollipop|gummy|chewing gum|toffee|liquorice|licorice|mint|fruit snack|snack/], n: [/film|band|album|song|character|person|singer/], h: ['candy', 'chocolate bar', 'confectionery'] },
  { q: 'Name a soda or soft drink', c: 'coke|coca cola,pepsi,sprite,dr pepper,mountain dew',
    u: 'fanta,7 up|seven up,root beer,ginger ale,diet coke,coke zero,a and w,canada dry,sierra mist|starry,crush,sunkist,mug root beer,barqs',
    r: 'big red,cream soda,orange soda,grape soda,schweppes,tonic water,club soda,irn bru,surge,mello yello,vernors,squirt,fresca,pibb|mr pibb,dr thunder,shasta,faygo,jarritos,inca kola,red bull,monster,olipop,poppi',
    w: [/soft drink|soda|carbonated|cola|beverage|drink/], n: [/film|band|album|song|character|company that|brewery|beer|wine|whisk/], h: ['soft drink', 'drink'] },
  { q: 'Name a car brand', c: 'toyota,ford,honda,chevrolet|chevy,bmw,tesla',
    u: 'nissan,mercedes|mercedes benz,audi,volkswagen|vw,hyundai,kia,jeep,dodge,subaru,mazda,lexus,ferrari,porsche,lamborghini',
    r: 'cadillac,buick,gmc,chrysler,ram,lincoln,acura,infiniti,volvo,jaguar,land rover,range rover,mini,fiat,alfa romeo,maserati,bentley,rolls royce,aston martin,mitsubishi,genesis,rivian,lucid,bugatti,mclaren,peugeot,renault',
    w: [/automobile|automaker|car manufacturer|car brand|marque|motor company|vehicle manufacturer|car maker|automotive/], n: [/film|band|album|song|character/], h: ['automobile', 'car', 'company'] },
  { q: 'Name a clothing or shoe brand', c: 'nike,adidas,gucci,puma,under armour',
    u: 'gap,old navy,levis,h and m|h&m,zara,vans,converse,champion,ralph lauren|polo,tommy hilfiger,calvin klein,north face|the north face,new balance,reebok,louis vuitton,supreme',
    r: 'prada,chanel,versace,balenciaga,dior,hermes,burberry,fendi,givenchy,armani,lacoste,american eagle,hollister,abercrombie|abercrombie and fitch,uniqlo,forever 21,shein,patagonia,columbia,timberland,crocs,skechers,fila,asics,jordan|air jordan,lululemon,carhartt,dickies,stussy,off white,yeezy',
    w: [/clothing|fashion|apparel|footwear|shoe|sportswear|luxury|retailer|streetwear|garment/, /brand|company|label|house|retailer|manufacturer|designer/], n: [/film|band|album|song|character/], h: ['brand', 'company'] },
  { q: 'Name a tech company', c: 'apple,google,microsoft,amazon,meta|facebook,samsung',
    u: 'netflix,tesla,intel,nvidia,ibm,sony,dell,hp|hewlett packard,twitter|x,tiktok|bytedance,spotify,adobe,oracle,openai',
    r: 'amd,qualcomm,cisco,salesforce,uber,lyft,airbnb,snapchat|snap,pinterest,reddit,paypal,ebay,lenovo,asus,acer,lg,xiaomi,huawei,nintendo,valve,epic games,discord,zoom,slack,dropbox,shopify,anthropic',
    w: [/technology|software|computer|semiconductor|internet|electronics|tech company|video game|social media|e-commerce|online/, /company|corporation|conglomerate|developer|manufacturer|platform|service|website|business/], n: [/film|band|album|song|character|fruit/], h: ['company'] },
  { q: 'Name an app or website', c: 'youtube,tiktok,instagram,google,facebook,snapchat',
    u: 'twitter|x,netflix,spotify,amazon,roblox,discord,whatsapp,reddit,pinterest,wikipedia,twitch,chatgpt,gmail',
    r: 'linkedin,uber,doordash,venmo,cash app,zoom,duolingo,shazam,waze,google maps,bereal,threads,tumblr,quizlet,canva,capcut,pandora,soundcloud,ebay,etsy,craigslist,yelp,imdb,khan academy,kahoot,coolmath games',
    w: [/website|web site|mobile app|application|social (?:media|network)|streaming|online|search engine|messaging|platform|web service/], n: [/film|band|album|song|character/], h: ['website', 'app', 'service'] },
  { q: 'Name a US city', c: 'new york|nyc|new york city,los angeles|la,chicago,miami,houston',
    u: 'san francisco,seattle,boston,las vegas,dallas,atlanta,philadelphia,phoenix,denver,washington dc|washington|dc,san diego,orlando,detroit,austin,nashville',
    r: 'portland,new orleans,san antonio,salt lake city,minneapolis,charlotte,baltimore,pittsburgh,cleveland,cincinnati,st louis|saint louis,kansas city,indianapolis,columbus,milwaukee,sacramento,honolulu,anchorage,memphis,tampa,raleigh,oklahoma city,albuquerque,tucson,el paso,fort worth,jacksonville,buffalo,omaha',
    w: [/\bcity\b|\btown\b|\bcapital\b|county seat|municipality|metropolis|borough|village/, /united states|u\.s\.|alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming/], n: [/film|band|album|song|character|team|university|airport/], h: [], d: true },
  { q: 'Name a capital city', c: 'london,paris,tokyo,washington dc|washington|dc,beijing,rome',
    u: 'madrid,berlin,moscow,ottawa,mexico city,cairo,new delhi|delhi,canberra,seoul,athens,dublin,amsterdam,lisbon,bangkok',
    r: 'brasilia,buenos aires,lima,bogota,santiago,caracas,havana,nairobi,pretoria,cape town,abuja,accra,addis ababa,riyadh,tehran,baghdad,ankara,jerusalem,islamabad,kabul,kathmandu,dhaka,hanoi,manila,jakarta,kuala lumpur,singapore,wellington,stockholm,oslo,copenhagen,helsinki,warsaw,prague,vienna,budapest,brussels,bern,edinburgh,cardiff,belfast',
    w: [/capital|seat of government/], n: [/film|band|album|song|character|team|company/], h: ['city'] },
  { q: 'Name a country in Africa', c: 'egypt,south africa,nigeria,kenya,morocco',
    u: 'ethiopia,ghana,algeria,madagascar,tanzania,uganda,somalia,sudan,libya,tunisia,zimbabwe,cameroon,senegal,congo|democratic republic of the congo|drc,ivory coast|cote d ivoire,angola',
    r: 'rwanda,mozambique,zambia,namibia,botswana,mali,niger,chad,mauritania,liberia,sierra leone,guinea,burkina faso,benin,togo,gabon,eritrea,djibouti,south sudan,malawi,lesotho,eswatini|swaziland,burundi,central african republic',
    l: 'cape verde|cabo verde,seychelles,mauritius,comoros,sao tome and principe|sao tome,equatorial guinea,gambia|the gambia,guinea bissau,republic of the congo,western sahara',
    w: [] },
  { q: 'Name a country in Asia', c: 'china,japan,india,south korea|korea,russia',
    u: 'thailand,vietnam,philippines,indonesia,pakistan,north korea,saudi arabia,israel,turkey,iran,iraq,afghanistan,malaysia,singapore,taiwan,nepal',
    r: 'bangladesh,sri lanka,myanmar|burma,cambodia,laos,mongolia,kazakhstan,uzbekistan,syria,jordan,lebanon,yemen,oman,qatar,kuwait,bahrain,united arab emirates|uae,bhutan,maldives,brunei,georgia,armenia,azerbaijan',
    l: 'kyrgyzstan,tajikistan,turkmenistan,east timor|timor leste,palestine,hong kong,macau,cyprus',
    w: [] },
  { q: 'Name a river', c: 'nile,amazon,mississippi,thames',
    u: 'ganges,yangtze,missouri,colorado,rio grande,danube,rhine,seine,hudson,mekong,congo,volga',
    r: 'ohio,tennessee,columbia,snake,arkansas,potomac,delaware,yukon,st lawrence|saint lawrence,mackenzie,niger,zambezi,tigris,euphrates,jordan,indus,brahmaputra,yellow river|huang he,tiber,po,loire,elbe,oder,vistula,dnieper,don,ob,yenisei,lena,amur,murray,orinoco,parana',
    w: [/\briver\b|tributary|watercourse|stream/], n: [/film|band|album|song|character|ship|battle|city|county|company/], h: ['river'] },
  { q: 'Name a mountain or mountain range', c: 'mount everest|everest,rocky mountains|rockies,alps,himalayas',
    u: 'kilimanjaro,mount fuji|fuji,andes,appalachian mountains|appalachians,k2,matterhorn,mont blanc,mount rushmore,mount st helens',
    r: 'denali|mount mckinley,mount rainier,mount whitney,pikes peak,mount hood,sierra nevada,cascades,urals,pyrenees,atlas mountains,carpathians,mount olympus,mount kenya,aconcagua,mount elbrus,ben nevis,table mountain,mount vesuvius|vesuvius,mount etna|etna,kangchenjunga,lhotse,makalu,annapurna,nanga parbat',
    w: [/mountain|\bmount\b|\bpeak\b|volcano|massif|summit|range|highland|hill|stratovolcano/], n: [/film|band|album|song|character|company|resort town/], h: ['mountain'] },
  { q: 'Name a famous painter', c: 'leonardo da vinci|da vinci|leonardo,pablo picasso|picasso,vincent van gogh|van gogh,michelangelo',
    u: 'claude monet|monet,salvador dali|dali,frida kahlo|frida,andy warhol|warhol,rembrandt,bob ross,raphael,georgia o keeffe|o keeffe',
    r: 'edvard munch|munch,henri matisse|matisse,jackson pollock|pollock,johannes vermeer|vermeer,gustav klimt|klimt,paul cezanne|cezanne,edgar degas|degas,auguste renoir|renoir,banksy,keith haring,jean michel basquiat|basquiat,roy lichtenstein,rene magritte|magritte,francisco goya|goya,diego rivera,caravaggio,botticelli,edward hopper|hopper,norman rockwell,mark rothko|rothko,wassily kandinsky|kandinsky,paul gauguin|gauguin,yayoi kusama|kusama,hokusai',
    w: [/painter|artist|illustrator|muralist/], n: [/film|band|album|song|fictional|character/], h: ['painter', 'artist'] },
  { q: 'Name a Disney or Pixar movie', c: 'frozen,the lion king|lion king,toy story,moana,finding nemo,cars',
    u: 'aladdin,beauty and the beast,the little mermaid|little mermaid,cinderella,snow white,encanto,coco,up,inside out,monsters inc,the incredibles|incredibles,zootopia,tangled,mulan',
    r: 'ratatouille,wall e|walle,brave,frozen 2|frozen ii,toy story 2,toy story 3,toy story 4,inside out 2,finding dory,big hero 6,wreck it ralph,ralph breaks the internet,lilo and stitch|lilo & stitch,pocahontas,hercules,tarzan,peter pan,dumbo,bambi,pinocchio,sleeping beauty,the princess and the frog|princess and the frog,a bugs life,luca,soul,onward,turning red,elemental,raya and the last dragon,wish,moana 2,elio',
    w: [/film|movie/, /disney|pixar/], n: [/song|album|band|character|video game|tv series|television series/], h: ['film', '2016 film'] },
  { q: 'Name a superhero', c: 'spider man|spiderman,batman,superman,iron man,captain america,hulk',
    u: 'wonder woman,thor,black panther,flash|the flash,aquaman,wolverine,black widow,deadpool,green lantern,captain marvel,doctor strange,ant man,hawkeye',
    r: 'robin,cyborg,green arrow,shazam,martian manhunter,supergirl,batgirl,nightwing,daredevil,ghost rider,storm,cyclops,jean grey,rogue,gambit,beast,silver surfer,vision,scarlet witch,falcon,winter soldier,star lord,groot,rocket raccoon|rocket,gamora,drax,captain britain,ms marvel,miles morales,spider gwen|ghost spider,she hulk,blue beetle,static|static shock,raven,starfire,beast boy,hellboy,invincible,omni man',
    w: [/superhero|super hero|superheroine|vigilante|comics character|comic book character|marvel comics|dc comics/], n: [/film\b(?! series)|album|song|band|video game/], h: ['character', 'comics', 'superhero'] },
  { q: 'Name a Pokémon', c: 'pikachu,charizard,eevee,mewtwo,bulbasaur,squirtle',
    u: 'charmander,jigglypuff,snorlax,mew,gengar,lucario,psyduck,meowth,lugia,greninja,magikarp,gyarados,dragonite,blastoise,venusaur,raichu',
    r: 'umbreon,sylveon,vaporeon,jolteon,flareon,espeon,leafeon,glaceon,togepi,ditto,onix,machamp,alakazam,arcanine,lapras,articuno,zapdos,moltres,ho oh,rayquaza,groudon,kyogre,garchomp,gardevoir,blaziken,sceptile,swampert,mimikyu,rowlet,piplup,chimchar,turtwig,totodile,cyndaquil,chikorita,zoroark,cubone,slowpoke,vulpix,ninetales,scyther',
    w: [/pok[eé]mon/], n: [/film|album|song|episode|video game|trading card|anime series|season/], h: ['Pokémon'] },
  { q: 'Name a Harry Potter character', c: 'harry potter|harry,hermione granger|hermione,ron weasley|ron,dumbledore|albus dumbledore,voldemort,hagrid',
    u: 'snape|severus snape,draco malfoy|draco,ginny weasley|ginny,neville longbottom|neville,luna lovegood|luna,sirius black|sirius,dobby,mcgonagall,fred weasley|fred,george weasley|george,bellatrix lestrange|bellatrix',
    r: 'remus lupin|lupin,cedric diggory|cedric,cho chang,lucius malfoy|lucius,dolores umbridge|umbridge,mad eye moody|moody,hedwig,peter pettigrew|wormtail,arthur weasley,molly weasley,percy weasley,charlie weasley,bill weasley,fleur delacour|fleur,viktor krum|krum,tonks|nymphadora tonks,kingsley shacklebolt,argus filch|filch,professor quirrell|quirrell,gilderoy lockhart|lockhart,sybill trelawney|trelawney,horace slughorn|slughorn,kreacher,buckbeak,fawkes,dudley dursley|dudley,vernon dursley,petunia dursley,lily potter,james potter,nagini,crabbe,goyle',
    w: [/harry potter|hogwarts|wizarding world/, /character|wizard|witch|creature|house-elf|ghost|owl|dragon/], n: [/film|album|song|band|actor|actress|book\b(?! character)/], h: ['character', 'Harry Potter character'] },
  { q: 'Name a Star Wars character', c: 'luke skywalker|luke,darth vader|vader,yoda,han solo|han,princess leia|leia,chewbacca|chewie',
    u: 'obi wan kenobi|obi wan|kenobi,r2 d2|r2d2,c 3po|c3po,anakin skywalker|anakin,emperor palpatine|palpatine|darth sidious,boba fett,grogu|baby yoda,the mandalorian|mando|din djarin,rey,kylo ren,padme amidala|padme,darth maul|maul',
    r: 'jar jar binks|jar jar,lando calrissian|lando,jabba the hutt|jabba,qui gon jinn|qui gon,mace windu,count dooku|dooku,general grievous|grievous,finn,poe dameron|poe,bb 8|bb8,ahsoka tano|ahsoka,captain rex|rex,jango fett,greedo,admiral ackbar|ackbar,wedge antilles|wedge,grand moff tarkin|tarkin,ewok,wicket,cassian andor|andor,jyn erso,k 2so,chirrut imwe,cad bane,ezra bridger,kanan jarrus,hera syndulla,sabine wren,thrawn',
    w: [/star wars/, /character|jedi|sith|droid|bounty hunter|alien|creature|species/], n: [/film|album|song|band|actor|actress|video game|novel|tv series|television series/], h: ['character', 'Star Wars'] },
  { q: 'Name a board game', c: 'monopoly,chess,checkers,scrabble,clue|cluedo,uno',
    u: 'candy land,sorry,the game of life|game of life|life,battleship,connect four|connect 4,trouble,operation,jenga,risk,catan|settlers of catan,guess who,yahtzee,twister',
    r: 'pictionary,trivial pursuit,mouse trap,hungry hungry hippos,chutes and ladders|snakes and ladders,backgammon,dominoes,mancala,othello|reversi,stratego,ticket to ride,pandemic,codenames,carcassonne,boggle,taboo,apples to apples,cards against humanity,exploding kittens,scattergories,mastermind,go,parcheesi|ludo,chinese checkers,battleship,stratego',
    w: [/board game|tabletop game|card game|strategy game|abstract strategy|party game|dice game|tile-based game/], n: [/film|album|song|band|video game\b(?! adaptation)|tv series/], h: ['game', 'board game'] },
  { q: 'Name a video game', c: 'minecraft,fortnite,roblox,mario|super mario,call of duty,grand theft auto|gta',
    u: 'pokemon,zelda|the legend of zelda,tetris,pac man,among us,mario kart,animal crossing,overwatch,league of legends,valorant,apex legends,halo,sonic|sonic the hedgehog,fifa|ea fc,rocket league,the sims|sims',
    r: 'red dead redemption,god of war,the last of us|last of us,elden ring,skyrim,fallout,hollow knight,undertale,celeste,stardew valley,terraria,portal,half life,doom,street fighter,mortal kombat,super smash bros|smash bros,splatoon,kirby,donkey kong,metroid,pikmin,cuphead,geometry dash,subway surfers,candy crush,angry birds,clash of clans,clash royale,genshin impact,fall guys,cyberpunk 2077,the witcher,dark souls,bloodborne,spider man,assassins creed,world of warcraft|wow,counter strike|cs go|cs2,dota 2|dota,baldurs gate 3',
    w: [/video game|computer game|mobile game|arcade game|game developed|game published|platform game|role-playing game|shooter game|game franchise|video game series/], n: [/film\b(?! adaptation)|album|song|band|board game|character/], h: ['video game'] },
  { q: 'Name a music genre', c: 'pop,rock,rap|hip hop,country,jazz,classical',
    u: 'r and b|rnb|r&b,edm|electronic,metal|heavy metal,blues,reggae,punk,indie,folk,gospel,soul,disco,techno,house,k pop|kpop,latin',
    r: 'reggaeton,trap,drill,dubstep,drum and bass|dnb,grunge,emo,alternative,funk,ska,bluegrass,salsa,bachata,afrobeats,lo fi|lofi,trance,synthwave,hyperpop,phonk,opera,musical theatre,new wave,psychedelic rock,progressive rock|prog rock,hard rock,soft rock,boy band,swing,big band,motown,j pop|jpop,amapiano',
    w: [/genre|music style|style of music|musical style|subgenre|form of music|music movement|style of (?:popular )?music/], n: [/film|album|song|band\b|character|magazine|record label/], h: ['music', 'genre'] },
  { q: 'Name a rapper', c: 'drake,eminem,kanye west|kanye|ye,travis scott,kendrick lamar|kendrick,nicki minaj',
    u: 'jay z,snoop dogg,lil wayne,j cole,post malone,cardi b,tupac|2pac,the notorious b i g|biggie|notorious big,50 cent,lil nas x,future,21 savage,doja cat,megan thee stallion|megan,juice wrld,xxxtentacion',
    r: 'tyler the creator|tyler,a ap rocky|asap rocky,lil uzi vert|uzi,playboi carti|carti,young thug,gunna,lil baby,dababy,polo g,roddy ricch,nas,ice cube,dr dre,lil kim,missy elliott,ludacris,t i,nelly,pitbull,mac miller,logic,chance the rapper,childish gambino,ice spice,central cee,dave,stormzy,lil yachty,metro boomin,nba youngboy,rod wave,kodak black,a boogie,fivio foreign,pop smoke,jack harlow,latto,glorilla,sexyy red,offset,quavo,takeoff,migos',
    w: [/rapper|hip hop|hip-hop|mc\b|emcee/], n: [/film|album|song|band\b(?! member)|group|duo|character|record label/], h: ['rapper', 'musician'] },
  { q: 'Name a band or music group', c: 'the beatles|beatles,queen,bts,coldplay,imagine dragons,one direction',
    u: 'the rolling stones|rolling stones,nirvana,metallica,ac dc|acdc,led zeppelin,pink floyd,maroon 5,linkin park,green day,red hot chili peppers,blackpink,abba,fall out boy,panic at the disco,twenty one pilots,arctic monkeys,the weeknd',
    r: 'guns n roses,aerosmith,kiss,the who,u2,radiohead,oasis,blur,the killers,foo fighters,pearl jam,soundgarden,the strokes,my chemical romance,paramore,gorillaz,daft punk,the 1975,tame impala,the eagles|eagles,fleetwood mac,the beach boys|beach boys,the doors|doors,black sabbath,iron maiden,slipknot,system of a down,rage against the machine,bon jovi,journey,the police,the clash,ramones,sex pistols,the cure,depeche mode,new order,talking heads,stray kids,twice,seventeen,newjeans,exo,big bang,backstreet boys,nsync,spice girls,destinys child,jonas brothers,5 seconds of summer|5sos,little mix,fifth harmony,the chainsmokers,the neighbourhood,the smiths,weezer,blink 182,sum 41,good charlotte',
    w: [/\bband\b|music group|musical group|boy band|girl group|\bduo\b|\btrio\b|ensemble|supergroup|vocal group|hip hop group|collective/], n: [/film|album|song\b|character|company|team|wedding band|rubber band|radio band/], h: ['band', 'group'] },
  { q: 'Name a singer', c: 'taylor swift|taylor,beyonce,ariana grande|ariana,justin bieber|bieber,billie eilish|billie,michael jackson',
    u: 'adele,rihanna,lady gaga|gaga,ed sheeran,bruno mars,dua lipa,harry styles,olivia rodrigo,sabrina carpenter,selena gomez,miley cyrus,katy perry,shakira,elvis presley|elvis,madonna,whitney houston,mariah carey,sza,the weeknd',
    r: 'frank ocean,lana del rey,chappell roan,doechii,tate mcrae,charli xcx,lorde,sia,halsey,camila cabello,shawn mendes,charlie puth,sam smith,lizzo,h e r,daniel caesar,khalid,sza,frank sinatra|sinatra,stevie wonder,prince,david bowie|bowie,freddie mercury,elton john,celine dion,cher,britney spears|britney,christina aguilera,usher,chris brown,alicia keys,john legend,amy winehouse,lewis capaldi,george michael,tina turner,aretha franklin,dolly parton,johnny cash,bob dylan,bob marley,james brown,ray charles,marvin gaye,luther vandross,janet jackson,gracie abrams,laufey,benson boone,hozier,noah kahan,zach bryan,morgan wallen,luke combs,kacey musgraves,steve lacy,tyla,rosalia,karol g,bad bunny,peso pluma',
    w: [/singer|vocalist|singer-songwriter|recording artist|pop star|crooner|rapper and singer/], n: [/film|album|song\b|band\b|group|character|company/], h: ['singer', 'musician'] },
  { q: 'Name a dance or dance style', c: 'ballet,hip hop,salsa,tap|tap dance,breakdancing|breaking,tango',
    u: 'waltz,swing,jazz|jazz dance,contemporary,ballroom,line dancing,square dance,cha cha|cha cha cha,disco,belly dance,flamenco,twerk|twerking,floss,moonwalk',
    r: 'foxtrot,quickstep,rumba,samba,merengue,bachata,lindy hop,charleston,jive,paso doble,irish dance|irish step dance,river dance,hula,polka,macarena,electric slide,cupid shuffle,the robot|robot,popping,locking,krumping,voguing|vogue,shuffle|cutting shapes,dougie,dab,nae nae,whip,griddy,renegade,gangnam style,limbo,conga',
    w: [/\bdance\b|dancing|dance style|dance form|folk dance|ballroom dance|street dance/], n: [/film|album|song\b|band|character|company|television/], h: ['dance'] },
  { q: 'Name a body part', c: 'hand,head,arm,leg,foot,eye',
    u: 'nose,mouth,ear,finger,toe,knee,elbow,shoulder,neck,back,stomach,chest,heart,brain,hair,teeth|tooth',
    r: 'ankle,wrist,thumb,heel,hip,chin,cheek,forehead,eyebrow,eyelash,lip,tongue,throat,lungs|lung,liver,kidney,skin,skull,spine,rib,muscle,belly button|navel,thigh,calf,shin,palm,knuckle,nail|fingernail,jaw,armpit,waist',
    w: [/anatom|body part|organ|bone|muscle|gland|tissue|of the (?:human )?body|joint|tendon|ligament/], n: [/film|album|song\b|band|character|company|television/], h: ['anatomy'] },
  { q: 'Name a gemstone or crystal', c: 'diamond,ruby,emerald,sapphire',
    u: 'amethyst,pearl,opal,topaz,jade,quartz,garnet,turquoise,aquamarine,onyx',
    r: 'peridot,citrine,tanzanite,tourmaline,moonstone,lapis lazuli|lapis,obsidian,rose quartz,amber,jasper,agate,malachite,coral,zircon,alexandrite,spinel,morganite,tigers eye,bloodstone,sunstone,labradorite,fluorite,selenite,hematite,pyrite|fools gold,cubic zirconia',
    w: [/gemstone|\bgem\b|mineral|crystal|quartz|variety of|precious stone|semi-precious|beryl|corundum/], n: [/film|album|song\b|band|character|company|television|ship/], h: ['gemstone', 'mineral'] },
  { q: 'Name a language', c: 'english,spanish,french,chinese|mandarin,japanese,german',
    u: 'italian,portuguese,russian,arabic,korean,hindi,greek,latin,dutch,swedish,turkish,hebrew,sign language|asl',
    r: 'polish,norwegian,danish,finnish,irish|gaelic,welsh,scottish gaelic,cantonese,vietnamese,thai,indonesian,tagalog|filipino,urdu,bengali,punjabi,tamil,telugu,persian|farsi,swahili,zulu,ukrainian,czech,hungarian,romanian,icelandic,hawaiian,navajo,esperanto,klingon,elvish|sindarin|quenya,afrikaans,yiddish',
    w: [/language|dialect|creole|pidgin|sign language|conlang|constructed language/], n: [/film|album|song\b|band|character|company|television|programming language/], h: ['language'] },
  { q: 'Name a job or profession', c: 'teacher,doctor,nurse,police officer|cop|police,firefighter,chef',
    u: 'lawyer,engineer,pilot,dentist,farmer,artist,scientist,programmer|software engineer|developer,actor,singer,athlete,mechanic,plumber,electrician,cashier,waiter|waitress,vet|veterinarian,astronaut',
    r: 'architect,accountant,pharmacist,surgeon,carpenter,librarian,journalist,photographer,designer,barber,hairdresser,baker,butcher,janitor,mail carrier|mailman|postman,truck driver,taxi driver,soldier,judge,banker,cook,lifeguard,dancer,musician,writer|author,youtuber,streamer,influencer,therapist,psychologist,paramedic,security guard,real estate agent|realtor,zookeeper,coach,principal',
    w: [/occupation|profession|\bjob\b|tradesperson|worker|practitioner|specialist|craftsman|employment|career/], n: [/film|album|song\b|band|character|company|television|video game/], h: ['occupation', 'profession'] },
  { q: 'Name a holiday or celebration', c: 'christmas,halloween,thanksgiving,easter,birthday,new years|new year|new years eve',
    u: 'valentines day|valentines,fourth of july|independence day|july 4th,hanukkah|chanukah,st patricks day|saint patricks day,mothers day,fathers day,diwali,ramadan,eid|eid al fitr,chinese new year|lunar new year,kwanzaa,memorial day,labor day',
    r: 'cinco de mayo,day of the dead|dia de los muertos,mardi gras,passover,rosh hashanah,yom kippur,holi,veterans day,presidents day,martin luther king day|mlk day,juneteenth,earth day,april fools day|april fools,groundhog day,boxing day,canada day,bastille day,oktoberfest,carnival,eid al adha,good friday,palm sunday,ash wednesday,lent,advent,epiphany,pentecost,hogmanay,guy fawkes night|bonfire night,anzac day,australia day,thanksgiving canada',
    w: [/holiday|festival|celebration|observance|feast day|commemoration|national day|religious|celebrated|holy day/], n: [/film|album|song\b|band|character|company|television|video game|episode/], h: ['holiday', 'festival'] },
  { q: 'Name a Greek or Roman god', c: 'zeus,poseidon,hades,athena,jupiter,apollo',
    u: 'hera,aphrodite,ares,hermes,artemis,hephaestus,dionysus,demeter,mars,venus,mercury,neptune,pluto,cupid|eros,nike,kronos|cronus|saturn',
    r: 'persephone,hestia,gaia,uranus,rhea,helios,selene,eos,nyx,hecate,pan,nemesis,tyche,iris,hypnos,thanatos,morpheus,prometheus,atlas,juno,minerva,vulcan,bacchus,ceres,diana,vesta,janus,sol,luna,aurora,fortuna,faunus,psyche,heracles|hercules,asclepius,hebe,triton,proteus,boreas,zephyrus,the fates|moirai,the muses',
    w: [/god|goddess|deity|titan|primordial|personification|divinity|olympian/, /greek|roman|olympian|mythology/], n: [/film|album|song\b|band|character in|company|television|video game|planet|moon|asteroid|spacecraft|ship|car/], h: ['mythology', 'god', 'goddess'] },
  { q: 'Name a mythical creature', c: 'dragon,unicorn,mermaid,vampire,werewolf,ghost',
    u: 'phoenix,griffin|gryphon,centaur,pegasus,minotaur,fairy,elf,troll,goblin,zombie,yeti|bigfoot|sasquatch,kraken,cyclops,medusa|gorgon,genie|djinn',
    r: 'hydra,chimera,sphinx,basilisk,banshee,leprechaun,gnome,dwarf,ogre,orc,siren,harpy,satyr|faun,nymph,dryad,valkyrie,kitsune,oni,tengu,kappa,loch ness monster|nessie,chupacabra,mothman,jersey devil,wendigo,skinwalker,thunderbird,kelpie,selkie,pixie,sprite,golem,manticore,cerberus,hippogriff,wyvern,leviathan,behemoth,krampus',
    w: [/myth|legend|folklore|cryptid|fairy tale|fable|supernatural|monster|spirit|demon|creature of/], n: [/film|album|song\b|band|company|television|video game|novel|roller coaster/], h: ['mythology', 'creature', 'folklore'] },
  { q: 'Name a cartoon or animated show', c: 'spongebob|spongebob squarepants,the simpsons|simpsons,family guy,scooby doo,tom and jerry,peppa pig',
    u: 'bluey,paw patrol,adventure time,phineas and ferb,gravity falls,avatar the last airbender|avatar,south park,rick and morty,the amazing world of gumball|gumball,looney tunes,teen titans go,steven universe,regular show,the loud house,bobs burgers,futurama',
    r: 'ben 10,kim possible,danny phantom,fairly oddparents|the fairly oddparents,jimmy neutron,hey arnold,rugrats,dexters laboratory|dexters lab,powerpuff girls,courage the cowardly dog,ed edd n eddy,johnny bravo,codename kids next door|kids next door,teen titans,justice league,batman the animated series,x men the animated series,spider man the animated series,pokemon,dragon ball z,naruto,one piece,my little pony,sailor moon,arthur,clifford,curious george,dora the explorer|dora,blues clues,the magic school bus,wild kratts,daniel tiger,cocomelon,big city greens,amphibia,the owl house,star vs the forces of evil,miraculous ladybug|miraculous,inside job,hazbin hotel,helluva boss,the boondocks,king of the hill,archer,bojack horseman,big mouth,invincible,arcane,the legend of korra|korra,she ra,voltron,winx club,totally spies,code lyoko,kim possible',
    w: [/animated|cartoon|anime/, /series|television|tv|show|program|programme/], n: [/film\b(?! series)|album|song\b|band|character|video game|company/], h: ['TV series', 'animated series'] },
  { q: 'Name a type of bread', c: 'white bread,wheat bread|whole wheat,bagel,croissant,baguette',
    u: 'sourdough,rye,pita,naan,tortilla,cornbread,brioche,ciabatta,english muffin,biscuit,roll|dinner roll,garlic bread,banana bread,french bread',
    r: 'focaccia,challah,pumpernickel,multigrain,flatbread,hot dog bun,hamburger bun,pretzel,cinnamon roll,muffin,scone,crumpet,soda bread,zucchini bread,texas toast,hawaiian roll,potato bread,matzo|matzah,lavash,chapati|roti,paratha,arepa,injera,bao,milk bread|hokkaido milk bread,panettone,stollen,babka,monkey bread,fry bread',
    w: [/bread|\bbun\b|flatbread|pastry|roll|baked|dough|loaf|bagel/], n: [/film|album|song\b|band|character|company|television|video game|restaurant|bakery chain/], h: ['bread', 'food'] },
  { q: 'Name a breakfast cereal', c: 'cheerios,frosted flakes,froot loops|fruit loops,lucky charms,cinnamon toast crunch',
    u: 'corn flakes,rice krispies,cocoa puffs,cap n crunch|captain crunch,honey nut cheerios,trix,apple jacks,frosted mini wheats|mini wheats,raisin bran,special k,honey bunches of oats,fruity pebbles,cocoa pebbles,reeses puffs,golden grahams',
    r: 'kix,chex,corn pops,honey smacks|smacks,cookie crisp,count chocula,franken berry,boo berry,cocoa krispies,cracklin oat bran,life,quaker oats|oatmeal,grape nuts,granola,muesli,wheaties,total,fiber one,kashi,shredded wheat,weetabix,alpha bits,crunch berries,oops all berries,peanut butter crunch,waffle crisp,french toast crunch,cinnamon toast crunch churros,krave,coco pops',
    w: [/cereal/], n: [/film|album|song\b|band|character|television|video game|grain\b|crop/], h: ['cereal', 'breakfast cereal'] },
  { q: 'Name a Minecraft mob', c: 'creeper,zombie,skeleton,enderman,spider,pig',
    u: 'cow,sheep,chicken,villager,wolf,horse,ender dragon,wither,slime,witch,blaze,ghast,iron golem,cat,fox,axolotl,warden',
    r: 'enderman,piglin,zombie piglin|zombified piglin|zombie pigman,hoglin,strider,magma cube,shulker,guardian,elder guardian,phantom,drowned,husk,stray,pillager,vindicator,evoker,ravager,vex,illusioner,silverfish,endermite,cave spider,snow golem,llama,panda,polar bear,parrot,dolphin,turtle,bee,goat,frog,tadpole,allay,camel,sniffer,armadillo,breeze,bogged,creaking,happy ghast,wandering trader,trader llama,mooshroom,squid,glow squid,bat,ocelot,rabbit,donkey,mule,cod,salmon,pufferfish,tropical fish',
    w: [/minecraft/], n: [/film|album|song\b|band|television|video game\b(?! character)|server|youtuber/], h: ['Minecraft'] },
];

// Wikipedia checks for the original prompts (matched by their question text).
const OLD_WIKI = {
  'Name a fruit': { w: [/fruit|berr|citrus|drupe/], n: [/film|album|song|band|company|character|brand|manufacturer/], h: ['fruit'] },
  'Name an animal that lives in the ocean': { w: [/marine|ocean|\bsea\b|reef|saltwater|seafloor|deep-sea|coast/, /species|genus|family|order|class|animal|fish|mammal|crustacean|mollus|cnidarian|echinoderm|invertebrate/], n: [/film|album|song|band|company|character|ship|team|city|island|restaurant/], h: ['animal', 'fish'] },
  'Name a sport': { w: [/\bsports?\b|game played|martial art|racing|athletic|competitive|combat sport|ball game|played (?:by|with|on)/], n: [/sports team|basketball team|football team|baseball team|hockey team|franchise|club|network|channel|company|magazine|league|stadium|video game|film|player|athlete|award|newspaper|brand|season|tournament|championship|streaming|service|broadcaster|television/], h: ['sport'] },
  'Name a color': { w: [/colou?r|shade|hue|pigment|tint/], n: [/film|album|song|band|company|character|team|television/], h: ['color', 'colour'] },
  'Name a planet, moon or dwarf planet': { w: [/moon|planet|natural satellite|satellite of|dwarf planet|plutoid|trans-neptunian/], n: [/film|album|song|band|company|character|god|goddess|spacecraft|mission|probe/], h: ['moon', 'planet', 'dwarf planet'] },
  'Name a vegetable': { w: [/vegetable|legume|tuber|edible|culinary|root crop|leaf vegetable|\bcrop\b|squash|brassica|allium|cultivar|cultivated/], n: [/film|album|song|band|company|character|team|poison|toxic/], h: ['vegetable', 'plant'] },
  'Name a musical instrument': { w: [/instrument|chordophone|aerophone|membranophone|idiophone|percussion|keyboard|woodwind|brass|string/], n: [/company|manufacturer|band|album|song|film|brand|character|software/], h: ['instrument', 'musical instrument'] },
  'Name a dog breed': { w: [/\bdog\b|\bdogs\b|hound|terrier|spaniel|retriever|shepherd|mastiff|poodle|setter|pointer|sheepdog|collie/, /breed|landrace|type of dog/], n: [/film|album|song|band|company|character|team|mascot/], h: ['dog', 'dog breed'] },
  'Name a dinosaur (or prehistoric reptile)': { w: [/dinosaur|pterosaur|plesiosaur|ichthyosaur|mosasaur|archosaur|sauropod|theropod|ornithopod|ceratopsian|reptile|synapsid/, /extinct|fossil|genus|cretaceous|jurassic|triassic|permian|prehistoric|mesozoic/], n: [/film|album|song|band|company|character|toy|video game/], h: ['dinosaur'] },
  'Name a pizza topping': { w: [/food|ingredient|cheese|meat|vegetable|sausage|fish|herb|fruit|pepper|mushroom|sauce|edible|condiment|cured|seafood|olive|onion/], n: [/film|album|song|band|company|character|team|restaurant|chain/], h: ['food'] },
  'Name something you find in a kitchen': { w: [/kitchen|cookware|utensil|appliance|cooking|tableware|kitchenware|container|cutlery|food preparation|household|dish|crockery|oven|knife/], n: [/film|album|song|band|character|team|television/], h: ['kitchen', 'cookware'] },
  'Name a bird': { w: [/\bbirds?\b|avian|parrot|owl|duck|gull|hawk|eagle|songbird|passerine|raptor|waterfowl|seabird|wader/, /species|genus|family|order|subfamily|bird/], n: [/film|album|song|band|company|character|team|mascot|aircraft|brand/], h: ['bird'] },
  'Name a type of cheese': { w: [/cheese/], n: [/film|album|song|band|character|team|cracker|snack/], h: ['cheese'] },
  'Name a video game console': { w: [/console|handheld|game system|video game system|home video game|gaming device|gaming system/], n: [/^\d{4} video game|video game developed|film|album|song|band|character/], h: ['console', 'video game console'] },
};

const ALL = D.RARE_PROMPTS.map((p) => ({ ...p, ...(OLD_WIKI[p.q] || {}) })).concat(NEW);

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(a|an|the) /, '');
}
const squash = (s) => norm(s).replace(/ /g, '');

// prompt index -> Map(squashed form -> { tier, canon })
const INDEX = ALL.map((p) => {
  const m = new Map();
  for (const tier of ['c', 'u', 'r', 'l']) {
    for (const entry of String(p[tier] || '').split(',')) {
      if (!entry.trim()) continue;
      const canon = entry.split('|')[0].trim();
      for (const f of entry.split('|')) { const k = squash(f); if (k && !m.has(k)) m.set(k, { tier, canon }); }
    }
  }
  return m;
});

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function judgeList(pi, answer) {
  const m = INDEX[pi], n = squash(answer);
  if (!n) return null;
  const tries = [n, n + 's'];
  if (n.endsWith('ies')) tries.push(n.slice(0, -3) + 'y');
  if (n.endsWith('es')) tries.push(n.slice(0, -2));
  if (n.endsWith('s')) tries.push(n.slice(0, -1));
  for (const t of tries) if (m.has(t)) return m.get(t);
  // small typos: 1 letter off for 5+ letters, 2 for 9+
  const max = n.length >= 9 ? 2 : n.length >= 5 ? 1 : 0;
  if (!max) return null;
  let best = null, bd = max + 1;
  for (const [k, v] of m) { const d = lev(n, k, max); if (d < bd) { bd = d; best = v; } }
  return bd <= max ? best : null;
}

// ---------------------------------------------------------------- Wikipedia check
const UA = 'Spinduel/1.0 (party game; https://spinduel.onrender.com)';
const cache = new Map();
async function getJSON(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 3000);
  try { const r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA }, signal: ctl.signal }); return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(t); }
}
const summary = (title) => getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')) + '?redirect=true');
const baseTitle = (t) => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/,.*$/, '');

function textFor(page, answer) {
  let txt = ((page.description || '') + '. ' + String(page.extract || '').slice(0, 320)).toLowerCase();
  // don't let the answer's own name satisfy the check ("Fruit of the Loom" isn't a fruit)
  for (const w of [baseTitle(page.title), answer]) { const s = String(w || '').toLowerCase().trim(); if (s.length > 1) txt = txt.split(s).join(' '); }
  return txt;
}
function fits(p, page, answer) {
  if (!page || page.type === 'disambiguation') return false;
  const txt = p.d ? String(page.description || '').toLowerCase() : textFor(page, answer);
  return p.w.every((re) => re.test(txt)) && !(p.n || []).some((re) => re.test(String(page.description || '').toLowerCase()));
}

async function judgeWiki(pi, answer) {
  const p = ALL[pi];
  if (!p.w || !p.w.length) return null;
  const n = squash(answer);
  if (n.length < 3 || n.length > 40) return null;
  const key = pi + '|' + n;
  if (cache.has(key)) return cache.get(key);
  let result = null;
  try {
    const os = await getJSON('https://en.wikipedia.org/w/api.php?action=opensearch&format=json&namespace=0&limit=6&search=' + encodeURIComponent(answer.trim()));
    const titles = (os && os[1]) || [];
    // only titles that ARE the answer (ignoring a bracketed qualifier), so prefixes/random letters don't sneak in
    const exact = titles.filter((t) => squash(baseTitle(t)) === n || squash(baseTitle(t)) === n.replace(/s$/, ''));
    const tries = [];
    for (const t of exact) tries.push(t);
    const base = (exact[0] && baseTitle(exact[0])) || answer.trim();
    for (const hint of p.h || []) tries.push(`${base} (${hint})`, `${base} ${hint}`);
    for (const t of tries.slice(0, 6)) {
      const page = await summary(t);
      if (fits(p, page, answer)) { result = { tier: 'l', canon: baseTitle(page.title), wiki: true }; break; }
    }
  } catch (e) { result = null; }
  if (cache.size > 5000) cache.clear();
  cache.set(key, result);
  return result;
}

// ---------------------------------------------------------------- game mode
function create(h) {
  const { send, ev, toOpp, roundStart, endRound, later, compare, both } = h;
  const pickPrompts = (room) => {
    room.rareSeen = room.rareSeen || new Set();
    let pool = ALL.map((_, i) => i).filter((i) => !room.rareSeen.has(i));
    if (pool.length < 3) { room.rareSeen.clear(); pool = ALL.map((_, i) => i); }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const chosen = pool.slice(0, 3); chosen.forEach((i) => room.rareSeen.add(i));
    return chosen;
  };
  return {
    start(room, cur) {
      const s = cur.s;
      s.prompts = pickPrompts(room);
      s.i = -1; s.totals = {}; s.busy = {}; room.players.forEach((p) => (s.totals[p.id] = 0));
      roundStart(room, cur, { n: 3 });
      later(room, 400, () => this.next(room, cur));
    },
    next(room, cur) {
      const s = cur.s;
      if (cur.done) return;
      s.i++;
      if (s.i >= s.prompts.length) return endRound(room, cur, compare(room, s.totals), { totals: s.totals });
      s.ans = {}; s.revealed = false; s.busy = {};
      const i = s.i;
      ev(room, { k: 'prompt', i, q: ALL[s.prompts[i]].q, dur: 20000 });
      later(room, 20600, () => this.reveal(room, cur, i));
    },
    input(room, cur, p, d) { this.check(room, cur, p, d).catch((e) => console.error('rare input error', e)); },
    async check(room, cur, p, d) {
      const s = cur.s, i = s.i;
      if (d.i !== i || s.ans[p.id] || s.revealed || s.busy[p.id]) return;
      const answer = String(d.answer || '').slice(0, 40);
      const pi = s.prompts[i];
      let j = judgeList(pi, answer);
      if (!j) { s.busy[p.id] = true; try { j = await judgeWiki(pi, answer); } finally { s.busy[p.id] = false; } }
      if (cur.done || room.dead || s.i !== i || s.revealed || s.ans[p.id]) return;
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
  };
}

module.exports = { create, ALL, judgeList, judgeWiki, fits };
