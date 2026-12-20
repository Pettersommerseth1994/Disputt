# Disputt

> **Diskuter, manipuler og vinn.**

Disputt er et sosialt bløff- og diskusjonsspill for **2–10 spillere**, og det kan spilles på to måter, med de samme reglene: **På hver sin telefon**, der alle spiller på sin egen telefon, samlet i samme rom (2–10 spillere), og **På én telefon**, der 2–10 spillere deler *én* telefon, vertens, som sendes rundt (f.eks. på en biltur). I begge er det alltid en eller flere impostere, og gruppa må bli enige om riktig svar. Én av dere er imposter (to hvis dere er seks eller flere) og vet svaret på spørsmålet. De andre må finne ut hva som er riktig, uten å bli lurt.

Spillet er *mobile first*, uten kontoer og uten app: verten åpner nettsiden. I Hytteturmodus skanner de andre en QR-kode (eller får lenken sendt med «Del lenke»); i Bilturmodus trengs bare vertens telefon.

**Spill nå: https://disputt.site/**

### Test med venner (fra hvilket som helst nett)

1. **Verten** åpner lenken over, trykker *Opprett spill* og går gjennom seks steg: hvordan dere vil spille (*På én telefon* eller *På hver sin telefon*), «Er du klar?» (Sofie: det er alltid en eller flere impostere, og dere må bli enige om riktig svar), navn og avatar, hvor mange poeng man spiller til, hvem som velger spørsmålene (*Kategorier vi velger*, som er valgt fra start: alle velger tre av ti kategorier, og spørsmålene kommer bare derfra, flere fra de kategoriene flere valgte; eller *Helt tilfeldige*: spørsmål fra alle kategoriene; bare på hver sin telefon, kategoriene ligger i [`shared/categories.mjs`](shared/categories.mjs)) og så invitasjonen. På én telefon er det fire steg (modus, «Er du klar?», alle navnene, poeng), og det siste starter spillet. På hver sin telefon trykker de andre *Bli med i spill* og skriver koden (eller skanner QR-koden).
2. De andre **skanner QR-koden** på vertens skjerm, eller verten trykker *Del lenke* og sender den i en chat. Man kan også gå til siden og skrive den firebokstavers koden.
3. Verten trykker *Start Disputt* når alle er med (minst to). I Bilturmodus heter knappen *Start spillet*.

Gode råd, fordi siden kjører uten spillserver (se [docs/P2P.md](docs/P2P.md)): **verten er serveren.** Vær vert fra en telefon på Wi-Fi (eller en laptop), og hold siden åpen med skjermen våken. Får en gjest ikke kontakt etter ca. 30 sekunder, står det et råd på skjermen: bytt mellom Wi-Fi og mobildata. Noen mobilnett og bedriftsnett slipper ikke telefoner i direkte kontakt (det finnes ingen TURN-server ennå, se veikartet).

## Slik spilles det

1. **Verten** åpner Disputt og starter et spill. Hen får en QR-kode som de andre skanner.
2. Alle skriver inn **navn** og velger en av ti **avatarer**. Verten gjør det først, velger så hvor lenge man vil spille (**Småkrangel**: først til 8 poeng, ca. 1 time, eller **Storkrangel**: først til 12, ca. 2 timer) og kommer til invitasjonen: en QR-kode (trykk for å forstørre), koden og «Del lenke», mens spillerne kommer inn. Så trykker verten **Start Disputt**.
3. **Roller:** én tilfeldig spiller blir **imposter** (får se riktig svar, f.eks. «C: Frankrike»), og er dere **seks eller flere, blir to impostere**, som får vite hvem den andre er. Alle andre er **lojale**. Rollen vises bare mens du holder en finger på knappen («Hold for å se rollen din») og er borte igjen når du slipper, så ingen kan se den over skulderen din. Resten av tiden er skjermen lik på alles telefon. Rolleskjermen varer i 8 sekunder.
4. En tilfeldig spiller (kan også være imposteren) får **spørsmålet** med fire alternativer og leser det høyt. Klokka starter med en gang og står på **seks minutter**. Den kan ikke endres.
5. Alle **diskuterer**. Imposteren (eller imposterne) prøver å lure de andre til å svare feil. Hvordan man blir enige er opp til gruppa.
6. Spilleren med spørsmålet **krysser av** svaret dere ble enige om og låser det. Så telles det ned **5-4-3-2-1** på alle telefoner, og alle ser hva dere låste.
7. **Imposteren avslører seg.** Telefonene viser ingenting om fasit eller hvem imposteren er. Imposteren (eller imposterne, sammen) sier riktig svar høyt, og dere ser selv om dere hadde rett. Så trykker verten «Det er sagt, vis poengene».
8. **Riktig svar:** alle lojale får 1 poeng. **Feil svar:** bare imposteren får 1 poeng (er det to, får begge 1 poeng hver). Poengskjermen har en liten knapp, «Se fasit», for når dere er uenige om hva som ble sagt. Så en ny runde med nye roller, ny spiller og nytt spørsmål.
9. Først til målet vinner. Poengtavlen kan åpnes når som helst. Verten har et tannhjul ved siden av «Poeng» med vertsvalg: bytte mellom Småkrangel og Storkrangel, hoppe over runden, fjerne frakoblede spillere og avslutte spillet.

