# Wandering BarBack — Values, opslag en data-contracten
**Gecontroleerd tegen broncode main op 2 december 2026.** Leidende wijzigingskaart: [docs/VARIABLE_REGISTRY.md](docs/VARIABLE_REGISTRY.md). Actuele taken: [docs/CODE_ROADMAP.md](docs/CODE_ROADMAP.md).

## Ononderhandelbare principes
1. **Geen stilzwijgend gegevensverlies.** Nooit bestaande lokale of Firestore-records verwijderen op basis van aannames over migratie of synchronisatie.
2. **Eén Google-account per lokale workspace.** Cloudgegevens staan in de eigenaar-afgeschermde v3-workspace `WanderingBar/main`; accountwisseling en conflicten worden in de cloudgate behandeld.
3. **GitHub Pages blijft hosting.** Firebase levert authenticatie en database, niet de sitehosting.
4. **Geen schijnzekerheid.** Een codecommit, een 'Gesynchroniseerd'-label of een geslaagde build bewijst niet op zichzelf dat alle cloudrecords juist zijn.
5. **Datamodel en afnemers samen onderhouden.** Nieuwe velden, hernoemen of verwijderen: altijd editor, evenementselecties, inkoop, documenten, opslag en synchronisatie nalopen.
6. **Documentatie is een kaart van de code.** Variabelenregister en roadmap in dezelfde wijziging bijwerken; verouderde claims corrigeren, niet blijven herhalen.

## Huidige opslagarchitectuur (v3-cloud met lokale UI-cache)
| Dataset | Browser-key | Firestore-collectie | Broncode |
|---|---|---|---|
| Evenementen | `wandering-barback-events-v1` | `WanderingBar/main/events/{recordId}` | `src/repositories/eventRepository.ts`, `src/main.tsx` |
| Verwijderde evenementen | `wandering-barback-deleted-events-v1` | `WanderingBar/main/deletedEvents/{recordId}` | `src/repositories/eventRepository.ts`, `src/main.tsx` |
| Inventaris | `wandering-barback-inventory-v1` | `WanderingBar/main/inventory/{category}/items/{recordId}` | `src/Inventory.tsx`, `src/repositories/inventoryRepository.ts` |
| Catalogus | `wandering-barback-catalog-v1` | `WanderingBar/main/catalog/{category}/products/{productId}` | `src/data/menuCatalog.ts`, `src/Catalog.tsx` |

`src/cloud/storageSync.ts` synchroniseert de vier lokale datasets met Firestore via een poll van 1200 ms en detecteert externe wijzigingen via `onSnapshot`. De UI leest op dit moment in hoofdzaak uit lokale opslag. Het schema bewaart `value` (JSON-string) en `position`; nieuwe/gewijzigde records krijgen daarnaast `schemaVersion:2`, `recordId`, `slug`, `name` en datasetspecifieke velden. **Bestaande records zijn niet aantoonbaar allemaal gemigreerd.**

## Identiteit en relaties — belangrijk bij wijzigingen
- **Catalogus**: Firestore-ID = `encodeURIComponent(MenuEntry.name)`. Productnaam is dus op dit moment een technische sleutel; `slug` is alleen een leesbaar veld. **Niet claimen dat catalogus-ID's al stabiel zijn bij hernoemen.**
- **Inventaris**: Firestore-ID = geëncodeerde `Item.id`; dubbele lokale inventaris-ID's kunnen bij conversie een `-local-N` suffix krijgen.
- **Evenementen**: Firestore-ID = geëncodeerde `EventData.id`; verwijderde evenementen gebruiken `DeletedEvent.event.id`.
- **Evenementmenu's**: `EventData.menu` bewaart productnamen; `quantities` is een map op productnaam. Bierplanning bewaart eveneens namen in `taps[].beer` en `bottles`. Producthernoemen of -verwijderen kan verwijzingen breken; eerst impactanalyse en migratie.
- **Productfoto's**: `sourceUrl` (catalogus-productpagina), `imageUrl` (rechtstreekse afbeelding), `image` (upload/base64); inventaris heeft `webLink` in plaats van `sourceUrl`. De catalogus probeert bij een Gall & Gall-link zonder eigen afbeelding een externe metadatafallback; die fallback wordt niet automatisch in `imageUrl` opgeslagen.

## Conflict- en herstelgedrag
- `prepareSync()` leest lokale en cloudrecords en controleert initialisatie via `users/{uid}/meta/workspace`.
- Bij verschil kan de gebruiker na back-up kiezen voor **cloudversie** of **samenvoegen**, voor zover de lokale records geldig zijn en van dezelfde eigenaar komen.
- Samenvoegen gebeurt op record-ID, niet op semantisch identieke productinhoud; dit is **geen gegarandeerde deduplicatie**.
- De synchronisatie gebruikt `barback-firebase-local-owner-v1` voor lokale eigenaar en `barback-firebase-synced-v1-{uid}` als fingerprint.
- Externe wijzigingen leiden tot een verversmelding; niet alle geopende formulieren worden live op afstand aangepast.
- Bij schrijffouten moeten lokale gegevens behouden blijven en moet een fout zichtbaar zijn.
- Bij grotere records is er een beschermende limiet in `src/cloud/localRows.ts` (900.000 bytes per record); base64-foto's verdienen extra aandacht.

