import {test} from 'node:test';
import {equal,deepEqual,ok} from 'node:assert/strict';
import {reconcileWorkshopPacking,missingWorkshopPackingOptions} from '../src/planning/workshopPackingList.ts';
import {workshopPacking,workshopPreparation} from '../src/planning/workshopPreparation.ts';
import {eventDocumentData} from '../src/documents/eventDocumentData.ts';

const event={id:1,title:'Workshop',date:'2026-12-13',service:'Cocktail workshop',status:'Aankomend',guests:30,menu:['A']};
const catalog=[{name:'A',type:'Cocktail',ingredients:[['Gin',60,'ml']]}];
const items=[{id:'gin',name:'Gin',category:'Dranken',subcategory:'Spirits',unit:'ml'},{id:'shaker',name:'Boston shaker',unit:'stuks'},{id:'ice',name:'IJsblokjes',unit:'kg'}];
const reconcile=e=>reconcileWorkshopPacking(e,catalog,items);
const row=(e,name)=>e.packing.find(r=>r.name===name);
test('legacy manual tools are reused and six extras and computed bottles are regular rows',()=>{
 const old={...event,packing:[{id:7,name:'Boston shaker',unit:'stuks',quantity:30,done:true,inventoryItemId:'shaker'}]};
 const next=reconcile(old);
 equal(next.packing.length,12);
 equal(row(next,'Boston shaker').id,7);equal(row(next,'Boston shaker').done,true);
 equal(row(next,'Workshopflesje dun').quantity,15);
 equal(row(next,'IJsblokjes').inventoryItemId,'ice');equal(row(next,'IJsblokjes').quantity,1);
 for(const name of ['Visitekaartjes','IJsbakken','IJsschep','Schildertape','Zwarte stift'])ok(row(next,name));
 equal(reconcile(next),next);
 const docs=eventDocumentData(next,catalog,items);
 equal(docs.packingAuto.length,0);equal(docs.packingPdfRows.length,12);
 ok(docs.packingPdfRows.every(r=>r.section==='Paklijst'));
});
test('legacy automatic check survives migration; changed quantities reset checks, manual amounts remain',()=>{
 const preset=workshopPacking(event,workshopPreparation(event,catalog,items),items).find(r=>r.name==='Workshopflesje dun');
 let next=reconcile({...event,generatedPackingChecks:{[preset.key]:preset.quantity}});
 equal(row(next,'Workshopflesje dun').done,true);
 next=reconcile({...next,guests:40});
 equal(row(next,'Workshopflesje dun').quantity,20);equal(row(next,'Workshopflesje dun').done,false);
 next=reconcile({...next,packing:next.packing.map(r=>r.name==='Workshopflesje dun'?{...r,quantity:25}:r)});
 next=reconcile({...next,guests:50});
 equal(row(next,'Workshopflesje dun').quantity,25);equal(row(next,'Boston shaker').quantity,50);
});
test('deletion stays deleted; unlinked preset can be re-added; other services stay untouched',()=>{
 let next=reconcile(event);
 next=reconcile({...next,packing:next.packing.filter(r=>r.name!=='Visitekaartjes'&&r.name!=='Boston shaker')});
 equal(row(next,'Boston shaker'),undefined);equal(row(next,'Visitekaartjes'),undefined);
 ok(missingWorkshopPackingOptions(next,catalog,items).some(r=>r.name==='Visitekaartjes'));
 next=reconcile({...next,packing:[...next.packing,{id:99,name:'Visitekaartjes',quantity:8,unit:'stuks',done:false}]});
 equal(row(next,'Visitekaartjes').quantity,8);
 equal(next.packing.filter(r=>r.name==='Visitekaartjes').length,1);
 const other={...event,service:'Wijnbar'};equal(reconcile(other),other);
});
