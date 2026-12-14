# Wandering BarBack — Variable Registry / technische koppelingen
**Gecontroleerd tegen broncode op main: 2 december 2026.** Dit is het leidende **waar-wijzigen-wat-raakt-wat** register. Alleen daadwerkelijk aangetroffen symbolen worden als bestaand beschreven. Zie [CODE_ROADMAP.md](CODE_ROADMAP.md) voor werkstatus en [../VALUES.md](../VALUES.md) voor opslagafspraken.

## 1. Snelle wijzigingswijzer
| Ik wil wijzigen… | Begin hier | Controleer ook / afhankelijkheid |
|---|---|---|
| Catalogusproduct, wijn, bier, cocktail of G&T | `src/Catalog.tsx` | `src/data/menuCatalog.ts` (model, opslag), `src/EventDetail.tsx` (evenementkeuze), `src/cloud/storageSync.ts` (Firestore-velden) |
| Productfoto / hover / fullscreen | `src/Catalog.tsx`, `src/Catalog.css` | `MenuEntry.image`, `imageUrl`, `sourceUrl`; `src/eventImage.ts` (uploadconversie) |
| Inventarisartikel / foto / voorraad | `src/Inventory.tsx`, `src/inventory.css` | `src/types/inventory.ts`, `src/repositories/inventoryRepository.ts`, `src/inventoryPlanning.ts`, `src/cloud/storageSync.ts` |
| Voorraad koppelen aan recept of inkoop | `src/inventoryPlanning.ts` | `src/EventDetail.tsx`, `src/data/menuCatalog.ts`, `src/Inventory.tsx` |
| Bierkeuze voor evenement / tap / fles | `src/EventDetail.tsx` | `src/planning/beerBar.ts`, `src/data/menuCatalog.ts`, `src/types/event.ts` |
| Wijnkaart, cocktailkaart of menukaartselectie | `src/EventDetail.tsx` | `src/data/menuCatalog.ts`, `src/data/menuTemplates.ts`, `src/EventDetail.css`, `src/documents/menuHtmlPrint.ts` |
| Inkooplijst (A4 PDF) downloaden | `src/documents/purchaseListPdf.ts` | `src/EventDetail.tsx`, `src/EventDetail.css`, `src/planning/purchaseLines.ts`, `Item.recipe` / `Item.recipeIngredients` uit de inventaris |
| Menukaart afdrukken A4/A5 | `src/documents/menuHtmlPrint.ts` | `src/EventDetail.tsx`, `src/EventDetail.css`, `src/data/menuTemplates.ts` |
| Evenement aanmaken/bewerken/verwijderen | `src/main.tsx` | `src/types/event.ts`, `src/repositories/eventRepository.ts`, `src/EventDetail.tsx`, `src/cloud/storageSync.ts` |
| Evenementplanning, paklijst, taken | `src/EventDetail.tsx` | `src/planning/eventTasks.ts`, `src/planning/beerBar.ts`, `src/inventoryPlanning.ts`, `src/types/event.ts` |
| Workshopprijs / offerte / factuur | `src/planning/workshopPricing.ts` | `src/planning/workshopQuotes.ts`, `src/EventDetail.tsx`, `src/documents/quotePdf.ts`, `src/planning/vat.ts` |
| Cateringprijs / offerte / factuur | `src/planning/cateringPricing.ts` | `src/planning/cateringDocuments.ts`, `src/EventDetail.tsx`, `src/documents/quotePdf.ts`, `src/planning/vat.ts` |
| Overige financiële regels/documenten | `src/planning/customDocuments.ts` | `src/EventDetail.tsx`, `src/documents/quotePdf.ts`, `src/planning/vat.ts` |
| Login / conflicten / synchronisatie | `src/cloud/CloudGate.tsx` | `src/cloud/storageSync.ts`, `src/cloud/localRows.ts`, `src/firebase.ts`, `firestore.rules` |
| Navigatie / dashboard / routes | `src/main.tsx`, `src/style.css` | `src/SwipeEventCard.tsx`, `src/eventDates.ts`, `src/planning/eventTasks.ts` |
| Deploy / build | `package.json`, `vite.config.ts` | `.github/workflows/deploy.yml`, `.github/workflows/event-detail-build.yml` |

## 2. Werkelijke gegevensstroom
```text
Google login → CloudGate → prepareSync → conflictkeuze/initialisatie → App
Catalogus UI → writeMenuCatalog → localStorage catalog → storageSync poll (1200 ms) → Firestore users/{uid}/catalog/{recordId}
Inventaris UI → localStorage inventory → storageSync poll → Firestore users/{uid}/inventory/{recordId}
Evenement UI → eventRepository → localStorage events/deletedEvents → storageSync poll → Firestore
Firestore onSnapshot → externe wijziging gesignaleerd → melding/verversen; GEEN directe live binding per formulier
EventDetail → readMenuCatalog + inventoryItems → menukaart / inkoop / paklijst / documentmodules
```
**Belangrijk:** Firestore is momenteel niet de directe primaire leesbron voor de React-schermen. De app gebruikt lokale JSON met synchronisatie. Geen bewijs vanuit GitHub dat alle records in de echte cloud staan.

## 3. Canonieke modellen en sleutels
| Symbool / veld | Definitie | Gebruikt door / gevolg |
|---|---|---|
| `MenuKind`, `MenuEntry` | `src/data/menuCatalog.ts` | Catalog, EventDetail, storageSync; types: Cocktail, Mocktail, Wijn, Speciaalbier, G&T |
| `MenuEntry.name` | `src/data/menuCatalog.ts` | Huidige catalogus-Firestore-document-ID via `encodeURIComponent(name)`; hernoemen kan dus documentidentiteit veranderen |
| `MenuEntry.ingredients` | `src/data/menuCatalog.ts` | Recepten, menukaart, berekening benodigdheden |
| `MenuEntry.preparationMethod?: string` | `src/data/menuCatalog.ts`, `src/Catalog.tsx` | Optionele vrije, meerregelige bereidingswijze voor cocktails/mocktails; editor en uitklapbare cataloguskaart, via bestaande catalogusopslag en sync |
| `tasteProfile`, `alcoholPercentage`, `wineCategory`, `grapes`, `country`, `region` | `src/data/menuCatalog.ts` | Productweergave, filters, wijn-/bierkaart |
| `sourceUrl`, `imageUrl`, `image` | `src/data/menuCatalog.ts` | Productpagina, directe afbeeldingslink, geüploade base64-foto; upload heeft voorrang |
| `SERVICE_OPTIONS`, `serviceMenuKinds()` | `src/data/menuCatalog.ts` | Diensten en toegestane cataloguscategorieën |
| `Item`, `Category` | `src/types/inventory.ts` | Inventaris; `quantity:null` betekent niet geteld, niet nul |
| `Item.webLink`, `imageUrl`, `image` | `src/types/inventory.ts` | Inventarisproductpagina en productfoto's |
| `EventData`, `DeletedEvent`, `PackingItem`, `ScheduleItem`, `EventActionTask` | `src/types/event.ts` | Evenementdetail, planning, documenten en opslag |
| `BeerBarPlan` | `src/planning/beerBar.ts` | `taps: {beer,glasses}[]`, `bottles: Record<string,number>`, `bottlesPerTub`, `iceKgPerTub` |
| `EVENT_STORAGE_KEY` | `src/repositories/storageKeys.ts` | `wandering-barback-events-v1` |
| `DELETED_EVENTS_STORAGE_KEY` | `src/repositories/storageKeys.ts` | `wandering-barback-deleted-events-v1` |
| `INVENTORY_STORAGE_KEY` | `src/repositories/storageKeys.ts` | `wandering-barback-inventory-v1` |
| `CATALOG_STORAGE_KEY` | `src/data/menuCatalog.ts` | `wandering-barback-catalog-v1` |