## Welke hardcoded gegevens zijn er echt nog?
**Geen vaste drankproductlijst in de catalogusmodule** (`src/data/menuCatalog.ts`, `src/Catalog.tsx`). De evenementbierkaart leest de opgeslagen catalogus. **Wel nog aanwezig**:
- `src/Inventory.tsx`: inventarisstartproducten, bierinventarisopties, prijsdefaults en huisgemaakte recepten/migratieaanvullingen.
- `src/main.tsx`: demo-evenementen bij ontbrekende events-sleutel.
- `src/planning/preparationPresets.ts`: optionele draaiboeksjablonen per dienst. Nieuwe reguliere paklijstregels gebruiken de inventaris; de aparte bierplanning berekent eigen benodigdheden.
- `src/planning/beerBar.ts`: materiaalnamen en aantallen voor BLADE-paklijst; geen vaste biermerken als tapdefaults.
- `src/planning/workshopPricing.ts`, `src/planning/cateringPricing.ts`: vaste standaardtarieven/pakketten.
- `src/data/menuTemplates.ts`: vaste visuele menukaartpresets (geen producten).

Deze waarden **niet verwijderen omdat er mogelijk al data in Firestore staat**: eerst echte cloudrecords, afhankelijkheden en herstelpad controleren. De openstaande opschoning staat in de roadmap.

## Verificatie vóór 'klaar'
- Controleer echte Firestore-documenten en aantallen, niet alleen de broncode.
- Test login, tweede apparaat, conflict/merge, productwijzigingen, bestaande evenementen en inventaris.
- Draai `npm test` en `npm run build`, controleer CI/deploy en bekijk de live UI.
- Update bij elke codewijziging de exacte koppelingen in `docs/VARIABLE_REGISTRY.md` en de status in `docs/CODE_ROADMAP.md`.

**Status:** documentatie gebaseerd op gecontroleerde GitHub-code; daadwerkelijke cloudinhoud en browsergedrag moeten afzonderlijk worden geverifieerd.

