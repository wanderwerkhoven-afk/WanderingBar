# Wandering BarBack — Code Roadmap
**Broncode-audit main: 2 december 2026.** Deze roadmap beschrijft de actuele implementatie, niet de gewenste eindtoestand. **Technische koppelingen en exacte wijzigingslocaties:** [VARIABLE_REGISTRY.md](VARIABLE_REGISTRY.md). **Opslagregels:** [../VALUES.md](../VALUES.md). **Oude voortgangsnotities:** [ROADMAP_HISTORY_2026-11-11.md](ROADMAP_HISTORY_2026-11-11.md) (archief, niet leidend).

## Statuslegenda
- **Gereed in code** = aangetroffen in GitHub-broncode; niet automatisch bevestigd in live browser of Firebase.
- **Te verifiëren** = test of cloudcontrole ontbreekt.
- **Open** = nog niet geïmplementeerd of nog niet volledig afgerond.

## Werkende architectuur volgens de broncode
| Onderdeel | Status | Code-eigenaar | Afhankelijkheden / aandachtspunt |
|---|---|---|---|
| React/Vite app en hashroutes | Gereed in code | `src/main.tsx` | `src/style.css`, GitHub Pages |
| Google-login en cloudgate | Gereed in code | `src/cloud/CloudGate.tsx` | `src/firebase.ts`, `src/cloud/storageSync.ts` |
| Vier datasets lokaal + Firestore-sync | Gereed in code | `src/cloud/storageSync.ts` | `src/cloud/localRows.ts`, repositories; geen Firestore-only |
| Catalogus-CRUD en wijnfilters | Gereed in code | `src/Catalog.tsx` | `src/data/menuCatalog.ts` |
| Catalogusfoto's, hover, fullscreen | Gereed in code | `src/Catalog.tsx`, `src/Catalog.css` | `image` / `imageUrl` / Gall & Gall-metadatafallback |
| Catalogus als productbron voor evenement | Gereed in code | `src/EventDetail.tsx` | Naamgebaseerde koppeling; bierkeuzes uit opgeslagen catalogus |
| Biertap en flesplanning | Gereed in code | `src/planning/beerBar.ts` | Maximaal 3 taps; geen hardcoded tapmerken; BLADE-paklijstmateriaal wel vast |
| Inventarisbeheer | Gereed in code | `src/Inventory.tsx` | **Bevat nog hardcoded startproducten, prijsdefaults en migratie-aanvullingen** |
| Evenementen / verwijderd / herstel | Gereed in code | `src/main.tsx` | **Bevat nog hardcoded demo-evenementen bij ontbrekende lokale sleutel** |
| Evenementdetail: menu, inkoop, paklijst, planning | Gereed in code | `src/EventDetail.tsx` | Voorbereidingspunten, inventariskeuze voor de paklijst en draaiboekvoorstellen |
| Workshop-/cateringprijzen | Gereed in code | `src/planning/workshopPricing.ts`, `src/planning/cateringPricing.ts` | Prijsdefaults zijn codeconstanten; niet automatisch catalogusproducten |
| Offertes/facturen en menukaartprint | Gereed in code | `src/planning/*Documents.ts`, `src/planning/workshopQuotes.ts`, `src/documents/*` | Browserprint vs document-PDF onderscheiden |
| Firestore v2-velden | Deels gereed | `src/cloud/storageSync.ts` | Alleen bij schrijven van gewijzigde/nieuwe records; legacy `value` blijft |

## Prioriteit 1 — Gegevensveiligheid en cloudintegriteit
- [ ] **Firestore-inventarisatie met echt account**: per collectie aantallen, records, afbeeldingslinks en eventuele dubbele ID's controleren. GitHub-code geeft geen inzage in daadwerkelijke database-inhoud.
- [ ] **Back-up vóór migratie**: alle vier datasets lokaal én in Firestore exporteren; herstel testen.
- [ ] **Verifiëren op twee apparaten**: catalogusfoto's, nieuwe producten, inventaris, evenementen en conflictafhandeling.
- [ ] **Document-ID-strategie**: catalogus-ID wordt nu uit `name` afgeleid in `src/cloud/localRows.ts`; bij hernoemen verandert de identiteit. Plan stabiele product-ID's en migratie van evenementverwijzingen.
- [ ] **v1→v2 backfill**: bestaande Firestore-documenten idempotent migreren, zonder verlies of onbedoelde duplicaten; aantallen en verwijzingen vergelijken.
- [ ] **Firestore-only**: na succesvolle migratie UI-repositories direct op Firestore aansluiten; localStorage hooguit als cache/offline laag. **Nu niet geïmplementeerd.**
- [ ] Firestore Security Rules, Google Auth authorized domains en GitHub Pages deployment live verifiëren.

## Prioriteit 2 — Laatste hardcoded data opschonen
- [x] Productcatalogus zelf bevat geen ingebouwde standaarddranken meer: `src/data/menuCatalog.ts` en `src/Catalog.tsx`.
- [x] Evenementbierselectie gebruikt opgeslagen catalogusproducten: `src/EventDetail.tsx`.
- [x] Hardcoded biernamen, bier-ABV en bier-smaakprofielen uit biercatalogus-/evenementcode verwijderd.
- [ ] **Inventarisstartdata**: `src/Inventory.tsx` bevat `seed`, `starter`, `beverageStarter`, `extraStarter`, `homemadeStarter`, `verifiedPrices` en `addBeerBarOptions()`. Eerst clouddata controleren; vervolgens veilig uitschakelen/verwijderen, zonder bestaande voorraad te wissen.
- [ ] **Demo-evenementen**: `src/main.tsx` heeft `sampleEvents` fallback als events-sleutel ontbreekt. Na controle lege dataset expliciet ondersteunen zonder demo-injectie.
- [x] **Draaiboek**: optionele suggesties per bekende dienst in `src/planning/preparationPresets.ts`. Nieuwe paklijstregels komen uit de inventaris; bestaande lijsten worden niet bij openen gevuld of gewijzigd.
- [ ] **Bierbar-materialen**: `src/planning/beerBar.ts` bevat vaste paklijstbenamingen (o.a. BLADE-biertap, ijsbak, ijsblokjes). Beslis of deze via inventarisartikelen moeten worden gekoppeld.
- [ ] **Overige businessdefaults**: prijzen, menu-ontwerppresets en dienstopties zijn nog vaste codeconfiguratie. Alleen naar database verplaatsen als dat functioneel gewenst is.

## Prioriteit 3 — Testdekking en regressie
- [ ] `npm test` (`tests/localRows.test.mjs`) en `npm run build` op de actuele main-revisie controleren; CI-status is geen bewijs van alle browserflows.
- [ ] Event: bierkaart met 0/1/3 taps, 0/meerdere flesbieren, oudere selecties en ontbrekende catalogusproducten testen.
- [ ] Menukaart: A4/A5, 3–6 cocktails, 11–16+ bieren, wijnfilters, afdruk in Chrome/Edge controleren.
- [ ] Foto: directe `imageUrl`, geüploade `image`, kapotte URL, Gall & Gall-fallback, hover op desktop en fullscreen op mobiel testen.
- [ ] Firestore: wijzigingen, verwijderingen, hernoemen, twee apparaten, conflict/merge, offline en grote afbeeldingen testen.
- [ ] Documenten: workshop, catering en overige offertes/facturen inclusief btw en prijzen testen.

## Wijzigingsprotocol (verplicht voor toekomstige werkzaamheden)
1. Zoek in [VARIABLE_REGISTRY.md](VARIABLE_REGISTRY.md) de functie, eigenaar en alle afnemers.
2. Controleer de **huidige broncode op main**; documentatie is een navigatiehulp, nooit vervanging voor code-inspectie.
3. Pas model, UI, afnemers, opslag en Firestore-velden samen aan; controleer legacy-data.
4. Test, controleer build en deploy; rapporteer ongeteste onderdelen expliciet.
5. Werk **in dezelfde wijzigingsronde** `VARIABLE_REGISTRY.md`, `CODE_ROADMAP.md` en zo nodig `VALUES.md` bij.
6. Verplaats afgeronde taken naar **Gereed in code**, maar markeer live-/cloudverificatie pas afgerond na echte controle.

**Laatste inhoudelijke productwijziging vóór deze audit:** vaste bierproductlijsten verwijderd en bierselectie catalogusgestuurd gemaakt. **Documentatiecorrectie van deze audit:** de inventaris bevat nog wel hardcoded producten; eerder geformuleerde claims dat álle hardcoded producten weg waren, waren te ruim.

## Documentatiebeheer — verplicht
- [x] `AGENTS.md` bevat het repositorybrede protocol: bij elke codewijziging alle drie de documenten actualiseren.
- [x] `.github/workflows/documentation-contract.yml` controleert bij push en pull request of code-/configuratiewijzigingen samen met updates aan `VARIABLE_REGISTRY.md`, `CODE_ROADMAP.md` en `VALUES.md` worden aangeleverd.
- [ ] Controleren dat de nieuwe workflow daadwerkelijk slaagt op GitHub Actions; inhoudelijke correctheid blijft een handmatige code-audit.

## Firestore v3 — implementatiestatus
- [x] V3-doelstructuur en veilige migratiegates gedocumenteerd in `docs/FIRESTORE_V3_MIGRATION.md`.
- [x] Paden en nieuwe naam-onafhankelijke ID-helper vastgelegd in `src/cloud/firestoreV3.ts` (nog niet aangesloten).
- [ ] Werkelijke Firestore-data, eigenaar-UID, duplicaten, categorieën en cloudback-up controleren.
- [ ] Eigenaar-beperkte v3 Security Rules voorbereiden, publiceren en testen; legacy-toegang behouden.
- [ ] Niet-destructieve kopie uitvoeren, manifest/ID-mapping en aantallen verifiëren.
- [ ] Alle catalogus-/evenementreferenties en opslagrepositories naar vaste ID's migreren.
- [ ] Sync op twee apparaten, event-hernoemen, verwijderde evenementen, conflict en rollback testen.
- [ ] Pas daarna v3 activeren; legacy-data voorlopig behouden.
**Live-status:** de applicatie gebruikt nog `users/{uid}`; er zijn geen Firestore-documenten verplaatst.

## V3-migratiewizard — voortgang
- [x] Handmatige wizard voor inspectie, lokale/cloudvergelijking, downloadback-up, kopiëren en document-voor-document controle toegevoegd.
- [x] Concept Security Rules voor v3 toegevoegd met eigenaarcontrole en behoud van legacy-regels.
- [ ] Regels publiceren in Firebase Console en autorisatie controleren.
- [ ] Wizard uitvoeren op echte accountdata; categorieën en ID-conflicten inspecteren.
- [ ] V3-referenties en live sync omschakelen na geverifieerde kopie; daarna pas legacy opruimen.

- Correctie: v3-workspace leesrecht apart van update-recht gedefinieerd; leesoperaties vereisen geen `request.resource`.

- [x] TypeScript-fouten uit GitHub Actions annotaties in migratiewizard en CloudGate verholpen (Firestore `doc` overload, `Array.at`, nullable user). Buildstatus afzonderlijk via Actions controleren.

## V3 runtime-omschakeling (2026-11-11)
- `storageSync.ts` controleert bij inloggen de v3-root, eigenaar, `verifiedRecords` en exacte legacy/v3-inhoud per dataset. Bij overeenstemming kiest de app v3; anders wordt de sessie geblokkeerd zonder gegevens te overschrijven. Bij ontbrekende v3-root blijft legacy actief.
- V3 leest catalogus- en inventariscategorieën uit de nieuwe subcollecties, en events/deletedEvents rechtstreeks; schrijft met stabiele paden en `legacyValue`/`legacyId` voor compatibiliteit. Hernoemen van evenement verandert de document-ID niet. De oude Firestore blijft bewaard.
- `CloudGate` gebruikt de gekozen modus voor live sync. Migratiewizard verschijnt alleen in legacy-modus.
- **Nog niet live geverifieerd:** werkelijke browserflows, Firestore-regels, build en synchronisatie op twee apparaten. Er is geen opruimactie uitgevoerd.

- TypeScript-compatibiliteit: dynamische Firestore-collectie-/documentpaden als volledige slash-string aan `collection()`/`doc()` doorgegeven.

- Toegangsherstel: `detectMode()` valt bij geweigerde v3-root-read uitsluitend terug op de bestaande, UID-beveiligde legacy-workspace na geslaagde legacy-meta-read. Geen v3-writes of dataverwijdering; v3-autorisatie moet apart worden hersteld.

## Migratie-bootstrap herstel
- De migratiewizard controleert `users/{uid}/meta/workspace` en maakt het ontbrekende document aan vóór de eerste v3-write. De eigenaar-afgeschermde v3-root kan vóór creatie een `permission-denied` teruggeven; de wizard probeert dan de door Security Rules beveiligde create. Een reeds geclaimde workspace van een ander account wordt door de regels geweigerd.
- Geen bestaande records verwijderd. Een geslaagde kopie moet nog in de echte Firebase Console worden bevestigd; na herladen controleert de app de v3-kopie en kiest dan de nieuwe sync.