## 4. Schermen en concrete symbolen
| Symbool | Bestand | Wat wordt geraakt |
|---|---|---|
| `paths`, `getRoute()`, `go()`, `App` | `src/main.tsx` | Hashroutes: dashboard, evenementen, inventaris, voorbereiding, meer, catalogus, verwijderde evenementen, evenementdetail |
| `sampleEvents`, `readEvents()` | `src/main.tsx` | **Nog aanwezige hardcoded demo-evenementen** als lokale sleutel ontbreekt; geen catalogusproducten |
| `Catalog`, `persist()`, `save()`, `remove()` | `src/Catalog.tsx` | Product-CRUD naar lokale catalogus; update-event `wandering-catalog-updated` |
| `CatalogProductImage`, `gallImage`, `hoverRect`, `previewOpen` | `src/Catalog.tsx` | Afbeelding, Gall & Gall-metadatafallback, hover en fullscreen |
| `.catalog-hover-preview img` | `src/Catalog.css` | Hoverfles: `translateY(-20px) scale(.97)` (stand 11-11-2026) |
| `Inventory`, `load()`, `starter`, `seed`, `beverageStarter`, `extraStarter`, `homemadeStarter` | `src/Inventory.tsx` | **Nog hardcoded inventarisstartdata**, uitbreidingen en recepten; niet gelijk aan catalogusproducten |
| `verifiedPrices`, `applyVerifiedPrices()`, `addBeerBarOptions()` | `src/Inventory.tsx` | In code aanwezige prijs-/bier-inventarisdefaults en migratiegedrag; wijziging kan bestaande lokale inventaris beïnvloeden |
| `readStoredInventory()`, `writeStoredInventory()` | `src/repositories/inventoryRepository.ts` | Inventarisopslaghulpen; `Inventory.tsx` gebruikt ook eigen `load()` en lokale writes |
| `inventoryItems()` | `src/inventoryPlanning.ts` | Leest inventaris; re-export van inkoophelpers |
| `eventProductionSections()`, `EventProductionRow` | `src/planning/eventProduction.ts` | Verdeelt eventbehoeften in inkoop/voorraad en zelf te bereiden, zet subrecepten vóór eindproduct |
| `Need`, `PurchaseLine`, `matchItem()`, `aggregateNeeds()`, `unitsPerStockUnit()`, `purchaseLines()` | `src/planning/purchaseLines.ts` | Groepeert recept- en bierbehoefte vóór marge, voorraad en bestelhoeveelheid; gebruikt `src/data/stockLookup.ts` |
| `EventDetail`, `catalogEntries`, `availableMenu`, `activeMenu` | `src/EventDetail.tsx` | Productselectie op evenement vanuit opgeslagen catalogus |
| `bottledBeerOptions`, `beerDescription()`, `beerAlcoholLabel()` | `src/EventDetail.tsx` | Bierkeuzes uit catalogus + reeds geselecteerde flessen; omschrijving/ABV uit catalogus |
| `suggestedSchedule()`, `generatedPacking()`, `pruneGeneratedPackingChecks()` | `src/planning/preparationPresets.ts` | Optioneel draaiboekvoorstel per dienst; actuele bierpakregels met een eigen afvinkstatus |
| `InventoryItemSearch` | `src/InventoryItemSearch.tsx`, `src/InventoryItemSearch.css` | Gedeelde inline artikelzoeker voor catalogus en paklijst; de catalogus behoudt drank-/garneringfilter en handmatige optie, de paklijst werkt alleen met koppelbare inventarisartikelen |
| `InventoryPackingList`, `indexPackingInventory()`, `makeLinkedPackingItem()` | `src/InventoryPackingList.tsx`, `src/planning/inventoryPacking.ts` | Selecteer op unieke inventaris-ID, bewaar de naam en eenheid als terugval en haal actuele namen op in paklijst en dashboard |
| `defaultBeerBarPlan()`, `normalizeBeerBarPlan()`, `beerBarRequirements()`, `beerBarPacking()` | `src/planning/beerBar.ts` | Geen vaste biermerken als tapdefaults; vaste BLADE-materiaalnaam en paklijstbenodigdheden bestaan nog |
| `MENU_TEMPLATES`, `MENU_PRINT_SIZES` | `src/data/menuTemplates.ts` | Vaste **ontwerppresets**, geen producten |
| `printMenuHtml()` | `src/documents/menuHtmlPrint.ts` | HTML-menukaartprint A4/A5 |
| `purchaseListRows()`, `buildPurchaseListPdf()`, `downloadPurchaseListPdf()` | `src/documents/purchaseListPdf.ts` | Lokale PDF-checklist uit actuele `PurchaseLine.amount` en `unit`, met `inventoryRecipeText()` via `matchItem()`; automatische paginering, PDF-download via Blob |
| `downloadQuotePdf()` | `src/documents/quotePdf.ts` | PDF-output voor offertes/documenten |
| `getPreparationChecks()` | `src/planning/preparationChecks.ts` | Open punten per onderdeel voor de eventdetailpagina; gebruikt feiten over selectie, inkoop, paklijst en draaiboek |
| `COLOR_THEMES`, `readColorTheme()`, `applyColorTheme()`, `saveColorTheme()`, `ColorThemePicker` | `src/appearance/`, `src/main.tsx`, `src/cloud/CloudGate.tsx` | Appstart leest lokale `COLOR_THEME_KEY`; profiel groepeert de keuzelijst in Retro en Overige thema’s, schrijft die voorkeur en wijzigt `data-barback-theme` en de browserkleur direct. `--bar-*` kleurt app-CSS met originele Koffie-waarden als fallback; `--bar-on-brand` geeft onder meer donkere tekst op de gouden knoppen van Midnight & Gold en de roze knoppen van Rosé Spritz. `rose` behoudt dezelfde opgeslagen ID met een nieuwe donkere kleurset. Niet gesynchroniseerd met Firestore. |
| `getEventTasks()` | `src/planning/eventTasks.ts` | Dashboard en voorbereiding |
| `parseEventDate()`, `formatEventDate()`, `nextUpcomingEvent()` | `src/eventDates.ts` | Datumweergave en eerstvolgende evenement |

## 5. Firebase: exacte verantwoordelijkheden
| Symbool | Bestand | Gedrag |
|---|---|---|
| `auth`, `db` | `src/firebase.ts` | Firebase-project `barback-20df5`; Google Auth en Firestore |
| `CloudGate`, `phase`, `syncStatus` | `src/cloud/CloudGate.tsx` | Login, conflictkeuze, status, foutmelding en toegang tot App |
| `DATASETS`, `KEYS` | `src/cloud/storageSync.ts` | Vier collecties: events, deletedEvents, inventory, catalog |
| `prepareSync()`, `PreparedSync.activate()` | `src/cloud/storageSync.ts` | Download cloud, vergelijk lokale data, back-up, cloud/merge keuze |
| `startLiveSync()`, `writeDataset()` | `src/cloud/storageSync.ts` | `onSnapshot`-detectie, 1200ms lokale poll, Firestore batch writes |
| `structuredRecord()` | `src/cloud/storageSync.ts` | v2-zoekvelden naast `value` JSON en `position`; niet alle bestaande documenten zijn gebackfilld |
| `rowsFromLocal()`, `recordId()` | `src/cloud/localRows.ts` | Dataset-ID's: catalogus op naam, events op id, deletedEvents op event.id, inventory op id; inventarisduplicaten krijgen lokale suffix |
| `OWNER_KEY`, `SYNC_PREFIX`, `INVENTORY_MIGRATION_KEY` | `src/cloud/storageSync.ts` | Browseraccount, fingerprint, migratiemarkering |
| `firestore.rules` | repositoryroot | Beveiligingsregels; publicatie in echte Firebase Console afzonderlijk verifiëren |