## Wijzigingscontrole
- 2026-12-07 — Kleurthema is uitsluitend lokale weergavevoorkeur in `wandering-barback-color-theme-v1`. Koffie behoudt de oorspronkelijke kleuren; negen lokale keuzes, gegroepeerd in Retro en Overige thema’s; het vernieuwde donkerroze Rosé Spritz behoudt thema-ID `rose`. Geen wijziging aan Firestore-datasets, eventopslag, documenten of e-mailtemplates.
- 2026-12-07 — Handmatige paklijstregels zonder inventariskoppeling blijven uitsluitend in `EventData.packing`, met bestaande opslag en synchronisatie. Geen inventarisrecord of voorraadmutatie; geen inhoudelijke wijziging aan dit contract.
- 2026-12-07 — Workshopstandaardregels worden nu in bestaande event-JSON opgeslagen, niet in een tweede lijst. Optionele `workshopPackingInitialized` en `PackingItem.workshopPreset` bewaren initialisatie, berekeningsbasis en overrides; verwijderingen worden gerespecteerd. Inventaris-ID alleen bij unieke overeenkomst, geen kunstmatige inventarisrecords of voorraadmutaties. Bestaande eventopslagkey en generieke JSON-sync blijven behouden; historische afgeronde events worden niet automatisch aangevuld. Geen Firestore-regelwijziging.
- 2026-12-07 — Mobiele dashboardvolgorde aangepast in `src/main.tsx`; PDF-openfunctie, opslag en Firebase blijven ongewijzigd. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-06 — De vier dashboarddocumenten zijn alleen-lezen, gebruiken dezelfde berekeningen en PDF-builders als de evenementpagina, en openen een browserviewer zonder geforceerde download. Nieuw evenement blijft beschikbaar op de evenementenpagina. Geen nieuwe opslagkeys, schemawijziging of Firebase-mutaties; geen inhoudelijke wijziging aan dit contract.
- 2026-12-06 — Eventplanning-PDF gebruikt drie compacte kolommen (eventgegevens, tijden, personeel), met logistieke opmerkingen over de volle breedte en ongewijzigd draaiboek. Bij uitzonderlijk lange gegevens blijft de bestaande paginerende weergave beschikbaar. Alleen exportopmaak; geen wijziging aan eventvelden, opslag of Firebase. De test voor een lege personeelslijst staat regelafbreking in de smalle kolom toe.
- 2026-12-05 — Cocktailworkshop: `workshopPreparation.ts` berekent exact receptverbruik en volledig gevulde workshopflesjes uit de menurecepten, geplande porties en inventariscategorie. Volle doseringen delen; rest van losse flesjes niet combineren. Geen extra procentuele marge boven de afgeronde volle flesjes; overige diensten behouden hun marge. Afgeleide paklijst bevat vijf tools per gast en berekende flesjestotalen, koppelt uitsluitend uniek passende inventarisartikelen en verandert handmatige regels niet. Bestaand `generatedPackingChecks` bewaart de afvinkstatus; flesjesinhoudssignatuur voorkomt een oud vinkje bij gewijzigde verdeling. PDF’s zijn alleen-lezen; geen voorraadmutaties, migratie of nieuwe opslagkey.
- 2026-12-05 — Draaiboek verplaatst naar Planning in `src/EventDetail.tsx`; gezamenlijke lokale PDF-export van planning, logistiek, personeel en draaiboek (`src/documents/planningPdf.ts`, `src/planning/eventSchedule.ts`). Bestaande eventvelden, bewerkingsfuncties en afvinkstatus blijven behouden; geen nieuwe opslagkey, migratie of Firebase-wijziging. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — Paklijst-PDF (`src/documents/packingListPdf.ts`, `src/EventDetail.tsx`) is een lokale alleen-lezen export van de actuele handmatige en berekende bierpaklijst. Bestaande afvinkstatus en opgeslagen hoeveelheid/eenheid blijven behouden; geen voorraadmutaties, nieuwe opslagkeys of Firebase-wijziging. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — `eventProductionSections()` en `EventDetail.tsx` scheiden berekende productie van gewone inkoop; de hardcoded siroopcalculator en verouderde batchboekingsactie uit `inventoryPlanning.ts` zijn verwijderd. Productieoverzicht en inkoop-PDF zijn alleen-lezen, geen wijziging aan opgeslagen recepten, inventarisdata, eventopslag of Firebase.
- 2026-12-05 — Standaard opbrengst voor vloeibare inventarisrecepten is 1.000 ml daadwerkelijk eindproduct (`LITER_RECIPE_YIELD`); ingrediëntvolume hoeft niet op te tellen tot één liter. Expliciet bekende oude volumeopbrengsten zijn exact schaalbaar bij bewerken; oude onbekende basis wordt niet gegokt. Niet-vloeibare garneringen behouden eigen eenheid. Geen nieuwe opslagkey of automatische migratie.
- 2026-12-05 — Optionele `Item.recipeYield` (hoeveelheid en eenheid van eindproduct) blijft in hetzelfde inventarisrecord opgeslagen. Automatische receptschaling gebruikt alleen expliciete opbrengst, bekende voorraad en compatibele eenheden; marge wordt niet herhaald in afgeleide ingrediënten. Receptbehoeften worden geconsolideerd en subrecepten topologisch verwerkt; bij onzekere koppeling of cyclus staat een controlepunt. Geen nieuwe opslagkey, automatische migratie of afboeking.
- 2026-12-05 — `Item.recipeIngredients` is een optionele array van objecten met `inventoryItemId`, `name`, `amount`, `unit`, opgeslagen op hetzelfde inventarisrecord. `Item.recipe` blijft ongewijzigd als vrije tekst/bereiding; geen migratie of nieuwe opslagkey. Inventariskoppeling gebruikt unieke ID’s, de opgeslagen naam is terugval en de eenheid wordt niet automatisch geïnterpreteerd. Inkoop toont de receptbasis waar geen opbrengst bekend is; de nieuwe opbrengstberekening schaalt waar mogelijk, zonder voorraadmutaties.
- 2026-12-05 — `src/Inventory.tsx`: het receptveld wordt alleen getoond voor Dranken en Garneringen; verborgen `Item.recipe`-waarden blijven bewaard. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — Automatische hoogte van catalogustekstvelden (`src/CatalogTextarea.tsx`, `src/catalogTextareaSizing.ts`, `src/Catalog.tsx`, `src/Catalog.css`) wijzigt uitsluitend de presentatie van bestaande waarden. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — `src/Catalog.css`: uniforme visuele styling van cataloguseditorvelden en menukaartteksten. Geen inhoudelijke wijziging aan dit contract; opgeslagen waarden en Firebase-sync blijven identiek.
- 2026-12-05 — `MenuEntry.preparationMethod?: string` in `src/data/menuCatalog.ts` en `src/Catalog.tsx` bewaart optionele vrije tekst met regeleinden voor cocktail- en mocktailrecepten. Bestaande catalogusrecords zonder veld blijven geldig; geen migratie, nieuwe opslagkey of apart Firestore-pad. De bestaande catalogus-/syncflow bewaart het veld; inkoop en PDF-export blijven ongewijzigd.
- 2026-12-05 — Recepten-PDF (`src/documents/recipePdf.ts`, `src/documents/pdfPrimitives.ts`, `src/documents/purchaseListPdf.ts`, `src/EventDetail.tsx`) exporteert uitsluitend de actuele menuselectie en opgeslagen ingrediëntwaarden per glas. De tweekolomsopmaak volgt dezelfde geordende menuselectie als de afdrukbare menukaart, rij voor rij. Geen vermenigvuldiging met gasten, geen verzonnen bereidingswijze, geen opslagmutaties. Geen inhoudelijke wijziging aan dit contract.
- Catalogus en paklijst delen `InventoryItemSearch` en de zoekstijl. Dit verandert alleen hoe iemand een bestaand artikel kiest, zonder inhoudelijke wijziging aan dit opslag- of voorraaddatacontract.
- Inventaris in de paklijst: optioneel `PackingItem.inventoryItemId` verwijst naar de inventaris. De opgeslagen naam en eenheid blijven terugvalwaarden. Naamwijzigingen worden opgehaald via het ID; verwijderde of onduidelijke ID’s worden niet op naam hergekoppeld. De opgeslagen hoeveelheid wordt niet naar een andere eenheid geïnterpreteerd. Bestaande regels hebben geen koppelen/wijzigen-actie meer; nieuwe regels worden gekozen via de inventariszoeker. Het aantal blijft direct bewerkbaar, zonder nieuwe opslagkey, automatische migratie of voorraadafboeking.
- 2026-12-05 — Compactere typografie en witruimte in `src/documents/purchaseListPdf.ts`; alle producten, bestaande recepten en afvinkvakjes blijven behouden. Geen inhoudelijke wijziging aan dit contract.
- Eventvoorbereiding: geen automatische wijziging aan bestaande handmatige paklijsten of draaiboeken. Het optionele `EventData.generatedPackingChecks` gebruikt het bestaande eventrecord; vinkjes tellen alleen voor de actuele hoeveelheid, en er is geen migratie of nieuwe opslagkey. Geen wijziging aan het exportcontract van de bestaande inkoop-PDF.
- 2026-12-05 — Inkooplijst-PDF is een lokale, alleen-lezen export van de berekende behoefte en de bestaande vrije recepttekst (`src/documents/purchaseListPdf.ts`, `src/EventDetail.tsx`, `src/EventDetail.css`). Totale behoefte inclusief toegepaste marge, niet het tekort of afgeronde verpakkingen; geen verzonnen receptverhoudingen. Expliciete voorraadkoppelingen blijven leidend. Afvinkvakjes zijn bedoeld voor afdrukken; geen wijzigingen aan opslag, recepten, voorraad of Firebase.
- 2026-12-05 — Inkoopbehoefte wordt uitsluitend tijdens berekening samengevoegd (`src/planning/purchaseLines.ts`, `src/EventDetail.tsx`, `src/data/stockLookup.ts`); catalogus-, inventaris- en evenementrecords blijven ongewijzigd. Expliciete voorraad-ID’s blijven leidend; alleen unieke naamkoppelingen of compatibele genormaliseerde eenheden worden gecombineerd. Geen conversie van pellets of lepels naar gewicht zonder betrouwbare factor; onbekende voorraad blijft onbekend. Voorraad en bestelkosten worden eenmaal per samengevoegde behoefte berekend. Geen nieuwe opslagkeys of Firestore-migratie.
- 2026-12-05 — Menukaartvolgorde is per evenement een presentatievoorkeur (`src/EventDetail.tsx`, `src/types/event.ts`): `beerMenuOrder` en `wineMenuOrder` blijven behouden; overige diensten gebruiken het optionele `menuOrder`. Bestaande evenementen zonder dit veld behouden hun oorspronkelijke selectievolgorde. Herordenen wijzigt geen geselecteerde dranken, aantallen of inkoopgegevens. Geen nieuwe opslagkey of migratie; bestaande JSON-/Firestore-eventopslag blijft leidend.
- 2026-12-01 — Mail Studio-editorvelden visueel gegroepeerd en responsief uitgelijnd. Geen wijziging aan lokale opslag, Firebase, Firestore, mailverzendflow of gegevenscontracten.
- 2026-12-01 — De EmailJS-verzendknop gebruikt een eigen laad-, succes- en foutanimatie. Foutdetails blijven zichtbaar als melding; succes staat op de knop. Geen wijziging aan data- of opslagcontracten.
- 2026-12-01 — EmailJS gebruikt nu template-ID `template_qigfafu`; SMTP-inloggegevens en serviceconfiguratie blijven in EmailJS. Geen wijziging aan de mail- of opslagarchitectuur.
- 2026-11-11 — De verplichte documentatieprocedure staat in `AGENTS.md`; de GitHub Actions-controle in `.github/workflows/documentation-contract.yml` verlangt updates aan alle drie de referentiedocumenten bij code-/configuratiewijzigingen. Geen wijziging aan opslagcontract of runtime-architectuur. Deze workflow controleert bestandswijzigingen, niet inhoudelijke juistheid.
- 2026-12-01 — De EmailJS-actie is verduidelijkt als “E-mail versturen”; een ontbrekende accolade in de statusweergave is hersteld. De code en alle drie documentatiecontracten staan in dezelfde herstelupdate.
- 2026-12-01 — EmailJS verzendt template-e-mails vanuit de browser; SMTP-credentials blijven bij EmailJS. De openbare client-key, originrestricties en verzendlimieten volgen het bovenstaande contract. Een ontbrekende JSX-afsluitende accolade in de statusweergave is na CI-melding hersteld. Geen wijziging aan de bestaande lokale opslag- of Firestore-afspraken.
- 2026-12-03 — De offerte-editor gebruikt de geselecteerde evenementgegevens via één mailvariabelenresolver, stelt de geldigheid standaard op 14 dagen en blokkeert onopgeloste tokens. Offerte- en evenementgegevens worden nog niet automatisch aan elkaar gekoppeld; geen wijziging aan lokale opslag, Firebase, Firestore of bestaande gebruikersdata.