### To måter å spille på

- **På hver sin telefon** (Hytteturmodus inni koden) er spillet slik det er beskrevet over.
- **På én telefon** (Bilturmodus inni koden, 2 til 10 spillere, vertens telefon): verten legger inn alle navnene i steg 2, «Hvem spiller?». Ti er det flest som får plass (som på hver sin telefon), og fra seks spillere er det to impostere, som får vite hvem den andre er. Den øverste er verten, og verten leser alltid spørsmålet. Hver runde begynner med at telefonen sendes rundt: en liste med navnene nedover, der bare den som står for tur har «Hold for å se» (den samme stripen som i Hytteturmodus, med knappen til høyre og rollen til venstre mens den holdes). Slipper man, er rollen borte og turen går videre («Gi telefonen til …»). Når alle har sett rollen sin, gir de telefonen tilbake til verten, som trykker «Vis spørsmålet». Resten er som i Hytteturmodus, på vertens telefon. Glemt rollen din? «Se rolle» i stripen øverst åpner «Se rolle igjen»: trykk på navnet ditt og hold inne knappen. Et spill på én telefon bruker ikke nettverket, så det kan spilles uten dekning (i Hytteturmodus er verten fortsatt «serveren»).
- **Betaling og tid er de samme i begge:** tre runder gratis, så pakkene. Spillet er enten Småkrangel (først til 8 poeng, ca. 1 time) eller Storkrangel (først til 12, ca. 2 timer).
- **Med to spillere** er en runde én av tre, like sannsynlige: den første er imposter, den andre er imposter, eller ingen er imposter (da får begge 1 poeng hvis dere svarer riktig, og ingen hvis dere svarer feil). Ellers ville den ene alltid visst hvem imposteren var. Rollen din sier ikke om den andre er imposter, og avsløringen ser lik ut i alle tre. Fra tre spillere er det alltid en imposter.

### Valg som er tatt (og kan endres)