## 6. Impactcontrole bij wijzigingen
1. Wijzig het **model** in `src/data/menuCatalog.ts`, `src/types/inventory.ts` of `src/types/event.ts` wanneer velden veranderen.
2. Wijzig de **editor/kaart** in `Catalog.tsx`, `Inventory.tsx` of `EventDetail.tsx`.
3. Controleer **afnemers**: `EventDetail.tsx`, `inventoryPlanning.ts`, bierbar-/documentmodules en `main.tsx`.
4. Controleer **opslag en synchronisatie**: lokale sleutel, `localRows.ts` ID-regels, `storageSync.ts` v2-velden en conflictscenario.
5. Controleer **bestaande gegevens** op tweede apparaat, oudere evenementen, verwijderde items en inventarisduplicaten.
6. Draai `npm test` en `npm run build`; controleer GitHub Actions én de live app. Werk daarna dit register, roadmap en VALUES bij.

**Geen automatische Firestore-only migratie en geen gegarandeerde referentiële integriteit:** evenementmenu's bewaren productnamen, niet stabiele product-ID's. Hernoemen/verwijderen van catalogusproducten kan daardoor bestaande menuverwijzingen raken.

## Wijzigingscontrole
- 2026-12-07 — `InventoryPackingList` toont onder de inventariszoeker een uitklapbare optie Los artikel toevoegen. `makeManualPackingItem()` in `src/planning/inventoryPacking.ts` valideert naam, aantal (>0) en vrije eenheid, maakt een unieke regel-ID en laat `inventoryItemId` weg. De bestaande `onChange` bewaart de regel in `EventData.packing`; PDF, taken en voortgang hergebruiken die lijst. Styling in `src/EventDetail.css`.
- 2026-12-07 — `reconcileWorkshopPacking()` / `workshopPackingDefaults()` in `src/planning/workshopPackingList.ts` materialiseren de workshoptools, berekende flesjes en zes extra artikelen in `EventData.packing`. `workshopPackingInitialized` bewaart uitgegeven presetkeys; `PackingItem.workshopPreset` bewaart basisgetal/signatuur en handmatige override. `main.tsx` reconcileert bij laden, aanmaken, wijzigen, herstel en catalogus-/inventarisupdates; bestaande identieke regels en legacy checks worden behouden. `EventDetail`, `InventoryPackingList`, dashboardtaken, voortgang en `eventDocumentData` gebruiken dezelfde reguliere regels; bierplanning blijft apart. Ontbrekende inventarisartikelen zijn als niet-gekoppelde presets herselecteerbaar, zonder inventarisrecords te creëren.
- 2026-12-07 — Dashboardvolgorde in `src/main.tsx`: eventkaart → `DashboardDocuments` → takenlijst; mobiele en enkelkolomsweergave volgen deze bronvolgorde. Desktop-gridposities in `src/style.css` blijven gelijk. Geen wijziging aan documentdata.
- 2026-12-06 — Dashboard: `DashboardDocuments` (`src/DashboardDocuments.tsx`) ontvangt `dashboardEvent` uit `main.tsx`; `eventDocumentData()` (`src/documents/eventDocumentData.ts`) deelt geordende recepten, inkoopberekening en paklijstregels met `EventDetail.tsx`. Dashboard leest catalogus en inventaris bij openen; workshops gebruiken standaard volle flesjes. De bestaande vier build-functies leveren PDF-bytes aan `openPdf()` (`src/documents/openPdf.ts`), dat een Blob-URL in een nieuw tabblad opent zonder downloadattribuut. Geen event- of opslagmutatie. CSS-kaarten: twee mobiel, vier desktop.
- 2026-12-06 — Eventplanning-PDF gebruikt drie compacte kolommen (eventgegevens, tijden, personeel), met logistieke opmerkingen over de volle breedte en ongewijzigd draaiboek. Bij uitzonderlijk lange gegevens blijft de bestaande paginerende weergave beschikbaar. Alleen exportopmaak; geen wijziging aan eventvelden, opslag of Firebase. De test voor een lege personeelslijst staat regelafbreking in de smalle kolom toe.
- 2026-12-05 — Workshopvoorbereiding: `workshopPreparation()` / `countWorkshopBottles()` / `workshopPacking()` in `src/planning/workshopPreparation.ts` gebruiken menurecepten, eventaantallen, inventaris-ID/subcategorie en `WORKSHOP_BOTTLES` (dun 140 ml: Spirits/Likeuren/Siropen; dik 100 ml: Sappen). Hele doseringen worden in flesjes verdeeld; gelijke doseringen exact, gemengde doseringen conservatieve best-fit. Twee behoeften, beide zonder extra marge, gaan afzonderlijk door `purchaseLines()` voor voorraad en subrecepten; de volle variant is leidend voor voorbereidingspunten. `EventDetail.tsx` toont twee omschakelbare PDF-overzichten en de afgeleide 5 tools per gast plus flesjestotalen. `generatedPackingChecks` blijft het bestaande eventveld met hoeveelheid en voor flesjes een inhoudssignatuur; bediening/exports via `purchaseListPdf.ts` en `packingListPdf.ts`. Onbekende vloeistofkoppeling of ongeschikte eenheid krijgt een controlepunt.
- 2026-12-05 — `EventDetail.tsx` verplaatst Draaiboek van Overzicht naar Planning; voorbereidingslink `schedule` opent de nieuwe tab. `orderedEventSchedule()` (`src/planning/eventSchedule.ts`) deelt de chronologische volgorde inclusief middernacht met `planningSections()`, `buildPlanningPdf()` en `downloadPlanningPdf()` (`src/documents/planningPdf.ts`). Export leest actuele logistieke velden, `staff` en `schedule` uit het eventrecord, met omschrijvingen en afvinkstatus; geen opslagmutatie.
- 2026-12-05 — `packingListRows()`, `buildPackingListPdf()` en `downloadPackingListPdf()` in `src/documents/packingListPdf.ts`: `EventDetail.tsx` toont de bestaande downloadstijl bij Paklijst, gebruikt actuele `packing`, `packingAuto` en `stockItems`, met `packingItemName()` voor gekoppelde namen. Positieve aantallen, opgeslagen eenheden, volgorde en afvinkstatus blijven behouden; de compacte A4-export gebruikt `pdfPrimitives.ts` en pagineert automatisch. Geen opslagwijziging.
- 2026-12-05 — `EventDetail.tsx` vervangt de hardcoded siroopcalculator door een eventgericht overzicht Zelf te bereiden via `eventProductionSections()`. Automatische, handmatige en te controleren recepten worden apart van de gewone inkoopregels getoond; subrecepten eerst, opgeslagen bereidingsinstructies uitklapbaar. De PDF blijft alle regels uit `purchaseLines()` gebruiken. `batchRecipes` en `saveBatch()` zijn verwijderd uit `inventoryPlanning.ts`; geen voorraadmutatie.
- 2026-12-05 — Vloeibare inventarisrecepten gebruiken `LITER_RECIPE_YIELD` (1.000 ml eindproduct) in `InventoryRecipeEditor`. `usesLiterRecipeBasis()` onderscheidt volume van massa/stuks; `normalizeRecipeToLiter()` schaalt alleen bekende volumetrische opbrengsten bij openen van de receptsectie. Nieuwe ingrediënten krijgen automatisch de literbasis, oude zonder bekende basis vereisen bewuste bevestiging. `purchaseLines()` blijft rekenen met expliciete opbrengst en voorraad.
- 2026-12-05 — `Item.recipeYield?: {amount:number;unit:string}` wordt ingevuld in `InventoryRecipeEditor`. `purchaseLines()` (`src/planning/purchaseLines.ts`) past marge eenmaal toe, consolideert behoeften per inventaris-ID/eenheid en verwerkt receptafhankelijkheden van eindproduct naar ingrediënten; `PurchaseLine.recipeProduction.ingredients` bevat geschaalde hoeveelheden voor het voorraadtekort, `recipeIssue` signaleert onzekere opbrengst, voorraad, eenheid of ongeldige koppeling/kring. `EventDetail` en `purchaseListRows()` gebruiken deze afgeleide gegevens voor zelf maken, resterende inkoop en PDF; geen opslagmutatie.
- 2026-12-05 — `InventoryRecipeEditor` (`src/InventoryRecipeEditor.tsx`) toont een optioneel uitklapbaar recept voor Dranken/Garneringen. `Item.recipeIngredients?: InventoryRecipeIngredient[]` (`src/types/inventory.ts`) bewaart inventaris-ID, naam als terugval, hoeveelheid en eenheid. `inventoryRecipeOptions()`, `validInventoryRecipeIngredients()` en `inventoryRecipeText()` in `src/data/inventoryRecipes.ts` selecteren, valideren en formatteren de gegevens; de oude `Item.recipe` blijft vrije tekst. Inventariskaart, receptpopup, eventvoorbereiding en inkoop-PDF gebruiken de gecombineerde weergave zonder voorraadmutatie; de onderstaande opbrengstberekening schaalt gestructureerde recepten voor events.
- 2026-12-05 — `src/Inventory.tsx`: het invoerveld voor `Item.recipe` verschijnt in de artikelpopup uitsluitend bij `draft.category` Dranken of Garneringen. Categorie wijzigen verbergt het veld zonder bestaande recepttekst te wissen. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — `CatalogTextarea` (`src/CatalogTextarea.tsx`) vervangt alle vijf catalogustekstvakken; `fitCatalogTextarea()` (`src/catalogTextareaSizing.ts`) meet de teksthoogte en stelt de minimale hoogte in bij waardewijziging en breedtewijziging. Handmatig vergroten blijft behouden. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — `src/Catalog.css`: de gedeelde cataloguseditorstijl geldt ook voor textarea’s (Bereidingswijze, Smaakprofiel en menukaartteksten); typografie, rand, padding en focus zijn consistent. Het menukaartteksten-fieldset gebruikt een afgerond kader. Geen inhoudelijke wijziging aan dit contract.
- 2026-12-05 — Receptenexport: `EventDetail.tsx` gebruikt `selectRecipeEntries()` uit `src/documents/recipePdf.ts` met de geordende menuselectie (tapbier op originele catalogusnaam) en toont dezelfde downloadknop als bij Inkoop. `recipeRows()` leest `MenuEntry.ingredients` per glas, `buildRecipePdf()` bouwt compacte A4-receptblokken in twee kolommen, rij voor rij in dezelfde `arrangedMenuItems`-volgorde als de afdrukbare menukaart (1 links, 2 rechts); receptparen blijven bij elkaar waar mogelijk en lange recepten lopen door op vervolgpagina’s, `downloadRecipePdf()` downloadt lokaal. `src/documents/pdfPrimitives.ts` deelt PDF-serialisatie, tekstencoding en regelafbreking met `purchaseListPdf.ts`; de bestaande inkooplayout blijft ongewijzigd.
- De paklijst vervangt de losse zoekbalk en selectielijst door de catalogusachtige `InventoryItemSearch`. Aantal en eenheid verschijnen na selectie. `Catalog.tsx` en `InventoryPackingList.tsx` gebruiken dezelfde zoekcomponent, met eigen filters en teksten. De inventaris-ID, opgeslagen hoeveelheden en bestaande koppelingen blijven ongewijzigd. De regel toont een compact bewerkbaar aantalveld met eenheid en alleen de verwijderactie naast het afvinkvak.
- Paklijst vanuit inventaris: optioneel `PackingItem.inventoryItemId` in het bestaande eventrecord. Nieuwe regels beginnen met een selectie in het actuele inventarisoverzicht. Oude regels houden hun gegevens; koppelen/wijzigen vanuit de bestaande paklijstregel is niet meer beschikbaar. Hoeveelheden en eenheden veranderen niet automatisch als de inventaris wijzigt. De hardcoded paklijstvoorstellen zijn verwijderd; draaiboekvoorstellen en berekende bierregels blijven staan.
- 2026-12-05 — Compacte A4-inkooplijst (`src/documents/purchaseListPdf.ts`): kleinere kop, producttekst 10 pt, recepttekst 9 pt, regelafstanden 12/11 pt en 4 pt groepsruimte; pagina-indeling gebruikt dezelfde maten voor paginering. Afvinkvakjes blijven 11 pt. Geen wijziging aan hoeveelheid, receptkoppeling, downloadfunctie of gegevenscontract.
- Eventvoorbereiding: `EventDetail` gebruikt bestaande inkoopberekeningen voor de controlepunten in het overzicht, die naar het betreffende scherm springen. De inkoopweergave en PDF behouden hun bestaande indeling en exportgedrag. `EventData.generatedPackingChecks` is optioneel en bewaart per automatische regel de afgevinkte hoeveelheid in het bestaande eventrecord. `pruneGeneratedPackingChecks()` verwijdert verouderde vinkjes na dienst- of bierplanwijzigingen. Voorstellen zijn alleen op verzoek toe te voegen.
- 2026-12-05 — Inkooplijst-PDF: `EventDetail.tsx` toont een rechts uitgelijnd downloadicoon naast de titel, uitgeschakeld zonder positieve behoefte. `downloadPurchaseListPdf(event,lines,stockItems)` gebruikt de reeds geconsolideerde inkoopregels en het actuele inventarisrecept. `purchaseListRows()` bewaart totale benodigde hoeveelheid (incl. toegepaste marge, vóór voorraadaftrek) in de oorspronkelijke eenheid; `buildPurchaseListPdf()` maakt A4-pagina’s met afvinkvakjes, receptregels en paginanummering. Geen hardcoded recepten of nieuwe opslagvelden.
- 2026-12-05 — Inkoop: `EventDetail.tsx` levert losse receptbehoeften aan `purchaseLines()` (via `inventoryPlanning.ts`); `aggregateNeeds()` in `src/planning/purchaseLines.ts` lost voorraad-ID/naam op, normaliseert hoofdletters/spaties en eenheden, en telt compatibele hoeveelheden per product op voordat marge, voorraad, verpakking en kosten worden berekend. `findStock()` normaliseert ook interne spaties; expliciete ID’s blijven leidend, ongeldige of ambigue verwijzingen blijven onbekend. React-sleutels bevatten ook de voorraad-ID. `tests/purchaseLines.test.mjs` test de inkoopberekening; batchboekingen blijven in `inventoryPlanning.ts`.
- 2026-12-05 — Menukaartvolgorde bij alle diensten: `src/EventDetail.tsx` toont de bestaande sleep- en herstelbediening bij minimaal twee afdrukbare dranken. `currentMenuOrder` / `setMenuOrder()` gebruiken `EventData.wineMenuOrder` voor wijn, `beerMenuOrder` voor speciaalbier en het nieuwe optionele `menuOrder?: string[]` voor overige diensten (`src/types/event.ts`). `orderedBeerNames` behoudt actuele opgeslagen namen en voegt nieuwe selecties achteraan toe; `arrangedMenuItems` bepaalt voor alle diensten de kaartpreview en PDF-afdruk. `patch()` bewaart de volgorde via de bestaande eventrepository en JSON-/Firestore-sync; selectie, aantallen en inkoop blijven ongewijzigd.
- 2026-12-01 — Mail Studio-velden gegroepeerd onder Ontvangers, Berichtinhoud, Huisstijl en Extra onderdelen; styling voor brede en smalle schermen bijgewerkt. `src/MailStudio.tsx`, `src/MailStudio.css`. Geen wijziging aan data- of opslagcontracten.
- 2026-12-01 — De knop E-mail versturen toont een laadspinner, geanimeerde successtatus en rode foutanimatie; foutdetails blijven als statusmelding zichtbaar. Implementatie: `src/MailStudio.tsx`, styling: `src/MailStudio.css`.
- 2026-12-01 — EmailJS-template-ID bijgewerkt naar `template_qigfafu` in `src/mail/emailjs.ts`; service-ID en publieke key blijven gelijk.
- 2026-11-11 — Repositorybrede documentatieplicht toegevoegd in `AGENTS.md`; automatische bestandscontrole in `.github/workflows/documentation-contract.yml`. De check vereist bij code-/configuratiewijzigingen updates aan dit register, `CODE_ROADMAP.md` en `VALUES.md`. Geen wijziging aan runtime-variabelen of datarelaties.
- 2026-12-01 — CI-herstel in Mail Studio: de verzendstatus-JSX is afgesloten en de actieknop heet nu “E-mail versturen”. De eerste herstelcommit miste dit document in de diff; deze update brengt de code en documentatie weer samen.
- 2026-12-03 — Evenement- en offertemailvariabelen gecentraliseerd; geldigheid standaard 14 dagen, zichtbare tokenlijst uit variabelendefinities en verzenden controleert ontbrekende evenementvelden. `src/mail/mailModel.ts`, `src/MailStudio.tsx`. Geen wijziging aan data- of opslagcontracten.

