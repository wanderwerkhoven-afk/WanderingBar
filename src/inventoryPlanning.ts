import type {Item} from './types/inventory';
import {INVENTORY_STORAGE_KEY} from './repositories/storageKeys';
import {writeStoredInventory} from './repositories/inventoryRepository';
import {findStock} from './data/stockLookup';
export type Need={name:string;unit:string;amount:number;inventoryItemId?:string};
export type PurchaseLine=Need&{stock:number|null;shortage:number|null;supplier:string;price:number|null;cost:number|null;inventoryName:string|null;purchaseQuantity:number|null;purchaseUnit:string|null};
const aliases:Record<string,string>={'Honingsiroop':'Honingstroop','Verse bramen':'Bramen','Verse salie':'Salie','Munt':'Verse munt'};
export function inventoryItems():Item[]{try{const raw=localStorage.getItem(INVENTORY_STORAGE_KEY);const value=raw?JSON.parse(raw):[];return Array.isArray(value)?value:[]}catch{return []}}
export function matchItem(name:string,items:Item[],inventoryItemId?:string):Item|undefined{return findStock(items,aliases[name]||name,inventoryItemId)}
const packageUnits=new Set(['flessen','blikken','fusten','pakken','kratten','stuks']);
function volumeMl(item:Item):number|null{
 if(item.packageVolumeMl!=null)return Number.isFinite(item.packageVolumeMl)&&item.packageVolumeMl>0?item.packageVolumeMl:null;
 const match=(item.brand||'').match(/(\d+(?:[.,]\d+)?)\s*(cl|ml|liter|l)\b/i);
 if(!match)return null;
 const size=Number(match[1].replace(',','.'));return size*(match[2].toLowerCase()==='ml'?1:match[2].toLowerCase()==='cl'?10:1000);
}
export function unitsPerStockUnit(item:Item,unit:string):number|null{
 const u=item.unit.toLowerCase(),v=unit.toLowerCase();
 if(u===v)return 1;
 if(u==='liter'&&v==='ml'||u==='kg'&&v==='gram')return 1000;
 if(u==='ml'&&v==='liter'||u==='gram'&&v==='kg')return 0.001;
 if(packageUnits.has(u)&&(v==='ml'||v==='liter')){const ml=volumeMl(item);return ml==null?null:ml/(v==='liter'?1000:1)}
 return null;
}
export function purchaseLines(needs:Need[],items:Item[],margin:number):PurchaseLine[]{return needs.map(n=>{
 const item=matchItem(n.name,items,n.inventoryItemId),amount=n.amount*(1+margin/100);
 const factor=item?unitsPerStockUnit(item,n.unit):null;
 const stock=item?.quantity!=null&&factor!=null?item.quantity*factor:null;
 const shortage=stock==null?null:Math.max(0,amount-stock);
 const purchaseQuantity=shortage!=null&&factor!=null&&item?(packageUnits.has(item.unit.toLowerCase())?Math.ceil(shortage/factor-1e-10):shortage/factor):null;
 const cost=item?.price!=null&&purchaseQuantity!=null?purchaseQuantity*item.price:null;
 return {...n,amount,stock,shortage,purchaseQuantity,purchaseUnit:item?.unit??null,supplier:item?.supplier||'Niet ingesteld',price:item?.price??null,cost,inventoryName:item?.name||null}
})}
export type BatchRecipe={name:string;outputMl:number;ingredients:{name:string;amount:number;unit:string}[];instructions:string};
export const batchRecipes:BatchRecipe[]=[
{name:'Honingstroop',outputMl:1000,ingredients:[{name:'Honing',amount:500,unit:'gram'},{name:'Water',amount:500,unit:'ml'}],instructions:'Meng 500 g honing met 500 ml warm water (ongeveer gelijke delen; uiteindelijke volume kan afwijken), roer glad, laat afkoelen en bewaar gekoeld.'},
{name:'Zelfgemaakte suikersiroop',outputMl:1000,ingredients:[{name:'Kristalsuiker',amount:500,unit:'gram'},{name:'Water',amount:500,unit:'ml'}],instructions:'Meng gelijke delen suiker en water op gewicht; verwarm zacht tot de suiker is opgelost en laat afkoelen. Het uiteindelijke volume kan afwijken.'}
];
export function saveBatch(recipe:BatchRecipe,quantityMl:number,items:Item[]):{ok:boolean;message:string;items:Item[]}{
 if(!Number.isFinite(quantityMl)||quantityMl<=0)return {ok:false,message:'Voer een positieve hoeveelheid in.',items};
 const output=matchItem(recipe.name,items);if(!output)return {ok:false,message:'Voeg het bereide product eerst toe aan de inventaris.',items};
 if(output.unit!=='ml'&&output.unit!=='liter')return {ok:false,message:'Stel de eenheid van '+output.name+' in op ml of liter voordat je een batch boekt.',items};
 const factor=quantityMl/recipe.outputMl;const deductions=new Map<string,number>();
 for(const ingredient of recipe.ingredients){const item=matchItem(ingredient.name,items);if(!item){if(ingredient.name==='Water')continue;return {ok:false,message:'Voorraadartikel ontbreekt: '+ingredient.name,items}}
 const amount=ingredient.amount*factor;let deduction:number|null=null;
 if(item.unit===ingredient.unit)deduction=amount;
 else if(item.unit==='liter'&&ingredient.unit==='ml')deduction=amount/1000;
 else if(item.unit==='kg'&&ingredient.unit==='gram')deduction=amount/1000;
 if(deduction==null)return {ok:false,message:'Eenheid van '+item.name+' is niet geschikt voor automatische afboeking.',items};
 if(item.quantity==null||item.quantity<deduction)return {ok:false,message:'Onvoldoende bekende voorraad van '+item.name,items};deductions.set(item.id,(deductions.get(item.id)||0)+deduction)
 }
 const updated=items.map(item=>{if(item.id===output.id)return {...item,quantity:(item.quantity||0)+(output.unit==='liter'?quantityMl/1000:quantityMl)};const deduction=deductions.get(item.id);return deduction==null?item:{...item,quantity:Math.max(0,(item.quantity||0)-deduction)}});
 try{writeStoredInventory(updated);window.dispatchEvent(new Event('wandering-inventory-updated'));return {ok:true,message:'Batch geboekt. Grondstoffen zijn afgeschreven.',items:updated}}catch{return {ok:false,message:'Opslaan mislukt. Controleer de beschikbare opslagruimte.',items}}
}
