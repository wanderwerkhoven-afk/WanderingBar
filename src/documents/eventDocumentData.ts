import type {EventData} from '../types/event.ts';
import type {Item} from '../types/inventory.ts';
import {serviceMenuKinds,type MenuEntry} from '../data/menuCatalog.ts';
import {normalizeBeerBarPlan,beerBarRequirements} from '../planning/beerBar.ts';
import {isCocktailWorkshop} from '../planning/workshopPricing.ts';
import {workshopPreparation,workshopPacking,WORKSHOP_BOTTLES} from '../planning/workshopPreparation.ts';
import {generatedPacking} from '../planning/preparationPresets.ts';
import {purchaseLines} from '../planning/purchaseLines.ts';
import {packingListRows} from './packingListPdf.ts';
import {selectRecipeEntries} from './recipePdf.ts';
import type {PurchaseListPdfOptions} from './purchaseListPdf.ts';

export function eventDocumentData(event:EventData,catalog:MenuEntry[],stockItems:Item[],workshopPurchaseMode:'exact'|'filled'='filled'){
 const catalogEntries=catalog;
 const allowedKinds=serviceMenuKinds(event.service);
 const isBeerBar=allowedKinds.length===1&&allowedKinds[0]==='Speciaalbier';
 const isWineBar=(event.service||'').toLocaleLowerCase('nl').includes('wijn');
 const isWorkshop=isCocktailWorkshop(event.service);
 const beerPlan=normalizeBeerBarPlan(event.beerBarPlan);
 const beerNeeds=beerBarRequirements(beerPlan);
 const activeMenu=(event.menu||[]).filter(name=>!isBeerBar&&catalog.some(entry=>entry.name===name&&allowedKinds.includes(entry.type)));
 const quantities=event.quantities||{};
 const margin=event.purchaseMargin??0;
 const packing=event.packing||[];
 const selected=isBeerBar?[...beerPlan.taps.filter(t=>t.glasses>0).map(t=>({name:t.beer.replace(/ BLADE 8 L$/,''),source:t.beer,tap:true})),...Object.entries(beerPlan.bottles).filter(([,n])=>n>0).map(([name])=>({name,source:name,tap:false}))]:activeMenu.map(name=>({name,source:name,tap:false}));
 const order=(isWineBar?event.wineMenuOrder:isBeerBar?event.beerMenuOrder:event.menuOrder)||[];
 const names=selected.map(item=>item.name);
 const orderedNames=[...order.filter(name=>names.includes(name)),...names.filter(name=>!order.includes(name))];
 const arranged=[...selected].sort((a,b)=>orderedNames.indexOf(a.name)-orderedNames.indexOf(b.name));
 const recipeEntries=selectRecipeEntries(arranged.flatMap(item=>item.tap?beerPlan.taps.filter(t=>t.glasses>0&&t.beer.replace(/ BLADE 8 L$/,'')===item.name).map(t=>t.beer):[item.source]),catalog);
const ingredients=(()=>{const needs:{name:string;unit:string;amount:number;inventoryItemId?:string}[]=[];for(const name of activeMenu){const recipe=catalogEntries.find(entry=>entry.name===name);if(!recipe)continue;const count=Math.max(0,quantities[name]??event.guests);for(const [ingredient,amount,unit] of recipe.ingredients)needs.push({name:ingredient,unit,amount:amount*count,inventoryItemId:recipe.ingredientInventoryIds?.[ingredient]})}return needs})();
const beerIngredients=isBeerBar?[...beerNeeds.tapped.filter(t=>t.kegs>0).map(t=>({name:t.beer,unit:'fusten',amount:t.kegs,inventoryItemId:catalogEntries.find(entry=>entry.name===t.beer)?.inventoryItemId})),...beerNeeds.bottles.map(b=>({name:b.name,unit:'flessen',amount:b.amount,inventoryItemId:catalogEntries.find(entry=>entry.name===b.name)?.inventoryItemId})),...(beerNeeds.iceKg>0?[{name:'IJsblokjes voor flesbier',unit:'kg',amount:beerNeeds.iceKg}]:[])]:[];
const workshopPlan=workshopPreparation(event,catalog,stockItems);
const workshopExactLines=isWorkshop?purchaseLines(workshopPlan.exactNeeds,stockItems,0):[];
const workshopFilledLines=isWorkshop?purchaseLines(workshopPlan.filledNeeds,stockItems,0):[];
const lines=isWorkshop?(workshopPurchaseMode==='exact'?workshopExactLines:workshopFilledLines):purchaseLines([...ingredients,...beerIngredients],stockItems,margin);
const workshopPdfOptions:PurchaseListPdfOptions=workshopPurchaseMode==='exact'?{title:'Exacte hoeveelheden',subtitle:'Receptbehoefte zonder flesjesafronding of marge',fileLabel:'Exacte-hoeveelheden'}:{title:'Inkooplijst - volle flesjes',subtitle:workshopPlan.issues.length?'Volle flesjes; controleer meldingen in de app':'Volle workshopflesjes, zonder extra inkoopmarge',fileLabel:'Inkooplijst-Volle-flesjes',noteForLine:line=>{
 const bottle=workshopPlan.bottles.find(row=>row.inventoryItemId===line.inventoryItemId);
 return [bottle&&line.unit==='ml'?bottle.bottles+' × '+bottle.capacity+' ml ('+WORKSHOP_BOTTLES[bottle.kind].name+'); receptbehoefte '+bottle.exactMl.toLocaleString('nl-NL')+' ml':'',...workshopPlan.issues.filter(issue=>issue.startsWith(line.name+':'))].filter(Boolean).join('\n');
}};
const packingAuto=isWorkshop?workshopPacking(event,workshopPlan,stockItems):generatedPacking(event);
const packingPdfRows=packingListRows(packing,packingAuto,stockItems,isWorkshop?'Uit de workshopplanning':'Uit de bierplanning');
 return {recipeEntries,lines,workshopFilledLines,workshopPlan,workshopPdfOptions,packingAuto,packingPdfRows};
}