- Migratievoortgang: `MigrationV3.tsx` houdt `progress` bij met `done`, `total` en `phase`; toont toegankelijke voortgangsbalk met percentage en aantal tijdens kopiëren en documentverificatie. Bij fout blijft de fase 'Migratie onderbroken' zichtbaar. De knop blijft tijdens verwerking uitgeschakeld.

## Firestore nested-array foutcorrectie
- `src/cloud/firestoreSafeData.ts` zet uitsluitend direct geneste arrays in gestructureerde Firestore-velden om naar een herkenbare JSON-marker `__wanderingBarNestedArrayJson`, omdat Firestore arrays-in-arrays weigert. De volledige oorspronkelijke JSON blijft **ongewijzigd** in `legacyValue`, waarmee de app synchroniseert en de migratie controleert.
- Zowel migratiebatch (`MigrationV3.tsx`) als toekomstige v3-sync (`storageSync.ts`) gebruiken dezelfde omzetting. Herhaald kopiëren is idempotent per vast documentpad; oude clouddata blijven behouden.

- Buildfix: ontbrekende expliciete `firestoreSafeData`-import in `MigrationV3.tsx` toegevoegd na TypeScript `Cannot find name`-fout in GitHub Actions. Geen wijziging aan opgeslagen gegevens.

## V3-only cutover (2026-11-11)
- `src/cloud/storageSync.ts` leest/schrijft **uitsluitend** `WanderingBar/main`-subcollecties; geen `users/{uid}`-queries, meta-writes, legacy-modus of legacy-vergelijking meer.
- `prepareSync()` controleert ownerUid, migratiestatus, verifiedRecords en minimaal het geverifieerde aantal v3-records; bij fout wordt lokale data niet vervangen.
- `CloudGate.tsx` toont geen migratiewizard meer. `firestore.rules` bevat alleen owner-gebonden v3-rechten; de oude user-paden worden niet langer toegestaan **na handmatige publicatie**.
- Bestaande lokale cache en originele JSON-envelope `legacyValue` blijven behouden voor compatibiliteit; dit zijn geen verbindingen naar de oude Firestore-collecties.
- Oude Firestore-documenten zijn **niet verwijderd** en blijven een herstelkopie; de code kan ze niet meer lezen. Rules moeten nog in Firebase Console worden gepubliceerd en live tests moeten worden uitgevoerd.

- TypeScript cleanup v3-only: ongebruikte `setDoc`-import uit storageSync verwijderd.

## Wijncatalogus — vlag herkomstland (2026-11-11)
- `Catalog.tsx`: `WineCountryFlag` leest bestaande `MenuEntry.country` en toont op wijnfoto's een ronde vlag rechtsboven. Ondersteunt gangbare Nederlandse/Engelse landnamen; ontbrekend of onbekend land toont geen vlag.
- `Catalog.css`: `catalog-wine-country-flag` overlay (40px desktop / 34px mobiel) met lichte rand en schaduw. Geen wijzigingen aan catalogusdata, Firestore of afbeeldingslinks.

## Wijnvlaggen via flag-icons (2026-11-11)
- NPM dependency `flag-icons@^7.3.2`; CSS uit `flag-icons/css/flag-icons.min.css` wordt lokaal door Vite gebundeld, zonder runtime API of netwerkverzoek voor vlaggen.
- `WineCountryFlag` in `src/Catalog.tsx` zet landnaam (`MenuEntry.country`) om naar ISO alpha-2-code en rendert `fi fi-{code}`. Ook tweelettterige ISO-codes worden ondersteund.
- `src/Catalog.css` toont het SVG-vlagbeeld binnen de ronde badge. Geen wijzigingen aan Firestore-records of productfoto's.

- Landmapping uitgebreid: `Noord-Macedonië`, spellingvarianten en `North Macedonia` verwijzen naar ISO-code `mk` (`fi fi-mk`); bestaande catalogusgegevens blijven intact.

## Tijdelijke bierimport (2026-11-12)
- `src/data/temporaryBeerSeed.ts`: 32 unieke biernamen uit gebruikerslijst, drie BLADE-vaten en 29 flesbieren. Dubbele vermeldingen van Birra Moretti BLADE en Lagunitas IPA BLADE zijn samengevoegd; fles en vat blijven afzonderlijke producten.
- `src/Catalog.tsx`: zichtbare handmatige knop onder tab Bieren; pas na inloggen en synchroniseren te gebruiken. Import dedupliceert op naam, voegt alleen ontbrekende items toe aan bestaande lokale catalogus en vraagt cloudsync aan. Geen automatische seed bij opstart.
- `tasteProfile` bevat tijdelijk uitsluitend de aangeleverde verpakkingstype-aanduiding; alcoholpercentage, afbeeldingen en overige ontbrekende productgegevens zijn niet verzonnen.
- Na verificatie van 32 producten in Firestore v3: importknop, seedbestand en tijdelijke styling verwijderen; behoud cloudgegevens.

## Geverifieerde bierproductlinks en beeldmetadata (2026-11-12)
- Vier exacte, publiek gevonden productpagina's toegevoegd aan tijdelijke bierseed: Affligem BLADE, Lagunitas BLADE, Birra Moretti BLADE (Beerwulf UK), BrewDog Punk IPA (HANOS). Overige 28 hebben nog geen geverifieerde directe productpagina; geen fictieve URLs.
- Bij handmatige import probeert `enrichBeerImages` voor deze geverifieerde pagina's de HTTPS productafbeelding via Microlink te achterhalen en als `imageUrl` op te slaan. Afbeelding kan ontbreken als externe metadata niet bereikbaar is. Andere bieren blijven zonder afbeelding totdat exacte bron is gecontroleerd.
- Geen import uitgevoerd; Firebase nog niet gewijzigd. Externe metadata is best-effort, geen garantie dat de foto de juiste verpakking toont.

## Bierimport bronlinks vervolgonderzoek (2026-11-12)
- 17 extra bieren hebben een specifiek gevonden bron-/verkooppagina gekregen; 21 van 32 seeditems hebben nu een sourceUrl. Productpagina's zijn niet allemaal flesvarianten: o.a. Funky Falcon (blik), Crank the Juice (blik), Bird of Prey (vergelijkingspagina); controleer verpakking voor gebruik.
- Microlink image metadata wordt bij import best-effort opgehaald voor alle toegestane bronhosts. Dit is geen geverifieerde directe afbeeldingslink; indien ontbrekend blijft imageUrl leeg. Geen Firestore-mutatie voor importknop wordt aangeklikt.

## Bierbronlinks afronding (2026-11-12)
- Negen extra gevonden product-/categoriepagina's toegevoegd (Affligem, Birra Moretti, Kees, Corona, Frontaal, Moersleutel Motor Oil, Sol, Tripel Karmeliet, Uiltje Wit). Totaal 30/32 items met bronlink.
- Uiltje Wit is alleen een witbiercategorie (huidig product heet Wizard Wit); Sol bij Jumbo is uit assortiment; Corona is een categoriepagina. Links niet gelijkstellen aan actuele bestelbaarheid.
- `Brouwerij Noordt Noordtsingle` en `Speciaalbier tripel flesjes` blijven zonder specifieke URL omdat geen exact identificeerbare, betrouwbare kooplink bevestigd is. Blik is toegestaan. Afbeeldingsmetadata wordt pas tijdens handmatige import geprobeerd; niet gegarandeerd.

## Firebase authoritative cloud (2026-11-12)
- Firestore v3 `WanderingBar/main` is de enige bron van waarheid. Bij inloggen wordt de serverinhoud gelezen; lokale gegevens worden nooit bij login naar Firestore geüpload of samengevoegd.
- `verifiedRecords` is uitsluitend migratie-auditmetadata en geen minimum voor huidige aantallen; verwijderingen blijven geldig.
- Afwijkende niet eerder gesynchroniseerde cache vereist eerst een back-up en expliciete keuze voor Firebase. De merge-optie is uitgeschakeld.
- Live cloud snapshots werken de lokale cache bij als er geen ongesynchroniseerde lokale wijziging is; gelijktijdige wijziging stopt synchronisatie met foutmelding, in plaats van stil te overschrijven. De eerdere permanente `conflict=true` bij normale remote updates is verwijderd.
- Lokale bewerkingen in een geopende sessie worden voorlopig via bestaande 1,2-seconde synchronisatie naar Firestore geschreven; offline wijzigingen zijn nog niet als transactionele queue geïmplementeerd. Deze aanpak is cloud-authoritative bij login, maar geen volledig server-first CRUD.

## Buildherstel 2026-11-12
- `src/Catalog.tsx`: extra JSX `}` in de tijdelijke bierimportknop verwijderd. Dit veroorzaakte TS1003/TS1382 en blokkeerde alle GitHub Pages-deployments sinds de importfunctie.
- De Firebase source-of-truth-fix was daardoor nog niet gepubliceerd. Nieuwe deploy controleren vóór gebruik.

## Bierimport metadataherstel (2026-11-12)
- Importknop vult nu bij reeds geïmporteerde bieren ontbrekende `sourceUrl` aan; bestaande gebruikerslinks en productdata blijven behouden. Ontbrekende bieren worden toegevoegd.
- `enrichBeerImages` probeert nu afbeeldingen op zowel nieuwe als bestaande bieritems met bronlink op te halen; `imageUrl` blijft leeg wanneer de externe metadata niet beschikbaar is. Geen claim van 32 geverifieerde afbeeldingen.
- Bierkaarten tonen product-/leverancierslink; biereditor heeft een bewerkbaar veld voor `sourceUrl` naast `imageUrl`.

## Biersoort en verpakking (2026-11-12)
- `MenuEntry.beerStyle?: string`: bierstijl (Blond, IPA, Witbier, Stout, enz.), zichtbaar als badge op bierkaart en als select in biereditor.
- `MenuEntry.beerPackaging?: 'Fles'|'Blik'|'Tap'`: fysieke verpakking; aparte select in editor en zichtbaar op bierkaart. BLADE 8L is Tap, expliciete blikproducten Blik, overige aangeleverde flesbierproducten Fles als initiële importwaarde.
- `temporaryBeerSeed` heeft 32 bierstijlen en verpakkingen; bestaande Firestore-catalogusitems worden via handmatige import uitsluitend voor ontbrekende velden aangevuld, bestaande handmatige waarden worden niet overschreven.
- `tasteProfile` blijft apart bestaan; oude seedwaarden Flesbier/BLADE 8 L blijven voor achterwaartse compatibiliteit zichtbaar totdat inhoudelijke smaakprofielen worden toegevoegd.

## Bierkaart tags (2026-11-12)
- `Catalog.tsx` toont `beerStyle` als primaire categorie-badge (zoals `wineCategory` bij wijn) en `beerPackaging` als tweede compacte tag in de bovenste kaartregel.
- Verpakking en bierstijl worden niet meer herhaald in de beschrijving; `tasteProfile` is uitsluitend voor echte smaaknotities, historische importwaarden `Flesbier`/`BLADE 8 L` worden in de kaart verborgen.
- `Catalog.css`: `.catalog-product-packaging` en flex-layout voor `.catalog-product-top`; geen wijziging aan Firestore-schema of opgeslagen bierrecords.

## Biercatalogus sortering (2026-11-12)
- `compareBeerEntries` sorteert alleen de weergave, niet de Firestore-records: Tap/BLADE/fust eerst alfabetisch; daarna fles en blik samen in stijlclusters Pils, Lager, Blond, Witbier, Weizen, Dunkelweizen, Pale Ale, IPA, Dubbel, Tripel, Saison, Bock, Porter, Stout, Fruitbier, Alcoholvrij IPA, Overig; onbekende stijlen achteraan. Binnen stijlen alfabetisch op naam.
- Wijnsortering blijft ongewijzigd totdat de gewenste wijnvolgorde is opgegeven.

## Bierclusterfilters (2026-11-12)
- `beerClusterFilter` is lokale UI-state, standaard `Alle bieren`. Filteropties: Tapbier, Licht en toegankelijk, Tarwebieren, Hoppige bieren, Belgische en kruidige stijlen, Donkere bieren, Fruitbier, Alcoholvrij IPA, Overig.
- `beerClusters` groepeert biersoorten volgens de bestaande vaste sortering; bij geselecteerd stijlcluster worden alleen fles- en blikbieren getoond, omdat Tapbier een afzonderlijke eerste groep is. `isTapBeer` ondersteunt expliciete Tap en oude BLADE/fust-naam.
- `shownBeers` filtert en sorteert zonder Firestore of localStorage te muteren; teller toont aantal zichtbare resultaten. Onbekende bierstijlen vallen onder Overig.

## Tijdelijke bierimport verwijderd (2026-11-12)
- `src/data/temporaryBeerSeed.ts` is uit de repository verwijderd, inclusief alle hardcoded bierrecords, leverancierslinks, automatische metadata-import en backfillfuncties.
- `src/Catalog.tsx`: tijdelijke importknop, importstatus en import-afhankelijke state en import verwijderd. De biercatalogus leest uitsluitend bestaande records uit de normale catalogus/Firebase-synchronisatie; bestaande biersoort/verpakking-tags, bewerken en bierclusterfilters blijven intact.
- `src/Catalog.css`: ongebruikte `.catalog-beer-import`-styling verwijderd.
- Er is geen Firestore-delete of migratie uitgevoerd: bestaande gesynchroniseerde bierrecords blijven bewaard. Eerdere documentatie over de tijdelijke import is historische context, niet langer actief.

