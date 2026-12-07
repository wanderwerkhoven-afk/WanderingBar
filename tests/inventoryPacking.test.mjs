import test from 'node:test';
import assert from 'node:assert/strict';
import {indexPackingInventory,makeLinkedPackingItem,packingInventoryItem,packingItemName} from '../src/planning/inventoryPacking.ts';

const shaker={id:'a',name:'Shaker',unit:'stuks',category:'Bar & materialen',quantity:8};
const shakerSet={id:'b',name:'Shaker',unit:'set',category:'Bar & materialen',quantity:null};
const legacy={id:4,name:'Handgeschreven regel',unit:'stuks',quantity:3,done:true};

test('new rows use a stable inventory ID and no product name guess',()=>{
 const stock=indexPackingInventory([shaker,shakerSet]);
 const row=makeLinkedPackingItem([legacy],stock,'b',2);
 assert.deepEqual(row,{id:5,name:'Shaker',unit:'set',quantity:2,inventoryItemId:'b',done:false});
 assert.equal(packingInventoryItem(legacy,stock),undefined);
 assert.equal(makeLinkedPackingItem([legacy],stock,'Shaker',2),undefined);
 assert.equal(shaker.quantity,8);
});

test('missing and ambiguous source IDs show saved labels, never a similarly named product',()=>{
 const row={...legacy,name:'Shaker',inventoryItemId:'a'};
 assert.equal(packingInventoryItem(row,indexPackingInventory([shakerSet])),undefined);
 const ambiguous=indexPackingInventory([shaker,{...shaker,name:'Ander product'}]);
 assert.equal(ambiguous.size,0);
 assert.equal(packingItemName(row,ambiguous),'Shaker');
});

test('live names follow the original ID, while stored quantity and unit are not reinterpreted',()=>{
 const row=makeLinkedPackingItem([],indexPackingInventory([shaker]),'a',4);
 const updated=indexPackingInventory([{...shaker,name:'Boston shaker',unit:'set'}]);
 assert.equal(packingItemName(row,updated),'Boston shaker');
 assert.equal(row.unit,'stuks');
 assert.equal(row.quantity,4);
 assert.equal(makeLinkedPackingItem([row],updated,'a',Number.NaN,row.id),undefined);
 assert.deepEqual(makeLinkedPackingItem([{...row,done:true}],updated,'a',2,row.id),{
  ...row,name:'Boston shaker',unit:'set',quantity:2,done:false,
 });
});

test('existing rows can link without changing other rows, and added quantities cannot be invalid or duplicated',()=>{
 const stock=indexPackingInventory([shaker,shakerSet]);
 assert.equal(makeLinkedPackingItem([legacy],stock,'a',0,legacy.id),undefined);
 assert.equal(makeLinkedPackingItem([legacy],stock,'a',2,404),undefined);
 const linked=makeLinkedPackingItem([legacy],stock,'a',3,legacy.id);
 assert.deepEqual(linked,{...legacy,name:'Shaker',inventoryItemId:'a',done:false});
 assert.equal(legacy.name,'Handgeschreven regel');
 assert.equal(makeLinkedPackingItem([linked],stock,'a',1),undefined);
 assert.equal(makeLinkedPackingItem([{...linked,done:true}],stock,'a',3,linked.id).done,true);
});

test('manual rows accept arbitrary labels and units without an inventory link or mutation',async()=>{
 const {makeManualPackingItem}=await import('../src/planning/inventoryPacking.ts');
 const rows=[legacy];
 assert.deepEqual(makeManualPackingItem(rows,'  Servetten  ',2.5,'  pak '),{id:5,name:'Servetten',quantity:2.5,unit:'pak',done:false});
 assert.equal(makeManualPackingItem(rows,'',1,'stuks'),undefined);
 assert.equal(makeManualPackingItem(rows,'Servetten',0,'stuks'),undefined);
 assert.equal(makeManualPackingItem(rows,'Servetten',Infinity,'stuks'),undefined);
 assert.equal(makeManualPackingItem(rows,'Servetten',1,' '),undefined);
 assert.deepEqual(rows,[legacy]);
});