## Firestore v3 — actuele cloudstructuur (oudere migratienotities hieronder historisch)
- Bedrijfsroot: collectie `WanderingBar`, document `main` (Firestore vereist afwisseling van collectie en document).
- Catalogus: `catalog/{Cocktail|Mocktail|Wijn|Bier}/products/{productId}`; G&T onder Cocktail.
- Inventaris: `inventory/{Dranken|BarMaterialen|Garneringen|Verbruiksartikelen}/items/{itemId}`; bestaande categorieën eerst expliciet mappen.
- Evenementen: `events/{eventId}`, met aanpasbare naam als veld en subcollecties `menu`, `schedule`, `packing`, `tasks`, `staff`, `documents`. Verwijderde evenementen: `deletedEvents/{eventId}`.
- Stabiele ID's onafhankelijk van product-/evenementnamen. Historische documenten bewaren relevante snapshots. Eén eigenaar voor nu, toekomstig team optioneel.
- **Veiligheidscontract:** geen destructieve migratie, geen automatische omschakeling, geen verwijdering van legacy-data vóór back-up, productieaudit, gepubliceerde en geteste Security Rules, referentiemigratie en geslaagde controles.
- `src/cloud/firestoreV3.ts` is alleen een schema-/paddefinitie; `docs/FIRESTORE_V3_MIGRATION.md` is het uitvoeringsplan. Live Firestore en localStorage blijven vooralsnog ongewijzigd.

