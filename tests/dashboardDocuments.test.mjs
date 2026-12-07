import {test} from 'node:test';
import {equal,deepEqual} from 'node:assert/strict';
import {eventDocumentData} from '../src/documents/eventDocumentData.ts';
import {openPdf} from '../src/documents/openPdf.ts';

test('shared event documents follow saved menu order and full workshop bottle requirements',()=>{
 const event={title:'Workshop',date:'2026-12-13',service:'Cocktail workshop',guests:3,menu:['A','B'],menuOrder:['B','A'],purchaseMargin:15,packing:[{id:1,name:'Handdoek',quantity:2,unit:'stuks',done:true}]};
 const catalog=[{name:'A',type:'Cocktail',ingredients:[['Gin',60,'ml']]},{name:'B',type:'Cocktail',ingredients:[['Gin',10,'ml']]}];
 const items=[{id:'gin',name:'Gin',category:'Dranken',subcategory:'Spirits',quantity:0,unit:'ml'}];
 const data=eventDocumentData(event,catalog,items);
 deepEqual(data.recipeEntries.map(entry=>entry.name),['B','A']);
 equal(data.lines.find(line=>line.name==='Gin').amount,280);
 equal(eventDocumentData(event,catalog,items,'exact').lines.find(line=>line.name==='Gin').amount,210);
 equal(data.packingPdfRows.find(row=>row.name==='Handdoek').done,true);
});
test('PDF opens a new viewer tab without a download attribute',t=>{
 const link={click(){clicked=true},remove(){removed=true}};
 let clicked=false,removed=false;
 t.mock.method(URL,'createObjectURL',blob=>{equal(blob.type,'application/pdf');return 'blob:example'});
 t.mock.method(globalThis,'setTimeout',()=>0);
 globalThis.document={createElement:()=>link,body:{appendChild(){}}};
 try{
  openPdf(new Uint8Array([1,2,3]));
  equal(link.href,'blob:example');equal(link.target,'_blank');equal(link.download,undefined);equal(clicked,true);equal(removed,true);
 }finally{delete globalThis.document}
});

test('dashboard document cards precede the task list in the mobile reading order',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../src/main.tsx',import.meta.url),'utf8');
 const cards=source.indexOf('<DashboardDocuments event={dashboardEvent}/>');
 const tasks=source.indexOf('<section className="tasks"><div className="tasks-heading"><h2>Openstaande taken');
 const event=source.indexOf('<section className="event card">');
 equal(event>=0&&event<cards&&cards<tasks,true);
});
