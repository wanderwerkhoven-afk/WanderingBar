import type {PackingItem} from '../types/event';
import type {Item} from '../types/inventory';

export type PackingInventory=ReadonlyMap<string,Item>;

/** Only unique and usable IDs can be selected. Never guess based on a product name. */
export function indexPackingInventory(items:readonly Item[]):PackingInventory{
 const index=new Map<string,Item>();
 const ambiguous=new Set<string>();
 for(const item of items){
  if(typeof item?.id!=='string'||!item.id.trim()||ambiguous.has(item.id))continue;
  if(index.has(item.id)){index.delete(item.id);ambiguous.add(item.id)}
  else index.set(item.id,item);
 }
 for(const [id,item] of index){
  if(typeof item.name!=='string'||!item.name.trim()||typeof item.unit!=='string'||!item.unit.trim())index.delete(id);
 }
 return index;
}

export function packingInventoryItem(row:PackingItem,inventory:PackingInventory):Item|undefined{
 return row.inventoryItemId?inventory.get(row.inventoryItemId):undefined;
}

export function packingItemName(row:PackingItem,inventory:PackingInventory):string{
 return packingInventoryItem(row,inventory)?.name.trim()||row.name;
}

export function canSelectForPacking(rows:readonly PackingItem[],itemId:string,replacingId?:number):boolean{
 return !rows.some(row=>row.id!==replacingId&&row.inventoryItemId===itemId);
}

/** Renaming never changes identity. Applying a different unit needs an explicit count. */
export function makeLinkedPackingItem(
 rows:readonly PackingItem[],inventory:PackingInventory,itemId:string,quantity:number,replacingId?:number,
):PackingItem|undefined{
 const item=inventory.get(itemId);
 if(!item||!Number.isFinite(quantity)||quantity<=0||!canSelectForPacking(rows,itemId,replacingId))return;
 const previous=rows.find(row=>row.id===replacingId);
 if(replacingId!==undefined&&!previous)return;
 const name=item.name.trim(),unit=item.unit.trim();
 const id=previous?.id??rows.reduce((max,row)=>Math.max(max,row.id),0)+1;
 const unchanged=previous?.inventoryItemId===itemId&&previous.unit===unit&&previous.quantity===quantity;
 return {id,name,unit,quantity,inventoryItemId:itemId,done:unchanged?previous.done:false};
}

/** A one-off packing row belongs only to the event, never the inventory. */
export function makeManualPackingItem(rows:readonly PackingItem[],name:string,quantity:number,unit:string):PackingItem|undefined{
 const cleanName=name.trim(),cleanUnit=unit.trim();
 if(!cleanName||!cleanUnit||!Number.isFinite(quantity)||quantity<=0)return;
 return {id:rows.reduce((max,row)=>Math.max(max,row.id),0)+1,name:cleanName,quantity,unit:cleanUnit,done:false};
}
