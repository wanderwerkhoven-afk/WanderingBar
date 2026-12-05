import {test} from 'node:test';
import {deepEqual,equal,match,doesNotMatch,throws} from 'node:assert/strict';
import {buildRecipePdf,recipeRows,selectRecipeEntries} from '../src/documents/recipePdf.ts';

const event={title:'High Christmas’s cocktail',date:'2026-12-05'};
const entry=(name,ingredients,type='Cocktail')=>({name,type,ingredients});
test('event menu order wins, only selected products are included, and duplicates are removed',()=>{
 const catalog=[entry('Classic',[['Gin',30,'ml']]),entry('Mocktail',[['Appelsap',20,'ml']],'Mocktail'),entry('Other',[['Rum',10,'ml']])];
 const selected=selectRecipeEntries(['Mocktail','Classic','Mocktail','missing'],catalog);
 deepEqual(selected.map(x=>x.name),['Mocktail','Classic']);
 const rows=recipeRows(selected);
 deepEqual(rows[0].ingredients,[{name:'Appelsap',amount:'20 ml'}]);
});
test('per-glass quantities preserve recipe order and fractional/different units',()=>{
 const selected=[entry('Show',[['Dry-ice',2,'pellets'],['Citroensap',12.5,'ml'],['Soya licithine',0.25,'thee lepel']])];
 deepEqual(recipeRows(selected)[0].ingredients.map(x=>x.amount),['2 pellets','12,5 ml','0,25 thee lepel']);
});
test('compact six recipes, missing recipe notice, and no unselected product in PDF',()=>{
 const selected=Array.from({length:6},(_,i)=>entry('Cocktail '+(i+1),Array.from({length:6},(_,j)=>['Ingrediënt '+(j+1),20+j,'ml'])));
 const pdf=Buffer.from(buildRecipePdf(event,selected)).toString('latin1');
 match(pdf,/^%PDF-1\.4/);match(pdf,/\/Count 1 /);match(pdf,/Hoeveelheden per glas/);
 match(pdf,/Cocktail 6/);match(pdf,/25 ml/);
 doesNotMatch(pdf,/Cocktail 7/);
 const mixed=Buffer.from(buildRecipePdf(event,[selected[0],entry('Wijn zonder recept',[],'Wijn')])).toString('latin1');
 match(mixed,/Geen ingrediënten vastgelegd/);
});
test('long recipes continue on next pages and nothing is silently dropped',()=>{
 const selected=[entry('Lang recept',Array.from({length:100},(_,i)=>['Ingredient '+(i+1),i+1,'ml']))];
 const pdf=Buffer.from(buildRecipePdf(event,selected)).toString('latin1');
 equal(Number(pdf.match(/\/Count (\d+)/)[1])>1,true);
 match(pdf,/Ingredient 100/);match(pdf,/100 ml/);match(pdf,/vervolg/);
 throws(()=>buildRecipePdf(event,[entry('Geen recept',[])]),/geen recepten/);
});