## Cocktailcategorieën en filters (2026-11-12)
- `MenuEntry.cocktailCategory?: 'Signature'|'Classics'|'Show'` is optionele persistente categorisatie van cocktailrecords; geen automatische toekenning of seed.
- `cocktailFilter` is lokale UI-state, standaard Alle cocktails; opties Signature, Classics, Show en Niet ingedeeld voor oude records.
- Cocktailkaarten tonen de categorie als badge boven de afbeelding, of Cocktail als fallback; editor biedt een categorie-select. Filter wijzigt alleen weergave en schrijft niets naar Firestore.

## Mocktailcategorieën en filters (2026-11-12)
- `MenuEntry.mocktailCategory?: 'Signature'|'Classics'|'Show'` is optionele categorie voor mocktails, los van `cocktailCategory`; wordt via bestaande catalogusopslag en Firebase v3 gesynchroniseerd.
- `mocktailFilter` is lokale UI-state met Alle mocktails, Signature, Classics, Show en Niet ingedeeld; bestaande mocktails krijgen niet automatisch een categorie.
- Mocktailkaarten tonen de geselecteerde categorie als bovenste tag, of Mocktail als fallback. In de mocktaileditor is een categorie-select toegevoegd. Filter wijzigt alleen de weergave.

## Bier alcoholpercentage editor (2026-11-12)
- Biereditor heeft een invoerveld `Alcoholpercentage (%)` met numerieke validatie 0–100, stap 0,1 en lege waarde toegestaan.
- Gebruikt het bestaande `MenuEntry.alcoholPercentage?: number` (geen schemawijziging); opslag via `writeMenuCatalog` en bestaande Firestore v3 sync.
- Bierkaart toont reeds `alcoholPercentage` als percentage-tag. `EventDetail.tsx` leest dit bestaande veld al bij het genereren van de biermenukaart; ontbrekende waarden worden niet ingevuld of verzonnen.

## Alcoholvrij bierstijl (2026-11-12)
- De bierstijl en clusterfilter heten voortaan `Alcoholvrij` in plaats van `Alcoholvrij IPA`; editor biedt `Alcoholvrij` als keuze.
- `displayBeerStyle` toont oudere catalogusrecords met `beerStyle: 'Alcoholvrij IPA'` eveneens als Alcoholvrij. `beerCluster` accepteert beide opslagwaarden, zodat bestaande Firestore-records zichtbaar en filterbaar blijven zonder automatische datamigratie.
- Bij het opnieuw opslaan vanuit de editor wordt de genormaliseerde nieuwe waarde `Alcoholvrij` opgeslagen. Andere bierstijlen blijven ongewijzigd.

## Blond bier verplaatst naar Belgisch cluster (2026-11-12)
- `beerClusters`: Licht en toegankelijk bevat alleen Pils en Lager; Blond valt onder Belgische en kruidige stijlen, samen met Dubbel, Tripel en Saison.
- `beerStyleOrder` sorteert Blond voortaan binnen het Belgische cluster (na IPA, vóór Dubbel). Bestaande `beerStyle: 'Blond'` records blijven ongewijzigd in Firestore; alleen filtergroepering en weergavevolgorde wijzigen.

## Eventselecties gekoppeld aan catalogus (2026-11-12)
- `EventDetail` leest bestaande catalogusrecords via `readMenuCatalog`, luistert naar `wandering-catalog-updated` en `storage`, en gebruikt dezelfde objecten voor selectie, beschrijvingen, alcoholpercentages en inkoopberekening.
- `BEER_CLUSTERS`, `beerCluster`, `isTapBeer`, `compareBeerEntries` in `src/data/menuCatalog.ts` zijn gedeelde biercategorie- en verpakkingsregels voor events; tapbier en fles/blik worden afzonderlijk geselecteerd, inclusief historische eventselecties.
- `eventBeerFilter` ondersteunt Alle bieren, Tapbier en alle actuele bierclusters; `eventCategoryFilter` ondersteunt Signature, Classics, Show en Niet ingedeeld voor cocktail-/mocktailevents. Eventlijst toont de cataloguscategorietags.
- Ingrediënten voor inkoop worden uit de actieve catalogusstate afgeleid en opnieuw berekend bij cataloguswijziging (niet uit een apart opnieuw gelezen snapshot). Geen catalogusdata gekopieerd naar eventrecords; events bewaren alleen namen, aantallen en menukaartinstellingen.

## Afzonderlijke menukaartteksten per catalogusproduct (2026-11-12)
- `MenuEntry.menuDescriptionFull`, `menuDescriptionShort`, `menuDescriptionKeywords` zijn optionele bewerkbare velden voor 3-, 2- en 1-regelige eventmenukaartvarianten, onafhankelijk van `tasteProfile`.
- De cataloguseditor toont deze velden voor alle producttypen; de bestaande catalogusopslag/Firebase-sync bewaart ze zonder migratie.
- Bij bier- en wijnmenukaarten wordt de gekozen tekstvariant rechtstreeks uit de catalogus gelezen. Indien leeg, blijft de bestaande automatische omschrijvingslogica werken. Alcoholpercentage blijft apart uit `alcoholPercentage` komen. Bij andere menu's heeft de uitgebreide tekst voorrang boven smaakprofiel en ingrediënten.

## Eventselectie buildcorrectie (2026-11-12)
- De `visibleMenu`-filterexpressie in `EventDetail.tsx` had een ontbrekende afsluitende haak; dit is gecorrigeerd zodat de TypeScript-build kan slagen. Filtergedrag is ongewijzigd.

## Datasheet-export bieren en wijnen (2026-11-12)
- `Catalog.exportDatasheet(type)` downloadt een UTF-8 CSV met BOM en puntkomma-scheiding van alle actuele catalogusproducten van type `Speciaalbier` of `Wijn`, ongeacht actieve zoek- of clusterfilters.
- Exportvelden: naam, type, bierstijl, biercluster, verpakking, alcoholpercentage, smaakprofiel, wijnsoort, druiven, land, regio, productlink, `menuDescriptionFull`, `menuDescriptionShort`, `menuDescriptionKeywords`.
- Bestandsnamen `wanderingbar-bieren-datasheet.csv` en `wanderingbar-wijnen-datasheet.csv`. Alleen-lezen export; geen mutaties in lokale opslag of Firebase; productfoto's en base64 uitgesloten.

## Inventarisafbeeldingen gecentreerd (2026-11-12)
- `.inventory-product-media img` gebruikt `object-fit: cover` en `object-position: center center` zodat zowel geüploade Base64-foto's als afbeeldingslinks het volledige afbeeldingsvlak van de inventariskaart vullen zonder onderaan te hangen. De bestaande afbeeldingbytes en Firebase-inventarisdata worden niet gewijzigd. Foto's kunnen aan de randen worden bijgesneden.

## Inventarisafbeelding: robuuste framepositionering (2026-11-12)
- Correctie op vorige CSS: `.inventory-product-media` is een `position:relative` flexcontainer; directe `img`-kinderen worden absoluut met `inset:0`, `object-fit:cover` en `object-position:50% 50%` geplaatst. Dit voorkomt dat de browser de afbeelding als intrinsiek klein grid-item onderaan toont. Geen afbeeldingsbestanden of Firestore-data aangepast.

## Inventariskaarten gelijk aan catalogus (2026-11-12)
- `src/inventory.css`: inventariskaarten gebruiken dezelfde productfotohoogte (230px desktop, 185px mobiel), binnenpadding, `object-fit:contain`, gecentreerde foto, achtergrond en kaartpadding als de cataloguskaarten. De eerdere `cover`/absolute-positioning overrides worden expliciet overschreven zodat productfoto's volledig zichtbaar blijven.
- Geen aanpassing aan inventarisrecords, afbeeldingsbytes, Firebase of eventgegevens. Geüploade foto's met ingebakken witruimte kunnen die witruimte nog tonen; CSS kan dat niet betrouwbaar verwijderen zonder bijsnijden.

## Inventarisfoto hover en lightbox (2026-11-12)
- `InventoryProductImage` in `src/Inventory.tsx` hergebruikt de bestaande catalogus-hover-preview en fullscreen-lightbox styling. Desktop-hover toont grote preview; klikken/tikken op foto opent een modal met sluitknop, buitenklik en Escape.
- De fotoknop is los van de productdetails-/bewerkknop, zodat foto vergroten niet de inventariseditor opent. `inventory-product-zoom-hint` en `inventory-product-details` zijn in `src/inventory.css` vastgelegd. Geen wijziging aan data of afbeeldingen.

## Inventaris gebruikt cataloguskaartcomponentstijlen (2026-11-12)
- `Inventory.tsx` importeert `Catalog.css` en past de echte catalogusklassen `catalog-product-grid`, `catalog-card`, `catalog-product-card`, `catalog-product-top`, `catalog-product-type`, `catalog-product-media`, `catalog-product-image-button`, `catalog-product-zoom-hint`, `catalog-product-footer` toe op inventarisproducten.
- `inventory.css` harmoniseert uitsluitend inventaris-specifieke layoutverschillen en behoudt dezelfde afmetingen, fotohoogtes, hover, lightbox, mobiele 2-koloms grid en kaartuitstraling als de catalogus. Bestaande inventarisvelden, bewerkactie, recepten en data blijven intact.

## Transparante productfoto's behouden (2026-11-12)
- `imageToBase64` in `src/eventImage.ts` controleert het alpha-kanaal na resizen: afbeeldingen met transparante pixels worden als `image/png` opgeslagen, ondoorzichtige foto's blijven compacte `image/jpeg`.
- Hiermee wordt voorkomen dat transparante inventaris-/catalogus-PNG's bij upload een zwarte achtergrond krijgen. De bestaande Firestore-limiet van 700.000 tekens blijft gelden; een te grote PNG krijgt een foutmelding en wordt niet opgeslagen.
- Eerder naar JPEG omgezette bestanden zijn niet automatisch te herstellen: upload daarvoor het originele PNG-bestand opnieuw. Bestaande opgeslagen data worden niet gemigreerd of overschreven.

## Automatische compressie van transparante PNG's (2026-11-12)
- `imageToBase64` probeert tot 12 resolutiestappen (80% per as) tot een data-URL onder 700.000 tekens past. Bij transparantie wordt op iedere stap PNG met alpha-kanaal behouden; ondoorzichtige foto's blijven JPEG. Dit verhelpt Firestore-afwijzing van grote PNG's zonder zwart vlak te introduceren.
- Geen mutatie aan bestaande Firestore-afbeeldingen of records; nieuwe uploads krijgen automatisch de kleinst noodzakelijke resolutie.

## Firestore-documentlimiet inventaris (2026-11-12)
- `imageToBase64` verkleint transparante PNG's stapsgewijs tot maximaal 400.000 data-URL-tekens, met behoud van alpha. Dit reserveert ruimte voor overige productvelden en Firestore-serialisatie.
- `Inventory.save` meet de UTF-8-grootte van het volledige artikel vóór opslag en blokkeert artikelen boven 750.000 bytes met een concrete melding. Zo wordt een te grote reeds lokaal aanwezige afbeelding niet opnieuw naar Firestore geschreven. Herupload origineel PNG of verwijder oude afbeelding; bestaande data worden niet automatisch verwijderd.

## Inventarisfoto's: Firestore dubbele opslag en synchronisatiefout (2026-11-12)
- Cloud v3 slaat inventarisvelden én `legacyValue` (het volledige JSON-object als string) in hetzelfde document op. Daarom is de werkelijke Firestore-documentgrootte ongeveer tweemaal de lokale JSON-grootte.
- `imageToBase64` reduceert afbeeldingen automatisch tot maximaal 180.000 data-URL-tekens, inclusief transparante PNG met intact alpha-kanaal.
- `Inventory.save` controleert voortaan `2 × JSON-bytegrootte + 10 KB` tegen een conservatieve grens van 700 KB, in plaats van enkel de lokale recordgrootte.
- Syncfouten melden expliciet dat Firebase niet heeft opgeslagen en dat herstarten lokale wijzigingen kan laten verdwijnen. Bestaande cloudrecords worden niet gewijzigd. Na update moeten eerder te grote PNG's opnieuw worden geselecteerd en opgeslagen.

## Inventaris opslaan: toast (2026-11-12)
- `Inventory.tsx`: na geslaagde lokale kaartopslag verschijnt 3,5 seconden een toegankelijke toast `Artikel lokaal opgeslagen · synchronisatie met Firebase volgt`.
- De toast wordt niet getoond bij validatiefouten of te grote afbeeldingen en claimt geen succesvolle cloudsync voordat Firebase heeft bevestigd. `inventory-save-toast` is vormgegeven in `inventory.css`.