## Firestore v3 — nieuwe codekoppelingen (nog niet live)
- `src/cloud/firestoreV3.ts`: `WORKSPACE_COLLECTION='WanderingBar'`, `WORKSPACE_DOCUMENT='main'`, `WORKSPACE_ROOT`; `CATALOG_CATEGORIES`, `INVENTORY_CATEGORIES`, `v3Paths.workspace/catalogProduct/inventoryItem/event/eventItem/deletedEvent/customer/setting`; `newRecordId(prefix)` genereert naam-onafhankelijke UUID's. **Geen runtime-consumenten**: de bestaande synchronisatie blijft legacy.
- Huidige live eigenaar blijft `src/cloud/storageSync.ts` → `collectionRef(uid,dataset)` onder `users/{uid}`; Firestore-regels blijven onveranderd.
- Voor de geplande omschakeling moeten `src/cloud/localRows.ts` (catalogus-ID op naam), `src/data/menuCatalog.ts`, `src/types/event.ts`, `src/EventDetail.tsx`, `src/Inventory.tsx`, `src/Catalog.tsx`, repositories en alle planning-/documentafnemers samen gecontroleerd worden.
- Volledige migratie- en veiligheidsvoorwaarden: `docs/FIRESTORE_V3_MIGRATION.md`.

