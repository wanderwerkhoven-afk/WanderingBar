import {test} from 'node:test';
import {equal,deepEqual,match,doesNotMatch} from 'node:assert/strict';
import {inventoryRecipeOptions,inventoryRecipeIngredient,validInventoryRecipeIngredients,inventoryRecipeText} from '../src/data/inventoryRecipes.ts';
import {rowsFromLocal} from '../src/cloud/localRows.ts';
import {firestoreSafeData} from '../src/cloud/firestoreSafeData.ts';
import {buildPurchaseListPdf,purchaseListRows} from '../src/documents/purchaseListPdf.ts';
import {purchaseLines} from '../src/planning/purchaseLines.ts';

const item=(id,name,category='Dranken',unit='ml')=>({id,name,category,unit,quantity:0});
const honey=item('honey','Honing','Garneringen','g'),water=item('water','Water'),syrup=item('syrup','Honingsiroop');
test('recipe ingredient search only includes unique eligible inventory products, never itself',()=>{
 const duplicate=item('dup','Dubbel');
 deepEqual(inventoryRecipeOptions([honey,water,syrup,item('tools','Shaker','Bar & materialen'),item('paper','Servet','Verbruiksartikelen'),duplicate,{...duplicate,name:'Dubbel 2'},{...item('no-unit','Onbekend'),unit:''}],syrup.id).map(x=>x.id),['honey','water']);
 deepEqual(inventoryRecipeIngredient(honey),{inventoryItemId:'honey',name:'Honing',amount:1,unit:'g'});
});
test('recorded amounts, units, legacy text and inventory IDs survive storage; invalid amounts are rejected',()=>{
 const ingredients=[{...inventoryRecipeIngredient(honey),amount:600},{...inventoryRecipeIngredient(water),amount:400}];
 const product={...syrup,recipeIngredients:ingredients,recipe:'Verwarm licht.\nRoer tot opgelost.'};
 equal(validInventoryRecipeIngredients(ingredients),true);
 equal(validInventoryRecipeIngredients([{...ingredients[0],amount:0}]),false);
 equal(validInventoryRecipeIngredients([{...ingredients[0],unit:''}]),false);
 equal(validInventoryRecipeIngredients([{...ingredients[0],amount:Infinity}]),false);
 deepEqual(JSON.parse(rowsFromLocal('inventory',JSON.stringify([product]))[0].value),product);
 deepEqual(firestoreSafeData(product),product);
 equal(inventoryRecipeText(product,[{...honey,name:'Bloemenhoning',unit:'kg'},water]),'Ingrediënten (per recept):\nBloemenhoning – 600 g\nWater – 400 ml\n\nVerwarm licht.\nRoer tot opgelost.');
 equal(inventoryRecipeText({...syrup,recipe:'Oude tekst\n60% honing'}),'Oude tekst\n60% honing');
 match(inventoryRecipeText(product,[]),/Honing – 600 g/);
 match(inventoryRecipeText(product,[honey,{...honey,name:'Dubbel'}]),/Honing – 600 g/);
});
test('structured recipe is exported under product without changing event quantities or inventing yield',()=>{
 const product={...syrup,recipeIngredients:[{...inventoryRecipeIngredient(honey),amount:600},{...inventoryRecipeIngredient(water),amount:400}]};
 const items=[product,honey,water];
 const lines=purchaseLines([{name:product.name,amount:200,unit:'ml',inventoryItemId:product.id}],items,0);
 equal(lines.length,1);
 const rows=purchaseListRows(lines,items);
 equal(rows[0].amount,'200 ml');match(rows[0].recipe,/Honing – 600 g/);match(rows[0].recipe,/Water – 400 ml/);
 const pdf=Buffer.from(buildPurchaseListPdf({title:'Event',date:'2026-12-05'},lines,items)).toString('latin1');
 match(pdf,/200 ml/);match(pdf,/600 g/);match(pdf,/400 ml/);doesNotMatch(pdf,/120 g/);
});