## V3-migratiewizard — uitvoeringscontract
- In de ingelogde app staat een optionele wizard die legacy-cloudgegevens controleert, lokale data vergelijkt, JSON-back-up laat downloaden en een niet-destructieve kopie naar v3 schrijft.
- De wizard stopt bij onbekende categorieën of ontbrekende lokale/cloudrecords en verifieert gekopieerde documenten.
- Nieuwe regels in `firestore.rules` moeten eerst apart worden gepubliceerd. De oude `users/{uid}`-synchronisatie blijft actief; de wizard schakelt niet automatisch over en ruimt niets op.
- Een geslaagde GitHub-commit is **geen** bewijs dat de daadwerkelijke Firebase-database is gemigreerd.

- Correctie: v3-workspace leesrecht apart van update-recht gedefinieerd; leesoperaties vereisen geen `request.resource`.

- Buildcorrectie migratiewizard: Firestore `doc()` krijgt een volledig pad, indexering zonder `Array.at`, en wizard wordt uitsluitend gerenderd wanneer de gebruiker bekend is. Geen data- of syncmigratie uitgevoerd.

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


## Mail Studio en EmailJS (1 december 2026)
- Mail Studio verstuurt de door `renderMail` gegenereerde HTML via de EmailJS REST API. De publieke key/service-ID/template-ID staan in `src/mail/emailjs.ts`; dit zijn client-side identifiers en geen SMTP-inloggegevens.
- Hostnet SMTP-wachtwoord en overige service-authenticatie blijven uitsluitend in het EmailJS-dashboard. Zet nooit SMTP-credentials in browsercode, localStorage of GitHub.
- De EmailJS-template ontvangt `to_email`, `cc_email`, `bcc_email`, `subject`, `from_name`, `event_name`, `event_date`, `event_location`, `contact_name` en `email_html`. De body gebruikt triple-brace HTML voor `email_html`; de app escapt persoonlijke tekst en controleert externe links vóór rendering.
- Client-side EmailJS kent geen server-side toestemming op basis van de app-login. Beperk toegestane origins en stel passende verzendlimieten in bij EmailJS; de publieke key moet als openbaar worden beschouwd.
- Bijlagen worden nog niet verzonden. Concepten/huisstijl blijven lokaal per ingelogd account, verzendhistorie en Firestore-sync ontbreken. Geen Firebase-schemawijziging.

## Desktop eventdetails met vierkante afbeelding (30 november 2026)
- `ed-details-layout` plaatst de tweekolomsgegevens naast een vierkante foto vanaf 1000px viewportbreedte. Foto gebruikt object-fit cover; zonder foto blijft de kaart volle breedte. Mobiel behoudt verticale layout; bewerkmodus en Firebase-data ongewijzigd. Build en visuele test nog niet geverifieerd.

## Mail Studio-previewbreedte (30 november 2026)
- De previewcontainer volgt altijd de beschikbare breedte van de app-content. In mobiele preview wordt alleen de e-mail-iframe maximaal 390px breed en gecentreerd; de container krimpt niet mee. De e-mail houdt zijn eigen mailclientvriendelijke lay-out en maximale inhoudsbreedte.

## Responsive preview van Wrap up (30 november 2026)
- De HTML-mail gebruikt een vloeibare hoofdkaart (`width:100%`, `max-width:600px`) zonder vaste tabelbreedte. Bij kleine schermen stapelen de begroeting/tekst en sinaasappelillustratie en schaalt de badge mee. Mail Studio kiest op smalle schermen standaard Mobiel; gebruiker behoudt de handmatige Desktop/Mobiel keuze. Dit wijzigt geen lokale templates, concepten of Firestore-data.

## Herhaalbare GitHub Pages-deployment (30 november 2026)
- Pages-artifacts zijn uniek per workflowrun en poging; upload en deploy gebruiken dezelfde rungebonden naam. Zo kan een retry geen artifact met dezelfde standaardnaam uit een eerdere poging meenemen.

## Mail Studio HTML-preview
- De e-mail wordt in een gesandboxte `srcDoc`-iframe getoond die de volledige beschikbare contentbreedte gebruikt; de iframe-styling volgt het bestaande previewpatroon in Fermi-PWA. De previewcontainer voegt zelf geen desktop- of mobielbreedte-emulatie toe.