## V3-migratiewizard (code toegevoegd; geen cloudomschakeling)
- `src/cloud/MigrationV3.tsx`: `readCloud()` leest legacy Firestore rechtstreeks; `inspect()` vergelijkt lokale IDs en valideert doelcategorieën; `download()` maakt gecombineerde JSON-back-up; `copy()` schrijft v3-documenten in batches en controleert elk document.
- `target()` koppelt legacy catalogustype aan Cocktail/Mocktail/Wijn/Bier en inventariscategorie aan Dranken/BarMaterialen/Garneringen/Verbruiksartikelen; onbekende categorieën blokkeren kopiëren.
- `CloudGate.tsx` toont de handmatige wizard voor een ingelogd account. `firestore.rules` bevat een bootstrap voor het legacy-workspace-account en eigenaar-gebonden v3-subcollecties; publicatie is nog nodig.
- **Niet uitgevoerd:** live Firestore-kopie, referentiemigratie in UI, v3-sync-activatie, opruimen.

- Correctie: v3-workspace leesrecht apart van update-recht gedefinieerd; leesoperaties vereisen geen `request.resource`.

- Buildfix v3: Firestore-documentpaden als slash-pad aan `doc()` doorgeven, geen `Array.at()` wegens huidige TS-target; `CloudGate` rendert migratie uitsluitend bij bestaande gebruiker.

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
- `src/MailStudio.tsx`: één Wrap up-template, preview/editor, lokale conceptopslag per account, invulbare ontvanger/CC/BCC, onderwerp en knopstatussen voor EmailJS-verzending. Het editorformulier groepeert evenement en ontvangers, berichtinhoud, huisstijl en extra onderdelen. Personalisatievelden zijn zichtbaar als invoegbare tokens. Verzendhistorie is nog niet opgeslagen.
- `src/mail/emailjs.ts`: `SERVICE_ID`, `TEMPLATE_ID`, publieke `PUBLIC_KEY` en `sendEmailJsMail`; verstuurt `to_email`, `cc_email`, `bcc_email`, `subject`, `email_html`, `from_name` en de event/contactvariabelen met de EmailJS REST API.
- EmailJS-templatecontract: To Email `{{to_email}}`, CC `{{cc_email}}`, BCC `{{bcc_email}}`, Subject `{{subject}}`, From Name `{{from_name}}`; in HTML/Code mode is de body uitsluitend `{{{email_html}}}`. De mailrenderer escapt tekst en valideert links vóór deze HTML wordt aangeleverd.
- `src/MailStudio.css`: eigen editorsecties, tweekolomsvelden op brede schermen, gestapelde velden op mobiel, tokenchips, duidelijke focusstijlen en EmailJS-statusfeedback. Geen wijziging aan EventData, Firebase, Firestore, lokale opslagkeys of gebruikersrecords. Geselecteerde bijlagen worden nog niet meegestuurd.
- Hostnet SMTP-credentials staan alleen in het EmailJS-dashboard/service en niet in de repository. De EmailJS public key en service-/template-ID's zijn client-side identifiers, geen SMTP-wachtwoorden.

## Desktop eventdetails met vierkante afbeelding (30 november 2026)
- `ed-details-layout` plaatst de tweekolomsgegevens naast een vierkante foto vanaf 1000px viewportbreedte. Foto gebruikt object-fit cover; zonder foto blijft de kaart volle breedte. Mobiel behoudt verticale layout; bewerkmodus en Firebase-data ongewijzigd. Build en visuele test nog niet geverifieerd.

## E-mailpreview vult beschikbare breedte (30 november 2026)
- `src/MailStudio.css`: `.ms-preview-stage`, `.ms-preview-window` en de iframe gebruiken de volledige breedte van de beschikbare contentkolom; de desktoplimiet van 720px is verwijderd. De mobiele stand houdt alleen de iframe op maximaal 390px en centreert die binnen dezelfde brede previewcontainer. Geen wijziging aan template-HTML, opslag of verzendgedrag.

## Wrap up-preview passend op mobiel (30 november 2026)
- `renderWrapUpMail()` in `src/mail/mailModel.ts` gebruikt voor de hoofdkaart een breedte van 100% met `max-width:600px`; de vaste tabelbreedte van 600px is verwijderd. De subkop-badge vult de beschikbare breedte en verkleint letterafstand/tekst op kleine schermen. De twee kolommen van begroeting en sinaasappel stapelen onder 480px.
- `src/MailStudio.tsx` selecteert bij openen standaard de mobiele preview als het scherm maximaal 560px breed is. De gebruiker kan daarna nog wisselen tussen Desktop en Mobiel. Geen opslag- of verzendwijziging.

## GitHub Pages-artifact per poging (30 november 2026)
- `.github/workflows/deploy.yml`: `upload-pages-artifact` en `deploy-pages` gebruiken dezelfde naam `github-pages-${{ github.run_id }}-${{ github.run_attempt }}`. Een nieuwe poging gebruikt hierdoor een eigen artifactnaam en kan geen achtergebleven artifact van een eerdere mislukte poging verwarren. Buildinhoud en runtimecode veranderen niet.

## HTML-preview op Fermi-PWA-patroon (30 november 2026)
- `src/MailStudio.tsx`: Mail Studio toont de HTML-preview rechtstreeks in één iframe met `width:100%`, `height:740px`, border `1px solid #517183`, radius `16px` en achtergrond `#f8f0e8`, naar het previewpatroon in `Fermi-PWA/app/profiel/email-admin/page.tsx`. De extra onderwerp-/afzenderbalk, desktop/mobielknoppen en tussenliggende stage/window zijn verwijderd. HTML blijft via `srcDoc` en `sandbox` geïsoleerd.
- `src/MailStudio.css`: oude preview-stage- en device-toggle-styling verwijderd. Geen wijziging aan mailsjabloon, opslag of verzenden.