## Inventarisfoto's blijven na herstart behouden (2026-11-12)
- Root cause: Firestore v3 schreef de Base64-afbeelding tweemaal in één document (`image` én `legacyValue`). `storageSync.writeDataset` schrijft `image` niet meer als afgevlakt veld voor inventaris; `legacyValue` behoudt de volledige afbeelding en bestaande records blijven leesbaar. Andere velden en datasets blijven onveranderd.
- `Inventory.save` schrijft de volledige nieuwe inventaris eerst expliciet naar `localStorage` en toont bij quota-/opslagfouten een fout in plaats van een misleidende succes-toast. Ook achtergrondopslagfouten worden zichtbaar. De cloud blijft autoritatief; toast betekent uitsluitend lokaal opgeslagen, niet cloudbevestigd.
- Geen bestaande cloudrecords of afbeeldingen verwijderd. Al mislukte uploads moeten na deployment opnieuw worden opgeslagen.

## Inventarisafbeelding verwijderen uit opslag (2026-11-12)
- `Inventory.removeImage()` verwijdert zowel `image` (Base64) als `imageUrl` (link) zodat geen fallbackafbeelding terugkomt.
- Bij een bestaand artikel slaat de verwijderknop onmiddellijk het gewijzigde record op in lokale opslag en triggert de bestaande Firestore-sync; de gebruiker hoeft niet apart op Opslaan te klikken. De modal sluit na lokale opslag, met een expliciete toast dat cloudsync nog volgt.
- Firestore v3 gebruikt `batch.set` zonder merge en herschrijft `legacyValue` zonder de afbeelding; daarmee verdwijnen ook eventuele oudere afgevlakte `image`-velden uit het document na succesvolle sync. Bij lokale opslagfout blijft de bestaande afbeelding behouden. Een externe afbeeldings-URL wordt alleen als verwijzing verwijderd; de externe bron zelf wordt niet gewist.

## Firestore afbeeldingen los van inventaris (2026-11-12)
- `src/cloud/inventoryImages.ts`: PNG/JPEG data-URL in Firestore `WanderingBar/main/inventoryImages/{imageRef}/chunks/{index}`; chunks van 160.000 tekens, browsercache alleen in geheugen, geen Firebase Storage vereist.
- `Item.imageRef` verwijst naar externe Firestore-afbeelding. Nieuwe uploads worden eerst in de aparte Firestore-collectie geschreven en daarna wordt de kleine referentie lokaal opgeslagen en door bestaande synchronisatie overgenomen.
- `InventoryProductImage` laadt `imageRef` asynchroon; bestaande embedded `image` blijft compatibel en wordt niet automatisch verwijderd. Afbeelding verwijderen wist referentie en gekoppelde chunks. De afbeeldings-URL van een externe website wordt uitsluitend uit het record verwijderd.
- Bestaande Base64-foto's zijn voorlopig compatibel en moeten pas na gecontroleerde migratie uit legacy records worden verwijderd; verwijder geen oude data voordat de nieuwe afbeelding is geverifieerd.

## Live synchronisatie inventarisafbeeldingen tussen apparaten (2026-11-12)
- `CloudGate` verhoogt `cloudVersion` bij een bevestigde remote Firestore-wijziging. De app-inhoud wordt opnieuw gemount op basis van de bijgewerkte localStorage, zonder handmatig op Vernieuwen te hoeven klikken. Dit maakt nieuwe `imageRef`-verwijzingen en andere records direct zichtbaar op een reeds ingelogd apparaat.
- `InventoryProductImage` reset de laad-/foutstatus ook bij een wijziging van `imageRef`, zodat een eerder mislukte afbeelding opnieuw geladen wordt.
- Dit is alleen een UI-refresh na een geaccepteerde remote snapshot; de bestaande conflictdetectie en cloud-authoriteit blijven behouden. Er wordt geen data gewist of overschreven buiten de bestaande synchronisatielogica.

## Legacy-inventarisafbeeldingen opruimen (2026-11-12)
- Inventarispagina toont een expliciete actie `Veilig migreren naar Firestore` als een of meer items nog `image: data:image/...` bevatten. Dit voorkomt een onzichtbare achtergrondmigratie die met live-sync kan botsen.
- `migrateLegacyInventoryImage`: schrijf afbeelding naar `inventoryImages/{ref}/chunks`, verwijder geheugen-cache, lees de volledige afbeelding opnieuw uit Firestore en vergelijk byte-voor-byte met het origineel. Pas daarna wordt de lokale `image` vervangen door `imageRef`.
- Migratie gebeurt artikel voor artikel. Bij fout blijft het origineel behouden en stopt de migratie. Bestaande sync schrijft vervolgens de kleine inventarisrecords naar Firestore; wacht op `Gesynchroniseerd` voordat de app wordt gesloten.
- Historische back-ups en ongebruikte chunks worden niet automatisch verwijderd. Geen automatische bulk-delete of datareset.

## Afronding inventarisafbeeldingen (2026-11-12)
- De productiecontrole is door de gebruiker uitgevoerd: 278 inventarisartikelen, 15 gebruikte en opgeslagen afbeeldingen, 20 chunks, 0 ongebruikte afbeeldingen, 0 ontbrekende afbeeldingen en 0 legacy Base64-afbeeldingen.
- Tijdelijke UI-knoppen voor opslagcontrole en orphan-opruiming en bijbehorende collection-group query en Firestore-regel zijn uit de repository verwijderd.
- De reguliere afbeeldingsfuncties (upload, ophalen, vervangen, verwijderen en veilige migratie van oude afbeeldingen) blijven behouden.
- Geen databasegegevens verwijderd door deze code-opschoning. De live Firestore Rules moeten apart worden teruggezet naar de versie zonder de tijdelijke collection-group leesregel.

## Veilige consolidatie — 12 november 2026
- Inventaris gebruikt nu de bestaande repositoryhelpers voor standaard lokale reads en writes. De bestaande sleutel en JSON-vorm blijven behouden.
- Demo-evenementen worden niet meer automatisch toegevoegd bij een ontbrekende lokale eventlijst; een lege lijst blijft leeg.
- V3 Firestore blijft de cloudautoriteit, met lokale UI-cache. Polling van 1200 ms blijft behouden totdat regressietests voor alternatieve sync zijn uitgevoerd.
- Open: veilige inventaris-seedmigratie, componentopsplitsing, eventgestuurde sync, volledige build en PWA- en tweeapparatentests.
- Service worker, manifest, GitHub Pages en live Firebase-data zijn niet gewijzigd.

## Gerichte PWA-veilige refactor (12 november 2026)
- Veiligheidsfix: de eerste inventaris-seedmigratie behoudt nu bestaande `quantity`-waarden; uitsluitend nieuw toegevoegde seedrecords beginnen op nul. Geen wijziging van opslagkey of Firestore-schema.
- Live sync voert bij terugkeer naar de zichtbare PWA direct een flush uit; de 1200 ms fallback blijft bestaan voor bestaande schrijvers die geen expliciet sync-event sturen. Listener wordt bij unmount verwijderd.
- De grote inventariscomponent en historische seed-/prijslogica blijven voorlopig staan: verwijderen of opsplitsen zonder build-, PWA- en Firebase-regressietests is niet veilig.
- Te verifiëren vóór merge: `npm ci`, `npm test`, `npm run build`, offline/PWA-herstart, voorraadbehoud bij migratie, Google-login en synchronisatie op twee apparaten. Geen live Firebase-mutaties door deze branch.

## Firebase-autosave per bestaand invoerveld (12 november 2026)
- Bestaande formulieren schrijven hun volledige record via lokale repository en v3-sync naar Firestore. `writeDataset` gebruikt `batch.set` en maakt een document automatisch bij de eerste opslag; nieuwe velden in bestaande records worden als documentvelden opgeslagen en blijven daarnaast in `legacyValue` voor compatibiliteit.
- Event-, verwijderde-event-, inventaris- en catalogusrepositories sturen na een geslaagde lokale write nu `barback-sync-request`. Hierdoor wordt de bestaande Firestore-flush direct getriggerd in plaats van uitsluitend op de 1200ms fallback te wachten. Bij Firestore-fouten blijven lokale gegevens bewaard en verschijnt de bestaande sync-fout.
- **Niet voltooid:** werkelijk Firestore-first veldniveau lezen/schrijven, subcollecties voor alle afzonderlijke evenementvelden, generieke documentcreatie voor nog niet bestaande formulieren, conflictvrije realtime samenwerking en volledige offline/PWA-regressietests. Het huidige model is cloud-authoritatief bij login en lokale cache tijdens bewerken.
- Nog vereist: build en browser-/Firebase-tests op twee apparaten vóór merge. Geen productiegegevens gemigreerd of gewist.

## Inventaris-toast UX (12 november 2026)
- Na succesvol lokaal opslaan van een inventarisproduct toont de toast nu `Product {naam} is opgeslagen` in plaats van technische synchronisatietekst.
- De toast bevestigt de lokale opslag; Firebase-synchronisatie loopt via de bestaande statusafhandeling en wordt hiermee niet ten onrechte als voltooid aangeduid.
- Geen wijziging aan PWA, Firebase-schema, opslagkeys of bestaande productgegevens.

## Inventaris-toast tekst (12 november 2026)
- De toast na het opslaan van een product toont `Wijzigingen voor {productnaam} zijn opgeslagen`.
- Dit bevestigt lokale opslag, niet reeds afgeronde Firebase-synchronisatie; verder geen functionele wijzigingen.

## Toastmeldingen bij toevoegen (12 november 2026)
- Nieuw inventarisartikel of ingrediënt: `{naam} is toegevoegd aan de inventaris`; bestaand artikel bewerken behoudt `Wijzigingen voor {naam} zijn opgeslagen`.
- Nieuw catalogusproduct: `{naam} is toegevoegd aan de catalogus`; bestaand product bewerken toont `Wijzigingen voor {naam} zijn opgeslagen`.
- Beide meldingen verschijnen pas na geslaagde lokale opslag, verdwijnen na 3,5 seconden en beweren geen voltooide cloudsync. Catalogus gebruikt eigen toaststijl met dezelfde visuele vorm als inventaris. Geen wijzigingen aan PWA of Firebase-schema.

## Categoriegerichte toevoeg-toast (12 november 2026)
- Nieuwe inventarisartikelen tonen nu `{productnaam} is toegevoegd aan {categorie} inventaris`, met de werkelijke categorie (`Dranken`, `Bar & materialen`, `Garneringen`, `Verbruiksartikelen`).
- Nieuwe catalogusproducten tonen `{productnaam} is toegevoegd aan {type} catalogus` met het producttype (cocktail, mocktail, wijn, speciaalbier of gin-tonic).
- De bestaande wijzigingentoast `Wijzigingen voor {naam} zijn opgeslagen` blijft ongewijzigd. Alleen de meldingstekst is aangepast; opslag en PWA blijven intact.

## Definitief verwijderen uit prullenbak (12 november 2026)
- In `Meer > Verwijderde evenementen` heeft elk verwijderd evenement nu naast Herstellen een knop `Definitief verwijderen`, met een expliciete bevestiging inclusief evenementnaam.
- Na bevestiging wordt het record verwijderd uit `deletedEvents` via `writeStoredDeletedEvents`, zodat de bestaande synchronisatie de bijbehorende Firestore-recordverwijdering kan uitvoeren. Bij een lokale opslagfout blijft het record staan.
- De bestaande Herstellen-actie en opslagkeys blijven behouden. Firebase-synchronisatie is asynchroon; de UI claimt geen onmiddellijke cloudbevestiging.

## Mobiele opmaak verwijderde evenementen (12 november 2026)
- De kaarten onder `Meer > Verwijderde evenementen` tonen evenementnaam, datum en locatie nu over de volle kaartbreedte, met de knoppen Herstellen en Definitief verwijderen op een aparte regel eronder.
- Voorkomt de letter-voor-letter tekstafbreking op smalle iPhones door de eerdere horizontale flex-layout. Acties mogen netjes doorlopen; de bestaande herstel- en verwijderlogica verandert niet.
- CSS-override in `src/style.css`; geen schema-, PWA- of opslagwijzigingen.

## Chronologische volgorde evenementen (12 november 2026)
- De evenementlijst sorteert automatisch op datum: eerst toekomstige evenementen vanaf vandaag (dichtstbijzijnde bovenaan), daarna verstreken evenementen (meest recente eerst), en evenementen zonder geldige ISO-datum als laatste.
- Sortering geldt binnen de bestaande filters en zoekresultaten, zonder opgeslagen evenementgegevens of Firebase-volgorde te wijzigen. De bestaande datumparser valideert YYYY-MM-DD.

## Desktop inventaris plusknop (13 november 2026)
- `src/inventory.css`: bij desktopbreedte vanaf 900px staat de zwevende toevoegknop rechtsonder in het hoofdcontentgebied (`right: clamp(24px, 4vw, 70px); bottom: 32px`) in plaats van rond het midden van het scherm.
- De bestaande mobiele positionering blijft ongewijzigd; de knopfunctionaliteit, PWA en Firebase-opslag veranderen niet.