## Inline templatepreview-flow
- De geselecteerde e-mailtemplate verschijnt direct onder de templatelijst in een gesandboxte iframe (`width:100%`, `height:740px`). De gebruiker kan de preview sluiten of de template gebruiken om de bestaande editor te openen. Lokale templates, concepten, en huisstijlopslag blijven volgens hun bestaande opslagcontract werken.


## E-mailtemplate-keuze en opbouw (1 december 2026)
- Fermi-PWA is de bouwreferentie voor e-mailtemplates: aparte HTML per campagne, presentatie-tabellen voor mailclientcompatibiliteit, inline stijlen, beperkte mobiele regels, gehoste illustraties en voorbeelddata in de preview. Wandering Bar past dit toe via de data-gedreven template in `src/mail/mailModel.ts` en `renderMail`.
- Mail Studio start met alleen de Wrap up-template. Een migratie behoudt de bestaande Wrap up-inhoud, verwijdert de overige templatekeuzes uit de lokale `templates`-lijst en laat de concepten onaangeroerd. Nieuwe templates worden pas toegevoegd wanneer die stap in de werkwijze aan de beurt is.


## Nieuwe Wrap up-template als stap-voor-stap opbouw
- De eerste template wordt vanaf het openingsdeel herbouwd volgens de aangeleverde referentie. Vaste breedte: 560px maximum, vloeibaar op kleinere schermen. De HTML gebruikt tabellen, inline stijlen, mediaqueryregels voor mobiel en extern gehoste PNG-beelden.
- De eerste preview toont alleen embleem, woordmerk, titelbeeld met vonken, pubquizlabel, aanhef, eerste tekst en sinaasappelschijf. Volgende e-maildelen worden pas toegevoegd nadat dit deel is gecontroleerd.
- Bij het laden van Mail Studio worden alle eerder opgeslagen templatekeuzes vervangen door de nieuwe Wrap up-basis. Concepten en huisstijl blijven ongewijzigd.


## Vaste e-mailcompositie op mobiel
- De Wrap up-mail houdt dezelfde kolomindeling op mobiel als op desktop: tekst en sinaasappelschijf blijven naast elkaar. Alleen de buitenkaart schaalt tot de beschikbare breedte (maximaal 560px); mobiele regels herschikken de onderdelen niet.


## Typografie van HTML-tekst
- In de Wrap up-template zijn de niet-afbeeldingsteksten afgestemd op Fermi-herinschrijving: 14px voor aanhef/label en 15px voor lopende tekst. PNG-teksten blijven qua afmetingen apart beheerd.


## Afstanden en illustratie in Wrap up
- Headerafbeeldingen staan compact gegroepeerd: de ruimte rond woordmerk en titel is beperkt; de citrusillustratie gebruikt maximaal 104px. De 560px-kaart, twee kolommen op mobiel en de Fermi-lettergroottes blijven vaste templateafspraken.


## 2026-12-01 — Wrap-up mail header
Adjusted the wrap-up email preview header: centered jigger between its rules, cropped transparent wordmark padding, and set a 40px wordmark-to-headline gap.


## 2026-12-01 — Wrap-up email spacing
Reduced the wordmark size and wordmark-to-title spacing; enlarged the orange illustration by 1.5×.


## 2026-12-01 — Wrap-up mail sizing
Slightly reduced the orange illustration and the Pubquiz arrangement pill dimensions in the email preview.


## 2026-12-01 — Wrap-up event subtitle row
Added an event location/date pill below the Pubquiz arrangement label, positioned the orange slice on its right, and moved the message copy below it.


## Persoonlijke boodschap in HTML-e-mails
- Het berichtveld is een meerregelige textarea. Een lege regel tussen tekstblokken wordt als aparte alinea met 14px tussenruimte gerenderd; enkele enters blijven regeleinden binnen dezelfde alinea.
- E-mailvariabelen worden ook in de persoonlijke boodschap geïnterpoleerd en daarna HTML-escaped. De HTML-preview en gedownloade e-mail gebruiken dezelfde renderer.


### Wrap-up e-mail: eventdatum-pil en titel-PNG
- De tweede pil toont alleen de datum van het geselecteerde evenement en staat gecentreerd onder de pubquizpil; de sinaasappelschijf behoudt haar huidige positie rechts.
- De standaard fallback bevat alleen de datum. De titel-PNG is onderaan langs de transparante canvasrand bijgesneden; de artworkpixels en transparantie zijn behouden.


### Wrap-up event-metadata alignment
- The orange slice is left-aligned within its right-side table cell to bring it closer to the centered event-date pill; the pill remains centered.


## Cadeaublok in de Wrap up-e-mail
- De cadeaukop en twee CTA-iconen worden als transparante PNG-assets uit `public/email-assets/wrap-up/` geladen.
- Toelichting, deadline, aanvullende tekst en knoplabels blijven gewone bewerkbare content. Canva-URL’s worden per concept ingevuld; zonder URL wordt de CTA alleen als preview weergegeven.
- `giftDisclaimer` bewaart de uitleg onder de deadline en wordt veilig ge-escaped in HTML.


