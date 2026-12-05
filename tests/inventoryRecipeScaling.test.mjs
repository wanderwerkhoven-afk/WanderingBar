import {test} from 'node:test';
import {equal,deepEqual,match,ok} from 'node:assert/strict';
import {purchaseLines} from '../src/planning/purchaseLines.ts';
import {buildPurchaseListPdf,purchaseListRows} from '../src/documents/purchaseListPdf.ts';
const item=(id,name,quantity=0,unit='ml',extra={})=>({id,name,quantity,unit,category:'Dranken',...extra});
const row=(id,name,amount,unit='ml')=>({inventoryItemId:id,name,amount,unit});
const need=(id,name,amount,unit='ml')=>({inventoryItemId:id,name,amount,unit});
const make=(id,name,quantity,ingredients,yieldAmount=1000,yieldUnit='ml',unit='ml')=>item(id,name,quantity,unit,{recipeIngredients:ingredients,recipeYield:{amount:yieldAmount,unit:yieldUnit}});
const get=(lines,id)=>lines.find(x=>x.inventoryItemId===id);
test('event shortage is scaled using recipe yield, direct ingredients consolidate and margin is applied once',()=>{
 const syrup=make('s','Siroop',100,[row('h','Honing',600),row('w','Water',400)]);
 const items=[syrup,item('h','Honing',10),item('w','Water',0)];
 const lines=purchaseLines([need('s','Siroop',200),need('h','Honing',40)],items,10);
 const parent=get(lines,'s'),honey=get(lines,'h'),water=get(lines,'w');
 ok(Math.abs(parent.amount-220)<1e-9);ok(Math.abs(parent.shortage-120)<1e-9);
 equal(parent.purchaseQuantity,null);equal(parent.cost,null);
 ok(Math.abs(parent.recipeProduction.ingredients[0].amount-72)<1e-9);
 ok(Math.abs(honey.amount-116)<1e-9);ok(Math.abs(honey.shortage-106)<1e-9);
 ok(Math.abs(water.amount-48)<1e-9);
 equal(items[0].quantity,100);
 const pdf=Buffer.from(buildPurchaseListPdf({title:'Event',date:'2026-12-05'},lines,items)).toString('latin1');
 match(pdf,/Zelf maken: 120 ml/);match(pdf,/72 ml/);match(pdf,/48 ml/);
});
test('yield in liters, event quantity in ml and known finished-product stock',()=>{
 const syrup=make('s','Siroop',0,[row('h','Honing',600,'gram'),row('w','Water',400)],1,'liter');
 const items=[syrup,item('h','Honing',0,'gram'),item('w','Water')];
 const lines=purchaseLines([need('s','Siroop',200)],items,0);
 deepEqual(get(lines,'s').recipeProduction.ingredients.map(x=>x.amount),[120,80]);
 equal(get(lines,'h').amount,120);
 const enough=purchaseLines([need('s','Siroop',200)],[{...syrup,quantity:250},...items.slice(1)],0);
 equal(enough.length,1);equal(enough[0].shortage,0);
 match(purchaseListRows(enough,items)[0].recipe,/geen productie nodig/);
});
test('nested recipes and raw needs aggregate before deducting shared stock',()=>{
 const base=make('b','Basis',20,[row('w','Water',1000)]);
 const a=make('a','Siroop A',0,[row('b','Basis',500)]);
 const c=make('c','Siroop C',0,[row('b','Basis',500)]);
 const lines=purchaseLines([need('a','Siroop A',200),need('c','Siroop C',200),need('b','Basis',30),need('w','Water',10)],[a,c,base,item('w','Water',50)],0);
 equal(get(lines,'b').amount,230);
 equal(get(lines,'b').shortage,210);
 equal(get(lines,'w').amount,220);
 equal(get(lines,'w').shortage,170);
});
test('missing yield, incompatible output unit, unknown stock and cycles are not guessed',()=>{
 const a=make('a','A',0,[row('b','B',400)]);
 const b=make('b','B',0,[row('a','A',500)]);
 const cases=[
  [{...a,recipeYield:undefined},item('b','B'),/opbrengst/],
  [{...a,recipeYield:{amount:1000,unit:'gram'}},item('b','B'),/eenheid/],
  [{...a,quantity:null},item('b','B'),/voorraad/],
  [a,b,/kringverwijzing/],
 ];
 for(const [parent,ingredient,pattern] of cases){
  const lines=purchaseLines([need('a','A',200)],[parent,ingredient],0);
  equal(lines.length,1);match(lines[0].recipeIssue,pattern);equal(lines[0].purchaseQuantity,null);equal(lines[0].recipeProduction,undefined);
 }
});
test('integer package volume converts recipe yield to demanded volume without multiplying margin again',()=>{
 const a=make('s','Siroop',0,[row('w','Water',1000)],1000,'ml','flessen');
 const lines=purchaseLines([need('s','Siroop',1,'flessen')],[{...a,packageVolumeMl:500},item('w','Water')],0);
 equal(get(lines,'w').amount,500);
 equal(get(lines,'s').purchaseQuantity,null);
});

test('missing or ambiguous ingredient identities do not silently allocate another product',()=>{
 const syrup=make('s','Siroop',0,[row('water','Water',1000)]);
 for(const inventory of [[syrup,item('other','Water')],[syrup,item('water','Water'),item('water','Andere water')]]){
  const lines=purchaseLines([need('s','Siroop',200)],inventory,0);
  equal(lines.length,1);
  match(lines[0].recipeIssue,/receptkoppelingen/);
 }
});