## Catalogus ↔ inventaris productkoppeling (15 november 2026)
- Catalogusproducten ondersteunen `inventoryItemId` voor een expliciete voorraadkoppeling. In de cataloguseditor kan een bestaand voorraadartikel gekozen worden.
- Bij het opslaan van wijn en speciaalbier: één exacte bestaande inventarismatch wordt gekoppeld; bij geen match wordt een nieuw inventarisartikel aangemaakt met onbekende voorraad; bij meerdere matches wordt om een expliciete keuze gevraagd.
- Gekoppelde items tonen de inventarisafbeelding in de catalogus. Een geüploade catalogusfoto wordt in de bestaande Firestore-afbeeldingsopslag opgeslagen en aan het voorraadartikel gekoppeld. De naam wordt bij gekoppelde producten gedeeld.
- Inventariswijzigingen melden zich via `barback-inventory-updated` voor verversen van de catalogusweergave. Bestaande voorraadhoeveelheden worden niet overschreven door automatische koppelingen.
- Nog niet afgerond: ingredient-ID-koppelingen voor cocktails/mocktails en volledige voorraad-/inkoopberekening; deployment en end-to-end cloudsync zijn niet geverifieerd.

## Firebase leidend — synchronisatie en ingrediëntkoppelingen (15 november 2026)
- `storageSync.ts` leest de actuele Firestore-rijen opnieuw vóór synchronisatie, vergelijkt per record de laatst bekende basis en lokale wijzigingen en blokkeert tegenstrijdige wijzigingen zonder lokale data te wissen. Niet-overlappende wijzigingen worden per dataset samengevoegd; Firestore blijft de autoriteit bij aanmelden.
- Catalogus ondersteunt expliciete `ingredientInventoryIds` voor ingrediënten van cocktails en mocktails. Event-inkoop gebruikt gekoppelde voorraad-ID's voor ingrediënten en bier, met naammatching uitsluitend als terugval voor oudere recepten. De oude hardcoded batchboekingen zijn verwijderd; eventvoorbereiding is uitsluitend een leesbare berekening.
- Alleen wijn en speciaalbier krijgen een voorraadproductkoppeling in de cataloguseditor; recepten zijn geen fysieke voorraadproducten. Gedeelde afbeelding blijft aan het gekoppelde inventarisartikel hangen.
- Grote catalogusafbeeldingen worden niet dubbel als uitgeklapte Firestore-velden opgeslagen. Bestaande opslagkeys en producthoeveelheden blijven behouden.
- **Open verificatie:** GitHub Actions build, live Firebase-regels, twee-apparatenconcurrentie en transactieve multi-dataset-updates zijn nog niet end-to-end getest. De browsercache is een offline werkbuffer, niet een onafhankelijke bron van waarheid.

## Catalogus voorraadindicator en veilige naammatching (15 november 2026)
- Wijn- en bierkaarten tonen de voorraadstatus uit het gekoppelde inventarisartikel (`quantity`, `unit`); bij ontbrekende koppeling of onbekende voorraad wordt dat expliciet aangegeven.
- Inkoop valt bij oude recepten alleen terug op naammatching als precies één inventarisartikel overeenkomt. Bij dubbele namen wordt niet willekeurig een voorraadartikel geselecteerd.
- Nieuwe `tests/productLinks.test.mjs` dekt expliciete ID-koppelingen, inkooptekorten en ambigue namen. Tests en productiebuild zijn nog niet in GitHub Actions geverifieerd.

## Testbare voorraadkoppeling (15 november 2026)
- `src/data/stockLookup.ts` is een zuivere ID-eerst lookup zonder Firebase- of browserafhankelijkheden; `inventoryPlanning.matchItem` gebruikt deze helper na de bestaande ingrediëntalias.
- `tests/productLinks.test.mjs` controleert unieke naamfallback, ambigue namen, expliciete IDs en ontbrekende IDs met Node's ingebouwde test runner.
- De productiebuild en Firestore-integratietests zijn nog niet bevestigd.

## Tweezijdige productkoppeling (15 november 2026)
- Inventaris opslaan koppelt bestaande niet-gekoppelde wijn-/biercatalogusitems automatisch wanneer exact één Dranken-voorraadartikel met dezelfde genormaliseerde naam bestaat. Bij dubbele namen wordt niets automatisch gekoppeld.
- Bestaande gekoppelde catalogusproducten krijgen de gedeelde naam en afbeeldingsverwijzing; aantallen, leveranciers en inkoopprijzen blijven uitsluitend in inventaris. Geen automatische verwijdering van voorraad bij catalogusverwijdering.

## Catalogus als bron voor bier en wijn in Inventaris (15 november 2026)
- `src/Inventory.tsx`: alle hardcoded product-seeds, vaste bierlijsten en automatische prijs-/productinjectie uit de inventarisweergave verwijderd. Categorieën en subcategorieën blijven UI-configuratie.
- De lijst met bier- en wijnproducten wordt uitsluitend afgeleid van `readMenuCatalog()` (de door Firebase gesynchroniseerde catalogus). Catalogusproducten zonder voorraadrecord verschijnen met onbekende voorraad (`quantity: null`) en worden niet automatisch naar Firebase geschreven.
- Bestaande inventarisrecords worden gekoppeld via expliciete `inventoryItemId`, of uitsluitend bij een unieke exacte naam in dezelfde bier-/wijnsubcategorie. Bestaande aantallen, leveranciers, prijzen en afbeeldingen blijven intact.
- Oude bier- en wijnvoorraadrecords die niet in de catalogus voorkomen, blijven veilig opgeslagen maar worden niet meer als catalogusproduct getoond. Geen automatische verwijdering of destructieve migratie.
- Wijzigingen in de catalogus en inventaris verversen de weergave via de bestaande events. Alleen expliciet opslaan of verwijderen schrijft inventarisgegevens. Catalogusgebonden bieren en wijnen kunnen niet vanuit inventaris worden verwijderd; beheer het assortiment in de catalogus.
- Andere dranken en ingrediënten worden in deze fase nog uit bestaande inventarisrecords geladen. De volgende fase kan recepten/ingrediënten uit de catalogus als bron gebruiken.
- Productiebuild en live Firebase-sync zijn nog niet geverifieerd.

## Verpakkingsinhoud en inkoop (30 november 2026)
- `Item.packageVolumeMl?: number | null` bewaart de inhoud per voorraadeenheid in ml; ontbrekende waarden blijven onbekend. Bestaande Firestore-inventarisserialisatie bewaart dit veld zonder schemawijziging.
- Inventariseditor ondersteunt flessen, blikken, fusten, pakken, kratten en stuks met optionele positieve verpakkingsinhoud en toont liters per verpakking en totale voorraad.
- `unitsPerStockUnit` converteert ml/liter en gram/kg en verpakkingsvolume. Oudere merktekst met inhoud blijft een fallback.
- `PurchaseLine.purchaseQuantity` en `purchaseUnit` tonen benodigde inkoopeenheden; verpakkingen worden naar boven afgerond en kosten berekend per verpakking, ook bij nul voorraad. Onbekende voorraad of inhoud geeft geen verzonnen advies.
- Build en live Firebase-synchronisatie nog niet geverifieerd.

## Datumfilter aankomende evenementen (30 november 2026)
- `isUpcomingEvent(event, now)` vereist een geldige evenementdatum vanaf vandaag (lokale kalenderdag) en status anders dan Afgerond. De lijst Aankomend gebruikt deze helper; Alles behoudt historische evenementen. Dashboard toont geen ongedateerde fallback meer. Geen Firebase-records of statussen gewijzigd. Build nog niet geverifieerd.

## Filter Afgerond (30 november 2026)
- `isCompletedEvent` toont evenementen met een datum vóór vandaag of expliciete status Afgerond. De filter In voorbereiding sluit deze uit. Vier filterknoppen mogen op mobiel omslaan. Geen wijziging aan Firebase-records. Build niet geverifieerd.

## Behoud schermpositie tijdens synchronisatie (30 november 2026)
- CloudGate gebruikt geen wisselende React-key meer bij synchronisatie; `barback-cloud-updated` meldt gewijzigde cachegegevens zonder de app opnieuw te mounten. App en Catalog verversen gegevens met behoud van actieve tab, scrollpositie en editorstate. Geen Firebase-schemawijziging. Mobiele praktijktest nog open.

## Dynamische evenementvoortgang (30 november 2026)
- `eventProgress(event)` berekent het afgeronde percentage van actiepunten met titel, draaiboekactiviteiten met titel en paklijstregels met positieve hoeveelheid. Elk telt even zwaar; lege checklist geeft 0%. Dashboard en evenementkaarten gebruiken deze afgeleide waarde in plaats van het oude opgeslagen progress-veld. Geen Firebase-migratie nodig. Build en live test nog niet geverifieerd.

## Offertes en facturen verwijderen (30 november 2026)
- `SwipeDocument` hergebruikt de event-swipe verwijderstijl voor alle zes documentcollecties, zowel Overzicht als Financiën. Links vegen of de menuoptie toont Verwijder; bevestiging verwijdert uitsluitend het gekozen document via de bestaande eventpatch en Firebase-sync. Geen cascade naar andere documenten. Bewaar verzonden financiële documenten conform administratieplicht. Build en mobiele test nog niet geverifieerd.

## Voortgang uitsluitend taken en paklijst (30 november 2026)
- `eventProgress` telt uitsluitend taken met titel en paklijstregels met positieve hoeveelheid. Draaiboek en financiële documenten tellen niet mee. Alle geldige regels afgevinkt betekent 100%; lege checklist blijft 0%. Geen Firebase-migratie. Build nog niet geverifieerd.

## Laatste financiële documenten in overzicht (30 november 2026)
- Offertes & facturen staat onder Eventdetails en Draaiboek. Twee gelijkwaardige cards tonen uitsluitend de nieuwste offerte en factuur op basis van createdAt over alle documenttypen. Ontbrekende documenten krijgen een aanmaakverwijzing naar Financiën. Historie en swipe-verwijdering blijven beschikbaar; geen wijziging aan Firebase-data. Build en mobiele layout nog niet geverifieerd.

## Compacte eventdetails (30 november 2026)
- Overzicht toont eventdetails in een compacte tweekolomskaart, ook mobiel. Start/einde gecombineerd, titel niet herhaald, lege optionele adres-, telefoon- en opmerkingenvelden verborgen in leesmodus. Alle velden blijven bewerkbaar; geen Firebase-wijziging. Mobiele layout en build nog niet geverifieerd.

## Klikbare contactgegevens (30 november 2026)
- Eventdetails in leesmodus: adres opent Google Maps via een gecodeerde zoek-URL met locatie; telefoon gebruikt een `tel:`-link met genormaliseerd nummer. Geen wijziging aan Firebase-gegevens. Mobiele werking en build nog niet geverifieerd.

## Zoekbare cocktailingrediënten (30 november 2026)
- `IngredientSearch` vervangt de voorraad-dropdown in de recepteditor. Zoekt op naam, merk en subcategorie, hoofdletter- en accentongevoelig, maximaal 12 resultaten tegelijk. Selectie vult ingrediëntnaam en bestaande voorraad-ID in; hoeveelheid en eenheid blijven behouden. Handmatige ingrediënten blijven mogelijk. Geen Firebase-schemawijziging. Build en mobiele test nog niet geverifieerd.


## Mail Studio en EmailJS — 1 december 2026
- In code: de Mail Studio toont de Wrap up-template, laat het onderwerp en de ontvangers bewerken, maakt de HTML-mail met `renderMail` en kan die via EmailJS verzenden. De knop geeft een zichtbare succes-/foutstatus.
- De EmailJS REST-aanroep gebruikt de service-, template- en publieke account-ID's. De e-mailtemplate moet de variabelen `to_email`, `cc_email`, `bcc_email`, `subject`, `from_name` en de HTML-body `{{{email_html}}}` gebruiken.
- Hostnet SMTP-inloggegevens blijven opgeslagen in de EmailJS-service en zijn niet opgenomen in clientcode. Geselecteerde bijlagen en verzendhistorie zijn nog niet geïmplementeerd; concepten blijven lokaal per account.
- Nog te verifiëren: GitHub Pages build/deployment en daadwerkelijke aflevering met de nieuwe EmailJS-template. Geen Firebase- of Firestore-wijziging.

## Desktop eventdetails met vierkante afbeelding (30 november 2026)
- `ed-details-layout` plaatst de tweekolomsgegevens naast een vierkante foto vanaf 1000px viewportbreedte. Foto gebruikt object-fit cover; zonder foto blijft de kaart volle breedte. Mobiel behoudt verticale layout; bewerkmodus en Firebase-data ongewijzigd. Build en visuele test nog niet geverifieerd.

## E-mailpreview op schermbreedte (30 november 2026)
- De HTML-preview gebruikt de volledige beschikbare contentbreedte. De mobiele stand versmalt uitsluitend de iframe tot maximaal 390px; de buitenste previewcontainer blijft breedte 100%. Dit volgt de iframe-presentatie in Fermi-PWA. Build en live browserweergave nog te verifiëren.

## Wrap up-preview passend op mobiel (30 november 2026)
- De e-mailkaart heeft geen vaste 600px breedte meer en schaalt tot maximaal 600px. Bij maximaal 480px stapelt de tekst en sinaasappelillustratie en wordt de badge typografisch compacter. Op schermen tot 560px kiest Mail Studio standaard de mobiele preview. Build en weergave op fysieke apparaten nog te verifiëren.