## Uitlijning cadeauknoppen
- De CTA-tekst staat gecentreerd ten opzichte van de gehele knop, met het bijbehorende pictogram aan de linkerkant.


## Opslagfeedback voor mailconcepten
- Mailconcepten worden lokaal opgeslagen per ingelogd account. De opslagknop bevestigt succes of fout visueel en met een statuslabel; bij bewerken wordt de bevestiging gewist.


## Verticale ruimte in het cadeaublok
- De eerste CTA krijgt 22px bovenruimte; de deadlinepil 18px onderruimte tot de afsluitende tekst. De twee CTA-knoppen houden 12px tussenruimte.

- 2026-12-01 — Buildcorrectie voor de gegroepeerde Mail Studio-velden; geen verandering aan bestaande opslag of gegevens.

- 2026-12-01 — JSX-scheiding tussen e-mailbewerking en preview hersteld; geen verandering aan bestaande opslag of gegevens.

- 2026-12-01 — Mailconcepten zijn per evenement te filteren; bestaande conceptdata en lokale opslag blijven ongewijzigd.

- 2026-12-02 — Factuurgegevens in wrap-up standaard zichtbaar en opgemaakt volgens referentiebeeld; bestaande bewerkbare factuurregels blijven dezelfde opslagstructuur gebruiken.

- 2026-12-02 — Factuurgegevens in wrap-up standaard zichtbaar en opgemaakt volgens referentiebeeld; bestaande bewerkbare factuurregels blijven dezelfde opslagstructuur gebruiken.
- 2026-12-02 — Factuurstijl geïsoleerd tot de wrap-up renderer; generieke e-mailtemplates behouden hun opmaak.

- 2026-12-02 — Mobiele actieknoppen in Mail Studio passen binnen de beschikbare breedte en houden leesbare labels; geen verandering aan bestaande opslag of gegevens.
- 2026-12-02 — De wrap-upfactuur heeft een algemene, evenement-neutrale aankondiging erboven en de gevraagde afsluitende tekst eronder; oude concepten vallen terug op de standaardwaarden.
- 2026-12-02 — De wrap-upmail heeft een aanpasbare cocktailgerelateerde afsluiter met voornaam, merknaam en cocktailillustratie.
- 2026-12-02 — Wrap-upafsluiterselectie is conceptgebonden; gekozen PNG-variant en cocktailillustratie zijn afzonderlijke assets. Geen wijziging aan opslaglocatie of verzendcontract.

- 2026-12-02 — De cocktailillustratie in de wrap-upafsluiter is vergroot van 120 naar 140 px en de transparante afbeelding is 20° gedraaid.

- 2026-12-02 — De cocktailillustratie is aangepast met behoud van de oorspronkelijke tekening en iets meer lijndikte; de draaihoek (20°) en weergavebreedte (140 px) zijn behouden.

- 2026-12-02 — De cocktailillustratie in de wrap-upmail is vergroot naar 180 px breed.


## Offertemailtemplate (2 december 2026)
- De offertemail gebruikt de bestaande Mail Studio-opslag en EmailJS-flow. Offertevelden staan in het bestaande conceptobject; er zijn geen nieuwe opslagkeys of Firestore-velden.
- De standaard templatekeuze bevat voortaan Wrap up en Offerte; bestaande conceptrecords blijven behouden.
- De productiebuild van de Offerte-template is geslaagd op 2 december 2026. De e-mailclientweergave is niet geverifieerd; er zijn geen nieuwe opslagkeys of Firestore-velden.


## Offerteblokken visuele opmaak (2 december 2026)
- De offertemail gebruikt licht getinte kaarten met korte verticale scheidingslijnen naast iconen. De lijn loopt niet langer over de volledige hoogte van elke kaart. Dit is alleen e-mailpresentatie; opslag, conceptvelden en verzending veranderen niet.


Mobiele opmaak offertemail (2 december 2026)
- De offertekaarten geven op smalle schermen meer ruimte aan de tekstkolom. De label- en waardekolommen zijn 40/60 verdeeld en eurobedragen blijven bij elkaar.


Responsieve offertekaarten (2 december 2026)
- Op mobiel staan illustraties boven de titel en tekst in elke offertekaart. Op bredere schermen blijft de bestaande tweekolomsindeling behouden.


Offertekaarten (2 december 2026)
- De regels zijn compacter gezet. De illustratie van ‘Jullie voorstel’ staat rechts van de tekst op brede schermen en boven de tekst op mobiel.


Correctie voorstelkaart (2 december 2026)
- De tabelrichting van de voorstelkaart plaatst de illustratie daadwerkelijk rechts op brede schermen. Op mobiel staat de illustratie boven de tekst.

- Desktop offertedelen verdelen de ruimte in een derde voor de illustratie en twee derde voor de tekst.


## Offertevoorstelkaart (2 december 2026)
- De illustratie van ‘Jullie voorstel’ staat links van de tekst op brede schermen; mobiele weergave blijft gestapeld. Alleen HTML-presentatie aangepast; opslag- en verzendcontracten zijn ongewijzigd.


## Offertemail illustraties (2 december 2026)
- Het voorstelblok heeft geen omringende kaartachtergrond of -rand. De klinkende cocktailglazen zijn 136 px breed op brede schermen en 108 px mobiel; andere offerteblokillustraties zijn 88 px breed (70 px mobiel). Dit wijzigt alleen de HTML-presentatie, niet de opslag- of verzendcontracten.


