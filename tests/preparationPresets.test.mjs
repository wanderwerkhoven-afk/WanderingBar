import {test} from 'node:test';
import {deepEqual,equal,ok} from 'node:assert/strict';
import {generatedPacking,pruneGeneratedPackingChecks,suggestedPacking,suggestedSchedule} from '../src/planning/preparationPresets.ts';
import {SERVICE_OPTIONS} from '../src/data/menuCatalog.ts';

test('each configured service has its own editable kit, with no guessed equipment counts',()=>{
 const lists=SERVICE_OPTIONS.map(service=>suggestedPacking({service}));
 equal(new Set(lists.map(list=>list.map(row=>row.name).join('|'))).size,SERVICE_OPTIONS.length);
 for(const rows of lists){
  ok(rows.length>=3);
  ok(rows.every((row,index)=>row.id===index+1&&row.quantity===1&&row.unit==='set'&&!row.done));
 }
 ok(!lists[4].some(row=>/biertap|ijsbak/i.test(row.name)));
 deepEqual(suggestedPacking({service:'Maatwerk'}),[]);
});

test('schedule uses existing logistics in order, preserves overnight times and leaves unknown times blank',()=>{
 const event={service:'Mobiele cocktailbar',arrival:'21:30',start:'22:00',end:'00:30',departure:'onbekend'};
 const rows=suggestedSchedule(event);
 deepEqual(rows.map(row=>row.time),['21:30','22:00','00:30','']);
 equal(rows[1].title,'Mobiele cocktailbar openen');
 equal(rows[3].title,'Opruimen en vertrek');
 ok(rows.every(row=>!row.done));
 deepEqual(suggestedSchedule({service:'Anders',start:'19:00'}),[]);
 equal(suggestedSchedule({service:'Wijnbar',start:'28:61'})[1].time,'');
});

test('generated rows merge duplicate product/unit pairs without changing plan or manual packing',()=>{
 const event={service:'Speciaalbierbar',beerBarPlan:{taps:[{beer:'Tripel',glasses:32},{beer:'Tripel',glasses:4}],bottles:{Tripel:12},bottlesPerTub:24,iceKgPerTub:8},packing:[{id:1,name:'Eigen item',quantity:1,unit:'stuks',done:true}]};
 const before=JSON.stringify(event);
 const rows=generatedPacking(event);
 equal(rows.filter(row=>row.name==='Tripel').length,2);
 equal(rows.find(row=>row.name==='Tripel'&&row.unit==='fusten').quantity,2);
 equal(rows.find(row=>row.name==='Tripel'&&row.unit==='flessen').quantity,12);
 equal(JSON.stringify(event),before);
 deepEqual(generatedPacking({...event,service:'Wijnbar'}),[]);
});

test('generated checklist state survives reorder but reopens quantity changes and forgets removed rows',()=>{
 const event={service:'Speciaalbierbar',beerBarPlan:{taps:[],bottles:{Lager:12,Tripel:10},bottlesPerTub:24,iceKgPerTub:8}};
 const lager=generatedPacking(event).find(row=>row.name==='Lager');
 const checked={...event,generatedPackingChecks:{[lager.key]:lager.quantity}};
 const reordered={...checked,beerBarPlan:{...event.beerBarPlan,bottles:{Tripel:10,Lager:12}}};
 equal(generatedPacking(reordered).find(row=>row.name==='Lager').done,true);
 const increased={...checked,beerBarPlan:{...event.beerBarPlan,bottles:{Lager:14,Tripel:10}}};
 equal(generatedPacking(increased).find(row=>row.name==='Lager').done,false);
 deepEqual(pruneGeneratedPackingChecks(increased),{});
 const removed={...checked,beerBarPlan:{...event.beerBarPlan,bottles:{Tripel:10}}};
 deepEqual(pruneGeneratedPackingChecks(removed),{});
 const reset={...checked,generatedPackingChecks:pruneGeneratedPackingChecks(removed)};
 equal(generatedPacking(reset).find(row=>row.name==='Lager').done,false);
});