## Inline previewflow voor e-mailtemplates (30 november 2026)
- `src/MailStudio.tsx`: Vanuit Overzicht opent een gekozen template direct onder de templatelijst in een gesandboxte `srcDoc`-iframe; sluiten brengt de gebruiker terug naar de lijst. De preview gebruikt 100% beschikbare breedte en 740px hoogte, gevolgd door “Gebruik deze template”. Ook de editorpreview heeft nu dezelfde kop/sluitknop/iframe-opbouw. Concepten, templates en verzendfunctionaliteit blijven intact.
- `src/MailStudio.css`: voegt alleen de header-, sluitknop- en actiestyling van de inline preview toe.


## E-mailtemplates: Fermi-PWA-opbouw en enkele eerste template (1 december 2026)
- Referentie bekeken: `Fermi-PWA/app/profiel/email-admin/page.tsx` en de zelfstandige HTML-mail `Fermi-PWA/emails/templates/fermi-herinschrijving.html`. Fermi ordent campagnes op id/titel/beschrijving/bestand, laadt per keuze één aparte HTML-template en vult alleen voorbeeldvariabelen in voor de preview. De HTML gebruikt presentation-tables, inline styles, beperkte mobiele media queries, gehoste afbeeldingen en een verborgen preheader.
- Wandering Bar vertaalt deze opbouw naar `src/mail/mailModel.ts`: template-inhoud en media-assets zijn data, `renderMail` maakt de zelfstandige HTML met tabellen, inline styling en mobielregels. `src/MailStudio.tsx` toont in Overzicht alleen de template Wrap up; de preview opent inline en “Gebruik deze template” start een concept.
- `defaultTemplates` bevat alleen id `wrap`. `migrateDefaultTemplates` houdt de bestaande Wrap up-template over en migreert de oudere Wrap up-inhoud. Bij het openen van de Mail Studio wordt de oude templatebibliotheek in lokale opslag teruggebracht tot Wrap up; concepten blijven behouden. De aparte Templates-navigatie, aanmaak- en gebruiksknoppen zijn verwijderd.


## Wrap up: eerste Fermi-breedte en openingsdeel (1 december 2026)
- `src/mail/mailModel.ts`: Wrap up is opnieuw opgebouwd vanaf de aangeleverde referentieafbeelding. De HTML gebruikt een presentatie-tabel met `width="560"`, `width:100%` en `max-width:560px`; op mobiel schaalt de kaart naar de beschikbare breedte. De openingssectie bevat embleem met zijlijnen, woordmerk, PNG-titel met vonken, pubquizlabel, begroeting, tekst en sinaasappelschijf. Latere maildelen zijn nog niet opgenomen.
- Preview in `src/MailStudio.tsx` vult de voorbeeldnaam Rhea in, zoals in de referentie. `migrateDefaultTemplates` vervangt alle eerder opgeslagen templates door deze nieuwe basisversie; concepten en huisstijl blijven behouden.


## Wrap up mobiel: compositie blijft vast (1 december 2026)
- De e-mailkaart blijft maximaal 560px en schaalt binnen het scherm; de inhoudelijke tweekolomsrij blijft echter staan. De mediaquery stapelt de begroeting/tekst en sinaasappelschijf niet meer onder elkaar. De uitlijning blijft daardoor gelijk op desktop en mobiel, in lijn met de vaste sectie-opbouw van Fermi.


## Tekstlettergroottes volgens Fermi-herinschrijving (1 december 2026)
- In `src/mail/mailModel.ts` volgen de niet-PNG-teksten de Fermi-referentie `emails/templates/fermi-herinschrijving.html`: aanhef 14px/800 met 1.7px letterspatiëring; lopende tekst 15px met regelhoogte 1.6; pubquizlabel 14px. De titel en het woordmerk blijven PNG-assets en zijn niet aangepast.


## Wrap up: compactere header en illustratieverhouding (1 december 2026)
- In `src/mail/mailModel.ts` zijn de verticale tussenruimtes rond woordmerk en titel verkleind om de header dichter bij de referentie te brengen. De hoofdafbeeldingen behouden hun vaste maximale breedtes; de sinaasappelschijf is vergroot van 92px naar 104px. Kaartbreedte 560px, Fermi-typografie en vaste mobiele kolommen blijven gelijk.


### Wrap-up mail header alignment
- The jigger emblem is vertically centered against the two horizontal rules.
- The Wandering Bar wordmark is displayed in a 40px crop to trim transparent PNG canvas; 40px of whitespace separates it from the headline.


### Wrap-up mail header and orange accent
- Wordmark max width is 190px (32px crop height); headline spacing from wordmark is 12px.
- Orange slice max width is 156px, 1.5× its previous 104px value.


### Wrap-up mail sizing
- The orange illustration maximum width is 130px.
- The Pubquiz arrangement pill uses 92% of the content width with 7px vertical and 12px horizontal padding.


### Wrap-up event subtitle row
- A second metadata capsule appears directly under the Pubquiz arrangement label.
- It uses the selected event location and date when available, with the subtitle as a preview fallback; the orange slice sits at the right of that row.
- The body copy now spans the full row below the metadata capsule.


### Wrap-up persoonlijke boodschap en variabelen
- Het veld `Persoonlijke boodschap` is een meerregelige textarea. Variabelen zoals `{{contact_firstname}}`, `{{contact_name}}`, `{{event_name}}`, `{{event_date}}` en `{{event_location}}` worden ook in de boodschap ingevuld.
- Regeleinden blijven zichtbaar: enkele enters worden `<br>` binnen een alinea; een lege regel start een aparte alinea met 14px tussenruimte. `src/mail/mailModel.ts` voert HTML-escaping uit na interpolatie.


### Wrap-up e-mail: eventdatum-pil en titel-PNG
- De tweede pil toont alleen de datum van het geselecteerde evenement en staat gecentreerd onder de pubquizpil; de sinaasappelschijf behoudt haar huidige positie rechts.
- De standaard fallback bevat alleen de datum. De titel-PNG is onderaan langs de transparante canvasrand bijgesneden; de artworkpixels en transparantie zijn behouden.


### Wrap-up event-metadata alignment
- The orange slice is left-aligned within its right-side table cell to bring it closer to the centered event-date pill; the pill remains centered.


### Wrap-up cadeaublok
- De Wrap up-template bevat nu na de persoonlijke boodschap een bewerkbaar cadeaublok met PNG-kop `gift-heading.png`, twee CTA-iconen en twee bewerkbare knoppen.
- `giftText`, `giftDeadline`, `giftDisclaimer` en `links[]` vullen de HTML-preview en export; links worden klikbaar zodra een geldige HTTP(S)-URL is ingevoerd.
- Bronbestanden staan onder `public/email-assets/wrap-up/`; `MailImageAssets` koppelt `giftHeading`, `giftMicIcon` en `giftNotesIcon` aan `renderWrapUpMail`.


### Wrap-up CTA-labels gecentreerd
- Knoplabels worden gecentreerd binnen de volledige knopbreedte via een gebalanceerde tabelindeling; de illustratie blijft links staan.


### Feedback opslaan e-mailconcept
- `MailStudio.tsx` toont na succesvolle lokale opslag een kort geanimeerd vinkje en statuslabel in de knop; bij een opslagfout toont de knop een foutstatus. Bij een nieuwe wijziging of nieuw concept wordt de feedbackstatus gereset.
- `MailStudio.css` bevat de success-pop en foutschudanimatie. De status is ook beschikbaar via `aria-live`.


### Wrap-up cadeaublok: extra tekstafstand
- De bovenruimte vóór de eerste CTA is 22px; tussen datum/deadlinepil en de tekst erna is 18px. De ruimte tussen de twee knoppen blijft 12px.

- 2026-12-01 — JSX-sluiting van de nieuwe Mail Studio-formuliersectie gecorrigeerd na de eerste CI-build; geen functionele wijziging aan data- of opslagcontracten.

- 2026-12-01 — De editorweergave en bewerkweergave zijn correct gescheiden in JSX; geen wijziging aan data- of opslagcontracten.

