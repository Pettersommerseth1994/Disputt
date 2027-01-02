// The ten quiz categories, and which one each question belongs to (by id: the Norwegian, Danish and Swedish banks share most ids, and the ones
// they do not share are listed here too). Used when the host lets the players pick categories (shared/game.js, screens/categories.js).
// A question needs an entry here: test/categories.test.js fails for one that has none. Rules of thumb: a question about a person goes where the
// person belongs (a writer: Litteratur og kunst, a musician: Musikk); space travel and explorers are Historie; technology and everyday facts that
// fit nowhere else are Allmennkunnskap; the «which of these is not …» questions go by what they are about.

export const CATEGORIES = ["allmenn","geo","hist","vit","sport","musikk","film","tv","kunst","mat"];

/** The names, by language: [norsk, dansk, svensk]. */
export const CATEGORY_NAMES = {
  allmenn: ["Allmennkunnskap", "Almen viden", "Allmänbildning"],
  geo: ["Geografi", "Geografi", "Geografi"],
  hist: ["Historie", "Historie", "Historia"],
  vit: ["Vitenskap og natur", "Videnskab og natur", "Vetenskap och natur"],
  sport: ["Sport", "Sport", "Sport"],
  musikk: ["Musikk", "Musik", "Musik"],
  film: ["Film", "Film", "Film"],
  tv: ["TV og serier", "Tv og serier", "TV och serier"],
  kunst: ["Litteratur og kunst", "Litteratur og kunst", "Litteratur och konst"],
  mat: ["Mat og drikke", "Mad og drikke", "Mat och dryck"],
};