## Offertevoorstelkaart – correctie (2 december 2026)
- ‘Jullie voorstel’ gebruikt tekst links en illustratie rechts, zonder kaartachtergrond of rand. De klinkende glazen zijn 176 px breed; de illustratiekolom krijgt 40% van de desktopblokbreedte. Op mobiel stapelen tekst en illustratie zoals in de bestaande mailopmaak.
- Overige offerteblokillustraties zijn 88 px breed op desktop en 70 px mobiel. Alleen presentatie gewijzigd; gegevensopslag en EmailJS-verzending blijven ongewijzigd.


## Wrap up-stijl gedeeld met offertemail (2 december 2026)
- De offertemail deelt de header- en afsluitopmaak van Wrap up: lijn-embleem, gecentreerde merknaam en titel, labelpil, groetafbeelding en ondertekening met naam en cocktailillustratie van 180 px.
- Alleen HTML-presentatie aangepast; lokale conceptopslag en EmailJS-verzendcontract zijn ongewijzigd.


## Prijsopbouw in offertemail (2 december 2026)
- De prijsregels gebruiken een 50/50-verdeling voor omschrijving en bedrag om meer horizontale ruimte tussen beide te geven. Dit geldt alleen voor prijsregels; voorstelregels en opslag-/verzendcontracten veranderen niet.


## Afsluitgroeten in Mail Studio (2 december 2026)
- Wrap-up- en offerteconcepten bewaren de geselecteerde groet in het bestaande veld `closingVariant`. Twee bestaande afsluiters blijven als PNG beschikbaar; extra afsluiters worden als tekst in de mail gerenderd. Er zijn geen nieuwe opslagkeys of Firestore-velden.


## Geïllustreerde mailafsluitingen (3 december 2026)
- ‘We houden contact!’ en ‘Graag tot de volgende keer!’ gebruiken transparante antiekgouden PNG-assets in offerte- en wrap-upmails. De keuze blijft opgeslagen in het bestaande `closingVariant`-veld; er zijn geen nieuwe opslagkeys of Firestore-velden.


## Bestaande afsluitafbeeldingen gekoppeld (3 december 2026)
- De afsluitopties ‘We houden contact!’ en ‘Graag tot de volgende keer!’ verwijzen naar de bijbehorende bestaande PNG-assets in de repo.


## Offertemail gekoppeld aan evenementofferte (3 december 2026)
- De opgeslagen catering-, workshop- en maatwerkofferte is nu de bron voor het nieuwe offertemailconcept; voorstel, prijzen, btw, geldig-tot, offertenummer en klantnaam worden overgenomen.
- Vanuit de offertepreview opent de editor met eventuele contactpersoon en e-mailadres vooraf ingevuld. De gebruiker kan het concept aanpassen, opslaan en daarna zelf verzenden.
- Bestaande evenementen blijven compatibel: het contact e-mailadres is optioneel. De mail bevat de offertegegevens zelf; een PDF-bijlage of gepubliceerde offerte-URL wordt niet ondersteund door de huidige verzending.

## Wijzigingscontrole — compacte mobiele planning (7 december 2026)
- `src/EventDetail.tsx` en `src/EventDetail.css`: uitsluitend opmaak van planning en personeel; geen inhoudelijke wijziging aan dit contract. PDF, draaiboek, opslag en synchronisatie blijven ongewijzigd.

## Preplist (7 december 2026)
- Optionele eventvelden `preplist` (handmatige taken) en `preplistChecks` (afgevinkte automatische taak met actuele inhoudssignatuur) volgen de bestaande eventopslag en synchronisatie. Geen migratie, voorraadafboeking of wijziging aan paklijst/draaiboek/PDF.

## Profielinstellingen (7 december 2026)
- Alleen de presentatie van cloudstatus en accountacties wijzigt. Firebase-authenticatie, opslag en synchronisatie blijven ongewijzigd; geen datamigratie. Foutmeldingen blijven zichtbaar indien actie vereist is.

## Algemene to-do’s (14 december 2026)
- Algemene to-do’s zijn onafhankelijk van evenementtaken en inventaris. Firestore is de bron van waarheid: `WanderingBar/main/todos/{documentId}` met titel, vinkstatus en aanmaaktijd. De bestaande owner-regel voor subcollecties volstaat volgens de broncode; geen regelswijziging of migratie. Directe documentmutaties en snapshots, zonder een bestaande lokale dataset te overschrijven. De to-do-pagina toont eigen fout-/wachtstatus; live Firestore-verificatie nog open.

## Offerteselectie (14 december 2026)
- De opgeslagen evenementofferte blijft leidend voor offertebedragen, voorstel, opdrachtgever, nummer en geldigheid. Mail Studio gebruikt dezelfde adapters als EventDetail. Geen handmatige wijziging van prijssnapshot in de mail en geen veronderstelde openbare PDF-URL. Geen offerte wordt gepubliceerd of aan derden verstuurd door de codewijziging. Bestaande conceptopslag en EmailJS-verzendcontract blijven bestaan; PDF-bijlagen zijn nog niet ondersteund.