## GitHub Pages-artifact per poging (30 november 2026)
- Deploymentworkflow gebruikt een unieke naam op basis van run-ID en poging voor zowel artifact-upload als -deploy. Dit voorkomt naamconflicten als een deploy opnieuw wordt geprobeerd. De workflowwijziging zelf moet nog via Actions worden gevalideerd.

## Mail Studio HTML-preview zoals Fermi-PWA (30 november 2026)
- Preview gebruikt hetzelfde directe 100%-iframepatroon als Fermi-PWA: 740px hoog, 1px rand, 16px radius en lichte achtergrond. Er zijn geen aparte Desktop/Mobiel-frames of preview-toolbar meer. Build en live iPhone-weergave nog te verifiëren.


## Inline e-mailpreview zoals Fermi-PWA (30 november 2026)
- Overzicht toont templates als selecteerbare lijst; de gekozen HTML-mail opent direct eronder met een titel, sluitknop en volledige breedte iframe (740px hoog). De template-editor opent via “Gebruik deze template”. Editor- en datafunctionaliteit blijven behouden. Build en live mobiele weergave moeten na deploy worden gecontroleerd.


## Eerste template voorbereiden op Fermi-PWA-patroon (1 december 2026)
- Fermi-PWA als opbouwreferentie vastgelegd: één herkenbare templatekeuze met metadata, één zelfstandige HTML-template, tabelgebaseerde e-mailstructuur, inline styles, een kleine responsive stylesheet, extern gehoste beelden en preview met voorbeeldwaarden.
- Mail Studio toont voorlopig alleen Wrap up als template. Overige standaardtemplates en de templatebibliotheek/aanmaakroutes zijn verwijderd. Oude lokale templates worden bij het openen opgeschoond; concepten blijven staan.
- Volgende stap: Wrap up inhoud systematisch per e-mailonderdeel uitwerken en per onderdeel de HTML-preview controleren. De template-inhoud is in deze wijziging nog niet inhoudelijk herbouwd.


## Eerste Wrap up-sectie nagebouwd (1 december 2026)
- Nieuwe openingssectie volgt de aangeleverde afbeelding en de vaste Fermi-mailbreedte: 560px maximum, 100% vloeibaar op mobiel. HTML blijft tabelgebaseerd met inline stijlen, beperkte mobielregels en de bestaande gehoste transparante PNG-assets.
- Alleen de nieuwe Wrap up-basis blijft als template. Bij de eerstvolgende Mail Studio-load worden eerdere lokale templates vervangen; concepten/huisstijl blijven behouden. Opbouw stopt bewust na de eerste getoonde tekstsectie; vervolgblokken volgen stap voor stap.
- Build en live preview moeten na deze wijziging worden gecontroleerd.


## Mobiele Wrap up-opmaak vastgezet (1 december 2026)
- De kaart blijft vloeibaar binnen de viewport met maximaal 560px. Mobiele CSS mag nog ruimte of typografie aanpassen, maar de sinaasappelschijf blijft naast de tekst; er is geen kolomstapeling of herschikking.


## Teksttypografie van Fermi overgenomen (1 december 2026)
- Wrap up gebruikt voor HTML-tekst de lettergroottes uit de Fermi-herinschrijvingtemplate: 14px aanhef en label, 15px lopende tekst. De afbeeldingskoppen behouden hun eigen PNG-afmetingen.


## Wrap up-headerspatiëring bijgewerkt (1 december 2026)
- Witruimte boven en onder headerafbeeldingen verkleind en sinaasappelschijf vergroot. Doel: embleem, woordmerk, PNG-titel en label compacter laten aansluiten op de referentie zonder content op mobiel te herschikken.


### Wrap-up email visual pass
- Header alignment updated: jigger centered between the rules, wordmark transparent canvas cropped, and 40px gap before the headline.


### Wrap-up email layout adjustment
The preview now uses a smaller wordmark with a tighter gap to the headline, and the orange slice is enlarged to 1.5× (156px max width).


### Wrap-up email visual sizing
The orange slice has been reduced slightly (130px maximum width), and the Pubquiz arrangement pill is narrower and shorter (92% width, 7px vertical padding).


### Wrap-up event metadata
Added a compact location/date capsule beneath the Pubquiz arrangement label, with the orange slice aligned to its right. Selected event location/date values are used dynamically; body copy follows beneath at full width.


### Wrap-up: alinea's in de persoonlijke boodschap
- De persoonlijke boodschap kan met enters worden ingevoerd. Lege regels worden als zichtbare alinea-afstand (14px) weergegeven in de HTML-preview en export.
- De bestaande mergevelden worden ook binnen de boodschap ingevuld. Gewijzigd: `src/MailStudio.tsx` en `src/mail/mailModel.ts`.


### Wrap-up e-mail: eventdatum-pil en titel-PNG
- De tweede pil toont alleen de datum van het geselecteerde evenement en staat gecentreerd onder de pubquizpil; de sinaasappelschijf behoudt haar huidige positie rechts.
- De standaard fallback bevat alleen de datum. De titel-PNG is onderaan langs de transparante canvasrand bijgesneden; de artworkpixels en transparantie zijn behouden.


### Wrap-up event-metadata alignment
- The orange slice is left-aligned within its right-side table cell to bring it closer to the centered event-date pill; the pill remains centered.


### Wrap-up e-mail: cadeaublok toegevoegd
- De Wrap up-template toont nu een tweede, opmaakgetrouwe sectie onder de persoonlijke boodschap. Titel en pictogrammen zijn PNG-assets; tekst, datum/deadline en CTA-labels blijven bewerkbaar.
- De twee Canva-knoppen worden pas klikbaar nadat hun URL in het concept is ingevuld. De uitleg en deadline zijn voorgeladen vanuit de aangeleverde voorbeeldopzet.


### Wrap-up cadeauknoppen
- De CTA-labels zijn horizontaal gecentreerd in de volledige knop; de iconen blijven in de linkerkolom.


### Feedback op opslaan in Mail Studio
- De knop voor concepten toont nu direct een geanimeerde succes- of foutstatus. De status verdwijnt bij een nieuwe wijziging of nieuw geopend concept.


### Wrap-up cadeaublok: verticale ruimte
- Extra witruimte toegevoegd tussen de introductietekst en de eerste knop, en onder de datum/deadlinepil vóór de afsluitende tekst.


## EmailJS-herstel (1 december 2026)
- De CI-gevonden JSX-fout in de verzendstatus is hersteld; de actieknop heet “E-mail versturen”. De codewijziging is samen met de drie documentatiebestanden vastgelegd. De daadwerkelijke aflevering met de EmailJS-template moet nog door de gebruiker worden getest.


## EmailJS-template-ID gewijzigd (1 december 2026)
- `src/mail/emailjs.ts` verwijst nu naar template `template_qigfafu`. De service-ID en publieke key zijn niet gewijzigd. De bestaande templatevariabelen en verzendflow blijven gelijk.


## Feedbackanimatie voor e-mailverzending (1 december 2026)
- De verzendknop toont tijdens EmailJS-verzending een spinner, bij succes een groene pop/checkstatus en bij een fout een rode schudanimatie. De foutmelding blijft onder de knop zichtbaar; succesfeedback staat in de knop. Geen verzendhistorie of opslagwijziging.


## Overzichtelijker e-mailformulier (1 december 2026)
- De editor groepeert het evenement en de ontvangers, berichtvelden, huisstijl en optionele onderdelen in duidelijke secties. CC/BCC en de inhoudsvelden staan naast elkaar op brede schermen en stapelen op mobiel. Beschikbare personalisatievelden worden als herkenbare tokens getoond. Geen wijziging aan verzending of opslag.


## Mail Studio-formulier: buildcorrectie (1 december 2026)
- Een extra JSX-fragmentsluiting in het blok voor bijlagen is verwijderd zodat de nieuwe formulierindeling compileert. Geen gedragswijziging.

- De editoracties zijn buiten de voorwaardelijke previewfragment geplaatst; zo compileert de editor en blijven acties alleen in de bewerkweergave zichtbaar.


## Concepten per evenement (1 december 2026)
- De Mail Studio toont filterknoppen per evenement voor opgeslagen concepten, inclusief een totaalfilter en een categorie voor concepten zonder evenement. Aantallen zijn zichtbaar per categorie. Geen wijziging aan de opslagstructuur.


## Wrap-up factuurgegevens (2 december 2026)
- Het wrap-up template toont standaard de factuurgegevens als omlijnd paneel met gecentreerde goudkleurige kop, twee-koloms label/waarde-rijen, dunne scheidingslijn en contrasterende totaalregel. De zes voorbeeldwaarden zijn bewerkbaar via de bestaande rijen-editor.
- Andere e-mailtemplates behouden hun bestaande gegevensblok.


## Wrap-up factuurgegevens (2 december 2026)
- Het wrap-up template toont standaard factuurgegevens als omlijnd paneel met gecentreerde goudkleurige kop, twee-koloms label/waarde-rijen, dunne scheidingslijn en contrasterende totaalregel. De zes voorbeeldwaarden zijn bewerkbaar via de bestaande rijen-editor.
- Andere e-mailtemplates behouden hun bestaande gegevensblok.

- De wrap-upfactuurweergave is geïsoleerd van de generieke template-renderer zodat TypeScript de bestaande templatepaden correct blijft typeren.


## Mobiele actieknoppen in Mail Studio (2 december 2026)
- Op kleine schermen staan Concept opslaan en HTML exporteren naast elkaar, met E-mail versturen over de volle breedte. Op zeer smalle schermen stapelen alle drie de knoppen. De knoplabels breken niet meer per letter af.


## Teksten rond het factuurblok (2 december 2026)
- In de wrap-up staan standaard de algemene aankondiging “Hieronder vinden jullie de factuurgegevens.” boven de factuurgegevens en de opgegeven afsluitende alinea eronder. Beide teksten zijn in het factuuronderdeel van de editor aanpasbaar. Oudere wrap-upconcepten krijgen de standaardtekst te zien wanneer deze velden nog ontbreken.


## Afsluiting van de wrap-upmail (2 december 2026)
- Onder de factuur en afsluitende alinea staat een signatureblok in de koffie/goudstijl, met slogan “Tot de volgende proost!”, de ingestelde voornaam en merknaam en een transparant lijnicoon van een cocktailglas met accentstrepen. De slogan blijft bewerkbaar via het veld Afsluiting.


## Kiesbare wrap-upafsluiter (2 december 2026)
- In de editor kiest de gebruiker tussen “Tot de volgende hit!” en “Tot de volgende proost!”. De geselecteerde variant bepaalt welke transparante afbeelding wordt gerenderd; de cocktailillustratie staat er afzonderlijk naast, is als transparante PNG vooraf 20° gedraaid en wordt iets groter weergegeven (180 px breed). De keuze wordt in het bestaande conceptveld `closingVariant` bewaard. De bestaande cocktailillustratie heeft subtiel versterkte lijnen gekregen.

- 2026-12-02 — De cocktailillustratie wordt nu weergegeven op 180 px breed (voorheen 140 px).


## Offertemailtemplate toegevoegd (2 december 2026)
- Vijf aangeleverde PNG's staan onder `public/email-assets/offerte/` met beschrijvende namen.
- Mail Studio biedt naast Wrap up de template Offerte. De lichte HTML-mail is opgebouwd uit afzonderlijke eventgegevens-, voorstel-, prijs-, CTA- en contactblokken; illustraties staan naast hun eigen tekstblok.
- Bewerkbaar: event/contactvariabelen, voorstelregels, prijsregels, PDF-link, geldigheid en afsluiter. Conceptopslag blijft ongewijzigd. Productiebuild geslaagd op 2 december 2026; weergave in verschillende e-mailclients is niet geverifieerd.


## Offertekaarten afgestemd op mockup (2 december 2026)
- De kaartachtergrond is subtiel getint ten opzichte van de hoofdpagina. De icoonkolom krijgt een ingekorte verticale scheidingslijn met ruimte boven en onder; de tekstkolom blijft verticaal gecentreerd. Dezelfde opmaak geldt voor evenementgegevens, voorstel, prijsopbouw en contact.


Offerte mobiele leesbaarheid (2 december 2026)
- De offertemail gebruikt een smallere icoonkolom (20%) en een 40/60-verdeling voor labels en waarden. Geldbedragen worden niet afgebroken tussen het euroteken en het bedrag.


Responsieve offertemailkaarten (2 december 2026)
- Mobiele mailweergave plaatst de illustratie boven de titel en inhoud van iedere kaart. De desktopweergave behoudt de illustratiekolom links en tekst rechts.


Offertekaarten compacter en afwisselend (2 december 2026)
- De tabelregels gebruiken compactere verticale tussenruimte. De kaart ‘Jullie voorstel’ spiegelt op brede schermen de iconenkolom naar rechts; op mobiel staat de illustratie boven de titel en inhoud.


Correctie kaartvolgorde voorstel (2 december 2026)
- De spiegeling van de kaart ‘Jullie voorstel’ wordt toegepast op de tabel, zodat de illustratie rechts en de tekst links staat op brede schermen. Op mobiel blijft de illustratie bovenaan.