- 2026-12-01 — De conceptenlijst kan op evenement worden gefilterd; concepten blijven in de bestaande lokale opslagstructuur staan.

- 2026-12-02 — Wrap-upfactuurblok standaard zichtbaar met vooraf ingevulde voorbeeldrijen; stijl wordt in de HTML-renderer voor wrap-up gebruikt. De rijvelden blijven vrij bewerkbaar.

- 2026-12-02 — Wrap-upfactuurblok standaard zichtbaar met vooraf ingevulde voorbeeldrijen; stijl wordt in de wrap-up HTML-renderer gebruikt. De rijvelden blijven vrij bewerkbaar.
- 2026-12-02 — De conditionele wrap-upfactuurstijl staat nu in de wrap-up renderer; generieke templates behouden hun bestaande renderer. Geen functionele impact buiten het wrap-upfactuurblok.
- 2026-12-02 — Mail Studio-acties hebben op mobiele schermen een aparte gridindeling: opslaan en exporteren naast elkaar, verzenden over de volle breedte; op zeer smalle schermen staan alle knoppen onder elkaar. Geen wijziging aan data- of opslagcontracten.
- 2026-12-02 — Wrap-upfactuurblok bevat afzonderlijk bewerkbare standaardteksten erboven en eronder; oudere concepten krijgen de standaardteksten als terugvalwaarde. De aankondiging noemt geen specifiek evenement. Geen wijziging aan dataopslag of verzending.
- 2026-12-02 — Wrap-uptemplate sluit af met de aanpasbare slogan “Tot de volgende proost!”, de voornaam en merknaam, plus een transparante cocktailillustratie. De overige templatevelden en opslagstructuur blijven gelijk.
- 2026-12-02 — Wrap-upafsluiter kiest tussen twee transparante PNG-varianten via `MailContent.closingVariant`; cocktailillustratie is een aparte transparante PNG die vooraf 20° is gedraaid en iets groter wordt weergegeven (180 px breed). De lijndikte is subtiel versterkt met behoud van de oorspronkelijke illustratie; conceptvoorkeur blijft in het bestaande concept opgeslagen.

- 2026-12-02 — De weergegeven breedte van de cocktailillustratie is vergroot van 140 naar 180 px.


## Offertemailtemplate (2 december 2026)
- `src/mail/mailModel.ts` bevat `offerTemplate`, `renderOfferMail` en de offertevelden voor voorstel, prijsopbouw, geldigheid en PDF-link.
- `src/MailStudio.tsx` vult `event_guests` uit `EventData.guests` en beheert de offertevelden per concept.
- Offerteassets staan in `public/email-assets/offerte/`. Geen wijziging aan localStorage-keys of Firestore-contract.
- `npm run build` is geslaagd na het optioneel maken van alleen de offerte-afbeeldingsvelden; de bestaande Wrap up-assets blijven verplicht. E-mailclientweergave is nog niet nagekeken.


## Offerteblokken: subtiel vlak en korte scheidingslijn (2 december 2026)
- `renderOfferMail` geeft de informatiekaarten een zachte crèmevulling (`#fff6e8`) met een fijne goudbeige rand. De verticale scheidingslijn zit alleen in de iconencel met boven- en onderruimte, niet langs de volledige kaart.

## Mobiele offertemailkolommen (2 december 2026)
- In offertemailkaarten is de iconenkolom versmald tot 20%, zodat de tekst meer ruimte krijgt. Rijen verdelen de resterende ruimte in 40% label en 60% waarde; waarden met een euroteken blijven op één regel.


## Responsieve offertemailkaarten (2 december 2026)
- Op schermen tot 600 px stapelt de illustratie boven de sectietitel en inhoud. Op bredere schermen blijft de kaart naast elkaar staan met illustratie links en tekst rechts.


## Compacter voorstelkaart en wisselende illustratiepositie (2 december 2026)
- De regels in offertekaarten hebben minder verticale ruimte. Bij ‘Jullie voorstel’ staat de tekst links en de illustratie rechts op brede schermen; op mobiel blijft de illustratie bovenaan staan.


## Correctie volgorde voorstelkaart (2 december 2026)
- De rechts geplaatste illustratie van ‘Jullie voorstel’ wordt door de richting op de kaarttabel zelf weergegeven; de mobielweergave stapelt de illustratie bovenaan.

- De illustratiekolom neemt op desktop een derde van de kaartbreedte in; de tekstkolom neemt twee derde in.


## Voorstelkaart: illustratie links (2 december 2026)
- `renderOfferMail` rendert de illustratie van ‘Jullie voorstel’ links en de voorsteltekst rechts, in dezelfde volgorde als de andere brede offertekaarten. Op mobiel blijft de bestaande stapeling behouden. Alleen de mailpresentatie verandert; gegevens- en opslagcontracten blijven gelijk.


## Offertevoorstel zonder kader en grotere illustraties (2 december 2026)
- `renderOfferMail` rendert ‘Jullie voorstel’ zonder achtergrondvlak, rand of afgeronde container. De klinkende cocktailglazen zijn 136 px breed op brede schermen en 108 px op mobiel (voorheen respectievelijk 68 px en 54 px).
- De overige offerteblokillustraties zijn vergroot van 68/64 px naar 88 px op brede schermen; mobiele illustraties van deze blokken zijn 70 px.
- Alleen HTML-presentatie aangepast; voorstel-/prijsvelden, conceptopslag en EmailJS-verzending zijn ongewijzigd. E-mailclientweergave niet gecontroleerd.


## Correctie voorstelkaart: tekst links, grote illustratie rechts (2 december 2026)
- `renderOfferMail` zet de tekstkolom links en de illustratiekolom rechts voor ‘Jullie voorstel’. Dit blok heeft geen achtergrondvlak, rand of omlijsting.
- De afbeelding ‘klinkende cocktailglazen’ is 176 px breed in de HTML en krijgt op desktop 40% van de blokbreedte; daarmee is zij 2× de 88 px van de eerdere weergave. Op mobiel stapelt het blok volgens de bestaande layout, met de illustratie op 176 px waar de beschikbare breedte dit toelaat.
- Andere offerteblokillustraties zijn 88 px breed op desktop en 70 px op mobiel. Alleen HTML-presentatie aangepast; opslag- en verzendcontracten zijn ongewijzigd. Build en e-mailclientweergave zijn niet gecontroleerd.


## Offerteheader en afsluiter afgestemd op Wrap up (2 december 2026)
- `renderOfferMail` gebruikt voor de header dezelfde opbouw als `renderWrapUpMail`: embleem tussen lijnen, gecentreerde merknaam, titelafbeelding en omlijnde labelpil.
- De afsluiter volgt nu de Wrap up-presentatie met afsluitende groetafbeelding, voornaam en merknaam links, plus de cocktailillustratie rechts op 180 px. Offerte-inhoud, conceptgegevens en EmailJS-verzending zijn ongewijzigd.
- HTML-weergave in e-mailclients is niet gecontroleerd.


## Meer ruimte tussen prijspost en bedrag (2 december 2026)
- `renderOfferMail` ondersteunt een aparte labelkolombreedte in de offerteregels. Alleen `offerPriceRows` gebruikt nu 50/50 in plaats van 40/60, waardoor bedragen verder rechts beginnen; voorstelregels behouden 40/60.
- Alleen HTML-presentatie aangepast; opslag- en verzendcontracten zijn ongewijzigd. E-mailclientweergave niet gecontroleerd.


## Keuzelijst afsluitgroeten in mailtemplate (2 december 2026)
- `src/mail/mailModel.ts` exporteert `ClosingVariant`, `closingOptions` en `closingLabel`. Mail Studio biedt zeven afsluiters voor offerte en wrap-up: ‘Tot de volgende proost!’, ‘Tot de volgende hit!’, ‘Tot de volgende ronde!’, ‘Tot snel aan de bar!’, ‘Op naar het volgende feestje!’, ‘Op nog veel meer mooie herinneringen!’ en ‘Op nog veel meer gezelligheid!’.
- De bestaande proost- en hit-illustraties blijven behouden; de vijf nieuwe teksten worden als goudkleurige Georgia-afsluiter gerenderd. De keuze wordt op het bestaande `MailContent.closingVariant` in het concept opgeslagen. Geen nieuwe opslagkey of Firestore-veld.


