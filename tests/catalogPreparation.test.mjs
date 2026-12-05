import {test} from 'node:test';
import {deepEqual,equal} from 'node:assert/strict';
import {CATALOG_STORAGE_KEY,readMenuCatalog,writeMenuCatalog} from '../src/data/menuCatalog.ts';
import {rowsFromLocal} from '../src/cloud/localRows.ts';
import {firestoreSafeData} from '../src/cloud/firestoreSafeData.ts';

test('optional multiline cocktail and mocktail preparation survives catalog storage and sync conversion',()=>{
 const values=new Map();
 const events=[];
 globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 globalThis.window={dispatchEvent:event=>events.push(event.type)};
 try{
  const cocktail={name:'Cocktail',type:'Cocktail',ingredients:[['Gin',30,'ml']],preparationMethod:'Shake met ijs.\nSchenk uit en garneer.'};
  const mocktail={name:'Mocktail',type:'Mocktail',ingredients:[['Sap',30,'ml']],preparationMethod:'Roer met ijs.\nGarneer.'};
  const legacy={name:'Oud recept',type:'Cocktail',ingredients:[]};
  writeMenuCatalog([cocktail,mocktail,legacy]);
  deepEqual(readMenuCatalog(),[cocktail,mocktail,legacy]);
  for(const [i,row] of rowsFromLocal('catalog',values.get(CATALOG_STORAGE_KEY)).entries()){
   equal(JSON.parse(row.value).preparationMethod,[cocktail,mocktail,legacy][i].preparationMethod);
   equal(firestoreSafeData(JSON.parse(row.value)).preparationMethod,[cocktail,mocktail,legacy][i].preparationMethod);
  }
  writeMenuCatalog(readMenuCatalog().map(entry=>entry.name===cocktail.name?{...entry,preparationMethod:''}:entry));
  equal(readMenuCatalog()[0].preparationMethod,'');
  deepEqual(readMenuCatalog()[1],mocktail);
  deepEqual(readMenuCatalog()[2],legacy);
  deepEqual(events,['barback-sync-request','wandering-catalog-updated','barback-sync-request','wandering-catalog-updated']);
 }finally{delete globalThis.localStorage;delete globalThis.window}
});
