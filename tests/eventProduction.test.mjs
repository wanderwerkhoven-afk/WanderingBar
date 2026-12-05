import {test} from 'node:test';
import {equal,deepEqual} from 'node:assert/strict';
import {purchaseLines} from '../src/planning/purchaseLines.ts';
import {eventProductionSections} from '../src/planning/eventProduction.ts';
const item=(id,name,quantity=0,extra={})=>({id,name,category:'Dranken',unit:'ml',quantity,...extra});
const ingredient=(id,name,amount)=>({inventoryItemId:id,name,amount,unit:'ml'});
const recipe=(id,name,ingredientRow)=>item(id,name,0,{recipeYield:{amount:1000,unit:'ml'},recipeIngredients:[ingredientRow],recipe:'Roer goed.'});
const need=(id,name,amount=200)=>({inventoryItemId:id,name,amount,unit:'ml'});
test('production cards are separated, subrecipes first, every computed line retained exactly once',()=>{
 const items=[recipe('a','Eindproduct',ingredient('z','Subrecept',500)),recipe('z','Subrecept',ingredient('w','Water',1000)),item('w','Water'),item('gin','Gin')];
 const lines=purchaseLines([need('a','Eindproduct'),need('gin','Gin')],items,0);
 const {production,purchase}=eventProductionSections(lines,items);
 deepEqual(production.map(r=>r.line.inventoryItemId),['z','a']);
 deepEqual(production.map(r=>r.kind),['automatic','automatic']);
 deepEqual(purchase.map(r=>r.inventoryItemId),['gin','w']);
 equal(production[0].instructions,'Roer goed.');
 equal(production[0].line.shortage,100);
 equal(production.length+purchase.length,lines.length);
});
test('legacy recipes distinguish manual and check; sufficient stock and ordinary unknown remain ordinary rows',()=>{
 const items=[item('legacy','Oud recept',0,{recipe:'Oude instructie'}),item('unknown','Onbekend recept',null,{recipe:'Oude tekst'}),item('ready','Gereed',500,{recipe:'Klaar'}),item('raw','Onbekende grondstof',null)];
 const lines=purchaseLines(items.map(i=>need(i.id,i.name)),items,0);
 const {production,purchase}=eventProductionSections(lines,items);
 deepEqual(production.map(r=>[r.line.inventoryItemId,r.kind]),[['unknown','check'],['legacy','manual']]);
 deepEqual(purchase.map(r=>r.inventoryItemId),['ready','raw']);
 equal(production.find(r=>r.kind==='manual').instructions,'Oude instructie');
});
test('invalid structured recipe stays in production as a control, not an order',()=>{
 const broken=item('b','Siroop',0,{recipeIngredients:[ingredient('w','Water',1000)]});
 const lines=purchaseLines([need('b','Siroop')],[broken,item('w','Water')],0);
 const {production,purchase}=eventProductionSections(lines,[broken,item('w','Water')]);
 equal(purchase.length,0);equal(production[0].kind,'check');equal(production[0].line.purchaseQuantity,null);
});
