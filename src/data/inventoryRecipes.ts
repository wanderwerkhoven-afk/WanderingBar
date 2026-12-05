import type {Item,InventoryRecipeIngredient} from '../types/inventory';

/** Only uniquely identifiable, eligible inventory products can be added as ingredients. */
export function inventoryRecipeOptions(items:readonly Item[],parentId:string):Item[]{
 const counts=new Map<string,number>();
 for(const item of items)counts.set(item.id,(counts.get(item.id)||0)+1);
 return items.filter(item=>item.id&&item.id!==parentId&&counts.get(item.id)===1&&
  (item.category==='Dranken'||item.category==='Garneringen')&&item.name.trim()&&item.unit.trim());
}
export function inventoryRecipeIngredient(item:Item):InventoryRecipeIngredient{
 return {inventoryItemId:item.id,name:item.name.trim(),amount:1,unit:item.unit.trim()};
}
export function validInventoryRecipeIngredients(ingredients:readonly InventoryRecipeIngredient[]):boolean{
 return ingredients.every(row=>!!row.inventoryItemId&&!!row.name.trim()&&Number.isFinite(row.amount)&&row.amount>0&&!!row.unit.trim());
}
export function inventoryRecipeIngredientName(row:InventoryRecipeIngredient,items:readonly Item[]):string{
 const matches=items.filter(item=>item.id===row.inventoryItemId);
 return matches.length===1&&matches[0].name.trim()?matches[0].name.trim():row.name;
}
export function validRecipeYield(value:Item['recipeYield']):boolean{
 return !!value&&Number.isFinite(value.amount)&&value.amount>0&&!!value.unit.trim();
}
const numberFormat=new Intl.NumberFormat('nl-NL',{maximumFractionDigits:6});

/** A read-only view of the recorded recipe. Do not infer yield or scale to event needs. */
export function inventoryRecipeText(item:Item|undefined,items:readonly Item[]=[]):string{
 if(!item)return '';
 const rows=(item.recipeIngredients??[]).filter(row=>validInventoryRecipeIngredients([row]));
 const ingredients=rows.length?[validRecipeYield(item.recipeYield)?'Ingrediënten (voor '+numberFormat.format(item.recipeYield!.amount)+' '+item.recipeYield!.unit+'):':'Ingrediënten (per recept):',...rows.map(row=>
  inventoryRecipeIngredientName(row,items)+' – '+numberFormat.format(row.amount)+' '+row.unit)].join('\n'):'';
 return [ingredients,item.recipe?.trim()||''].filter(Boolean).join('\n\n');
}
