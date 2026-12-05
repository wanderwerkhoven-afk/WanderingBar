import test from 'node:test';
import assert from 'node:assert/strict';
import {getPreparationChecks} from '../src/planning/preparationChecks.ts';

const event={date:'2026-12-13',address:'Adres 1',start:'14:00',
 tasks:[{title:'Bevestigd',done:true}],
 packing:[{quantity:1,done:true}],
 schedule:[{time:'14:00',title:'Bar openen'}]};
const inputs={menuRequired:true,menuReady:true,purchaseRows:[],generatedPacking:[]};

test('a complete checklist does not conceal event preparation blockers',()=>{
 const checks=getPreparationChecks({...event,address:''},{...inputs,menuReady:false,
  purchaseRows:[{category:'buy'},{category:'make'},{category:'check'},{category:'buy'}],
  generatedPacking:[{done:false}]});
 assert.deepEqual(checks.map(check=>check.target),['details','menu','check','buy','make','packing']);
 assert.equal(checks.find(check=>check.target==='buy').label,'2 producten inkopen');
});
test('completed work and upcoming timed schedule do not create blockers',()=>{
 assert.deepEqual(getPreparationChecks(event,inputs),[]);
 assert.deepEqual(getPreparationChecks(event,{...inputs,menuRequired:false,menuReady:false}),[]);
});
test('empty planning is not falsely marked ready',()=>{
 assert.deepEqual(getPreparationChecks({...event,packing:[],schedule:[]},inputs).map(x=>x.target),['packing','schedule']);
});
