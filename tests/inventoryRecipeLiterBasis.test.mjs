import {test} from 'node:test';
import {deepEqual,equal,match} from 'node:assert/strict';
import {usesLiterRecipeBasis,isLiterRecipeBasis,normalizeRecipeToLiter,LITER_RECIPE_YIELD,inventoryRecipeText} from '../src/data/inventoryRecipes.ts';
import {purchaseLines} from '../src/planning/purchaseLines.ts';
const product={id:'s',name:'Siroop',category:'Dranken',unit:'ml',quantity:0,recipe:'Roer goed.',recipeIngredients:[
 {inventoryItemId:'h',name:'Honing',amount:300,unit:'gram'},
 {inventoryItemId:'w',name:'Water',amount:200,unit:'ml'}
]};
test('liquid recipe uses one liter, but solid garnishes retain their own unit',()=>{
 equal(usesLiterRecipeBasis(product),true);
 equal(usesLiterRecipeBasis({...product,unit:'flessen'}),true);
 equal(usesLiterRecipeBasis({...product,category:'Garneringen',unit:'cl'}),true);
 equal(usesLiterRecipeBasis({...product,category:'Garneringen',unit:'gram'}),false);
 equal(usesLiterRecipeBasis({...product,category:'Garneringen',unit:'stuks'}),false);
});
test('known old yield converts to standard quantity without altering source or free text',()=>{
 const old={...product,recipeYield:{amount:0.5,unit:'liter'}};
 const normalized=normalizeRecipeToLiter(old);
 deepEqual(normalized.recipeYield,LITER_RECIPE_YIELD);
 equal(isLiterRecipeBasis(normalized),true);
 deepEqual(normalized.recipeIngredients.map(x=>[x.amount,x.unit]),[[600,'gram'],[400,'ml']]);
 equal(old.recipeIngredients[0].amount,300);equal(normalized.recipe,old.recipe);
 match(inventoryRecipeText(normalized),/Ingrediënten \(voor 1.000 ml\)/);
 equal(normalizeRecipeToLiter(product),undefined);
 equal(normalizeRecipeToLiter({...product,recipeYield:{amount:500,unit:'gram'}}),undefined);
});
test('normalized and original explicit yields generate exactly the same event ingredient needs',()=>{
 const old={...product,recipeYield:{amount:500,unit:'ml'}};
 const stock=[{id:'h',name:'Honing',category:'Garneringen',unit:'gram',quantity:0},{id:'w',name:'Water',category:'Dranken',unit:'ml',quantity:0}];
 const need=[{name:'Siroop',amount:200,unit:'ml',inventoryItemId:'s'}];
 const before=purchaseLines(need,[old,...stock],0);
 const after=purchaseLines(need,[normalizeRecipeToLiter(old),...stock],0);
 deepEqual(after,before);
 equal(after.find(x=>x.inventoryItemId==='h').amount,120);
 equal(after.find(x=>x.inventoryItemId==='w').amount,80);
});
