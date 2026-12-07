import {test} from 'node:test';
import {equal,deepEqual,ok} from 'node:assert/strict';
import {automaticPreplist,isPrepDone} from '../src/planning/preplist.ts';
const workshop={bottles:[{name:'Gin',inventoryItemId:'g',kind:'thin',capacity:140,filledMl:420,bottles:3,exactMl:360,doses:[]}],issues:[],exactNeeds:[],filledNeeds:[]};
const event={service:'Cocktail workshop',packing:[{id:1,name:'IJsklonten',quantity:5,unit:'kg',done:false}]};
test('workshop fill, labels and ice derive from current quantities',()=>{
 const rows=automaticPreplist(event,[],workshop);
 deepEqual(rows.map(r=>r.key),['fill:g','workshop:labels','workshop:ice']);
 ok(rows[0].description.includes('420 ml'));ok(rows[1].description.includes('3 labels'));ok(rows[2].description.includes('5 kg'));
 const stored={'fill:g':rows[0].signature};
 equal(isPrepDone(rows[0],stored),true);
 const changed=automaticPreplist(event,[],{...workshop,bottles:[{...workshop.bottles[0],bottles:4,filledMl:560}]});
 equal(isPrepDone(changed[0],stored),false);
});
test('production preserves scaled recipe and instructions, other services have no workshop defaults',()=>{
 const production=[{line:{name:'Siroop',inventoryItemId:'s',unit:'ml',shortage:250,recipeProduction:{ingredients:[{name:'Suiker',amount:125,unit:'gram'}]}},kind:'automatic',instructions:'Roer goed.'}];
 const rows=automaticPreplist({service:'Cocktail catering'},production,workshop);
 equal(rows.length,1);equal(rows[0].title,'Maken: Siroop');equal(rows[0].ingredients[0].amount,125);equal(rows[0].instructions,'Roer goed.');
});
