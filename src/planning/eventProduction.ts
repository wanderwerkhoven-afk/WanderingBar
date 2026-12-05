import type {Item} from '../types/inventory';
import type {PurchaseLine} from './purchaseLines';
import {matchItem} from './purchaseLines.ts';
import {inventoryRecipeText} from '../data/inventoryRecipes.ts';

export type EventProductionRow={
 line:PurchaseLine;
 kind:'automatic'|'manual'|'check';
 instructions:string;
};

/** Separate finished products that still need preparation from actual purchase/stock rows. */
export function eventProductionSections(lines:PurchaseLine[],items:Item[]):{purchase:PurchaseLine[];production:EventProductionRow[]}{
 const purchase:PurchaseLine[]=[],production:EventProductionRow[]=[];
 for(const line of lines){
  if(!Number.isFinite(line.amount)||line.amount<=0||line.shortage===0){purchase.push(line);continue}
  const item=matchItem(line.name,items,line.inventoryItemId);
  const text=inventoryRecipeText(item,items);
  if(line.recipeProduction)production.push({line,kind:'automatic',instructions:item?.recipe?.trim()||''});
  else if(line.recipeIssue||text)production.push({line,kind:line.recipeIssue||line.shortage==null?'check':'manual',instructions:text});
  else purchase.push(line);
 }
 // Sub-recipes before their parent. All rows are included exactly once; the
 // calculation already rejects dependency cycles, and this view is defensive.
 const byId=new Map<string,EventProductionRow[]>();
 for(const row of production)if(row.line.inventoryItemId){
  const id=row.line.inventoryItemId;
  byId.set(id,[...(byId.get(id)??[]),row]);
 }
 const seen=new Set<EventProductionRow>(),ordered:EventProductionRow[]=[];
 const visit=(row:EventProductionRow)=>{
  if(seen.has(row))return;
  seen.add(row);
  for(const ingredient of row.line.recipeProduction?.ingredients??[])
   for(const child of byId.get(ingredient.inventoryItemId??'')??[])visit(child);
  ordered.push(row);
 };
 for(const row of production)visit(row);
 return {purchase,production:ordered};
}
