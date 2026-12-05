import {test} from 'node:test';
import {deepEqual,equal,ok,match} from 'node:assert/strict';
import {workshopPreparation,workshopPacking,countWorkshopBottles,WORKSHOP_TOOLS} from '../src/planning/workshopPreparation.ts';
import {purchaseLines} from '../src/planning/purchaseLines.ts';
import {buildPurchaseListPdf} from '../src/documents/purchaseListPdf.ts';
import {buildPackingListPdf,packingListRows} from '../src/documents/packingListPdf.ts';
const drink=(id,name,subcategory,extra={})=>({id,name,category:'Dranken',subcategory,quantity:0,unit:'ml',...extra});
const material=(id,name)=>({id,name,category:'Bar & materialen',subcategory:'Tools',quantity:0,unit:'stuks'});
const cocktail=(name,ingredients,ingredientInventoryIds={})=>({name,type:'Cocktail',ingredients,ingredientInventoryIds});
const event={service:'Cocktail workshop',guests:25,menu:['Gin cocktail'],purchaseMargin:15,title:'Workshop',date:'2026-12-05'};
const items=[drink('gin','Gin','Spirits'),drink('juice','Appelsap','Sappen'),drink('syrup','Honingstroop','Siropen',{recipeYield:{amount:1000,unit:'ml'},recipeIngredients:[{name:'Honing',inventoryItemId:'honey',amount:600,unit:'gram'},{name:'Water',inventoryItemId:'water',amount:400,unit:'ml'}]}),drink('honey','Honing','Overig',{unit:'gram'}),drink('water','Water','Overig'),material('shaker','Boston shaker'),material('thin','Workshopflesje dun'),material('thick','Workshopflesje dik')];
const catalog=[cocktail('Gin cocktail',[['Gin',60,'ml'],['Appelsap',60,'ml'],['Honingsiroop',20,'ml'],['Munt',2,'stuks']])];
const plan=workshopPreparation(event,catalog,items);
const need=(list,name)=>list.find(row=>row.name===name)?.amount;

test('whole portions not total volume: 25 × 60 ml means 13 thin bottles and 25 thick bottles',()=>{
 equal(countWorkshopBottles([{ml:60,count:25}],140),13);
 equal(countWorkshopBottles([{ml:60,count:25}],100),25);
 equal(countWorkshopBottles([{ml:60,count:3}],140),2);
 equal(countWorkshopBottles([{ml:70,count:2}],140),1);
 equal(countWorkshopBottles([{ml:20,count:25}],140),4);
 equal(need(plan.exactNeeds,'Gin'),1500);equal(need(plan.filledNeeds,'Gin'),1820);
 equal(need(plan.exactNeeds,'Appelsap'),1500);equal(need(plan.filledNeeds,'Appelsap'),2500);
 equal(need(plan.filledNeeds,'Honingstroop'),560);
 equal(need(plan.filledNeeds,'Verse munt'),50);
});

test('same ingredient per recipe combines units, mixed portions only use complete doses',()=>{
 const catalog=[cocktail('A',[['Gin',3,'cl'],['Gin',30,'ml']]),cocktail('B',[['Gin',20,'ml']])];
 const p=workshopPreparation({...event,guests:3,menu:['A','B']},catalog,items);
 equal(p.bottles.length,1);
 deepEqual(p.bottles[0].doses,[{ml:60,count:3},{ml:20,count:3}]);
 equal(p.bottles[0].bottles,2);equal(p.bottles[0].exactMl,240);
 equal(p.bottles[0].filledMl,280);
 equal(countWorkshopBottles([{ml:80,count:2},{ml:70,count:2}],140),3);
 equal(countWorkshopBottles([{ml:160,count:2}],140),4);
});

test('full volume is the basis for actual stock deductions and homemade recipe scaling without repeated margin',()=>{
 const filled=purchaseLines(plan.filledNeeds,items,0),exact=purchaseLines(plan.exactNeeds,items,0);
 equal(Math.round(need(filled,'Honing')),336);equal(need(exact,'Honing'),300);
 equal(Math.round(need(filled,'Water')),224);
 const withStock=items.map(row=>row.id==='gin'?{...row,quantity:700}:row);
 equal(purchaseLines(plan.filledNeeds,withStock,0).find(row=>row.name==='Gin').shortage,1120);
});

test('preset links to actual inventory without altering existing event; bottles update with guest/recipe changes',()=>{
 const before=structuredClone(event),rows=workshopPacking(event,plan,items);
 equal(rows.length,7);
 const tools=rows.slice(0,5);
 equal(tools.length,WORKSHOP_TOOLS.length);
 ok(tools.every(row=>row.quantity===25));
 equal(tools[0].inventoryItemId,'shaker');
 equal(rows.find(row=>row.inventoryItemId==='thin').quantity,17);
 equal(rows.find(row=>row.inventoryItemId==='thick').quantity,25);
 const thin=rows.find(row=>row.inventoryItemId==='thin');
 const checked={...event,generatedPackingChecks:{[thin.key]:thin.quantity}};
 equal(workshopPacking(checked,plan,items).find(row=>row.inventoryItemId==='thin').done,true);
 const changed=workshopPreparation({...event,guests:26},catalog,items);
 equal(workshopPacking({...checked,guests:26},changed,items).find(row=>row.inventoryItemId==='thin').done,false);
 deepEqual(event,before);
});

test('unknown category is not guessed, non-bottled ingredients stay exact, other events stay untouched',()=>{
 const c=[cocktail('A',[['Ongekoppeld',20,'ml'],['Gin',60,'ml'],['Appelsap',2,'gram']])];
 const p=workshopPreparation({...event,guests:2,menu:['A'],quantities:{A:3}},c,items);
 equal(need(p.filledNeeds,'Ongekoppeld'),60);equal(need(p.filledNeeds,'Appelsap'),6);
 equal(p.issues.length,2);equal(p.bottles.length,1);
 deepEqual(workshopPreparation({...event,service:'Cocktail catering'},catalog,items),{exactNeeds:[],filledNeeds:[],bottles:[],issues:[]});
 deepEqual(workshopPacking({...event,service:'Cocktail catering'},plan,items),[]);
});

test('both PDF modes and workshop packing can be exported with distinct headings',()=>{
 const exact=Buffer.from(buildPurchaseListPdf(event,purchaseLines(plan.exactNeeds,items,0),items,{title:'Exacte hoeveelheden',subtitle:'Zonder marge'})).toString('latin1');
 const filled=Buffer.from(buildPurchaseListPdf(event,purchaseLines(plan.filledNeeds,items,0),items,{title:'Inkooplijst - volle flesjes',subtitle:'Volle flesjes',noteForLine:row=>row.name==='Gin'?'13 x 140 ml':''})).toString('latin1');
 match(exact,/Exacte hoeveelheden/);match(exact,/1\.500 ml/);
 match(filled,/Inkooplijst - volle flesjes/);match(filled,/1\.820 ml/);match(filled,/13 x 140 ml/);
 const packing=Buffer.from(buildPackingListPdf(event,packingListRows([],workshopPacking(event,plan,items),items,'Uit de workshopplanning'))).toString('latin1');
 match(packing,/Uit de workshopplanning/);match(packing,/Workshopflesje dun/);match(packing,/17 stuks/);
});