- Op desktop wordt de kaartruimte verdeeld in een derde voor illustratie en twee derde voor tekst; op mobiel blijven beide kolommen gestapeld.


## Voorstelkaart omgewisseld (2 december 2026)
- De kaart ‘Jullie voorstel’ toont op brede schermen de illustratie links en tekst rechts. Mobiele stapeling blijft behouden. Deze presentatiewijziging is niet afzonderlijk in e-mailclients geverifieerd.


## Offertevoorstel opgemaakt als open blok (2 december 2026)
- ‘Jullie voorstel’ heeft geen gekleurde container of rand. De klinkende cocktailglazen zijn verdubbeld naar 136 px op brede schermen en 108 px mobiel. De andere blokillustraties zijn vergroot naar 88 px breed (70 px mobiel).
- De HTML-/e-mailclientweergave en build zijn na deze wijziging niet geverifieerd.


## Correctie voorstelkaartindeling en schaal (2 december 2026)
- De kaart ‘Jullie voorstel’ toont tekst links en de illustratie rechts, zonder containerachtergrond of -rand. De klinkende glazen zijn vergroot naar 176 px breed, met 40% van de desktopblokbreedte voor de illustratiekolom. Op mobiel blijft de bestaande stapeling actief.
- Overige offerteblokillustraties zijn 88 px breed op desktop en 70 px mobiel. Build en weergave in e-mailclients zijn na deze wijziging niet geverifieerd.


## Offerteheader en afsluiter in Wrap up-stijl (2 december 2026)
- Header boven de offertemailtitel volgt nu dezelfde vormgeving als Wrap up: embleem tussen lijnen, merknaam, titel en omkaderd label.
- De footer gebruikt nu dezelfde indeling voor groetafbeelding, naam en cocktailillustratie; de cocktail staat rechts op 180 px. De inhoudelijke offerteblokken blijven eigen aan de offertemail.
- E-mailclientweergave is niet geverifieerd.


## Prijsopbouwkolommen aangepast (2 december 2026)
- In de offertemail begint de bedragkolom verder rechts door de omschrijvingskolom in ‘Prijsopbouw’ van 40% naar 50% te verbreden. De kolommen in ‘Jullie voorstel’ zijn ongewijzigd. E-mailclientweergave is niet geverifieerd.


## Meerdere afsluitgroeten voor mails (2 december 2026)
- De offerte- en wrap-upeditor biedt zeven afsluiters. De bestaande geïllustreerde opties ‘Tot de volgende proost!’ en ‘Tot de volgende hit!’ blijven beschikbaar; vijf nieuwe groeten verschijnen als gestileerde tekst in de voorbeeldmail.
- De keuze gebruikt het bestaande conceptveld `closingVariant`. Build en e-mailclientweergave zijn niet afzonderlijk gecontroleerd.


## Afsluitgroeten als transparante PNG toegevoegd (3 december 2026)
- Twee nieuwe antiekgouden afsluitafbeeldingen zijn toegevoegd: ‘We houden contact!’ en ‘Graag tot de volgende keer!’. Beide zijn beschikbaar als keuze in de offerte- en wrap-upmail en worden als beeld getoond.
- De overige extra afsluiters blijven tekstueel gerenderd. Build, deployment en documentatiecontrole lopen via GitHub Actions; rendering in externe e-mailclients moet nog apart bekeken worden.


## Bestaande afsluitafbeeldingen gekoppeld (3 december 2026)
- De afsluitformulieren en mailweergave verwijzen naar de bestaande repo-assets met codes `37A3F7F6` en `D31F20C5`; beide zijn geïntegreerd als beeldopties.


## Offertevariabelen voor evenementmails voorbereid (3 december 2026)
- Evenementvelden in de offertemail komen via één resolver uit het geselecteerde evenement; datumwaarden worden leesbaar geformatteerd.
- De offertetermijn krijgt standaard 14 dagen en kan in de editor met een datumkiezer worden aangepast. Onopgeloste templatevelden en offertes zonder gekozen evenement worden bij verzenden tegengehouden.
- De opgeslagen catering-, workshop- en maatwerkofferte kan vanuit EventDetail een nieuw offertemailconcept starten; de bewaarde voorstel- en prijsregels, btw-samenvatting, vervaldatum en offerte-identiteit worden meegegeven. De ontvanger kan het concept aanpassen, opslaan en daarna zelf verzenden.
- Geen build-, browser- of EmailJS-liveverificatie uitgevoerd voor deze wijziging.


## Offertemail gestart vanuit opgeslagen evenementofferte (3 december 2026)
- De offertepreview in EventDetail biedt ‘Offerte-mail opstellen’ voor catering, workshop en maatwerk. Het nieuwe concept neemt de bewaarde voorstelregels, prijsregels, btw-samenvatting, geldigheid en offertenummer over en koppelt de draft terug aan evenement en offerte.
- Contact e-mail is optioneel toegevoegd aan eventdetails; een bestaand e-mailadres vult het concept vooraf in. De gebruiker beoordeelt en verstuurt de mail handmatig vanuit de editor.
- EmailJS verstuurt nog geen PDF-bijlage; er is ook geen gepubliceerde offerte-URL. De mail toont daarom de offertegegevens direct en verbergt de CTA zolang er geen veilige URL is.

## Menukaartvolgorde voor alle evenementen
- 2026-12-05 — Gereed in code: menukaart herordenen voor alle evenementtypen bij twee of meer geselecteerde dranken (`src/EventDetail.tsx`, `src/types/event.ts`). Herstellen en PDF volgen dezelfde volgorde; bestaande bier- en wijnvolgordes blijven behouden. Lokale `npm test` (8/8), `npm run build` en gerichte volgordecontroles (algemeen, bier en wijn; wisselen, herstellen, nieuwe/verwijderde dranken) geslaagd. Browser- en live-cloudverificatie staan nog open.

## Inkoopregels consolideren (5 december 2026)
- [x] Losse recept- en bierbehoeften consolideren op opgeloste inventaris-ID of genormaliseerde naam en compatibele eenheid, vóór marge, voorraad, verpakkingsafronding en kosten.
- [x] Hoofdletter-/spatieverschillen, gekoppelde versus ongekoppelde ingrediënten, bekende volume-/gewichtsconversies en productverpakkingen met bekende inhoud ondersteund; afwijkende expliciete IDs en niet-converteerbare eenheden niet automatisch samengevoegd.
- [x] Lokale tests (15/15) en productiebuild geslaagd; gerichte regressietests voor Dry-ice, Honingstroop, Soya licithine, Appelsap, marge/voorraad en ambigue koppelingen.
- [ ] Echte evenementgegevens en browserweergave controleren; bestaande recepten en inventaris zijn niet gemigreerd of gewijzigd.

## Inkooplijst als PDF (5 december 2026)
- [x] Downloadicoon rechts van ‘Voorraad & automatische inkoop’ in EventDetail; uitgeschakeld als er geen positieve behoefte is.
- [x] Directe A4 PDF-download uit de geconsolideerde inkooplijst, met afdrukbare checkbox per product, totale benodigde hoeveelheid in bestaande eenheid, en het opgeslagen inventarisrecept onder het product. Lange lijsten/recepten lopen door op vervolgpagina’s.
- [x] 20/20 lokale tests en productiebuild geslaagd; voorbeeld-PDF met recepten geopend, tekst geëxtraheerd en visueel gecontroleerd. Geen nieuwe afhankelijkheden.
- [ ] Live klik/download op desktop en mobiel met echte evenementdata nog te verifiëren.

## Compacte inkooplijst-PDF (5 december 2026)
- [x] Kop, lettergroottes en groepsruimte verkleind; afvinkvakjes en recepten behouden.
- [x] 40 gewone producten en 26 producten met vijf tweeregelige recepten op één A4 getest; 22/22 tests en productiebuild geslaagd. Voorbeeld-PDF en 40-producten-PDF visueel gecontroleerd.
- [ ] Download in ingelogde live-omgeving en afdruk op fysieke printer nog te verifiëren.

## Inkoop en voorbereiding per evenement
- De bestaande inkoopweergave en PDF blijven behouden; de PDF exporteert de totale behoefte.
- [x] Overzicht toont apart wat ontbreekt in details, drankkeuze, inkoop, paklijst, draaiboek en acties; elk punt opent de juiste plek.
- [x] Draaiboekvoorstellen zijn optioneel, bewerkbaar en dienstspecifiek. Automatische bierpakregels zijn los van de inventariskeuze afvinkbaar. Gewijzigde of verdwenen bierregels verliezen hun oude vinkje.
- [x] Gerichte tests voor voorbereidingspunten, dienstvoorstellen en behoud van handmatige regels, plus de bestaande tests en de productiebuild.
- [ ] Ingelogde live controle op desktop en mobiel met echte eventgegevens, waaronder synchronisatie van de nieuwe vinkjes op een tweede apparaat.

## Paklijst vanuit inventaris
- [x] Zoek en kies een bestaand inventarisartikel, vul een hoeveelheid in en gebruik de eenheid van het artikel.
- [x] Bewaar de inventaris-ID op de paklijstregel. Bestaande regels blijven leesbaar met hun bestaande koppeling; geen stille conversie bij een gewijzigde eenheid.
- [x] Reguliere tests voor stabiele ID, dubbele ID, verwijderen, hernoemen, gewijzigde eenheid, ongeldige aantallen en bestaande regels. Geen voorraadmutaties of automatische koppelingen.
- [x] 33 tests en de productiebuild geslaagd. De selectie, koppeling en gewijzigde eenheid zijn ook in een lokale DOM-test met voorbeeldartikelen gecontroleerd.
- [x] Standaardset voor cocktailworkshops: Bostonshaker, jigger, hawthorne strainer, barspoon en muddler per gast plus berekende workshopflesjes (zie mijlpaal Workshopvoorbereiding).
- [ ] Test met een ingelogde workspace en controleer cloudsynchronisatie op twee apparaten.

## Recepten-PDF vanaf evenementmenukaart (5 december 2026)
- [x] Rechts uitgelijnd downloadicoon in beide menukaartvarianten, actief bij minimaal één geselecteerd recept met ingrediënten.
- [x] Compact A4 in twee kolommen (1 links, 2 rechts, volgende rij 3 en 4) met dezelfde gekozen menuvolgorde als de menukaart-PDF en opgeslagen ingrediënten/hoeveelheden per glas; ontbrekende recepten expliciet gemeld, langere recepten krijgen vervolgpagina’s.
- [x] 39/39 tests en productiebuild geslaagd; nieuwe regressietests controleren de herordende posities in de PDF en volledige ingrediënten bij lange receptparen. Voorbeeld met zes recepten visueel gecontroleerd op één A4.
- [x] 37/37 tests en productiebuild geslaagd; voorbeeld-PDF met zes recepten en zes ingrediënten per recept visueel gecontroleerd op één A4. Inkoop-PDF-regressietests blijven geslaagd.
- [ ] Klik/download met echte ingelogde evenementgegevens en afdruk op fysieke printer nog te verifiëren.

## Artikelzoeker in catalogus en paklijst
- [x] Gedeelde zoekbalk met klikbare resultaten en bediening via toetsenbord; de paklijst toont het aantal pas na selectie.
- [x] Catalogus behoudt de handmatige optie en zijn drank-/garneringfilter. Paklijst behoudt de koppeling op inventaris-ID en de uitsluiting van al geselecteerde artikelen.
- [ ] Visueel nalopen in de ingelogde live app op desktop en mobiel na publicatie.

## Paklijstregel vereenvoudigen (5 december 2026)
- [x] Aantal en eenheid in één afgerond invoerveld in de huisstijl; afvinken, hoeveelheid aanpassen en verwijderen blijven beschikbaar.
- [x] Koppelen/wijzigen-knoppen uit bestaande regels verwijderd; nieuwe artikelen blijven via de inventariszoeker toe te voegen.
- [ ] Visuele controle met ingelogde evenementgegevens op desktop en mobiel.

- [x] 37/37 tests, productiebuild en lokale markupcontrole (gekoppelde en ongekoppelde regels) geslaagd.

## Bereidingswijze in cocktail-/mocktailcatalogus (5 december 2026)
- [x] Optioneel meerregelig invoerveld na ingrediënten per glas, ook bij bewerken; ingevulde bereiding uitklapbaar op de kaart.
- [x] Regressietest voor behouden tekst en regeleinden via catalogusopslag en Firestore-serialisatie, wissen en compatibiliteit met bestaande records. 40/40 tests en productiebuild geslaagd.
- [ ] Ingelogde UI- en cross-device synchronisatiecontrole; recepten-PDF is in deze wijziging niet aangepast.

## Cataloguseditor — consistente invoervelden (5 december 2026)
- [x] Input, select en textarea delen dezelfde huisstijl, focusindicatie en breedte; meerregelige tekstvelden blijven verticaal verstelbaar. Menukaartteksten krijgen een afgerond kader.
- [ ] Ingelogde visuele controle op mobiel en desktop.

- [x] 40/40 tests en productiebuild geslaagd; lokale browsercontrole niet beschikbaar.

