import {test} from 'node:test';
import {deepEqual,equal,match,throws} from 'node:assert/strict';
import {packingListRows,buildPackingListPdf} from '../src/documents/packingListPdf.ts';

const event={title:'High Christmas’s cocktail',date:'2026-12-05'};
const row=(id,name,quantity,unit,done=false,inventoryItemId)=>({id,name,quantity,unit,done,inventoryItemId});
const item=(id,name,unit)=>({id,name,unit});
const pdf=rows=>Buffer.from(buildPackingListPdf(event,rows)).toString('latin1');

test('packing export keeps both sections, order, current linked name, stored unit and checked status',()=>{
 const packing=[row(1,'Oude naam',40,'stuks',true,'a'),row(2,'Boston shaker',30,'stuks'),row(3,'Verwijderd',2.5,'liter',false,'missing'),row(4,'Nul',0,'stuks'),row(5,'Negatief',-1,'stuks'),row(6,'Ongeldig',Infinity,'stuks')];
 const automatic=[row(7,'BLADE',2,'stuks',true)];
 const original=structuredClone(packing);
 deepEqual(packingListRows(packing,automatic,[item('a','Flesjes small','dozen')]),[
  {name:'BLADE',amount:'2 stuks',done:true,section:'Uit de bierplanning'},
  {name:'Flesjes small',amount:'40 stuks',done:true,section:'Paklijst'},
  {name:'Boston shaker',amount:'30 stuks',done:false,section:'Paklijst'},
  {name:'Verwijderd',amount:'2,5 liter',done:false,section:'Paklijst'},
 ]);
 deepEqual(packing,original);
});

test('compact PDF retains printable boxes and already checked items with event information',()=>{
 const rows=packingListRows(Array.from({length:40},(_,i)=>row(i,'Artikel '+i,2,'stuks',i===0)),[],[]);
 const content=pdf(rows);
 match(content,/^%PDF-1\.4/);match(content,/\/Count 1 /);
 match(content,/Paklijst/);match(content,/1 van 40 ingepakt/);
 equal((content.match(/11 11 re S/g)||[]).length,40);
 equal((content.match(/1\.2 w 45 /g)||[]).length,1);
 match(content,/Artikel 39/);
});

test('long lists paginate without losing rows or repeating checkboxes',()=>{
 const rows=packingListRows(Array.from({length:120},(_,i)=>row(i,'Artikel '+i,1,'stuks')), [row(999,'BLADE',3,'stuks')],[]);
 const content=pdf(rows);
 equal(Number(content.match(/\/Count (\d+)/)[1])>1,true);
 equal((content.match(/11 11 re S/g)||[]).length,121);
 match(content,/Artikel 119/);match(content,/Uit de bierplanning/);
 const long=pdf(packingListRows([row(1,'Lange naam '.repeat(600),1,'stuks')],[],[]));
 equal((long.match(/11 11 re S/g)||[]).length,1);
});

test('empty export is blocked',()=>{throws(()=>pdf([]),/geen artikelen/);});