const BY_CATEGORY = {
  allmenn: [
    'bil-flest-land', 'bil-flest-merke', 'bil-mest-solgt', 'dannebrog', 'facebook', 'flest-morsmalstalere-mandarin', 'folketinget', 'gardermoen',
    'hm-grundades', 'hoyest-politikere', 'ikea-grundades', 'ikke-japansk-hyundai', 'ikke-tysk-merke-philips', 'italiensk-merke-zanussi', 'lengst-rode', 'ikke-svensk-nokia', 'dansk-merke-ecco', 'ikke-latinsk-bulgarsk', 'ikke-nintendo-sonic', 'iphone',
    'lengde-nautisk-mil', 'maersk', 'metroen', 'mobilepay', 'navar-bore-hull', 'nmt', 'obama-hoyde', 'okonomi-europa', 'okonomi-norden',
    'okonomi-usa', 'putin-hoyde', 'rigsvaben', 'riksdagen', 'riksvapen', 'slodd-jordklumper', 'sms', 'spotify', 'stortinget', 'stroustrup',
    'svart-boks-oransje', 'swish-lansering', 'tivoli', 'trump-hoyde', 'vipps', 'wozniak',
  ],
  geo: [
    'aconcagua', 'afrika-land', 'angel-falls', 'angkor-wat', 'ankara', 'bajkal', 'bokstav-q-ingen-delstat', 'by-flest-berlin', 'by-flest-hamburg',
    'by-flest-istanbul', 'by-flest-toronto', 'delstat', 'djupaste-sjon-hornavan', 'ekvator-land', 'ekvator-storst', 'elv', 'flest-oyer-sverige',
    'flest-pyramider-sudan', 'flest-tidssoner-frankrike', 'grense-moldova-romania', 'hoyest-kilimanjaro-elbrus', 'ikke-asia-burundi',
    'ikke-atlanterhavet-nashville', 'ikke-euro-polen', 'ikke-fn-vatikanet', 'ikke-grense-sveits-slovenia', 'ikke-grense-tyskland-slovakia',
    'ikke-hovedstad-istanbul', 'ikke-innland-montenegro', 'ikke-nato-sveits', 'ikke-oystat-vietnam', 'ikke-selvstendig-gronland',
    'ingen-permanente-elver-saudi', 'kilimanjaro', 'land-som-begynner-pa-i', 'kystlinje', 'lengst-nord-reykjavik', 'lengst-sor-wellington', 'libanon', 'limfjorden',
    'mest-kakao-elfenbenskysten', 'minst-maldivene', 'minst-nauru', 'minst-sanmarino', 'minst-vatikan', 'mosambik', 'nepal', 'nigeria', 'orken',
    'petra', 'rabat', 'sognefjorden', 'sorligste-hovedstad', 'storst-afrika-algerie', 'storst-argentina', 'storst-frankrike', 'storst-mexico',
    'storst-oy-ny-guinea', 'sveits', 'tidssoner', 'timbuktu', 'turister', 'ukraina-hav', 'uten-kors-flagg-latvia', 'uten-rodt-flagg-brasil',
    'uten-rodt-flagg-uruguay', 'uten-tekst-flagg-honduras',
  ],
  hist: [
    'aldri-kolonisert-thailand', 'amundsen', 'andree-ornen', 'apollo', 'augustus', 'barnaga-forbjudet-1979', 'blodbadet', 'carter-tutankhamon',
    'darwin-beagle', 'dode-sist-berommelser', 'dode-sist-danskere', 'dode-sist-historie', 'dode-sist-nordmenn', 'dode-sist-svenskar', 'ekofisk',
    'eu', 'eu-folkomrostning', 'euro-afstemning', 'fn-medlem-sverige', 'fodt-forst-danskere', 'fodt-forst-opdagere', 'fodt-forst-oppdagere',
    'fodt-forst-presidenter', 'fodt-forst-svenskar', 'fodt-forst-upptackare', 'forsta-nationalparker-1909', 'fram', 'franz-ferdinand',
    'grundloven-1849', 'gutenberg', 'hammarskjold', 'hogertrafik-folkomrostning', 'hoyest-presidenter', 'ikke-gresk-jupiter',
    'ikke-keiser-aleksander', 'ikke-underverk-colosseum', 'kalmarunionen', 'kobenhavns-universitet', 'kongen-hjem', 'kvinders-stemmeret',
    'kvinnor-valde', 'machu-picchu-inka', 'mandela', 'manen-1969', 'marco-polo', 'mayflower', 'muren', 'nationaldag-helgdag', 'nato', 'nato-danmark',
    'nobelpriset-forsta', 'oresundsbroen', 'oresundsbron', 'oslo', 'revolusjonen', 'rushmore-theodore', 'statsminister-1989', 'stemmerett',
    'stemmerett-new-zealand', 'stiklestad', 'svartedauden', 'teresjkova', 'trygve-lie', 'tsjernobyl', 'unionen', 'valgretsalder-18', 'vasa-sjonk',
  ],
  vit: [
    'antall-oyne-bie', 'atmosfaere', 'bein', 'bla-tunge-sjiraff', 'blekksprut', 'blekksprut-bla-blod', 'blodtype', 'bohr-nobelpris',
    'drektighet-kamel', 'drektighet-ku', 'drektighet-sau', 'drektighet-spekkhogger', 'elefant', 'farligste-dyr-mygg', 'fingeravtrykk-koala',
    'fisk-uten-bein-hai', 'flyr-bakover-kolibri', 'flytende-ikke-metall-brom', 'flytende-metall-kvikksolv', 'fodt-forst-forskere',
    'ikke-insekt-edderkopp', 'ikke-pattedyr-sjohest', 'ikke-primtall-51', 'kromosomer', 'legger-egg-nebbdyr', 'lever-lengst-hai',
    'lever-lengst-musling', 'lever-lengst-pattedyr', 'maaner', 'minst-fugl-bikolibri', 'pilgrimsfalk', 'planet-ikke-gud-jorden',
    'planet-kortest-dag-jupiter', 'planeter', 'regnestykke-6-2-1-2', 'regnestykke-9-3-tredjedel', 'sebra-hud-svart', 'sjiraff-syv-nakkevirvler',
    'storst-fugl-struts', 'storste-organ-huden', 'symbol-au-gull', 'veier-mest-danske', 'veier-mest-hai', 'veier-mest-landdyr',
    'veier-mest-norske', 'veier-mest-rovdyr', 'veier-minst-fugl', 'veier-minst-spissmus', 'venus', 'wombat-kubeformet-avforing',
  ],
  sport: [
    'aldri-cl-arsenal', 'aldri-ol-india', 'aldri-vm-nederland', 'axelsen', 'ballon-dor', 'boksing-runder', 'duplantis-fodd-lafayette', 'elvstrom',
    'em-2024', 'fem-dager-cricket', 'flest-ol-gull-phelps', 'flest-vm-brasil', 'forbundskapten-vm-1994', 'fotbolls-vm-sverige', 'grand-slam',
    'handbold-ol', 'hoyest-basket', 'ikke-olympisk-sjakk', 'jordan-baseball', 'kampsport-brasil-capoeira', 'laudrup-real', 'maskoter-lillehammer',
    'ol-vertskap', 'rekord-100m', 'sommar-os-stockholm', 'vingegaard-tour', 'vinter-ol', 'vinter-ol-gull', 'vinter-ol-medaljer', 'warholm-rekord',
    'wilander-grand-slam-titlar',
  ],
  musikk: [
    'eldst-artist-bruno-mars', 'alan-walker', 'aldri-beatles-watts', 'band-irland-u2', 'best-solgte-album', 'bohemian-rhapsody', 'dode-sist-artister', 'dode-sist-musikere',
    'eurovision-1974-stad', 'eurovision-celine-dion', 'forste-singel-madonna', 'forste-singel-queen', 'fox', 'gasolin', 'hardingfele',
    'herreys-eurovision-1984', 'loreen-2012', 'lukas-graham-opvaekst', 'maskarade', 'midsommarvaka', 'nobel-musiker-dylan', 'nyckelharpa',
    'olsen-brothers', 'peer-gynt', 'piano-88-tangenter', 'reginald-dwight', 'roskilde-festival', 'rybak-2009', 'the-boss', 'treblaas-saksofon',
    'vivaldi',
  ],
  film: [
    'aldri-bond-jackman', 'aldri-oscar-regi-hitchcock', 'antall-bond-skuespillere', 'antall-harry-potter-filmer', 'antall-indiana-jones-filmer',
    'antall-jaws-filmer', 'antall-pirates-of-the-caribbean', 'antall-skywalker-sagaen', 'antall-tilbake-til-fremtiden', 'antall-twilight-filmer',
    'disney-forste', 'egon-olsen', 'fanny-alexander-oscar', 'film-mest-penger', 'forste-dataanimerte-toy-story', 'haevnen-oscar',
    'hoyest-skuespillere', 'ikke-beste-film-pulp-fiction', 'ikke-disney-kung-fu-panda', 'ikke-hanks-gladiator', 'ikke-pixar-shrek',
    'ikke-scorsese-dicaprio-casino', 'ikke-streep-notting-hill', 'ikke-tarantino-fight-club', 'joker-ledger', 'kon-tiki-oscar', 'oscar-2020',
    'oscar-hovedrolle-dicaprio', 'oscar-hovedrolle-kvinne', 'oscar-hovedrolle-mann', 'sjunde-inseglet', 'star-wars-vader', 'stephen-king-shining',
    'titanic-oscar',
  ],
  tv: [
    'bron-premiar', 'central-perk', 'demogorgon', 'fleksnes', 'forbrydelsen-ar', 'got-sesonger', 'ikke-simpson-milhouse', 'la-casa-de-papel-land',
    'lilyhammer-netflix', 'matador-premiere', 'pippi-skadespelerska', 'simpsons-lengst', 'skam-ar', 'spin-off-better-call-saul', 'squid-game-land',
    'squid-game-lek', 'the-office-by', 'wallander-ystad',
  ],
  kunst: [
    'andersen-havfruen', 'dukkehjem-ar', 'fodt-forst-nordmenn', 'fodt-forst-renessanse', 'guernica', 'hamsun', 'hamsun-sult', 'holmes-fiolin',
    'ikke-en-pipe-magritte', 'ikke-leonardo-stjernenatten', 'johannes-v-jensen', 'kristin', 'lille-havfrue-ar', 'martin-beck-forfattarpar',
    'mona-lisa-louvre', 'monet-impresjonisme', 'nobel-1917-pontoppidan', 'orwell-1984', 'pelle-erobreren', 'pippi-boken', 'potter', 'roda-rummet',
    'skrik', 'smeltende-klokker-dali', 'strindberg-aldrig-nobel', 'utzon-operahuset', 'warhol-suppe',
  ],
  mat: [
    'c-vitamin-rod-paprika', 'al-dente-til-tannen', 'baba-ganoush-aubergine', 'bearnaise-estragon', 'carlsberg', 'chianti', 'dashi-tang-bonito', 'egentlig-blomst-brokkoli',
    'ekte-baer-banan', 'froene-utenpa-jordbaer', 'gravlaks', 'hawaii-pizza-canada', 'ikke-hovedingrediens-ratatouille-potet', 'ikke-kumelk-feta',
    'ikke-ost-bresaola', 'janssons-frestelse', 'kaffe', 'kanari', 'miso-soyabonner', 'panna-cotta-kokt-flote', 'pepsi-max-nordmann-snitt', 'pilsner',
    'polser-nordmann-snitt', 'safran', 'seitan-hvetegluten', 'sol-over-gudhjem', 'tequila', 'under-jorda-peanotter', 'vermicelli-sma-ormer',
    'vinmonopolet-1922', 'worcestersaus-ansjos',
  ],
};

const CATEGORY_OF = {};
for (const [category, ids] of Object.entries(BY_CATEGORY)) for (const id of ids) CATEGORY_OF[id] = category;

/** The category of a question (or of a question id); null for one that has none. */
export const categoryOf = (question) => CATEGORY_OF[typeof question === 'string' ? question : question?.id] ?? null;

/** The name of a category in a language ('no', 'da' or 'sv'). */
export const categoryName = (category, lang = 'no') => CATEGORY_NAMES[category]?.[lang === 'da' ? 1 : lang === 'sv' ? 2 : 0] ?? '';