## Automatische hoogte catalogustekstvelden (5 december 2026)
- [x] Alle meerregelige velden passen hun minimale hoogte aan de tekst aan na typen, plakken, openen, wissen en responsieve breedtewijzigingen; handmatig vergroten blijft mogelijk.
- [x] Gerichte sizing-regressietest, 41/41 tests en productiebuild geslaagd.
- [ ] Visuele controle in ingelogde browser op desktop en mobiel.

## Inventarisreceptveld per categorie (5 december 2026)
- [x] Receptinvoer bij toevoegen/bewerken uitsluitend zichtbaar voor Dranken en Garneringen; bestaande recepttekst blijft behouden bij categorieomschakeling.
- [ ] Ingelogde browsercontrole van de vier categorieën.

- [x] 41/41 tests en productiebuild geslaagd.

## Gestructureerde inventarisrecepten (5 december 2026)
- [x] Uitklapbare Recept toevoegen/bewerken-sectie in de artikelpopup voor Dranken en Garneringen, met gedeelde inventariszoeker, verwijderactie, positieve hoeveelheid en bewerkbare eenheid.
- [x] Optionele gestructureerde ingrediënten naast bestaande vrije recepttekst; geen automatische conversie van oude recepten. Receptweergave en inkoop-PDF tonen de vastgelegde receptbasis zonder voorraadafboeking; automatische schaling is toegevoegd in de volgende mijlpaal.
- [ ] Ingelogde visuele controle, opslaan en synchronisatie met een tweede apparaat.

- [x] 44/44 tests en productiebuild geslaagd, inclusief gestructureerde opslag, unieke inventaris-ID’s, behoud oorspronkelijke eenheid en inkoop-PDF.

## Automatische schaling inventarisrecepten bij evenementen (5 december 2026)
- [x] Expliciete receptopbrengst (hoeveelheid en eenheid); oudere recepten zonder opbrengst blijven leesbaar en vragen controle.
- [x] Marge eenmaal op directe behoefte, tekort na eindproductvoorraad bepaalt de receptfactor. Subrecepten en directe ingrediënten worden geconsolideerd vóór voorraad/inkoopberekening. Zelfgemaakte producten worden niet ook als bestelling begroot.
- [x] Inkoop en PDF tonen zelfmaakhoeveelheid en geschaalde ingrediënten; ontbrekende opbrengst/voorraad, incompatibele eenheid, ontbrekende/dubbele koppeling en kringverwijzing leiden tot controle, niet gokken.
- [ ] Ingelogde end-to-end controle met echte event- en inventarisgegevens.

- [x] 50/50 tests en productiebuild geslaagd, inclusief marge/voorraad, gedeelde ingrediënten, subrecepten, eenheidsconversie, onzekere koppelingen en PDF.

## Gestandaardiseerde literbasis (5 december 2026)
- [x] Vloeibare recepten hebben vaste referentie 1.000 ml bereid eindproduct; niet-vloeibare garneringen behouden passende opbrengsteenheid.
- [x] Bekende volumetrische recepten worden bij openen van de editor proportioneel omgerekend; bestaande onzekere opbrengsten moeten bevestigd worden, geen automatische migratie.
- [x] Regressietests voor standaardisatie, compatibiliteit en identieke eventberekening voor oude/nieuwe basis.
- [ ] Live controle met ingelogde gegevens.

- [x] 53/53 tests en productiebuild geslaagd.

## Eventgericht productieoverzicht (5 december 2026)
- [x] Vervang oude vaste siroopcalculator door Zelf te bereiden, uitsluitend bij actuele productie-/controlebehoefte.
- [x] Geen dubbele weergave in gewone inkoop; subrecepten eerst, hoeveelheden en bereidingswijze per product. Bestaande vrije recepten krijgen handmatige status.
- [x] Verwijder de oude hardcoded voorraadboekingsactie; PDF en inkoopberekening blijven intact.
- [ ] Ingelogde visuele controle op desktop en mobiel.

- [x] 56/56 tests en productiebuild geslaagd, inclusief scheiding inkoop/productie, volgorde subrecepten en controle/handmatige status.

## Paklijst-PDF (5 december 2026)
- [x] Downloadicoon rechts naast de titel Paklijst, gelijk aan Inkoop en Menukaart; uitgeschakeld zonder positieve aantallen.
- [x] Compacte A4-checklist met evenementnaam, datum, handmatige en berekende bierregels, actuele namen, aantallen, eenheden en bestaande vinkjes. Lange lijsten krijgen vervolgpagina’s.
- [x] 60/60 tests en productiebuild geslaagd, inclusief naamkoppeling, afvinkstatus, paginering en lege export.
- [ ] Download in een ingelogd evenement en afdruk op fysieke printer nog te verifiëren.

## Gecombineerde eventplanning en draaiboek-PDF (5 december 2026)
- [x] Draaiboek inclusief bewerking en dienstvoorstellen verplaatst van Overzicht naar Planning & logistiek; voorbereidingspunt springt naar de nieuwe locatie.
- [x] Eén downloadicoon voor logistiek, personeelsdiensten en chronologisch draaiboek, inclusief opgeslagen omschrijvingen, voortgang en opmerkingen. Gedeelde sortering behandelt activiteiten na middernacht en zonder tijdstip.
- [x] 63/63 tests en productiebuild geslaagd; voorbeeld-PDF lokaal visueel gecontroleerd, regressietests voor ontbrekende gegevens en paginering.
- [ ] Ingelogde UI/downloadcontrole met echte eventgegevens en fysieke afdruk.

## Workshopvoorbereiding met volle flesjes (5 december 2026)
- [x] Automatische paklijst voor Cocktail workshop: vijf materialen per deelnemer plus dunne en dikke flesjes berekend uit de actuele drankselectie en aantallen; unieke inventariskoppeling, ontbrekende koppeling zichtbaar, handmatige regels blijven behouden.
- [x] Dun 140 ml voor Spirits/Likeuren/Siropen; dik 100 ml voor Sappen. Deel een flesje alleen voor hele doseringen; gemengde doseringen gebruiken conservatieve best-fit. Grotere doseringen krijgen meerdere volle flesjes en een controlemelding.
- [x] Twee wisselbare inkooplijsten en afzonderlijke PDF-bestanden: exact receptverbruik en volle flesjes. Beide zonder extra marge; voorraadaftrek en zelfmaakrecepten berekend vanuit gekozen behoefte. Andere diensten behouden hun bestaande rekenwijze.
- [x] 69/69 tests en productiebuild geslaagd, inclusief 25 × 60 ml gin, verschillende categorieën, gedeelde ingrediënten, subrecepten, unieke inventariskoppeling en PDF’s.
- [ ] Ingelogde controle met echte workshopartikelen, menurecepten en bestaande handmatige paklijst. Gemengde doseringen kunnen conservatief een extra flesje vragen; geen voorraadmutaties.

## Compacte eventplanning-PDF (6 december 2026)
- [x] Drie kolommen voor eventgegevens, tijden en personeel; logistieke opmerkingen over volle breedte en draaiboek ongewijzigd.
- [x] Regressietests toegevoegd voor kolomposities, compacte hoogte, regelafbreking bij lege personeelslijsten en lange personeelslijsten.
- [ ] Ingelogde PDF-download en fysieke afdruk controleren.

## Wijzigingscontrole
- 2026-12-07 — Losse paklijstitems voor alle eventtypen toegevoegd via een uitklapbaar formulier (naam, aantal, eenheid). Ook beschikbaar zonder inventarisartikelen; gewone afvink-, aantal- en verwijderfuncties blijven werken. 80 tests en productiebuild geslaagd; live mobiele UI nog niet gecontroleerd.
- 2026-12-07 — Workshop-paklijst geïntegreerd: vijf tools per gast, berekende flesjes en Visitekaartjes, IJsbakken, IJsklonten, IJsschep, Schildertape en Zwarte stift staan in de normale bewerkbare lijst. Nieuwe extra regels standaard 1 in passende inventariseenheid (fallback stuks, kg voor ijs, rol voor tape). Verwijderde presets keren niet automatisch terug; hoeveelheid volgt planning tot handmatige wijziging. Bestaande dubbele afgeleide weergave verwijderd, PDF en taken gebruiken opgeslagen lijst. 77 tests en productiebuild geslaagd; live mobiele UI en Firebase-sync nog niet geverifieerd.
- 2026-12-07 — Dashboard: documentkaarten staan nu boven de takenlijst in de mobiele/enkelkolomsweergave; desktopgrid blijft ongewijzigd. Volgorderegressietest toegevoegd; 74 tests en productiebuild geslaagd. Live mobiele weergave nog niet gecontroleerd.
- 2026-12-06 — Gereed in code: vier PDF-kaarten vervangen Nieuw evenement op het dashboard (Recepten, Inkooplijst, Paklijst, Draaiboek), gekoppeld aan het eerstvolgende evenement. Hergebruik van gedeelde documentdata en PDF-builders; geen geforceerde download. 73 tests geslaagd, inclusief gedeelde workshopberekening en openfunctie; productiebuild geslaagd. Live browser en mobiele PDF-viewer nog te verifiëren.

## Compacte mobiele planning (7 december 2026)
- [x] Planning & logistiek in twee kolommen op mobiel, kleinere tussenruimtes, opmerkingen over volle breedte; personeelsregels eveneens compact. Draaiboek en PDF ongewijzigd.
- [ ] Visuele controle op ingelogde iOS/Android en productiebuild van deze wijziging verifiëren.

## Preplist (7 december 2026)
- [x] Aparte voorbereidingschecklist vóór het draaiboek, handmatig toevoegen/bewerken/afvinken/verwijderen. Automatische productie met geschaalde recepten, volle workshopflesjes, labels, ijs en controlepunten. Bij gewijzigde inhoud vervalt de eerdere vinkstatus.
- [ ] Ingelogde mobiele weergave en sync verifiëren.

- [x] 79/79 tests (inclusief flesjes, labels, ijs en receptschaling) en lokale productiebuild geslaagd.

## Profielinstellingen (7 december 2026)
- [x] Permanente cloudstatusbalk vervangen door Instellingen via profielicoon; op mobiel schermvullend, op desktop als dialoog. Account, synchronisatiestatus en uitloggen bij elkaar.
- [x] 81/81 tests inclusief regressietest geslaagd; productiebuild geslaagd.
- [ ] Ingelogde mobiele weergave en uitloggen live verifiëren.

## Kleurthema's (7 december 2026)
- Profiel → Instellingen → Kleurthema kiest direct Koffie, Salie, Oceaan, Retro Aperitivo, Midnight & Gold of Rosé Spritz met kleurvoorbeeld, radioknoppen en geselecteerde markering. Keuze blijft op dit apparaat bewaard.
- Schakelt appachtergrond, tekst, kaarten, knoppen en profiel om via CSS-kleuren; originele Koffie-kleuren, statuskleuren, exportdocumenten en e-mailtemplates blijven behouden. Niet gekoppeld aan Firebase.
- Retro Aperitivo volgt kleuren uit Gruvbox, Midnight & Gold uit Nord en Rosé Spritz uit Color Hunt. De donkere variant gebruikt een afzonderlijke tekstkleur op gouden knoppen.
- Tests: terugval, opslag, browserkleur en kerncontrast. Ingelogde iPhone-weergave en iOS-statusbalk nog niet live gecontroleerd.
- Onder Retro staan naast Retro Aperitivo nu Verde Amaro, Koper & Petrol en Golden Hour. De drie nieuwe opties gebruiken warme lichte achtergronden met donkere knoppen en decoratieve accenten, geïnspireerd op [Resurrect 64 van Kerrie Lake](https://lospec.com/palette-list/resurrect-64). De overige vijf thema’s blijven beschikbaar.
- Rosé Spritz gebruikt donkerroze achtergronden, lichtroze tekst en donkere tekst op framboosroze knoppen. De bestaande keuze blijft bewaard; de andere acht thema’s zijn ongewijzigd.

## Algemene to-do’s (14 december 2026)
- [x] Meer → To-do’s: zelfstandige algemene checklist met toevoegen, bewerken, afvinken/heropenen en verwijderen.
- [x] Rechtstreekse Firestore-koppeling per to-do, zonder bestaande sync/migratie te wijzigen. 87/87 tests inclusief routerings-/opslagcontractregressies, productiebuild geslaagd.
- [ ] Ingelogde live controle van Firestore-rechten, synchronisatie tussen apparaten en mobiele UI; algemene cloudstatus volgt nog de oorspronkelijke vier datasets, to-do-status staat op eigen pagina.

## Offerte selecteren in Mail Studio (14 december 2026)
- [x] Vanuit Mail Studio een evenement en specifieke opgeslagen catering-, workshop- of maatwerkofferte selecteren; automatische gegevensovername en eenvoudige editor zonder handmatige PDF-link. De geselecteerde offerte is lokaal als PDF te downloaden; de e-mail bevat de offertegegevens rechtstreeks.
- [x] 90/90 tests, inclusief regressies voor selectie, originele bedragen, ontvangers en ontbrekende koppeling; productiebuild geslaagd.
- [ ] Live ingelogde preview en echte testverzending controleren. PDF-bijlage of beveiligde klantlink vereist afzonderlijke mail-/hostingconfiguratie; wordt nog niet verstuurd.