- **Uavgjort på toppen:** vinneren krones først når noen har nådd målet *og* leder alene. Står flere likt, spiller man videre til én drar fra. Verten kan også avslutte spillet og kåre den som leder.
- **Imposter og spørsmålsstiller er rent tilfeldige** (kryptografisk tilfeldig), uavhengig av hverandre. Samme spiller kan være begge deler, og samme person kan bli imposter flere ganger på rad.
- **To impostere fra seks spillere.** Antallet regnes ved starten av hver runde, blant spillerne som er med i runden (en telefon som er borte teller ikke). Fra seks er det to ulike impostere, som begge får vite riktig svar og hvem den andre er; på rolleskjermen står det «Du og Kari», mens lojale ser et «?» på samme sted, så kortene er like store. Poengene gis til alle på vinnersiden: riktig svar gir de lojale 1 poeng hver, feil svar gir begge imposterne 1 poeng hver. Faller én imposter ut midt i en runde (verten fjerner en frakoblet spiller), fortsetter runden med den som er igjen; er ingen igjen, hoppes runden over. Verten ser «to impostere» i lobbyen når det blir seks tilkoblede.
- **Mobilen er et støtteverktøy, og avsløringen skjer med stemmen.** Telefonen leser opp spørsmålene, trekker imposterne og holder styr på poengene; resten skal dere gjøre sammen, uten å se på skjermen. Derfor står verken fasit, utfall eller hvem imposteren er på noen skjerm før imposteren har sagt det høyt. Alle telefoner viser det samme under nedtellingen og avsløringen.
- **Poengene telles først når verten trykker «Det er sagt, vis poengene»**, så poengtavlen ikke røper utfallet før imposteren har sagt det.
- **Rollen (og imposterens riktige svar) kan sees igjen** under runden ved å holde inne knappen i stripen øverst («Hold for å se»). Det som kommer fram står ved siden av knappen, så fingeren ikke dekker det. Slipper man, skjules det. Stripen, tipset under klokka og vibrasjonen er like for begge roller, så ingenting på skjermen røper hvem som er imposter.
- **Logoen i lobbyen er en knapp** som tar deg tilbake til hjemskjermen, etter en bekreftelse. En gjest forlater spillet (og kan bli med igjen med koden, også etter at spillet har startet). Verten av et spill på GitHub Pages avslutter spillet for alle, fordi vertens side *er* spillet.
- **Mistet forbindelsen?** Telefoner som sovner eller laster siden på nytt kommer rett tilbake til samme sted. Har en spiller mistet nettleseren helt, kan hen åpne lenken eller skrive koden igjen og velge seg selv under «Var du med før?» (poengene følger plassen). Faller verten ut, overtar en annen spiller vertsrollen (etter 3 minutter under spillet, 10 minutter i lobbyen). Verten kan hoppe over en runde som står fast, eller fjerne en frakoblet spiller.
- **I Bilturmodus kan verten legge til og fjerne spillere underveis** (Vertsvalg › Hvem spiller): en ny spiller kommer inn med 0 poeng, eller de poengene verten velger, og spiller fra neste runde; en som fjernes tar poengene sine med seg. Det må være minst to igjen, og høyst fem.
- **Man kan bli med i et spill som har startet.** Hen skriver koden (eller skanner QR-koden), velger navn og avatar og hvor mange poeng hen hopper inn med (0 er standard, opptil én under poengmålet), og spiller fra neste runde; til da står det «Runde N pågår». De andre får vite hvem som kom og med hvor mange poeng. Går spillet fra fem til seks spillere, er det to impostere fra neste runde som vanlig. (Bilturmodus har ikke noe å bli med i: alle er på én telefon.)
- **Bare de som er med i runden kan score på den.** Er en spiller borte når runden starter (lukket fane, telefon i dvale), er hen ikke med først. Kommer hen tilbake mens gruppen fortsatt diskuterer (før svaret er låst), kommer hen med i runden og får en rolle å se på (alltid lojal, for imposterne er allerede valgt) og kan score på den. Kommer hen etter at svaret er låst, spiller hen fra neste runde. Så ingen kan «vinne» ved å være fraværende.
- **Skjermlås:** på vanlig `http` (f.eks. lokalt Wi‑Fi) kan ikke nettsiden holde skjermen våken. Appen kobler seg til igjen av seg selv når telefonen våkner, men det er smidigere om dere setter skjermlåsen til «Aldri» mens dere spiller. Over `https` (Render, tunnel) holdes skjermen våken automatisk.

## Kom i gang

Det finnes tre måter å kjøre Disputt på. Spillet og skjermene er helt like i alle tre.

**1. På nettet, uten installasjon: GitHub Pages (peer-to-peer).** Åpne lenken over. Siden ligger på GitHub Pages, som bare kan vise filer, så *vertens telefon kjører selve spillet* og de andre kobler seg rett til den (WebRTC). Verten må holde siden åpen mens dere spiller. Fungerer fra alle nett, men noen strenge nett (bedrift, enkelte mobiloperatører) kan blokkere direkte tilkobling. Detaljer, begrensninger og innstillinger: **[docs/P2P.md](docs/P2P.md)**.