## Twee geïllustreerde afsluitgroeten toegevoegd (3 december 2026)
- `public/email-assets/wrap-up/closing-contact.png` en `closing-next-time.png` zijn nieuwe transparante antiekgouden PNG-afsluiters. `MailImageAssets`, `wrapUpImages`, `ClosingVariant` en `closingOptions` bevatten de twee varianten ‘We houden contact!’ en ‘Graag tot de volgende keer!’.
- Wrap-up- en offerte-rendering tonen voor deze twee keuzes de PNG; de overige niet-geïllustreerde nieuwe afsluiters blijven als gestileerde tekst werken. Oude concepten kunnen de assets via de bestaande fallback gebruiken. Geen nieuwe opslagkey of Firestore-veld.


## Bestaande afsluitafbeeldingen gekoppeld (3 december 2026)
- De twee afsluitopties gebruiken nu de bestaande repo-assets `37A3F7F6-6129-4247-AC38-3ECB2678F60A.png` (‘We houden contact!’) en `D31F20C5-5075-4566-B64F-F69145FD24B3.png` (‘Graag tot de volgende keer!’).


## Offertevariabelen voor evenementmails (3 december 2026)
- `src/mail/mailModel.ts` is de bron voor `mailVariableDefinitions`, `buildMailVariables(event, content)`, `defaultOfferValidityDate`, `formatMailDate` en `findUnresolvedMailVariables`. De gekozen `EventData` levert `event_name`, `event_date`, `event_location`, `event_guests`, `contact_firstname` en `contact_name`; datums worden als Nederlandse leesbare datums weergegeven.
- Offertegeldigheid wordt bij het aanmaken van een nieuw offertemailconcept standaard op 14 dagen na de aanmaakdatum gezet en is bewerkbaar als datumveld. `offer_valid_until` is het zichtbare token; `valid_until` blijft als alias ondersteund voor bestaande mailinhoud.
- De tokenchips in `src/MailStudio.tsx` worden uit `mailVariableDefinitions` opgebouwd. Voor verzenden wordt de gekozen evenementkoppeling voor offertes vereist en worden resterende dubbele-accoladevelden geblokkeerd met een foutmelding.
- De opgeslagen catering-, workshop- en aangepaste offertes zijn direct te koppelen vanuit de offertepreview. `offer_number` en `offer_client` worden uit het gekozen offerteconcept opgebouwd; `offerRef` bewaart de referentie naar type en nummer. De optionele `EventData.contactEmail` vult het ontvangersveld vooraf in.


## Offertemail gekoppeld aan opgeslagen evenementofferte (3 december 2026)
- Vanuit de preview van een opgeslagen catering-, workshop- of maatwerkofferte kan de gebruiker een nieuw Mail Studio-concept openen. De voorstel- en prijsregels komen uit die bewaarde offerte; het concept bewaart ook het evenement-ID en soort/offertenummer via `offerRef`.
- Nieuwe variabelen: `offer_number` en `offer_client`; `offer_valid_until` blijft de bewerkbare geldigheidsdatum. Evenementen hebben optioneel `contactEmail`; het adres wordt in het concept ingevuld als het bekend is en blijft bewerkbaar.
- Een offerte-PDF wordt lokaal gedownload en er is geen gehoste offertelink of PDF-bijlage in EmailJS beschikbaar. Daarom verschijnt de knop ‘Bekijk jullie offerte’ alleen als er een geldige URL is; de mail bevat de overgenomen offertegegevens zelf.
- Bestaande evenementrecords blijven geldig doordat `contactEmail` optioneel is. Er wordt geen oud mailconcept of evenementdocument overschreven.

## Compacte mobiele planning (7 december 2026)
- `EventDetail.tsx`: `ed-planning-panel`, `ed-planning-fields` en `ed-staff-line` begrenzen de CSS in `EventDetail.css` tot Planning & logistiek en personeelsregels. Twee kolommen ook onder 520 px; opmerkingen over volle breedte. Personeelsnaam/rol en begin-/eindtijd staan op twee rijen op mobiel. Bestaande `field`, `patch`, `staff` en PDF-/draaiboeklogica zijn niet gewijzigd.

## Preplist (7 december 2026)
- `src/planning/preplist.ts` gebruikt `actualProductionSections.production` en `workshopPlan` uit EventDetail (volle flesjes tijdens workshops, onafhankelijk van gekozen inkoopweergave). `automaticPreplist` genereert productie, vullen per ingrediënt, labels, ijs volgens paklijst en controlemeldingen. `isPrepDone` valideert de inhoudssignatuur tegen `EventData.preplistChecks`. `src/Preplist.tsx` toont en bewerkt via bestaande `patch`; optioneel `EventData.preplist` bevat `PrepItem` met id, titel, beschrijving en done. Geen wijzigingen aan paklijst/draaiboek/PDF.

## Profielinstellingen (7 december 2026)
- `CloudGate.profileOpen` is tijdelijke UI-state; `App.openProfile` opent het instellingenscherm via de bestaande avatar. Account, `syncStatus`, `error`, `remoteChange` en Firebase-uitloggen worden daar weergegeven zonder nieuwe opslagvelden. Alleen uitzonderlijke synchronisatiemeldingen blijven buiten het scherm zichtbaar.

## Algemene to-do’s (14 december 2026)
- `src/main.tsx`: route `/meer/to-dos`, instellingensubpagina `todos`, kaart To-do’s in Meer. `src/Todos.tsx` toont openstaande en afgeronde taken, handmatig toevoegen, hernoemen, afvinken/heropenen en verwijderen met bevestiging; `Todos.css` gebruikt de huidige thema-variabelen.
- `src/repositories/todoRepository.ts`: `Todo` met Firestore-document-ID, `title`, `done`, `createdAt` (epoch ms). `subscribeTodos`, `addTodo`, `setTodoDone`, `renameTodo`, `removeTodo` lezen/schrijven rechtstreeks per document onder `WanderingBar/main/todos`. Snapshotmetadata toont lokale wachtende writes of cache; foutstatus is lokaal bij de to-do-pagina. De vier bestaande datasets en eventtaken zijn niet gewijzigd.

## Offerte selecteren in Mail Studio (14 december 2026)
- `src/mail/savedMailOffers.ts` centraliseert `cateringMailOffer`, `workshopMailOffer`, `customMailOffer`, `savedMailOffers`, `selectMailOffer` en `offerMailContent`. Zowel EventDetail als Mail Studio lezen de opgeslagen offertes uit de drie bestaande EventData-arrays. Selectie is uniek via soort + quote-ID; opgeslagen `MailDraft.offerRef` blijft het bestaande contract.
- In `MailStudio.tsx` kiest de gebruiker evenement en offerte (één beschikbare offerte wordt direct geselecteerd). Opdrachtgever, nummer, geldigheid, voorstel en prijzen worden rechtstreeks uit de gekozen opgeslagen offerte gehaald; eventnaam, datum, locatie en workshopgastenaantal komen uit het opgeslagen offertesnapshot. De ontvanger komt uit het evenement (bewerkbaar); bij wisselen van evenement worden oude ontvangers/CC/BCC niet hergebruikt. Een niet-beschikbare koppeling blokkeert preview, HTML-export en verzending.
- Offerte-URL, CTA-tekst en bewerkbare prijs/voorstelvelden verdwijnen uit deze editor; de leesbare samenvatting is uitklapbaar. Gekozen offerte-PDF kan lokaal worden gedownload via `downloadQuotePdf`. `renderMail` toont de offertegegevens in de HTML; geen publieke URL of PDF-bijlage. Andere templates en opslagkeys ongewijzigd.
