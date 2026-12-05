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

const volumeMlFactor=(unit:string|undefined):number|undefined=>{
 const normalized=(unit??'').trim().toLocaleLowerCase('nl');
 if(['ml','milliliter','milliliters'].includes(normalized))return 1;
 if(['cl','centiliter','centiliters'].includes(normalized))return 10;
 if(['l','liter','liters'].includes(normalized))return 1000;
 return undefined;
};
const packageUnits=['fles','flessen','blik','blikken','fust','fusten','pak','pakken','stuk','stuks','krat','kratten'];
export const LITER_RECIPE_YIELD={amount:1000,unit:'ml'} as const;

/** Keep solid garnishes in their own dimension; do not assume a mass/volume density. */
export function usesLiterRecipeBasis(item:Item):boolean{
 const unit=(item.unit??'').trim().toLocaleLowerCase('nl');
 return !!volumeMlFactor(item.unit)||(validRecipeYield(item.recipeYield)&&!!volumeMlFactor(item.recipeYield?.unit))||
  (item.packageVolumeMl!=null&&Number.isFinite(item.packageVolumeMl)&&item.packageVolumeMl>0)||
  (item.category==='Dranken'&&(!unit||packageUnits.includes(unit)));
}
export function isLiterRecipeBasis(item:Item):boolean{
 return item.recipeYield?.amount===1000&&item.recipeYield.unit==='ml';
}
/** Existing explicit liquid yields can be converted exactly; never assume unknown yields. */
export function normalizeRecipeToLiter(item:Item):Item|undefined{
 if(!usesLiterRecipeBasis(item)||!validRecipeYield(item.recipeYield))return;
 const yieldValue=item.recipeYield!;
 const factor=volumeMlFactor(yieldValue.unit);
 if(!factor)return;
 const scale=1000/(yieldValue.amount*factor);
 const rows=(item.recipeIngredients??[]).map(row=>({...row,amount:row.amount*scale}));
 if(!validInventoryRecipeIngredients(rows))return;
 return {...item,recipeYield:{...LITER_RECIPE_YIELD},recipeIngredients:rows};
}