**2. Kjør selv på egen maskin (Node + WebSocket).** Du trenger [Node.js](https://nodejs.org) 22 eller nyere.

```bash
npm install
npm start
```

Terminalen skriver ut to adresser. Åpne **adressen merket «På mobilen (Wi‑Fi)»** på telefonen til verten (ikke `localhost`), så peker QR-koden riktig for de andre. Alle må være på samme Wi‑Fi. Macen kan spørre om `node` skal få ta imot innkommende tilkoblinger, svar «Tillat».

**3. Egen server på nett (Render, Fly, Docker).** Mest robust: en server som alltid står, og ingen avhengighet til vertens telefon. Se **[docs/DEPLOY.md](docs/DEPLOY.md)**. GitHub Pages kan også settes til å bruke en slik server.

## Betaling (av som standard)

Spillet er gratis. Koden kan også ta betalt, men det er **slått av** helt til to variabler settes på GitHub: tre pakker bare verten kjøper (**En kveld** 75 kr, **En helg** 100 kr, **For ett år** 150 kr, altså halv pris fra 2. desember 2026; «Livstid» selges ikke lenger), en betalingsmur etter tre gratis runder, betaling med **Vipps, Apple Pay eller kort** i en Shopify-butikk som åpner seg i en ny fane (eller hos Stripe), ingen innlogging på forsiden (etter de gratis rundene kommer pakkene med «Er du allerede kunde? Logg inn» under, der verten skriver inn koden fra e-posten). Betalingsserveren er én Cloudflare Worker: [`payments/worker-shopify.js`](payments/worker-shopify.js) (med en liten D1-database) for Shopify, og [`payments/worker.js`](payments/worker.js), som ikke lagrer noe, for Stripe. **Oppsettet, steg for steg: [docs/SHOPIFY.md](docs/SHOPIFY.md)** (Stripe: [docs/BETALING.md](docs/BETALING.md)). Som et tillegg til Shopify finnes en oransje knapp **Betal med Vipps** som går rett til Vipps og lager ordren i Shopify etterpå, også av som standard: [docs/VIPPS.md](docs/VIPPS.md). Spillet teller også anonymt hva som skjer (antall per dag, ingen personer) i samme Worker, og eieren leser tallene på `/stats/` (bygd med shadcn/ui i [`tools/stats-ui`](tools/stats-ui)): [docs/STATS.md](docs/STATS.md).

## Designsystem

Utseendet er surrealistisk og lekent: fargestift/oljepastell på dyp burgunder, med funky overskrifter (Fraunces) og en vanlig serif til brødtekst (Lora).

- **Levende stilguide:** start serveren og åpne [`/design-system/`](http://localhost:3000/design-system/). Farger, typografi, avatarer, komponenter og skjermer, bygget med de samme CSS-filene som spillet.
- **Dokumentasjon:** [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md).
- **Kode:** `public/css/tokens.css` (farger, typografi, rom, former, bevegelse), `components.css` (knapper, felt, avatarer, klokke, svaralternativer …), `screens.css` (skjermene), `mantra.css` (stripen øverst med mantraet), `legal.css` (vilkårs- og personvernsiden).
- **Illustrasjoner:** de ti avatarene, rolleskjerm-øyne, teksturer og dekor genereres av `tools/art` (`npm run art`). De kan byttes ut 1:1 med håndtegnede SVG-er (samme filnavn, `viewBox 0 0 400 400`).
- **Logo:** `public/assets/logo/` (mørk brun, krem og «øye i i-prikken»), generert fra fonten med `npm run logo`.

## Språk (norsk, dansk, svensk)

Spillet kan spilles på norsk (standard), dansk og svensk. Første gang noen åpner siden kommer det et kort etter tre sekunder («Velg språk · Vælg sprog · Välj språk»); valget huskes på telefonen, og et lite flagg på forsiden åpner kortet igjen. Skjermteksten følger hver telefon for seg, mens **spørsmålene følger spillet**: språket verten hadde da spillet ble laget, velger spørsmålsbanken (`shared/banks.js`). Den danske og den svenske banken er ikke bare oversatte: spørsmål om Norge er byttet ut med spørsmål om Danmark og Sverige. Slik skrives og oversettes en tekst: [docs/I18N.md](docs/I18N.md).

## Spørsmål

Hvert spørsmål hører til en av ti kategorier i [`shared/categories.mjs`](shared/categories.mjs) (på id, felles for de tre språkene); `test/categories.test.js` feiler for et spørsmål som mangler kategori, så et nytt spørsmål må få en. Spørsmålene ligger i [`shared/questions.js`](shared/questions.js) (norsk), [`questions-da.js`](shared/questions-da.js) og [`questions-sv.js`](shared/questions-sv.js): tekst, fire alternativer og indeksen til riktig svar. De tre bankene har nesten like mange spørsmål (308 norske, 305 danske og svenske) og de samme id-ene for det som bare er oversatt; spørsmål om Norge er i den danske og den svenske banken byttet ut med nye om Danmark og Sverige (egne id-er), og `test/questions.test.js` passer på alle tre. Spillet blander kortstokken og viser alle spørsmål før noe gjentas, og aldri samme spørsmål to ganger på rad. Den norske banken har **308 spørsmål**: de fire første testspørsmålene, 11 fra et sett trykte spørsmålskort, 48 sammenligninger (hvem som er høyest, hva som veier mest, hvem som ble født først og slikt, der to av de fire svarene ligger tett), 40 om sport, film, TV og serier, musikk og litteratur og kunst, 95 universelle «hvilken er ikke …»-spørsmål som er like i alle tre språk, og resten om norsk og internasjonal allmennkunnskap, helst ting man egentlig vet men har glemt, så gruppa må diskutere seg frem (og imposteren har noe å spille på). Sjekk fakta mot en kilde, og la riktig svar stå på ulike plasser; `test/questions.test.js` passer på formen. Vær ekstra nøye med svar som kan bli utdatert (salgstall, rekorder): formuler dem så de holder, slik som «Hvilken *av disse* byene har flest innbyggere?» i stedet for et spørsmål som bare stemmer blant alternativene.

**«Visste du det?»-boksen.** Når runden er over og poengene vises, kommer en boks som underbygger det riktige svaret med én–to setninger og kilden (Store norske leksikon, Wikipedia, Den Store Danske …). Tekstene ligger i [`shared/why-no.js`](shared/why-no.js), [`why-da.js`](shared/why-da.js) og [`why-sv.js`](shared/why-sv.js), med spørsmålets id som nøkkel, og `shared/banks.js` legger dem på spørsmålene; spørsmål uten forklaring får ingen boks. Et nytt spørsmål må få en forklaring i alle tre filene (som da og sv kan oversette fra norsk når spørsmålet er det samme), og `test/questions.test.js` sjekker at hver forklaring har høyst to setninger og en kilde. To spørsmål har ingen forklaring med vilje: `by-flest-hamburg` og `by-flest-toronto` (spørsmålet sier «europeisk/nordamerikansk by», men svaret stemmer bare blant alternativene). Tidsfølsomme tall har årstall i teksten.

## Struktur

```
server/    Node-serveren (HTTP + WebSocket): index.js og static.js.
shared/    Spillmotoren (game.js = ren tilstandsmaskin, hub.js, questions.js + questions-da.js + questions-sv.js + banks.js, util.js) og avatar-rosteret.
           Kjører både i Node-serveren og, i peer-to-peer-modus, i vertens nettleser.
public/    Klienten: Preact + htm uten byggesteg (css/, js/, js/p2p/, assets/, design-system/).
payments/  Betalingsserveren (én Cloudflare Worker, for Shopify eller for Stripe). Av som standard, se docs/SHOPIFY.md og docs/BETALING.md.
shopify/   Det som limes inn i Shopify: forsiden i butikken og hele ordrebekreftelsen, på norsk, dansk og svensk (Liquid).
tools/     Generatorer (art, logo, fonter), byggeverktøy for GitHub Pages (pages/) og QA-verktøy (qa/).
test/      Enhets-, server-, QR-, bygge- og ende-til-ende-tester.
docs/      Protokoll, drift, peer-to-peer, betaling, designsystem.
```

Spillrommene ligger i minnet (ingen database, ingen kontoer). Motoren eier all spillogikk og sender hver spiller *kun det hen skal se*: ingen hemmeligheter (imposterens svar, spørsmålet, fasiten) ligger i andres data. Protokollen er beskrevet i [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Tester og kvalitetssikring

```bash
npm test               # motor, lagring/gjenoppretting, WebSocket-ende-til-ende, QR-koden dekodes, statiske ruter, bygget for Pages, betalingsserveren og sidens betalingsflyt
npm run play           # UI-test: flere "telefoner" i ekte nettleser spiller et helt spill (krever Google Chrome)
npm run play -- 6 3    # …med 6 spillere, til 3 poeng
npm run play:p2p -- 4 2  # det samme over WebRTC (peer-to-peer-bygget + lokal megler, uten internett)
npm run play:live      # det samme mot den publiserte siden på GitHub Pages (ekte megler, ekte tidtakere, ca. 1,5 min)
npm run play:car       # Bilturmodus (alle på én telefon): oppsettet, telefonen sendt rundt, «Se rolle igjen», poengene, spill igjen (node tools/qa/car.mjs [spillere] [poeng])
npm run play:car:p2p   # det samme i peer-to-peer-bygget: ingen WebSocket og ingen WebRTC, og siden lastes på nytt midt i spillet
npm run play:car:two   # Bilturmodus med to spillere: runder til første er imposter, andre er imposter og ingen er imposter alle har kommet opp
npm run play:car:pay   # Bilturmodus med betaling: tre runder gratis, så pakkene, hos en falsk Stripe, og tilbake til samme spill
npm run play:two       # to spillere, en telefon hver: runder til alle tre utfall har kommet opp (og en runde uten imposter ser lik ut på begge telefoner til poengene)
npm run qa:stuck       # en gjest som ikke får linje til verten får et råd på skjermen (ca. 40 s)
npm run qa:signalling  # kontakten med meglertjenesten faller ut (også midt i et spill), verten våkner, plassvelgeren mister linjen: alt kommer seg
npm run qa:hostile     # tilkoblinger av feil type, tilkoblinger som tier, og en full vert: ekte spillere kommer likevel inn (ca. 30 s)
npm run play:subpath   # hele spillet mot den bygde siden under /Disputt/, som på GitHub Pages
npm run play:pay       # med betaling: pakkene etter runde 3 (med «Logg inn» under), avbrutt og gjennomført betaling hos en falsk Stripe, runde 4, kjøp uten spill og innlogging på en ny telefon
npm run play:pay-slow  # det samme, men verten er borte i 75 s mens han betaler: gjestene må vente på ham
npm run play:pay-shopify  # med betaling i en falsk Shopify-butikk som åpner seg i en ny fane: lukket og åpnet igjen, avbrutt, sent varsel, gjennomført, kjøp uten spill og innlogging på en ny telefon
npm run play:pay-shopify-slow  # det samme, men verten er borte i 75 s
npm run qa:shop-live -- --url=https://pettersommerseth1994.github.io/Disputt-test  # en utlagt kopi mot den ekte butikken, til og med kassen og ikke et skritt lenger: ingenting kjøpes
npm run shots          # skjermbilde av hver skjerm i mobilstørrelse -> tmp/shots/ (VIEWPORT=390x664 for en nettleser med verktøylinjer)
npm run qa:fit         # får skjermene plass uten scrolling på de synlige skjermstørrelsene (390×664, 375×553 …)?
npm run qa:toast       # toastene («Koden er kopiert») står hele øverst på skjermen, midt på bredden, glir ned ovenfra og slipper gjennom trykk, på alle skjermstørrelser (med egen selvtest)
npm run qa:overlap     # alle skjermer, også med ti spillere, de bredeste navnene og 125 % større tekst: ingen tekst oppå annen tekst eller skåret av, bunnlinjer ugjennomsiktige, bare linjer med en knapp frosset
npm run pages:preview  # bygg og vis GitHub Pages-versjonen lokalt (http://localhost:8080)
```

## Personvern

Ingen kontoer, ingen cookies, ingen sporing. Navn og avatar finnes bare i spillets minne (serverens, eller vertens nettleser i peer-to-peer-modus) mens spillet pågår, og identiteten i nettleseren ligger i `sessionStorage` for den ene fanen. I peer-to-peer-modus kobler PeerJS' offentlige meglertjeneste telefonene sammen (den ser ikke spilltrafikken), og slik WebRTC fungerer kan spillerne teknisk se hverandres IP-adresser. Er betaling slått på, kommer ett tillegg: betalingen skjer hos Stripe (vi ser aldri kortnummeret), og tilgangen og koden ligger i nettleserens lokale lagring på vertens telefon. Betalingsserveren lagrer ingenting. Hva som behandles hvor står i [`public/personvern.html`](public/personvern.html), og vilkårene for kjøp i [`public/vilkar.html`](public/vilkar.html); selger og behandlingsansvarlig er Pesom Holding AS.

## Veikart

- En vanlig nettside (forside, regler, kontakt) på disputt.no.
- Flere spørsmål og kategorier, evt. kategorivalg per spill.
- Lyd og haptikk (kun den som svarer), «behold skjermen våken» også uten HTTPS.
- TURN-server for peer-to-peer (de få nettene som blokkerer direkte tilkobling), eller en alltid-på spillserver på Render.
- Håndtegnede avatarer og rolle-illustrasjoner i stedet for de prosedyretegnede.
