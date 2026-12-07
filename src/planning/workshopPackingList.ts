import type {EventData,PackingItem} from '../types/event';
import type {Item} from '../types/inventory';
import type {MenuEntry} from '../data/menuCatalog';
import {workshopPacking,workshopPreparation} from './workshopPreparation.ts';
import {isCocktailWorkshop} from './workshopPricing.ts';
import {indexPackingInventory} from './inventoryPacking.ts';

const norm=(name:string)=>name.toLocaleLowerCase('nl').replace(/[^\p{L}\p{N}]/gu,'');
const extra=[
 {name:'Visitekaartjes',unit:'stuks'}, {name:'IJsbakken',unit:'stuks'},
 {name:'IJsklonten',unit:'kg'}, {name:'IJsschep',unit:'stuks'},
 {name:'Schildertape',unit:'rol'}, {name:'Zwarte stift',unit:'stuks'},
];
const aliases:Record<string,string[]>={ijsbakken:['ijsbak'],ijsklonten:['ijsblokjes','ijsblokjes voor cocktails'],visitekaartjes:['visitekaartje'],ijsschep:['ijsscheppen'],zwartestift:['stift zwart']};
function sameName(a:string,b:string){const x=norm(a),y=norm(b);return x===y||(aliases[x]||[]).some(n=>norm(n)===y)||(aliases[y]||[]).some(n=>norm(n)===x)}
export function workshopPackingDefaults(event:EventData,catalog:readonly MenuEntry[],items:Item[]){
 if(!isCocktailWorkshop(event.service))return [];
 const rows=workshopPacking(event,workshopPreparation(event,catalog,items),items).map(row=>({
  ...row,presetKey:norm(JSON.parse(row.key)[1]),
 }));
 const inventory=[...indexPackingInventory(items).values()];
 for(const preset of extra){
  const matches=inventory.filter(item=>sameName(preset.name,item.name));
  const item=matches.length===1?matches[0]:undefined;
  const key=norm(preset.name);
  rows.push({id:rows.length+1,key:JSON.stringify(['workshop-extra',key]),presetKey:key,name:item?.name||preset.name,unit:item?.unit||preset.unit,quantity:1,inventoryItemId:item?.id,done:false});
 }
 return rows;
}

/** Materialize defaults exactly once, preserving legacy manual rows and deletions.
 * Unedited automatic quantities keep following the planning; manual edits take precedence. */
export function reconcileWorkshopPacking(event:EventData,catalog:readonly MenuEntry[],items:Item[]):EventData{
 if(!isCocktailWorkshop(event.service)||event.status==='Afgerond')return event;
 const defaults=workshopPackingDefaults(event,catalog,items);
 const initialized=new Set(event.workshopPackingInitialized||[]);
 let packing=[...(event.packing||[])];
 let nextId=packing.reduce((max,row)=>Math.max(max,row.id),0)+1;
 for(const preset of defaults){
  const key=preset.presetKey;
  const marked=packing.findIndex(row=>row.workshopPreset?.key===key);
  if(marked>=0){
   const row=packing[marked],old=row.workshopPreset!;
   const manual=old.manual||row.quantity!==old.quantity;
   const quantity=manual?row.quantity:preset.quantity;
   const changed=quantity!==row.quantity||(!manual&&old.signature!==preset.key);
   packing[marked]={...row,...(!row.inventoryItemId&&preset.inventoryItemId&&row.unit===preset.unit?{inventoryItemId:preset.inventoryItemId}:{}),quantity,done:changed?false:row.done,workshopPreset:{key,quantity:preset.quantity,signature:preset.key,...(manual?{manual:true}:{})}};
   initialized.add(key);continue;
  }
  if(initialized.has(key))continue;
  const matches=packing.filter(row=>(preset.inventoryItemId&&row.inventoryItemId===preset.inventoryItemId)||sameName(row.name,preset.name)||sameName(row.name,key));
  if(matches.length){
   // Existing manually entered rows win; consolidate the old derived duplicate without losing edits.
   if(matches.length===1){
    const row=matches[0];
    const compatible=row.unit===preset.unit;
    packing=packing.map(p=>p===row?{...p,...(!p.inventoryItemId&&preset.inventoryItemId&&compatible?{inventoryItemId:preset.inventoryItemId}:{}),done:p.done||(compatible&&p.quantity===preset.quantity&&preset.done),workshopPreset:{key,quantity:preset.quantity,signature:preset.key,...(!compatible||p.quantity!==preset.quantity?{manual:true}:{})}}:p);
   }
  }else{
   const {name,quantity,unit,inventoryItemId,done}=preset;
   packing.push({id:nextId++,name,quantity,unit,done,...(inventoryItemId?{inventoryItemId}:{}),workshopPreset:{key,quantity,signature:preset.key}});
  }
  initialized.add(key);
 }
 const next={...event,packing,workshopPackingInitialized:[...initialized]};
 return JSON.stringify(next)===JSON.stringify(event)?event:next;
}

/** Supply unlinked preset options without creating fictitious inventory records. */
export function missingWorkshopPackingOptions(event:EventData,catalog:readonly MenuEntry[],items:Item[]):PackingItem[]{
 return workshopPackingDefaults(event,catalog,items).filter(p=>!p.inventoryItemId&&!(event.packing||[]).some(row=>sameName(row.name,p.name)||row.workshopPreset?.key===p.presetKey)).map(({name,unit,quantity},i)=>({id:i+1,name,unit,quantity,done:false}));
}
