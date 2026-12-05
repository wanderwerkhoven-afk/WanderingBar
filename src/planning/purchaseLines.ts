import type {Item} from '../types/inventory';
import {findStock} from '../data/stockLookup.ts';

export type Need={name:string;unit:string;amount:number;inventoryItemId?:string};
export type PurchaseLine=Need&{stock:number|null;shortage:number|null;supplier:string;price:number|null;cost:number|null;inventoryName:string|null;purchaseQuantity:number|null;purchaseUnit:string|null};
const normalizeText=(value:string)=>value.trim().replace(/\s+/g,' ').toLocaleLowerCase('nl');
const aliases:Record<string,string>={'honingsiroop':'Honingstroop','verse bramen':'Bramen','verse salie':'Salie','munt':'Verse munt'};
const lookup=<T>(values:Record<string,T>,key:string):T|undefined=>Object.prototype.hasOwnProperty.call(values,key)?values[key]:undefined;
const ingredientName=(name:string)=>lookup(aliases,normalizeText(name))||name.trim().replace(/\s+/g,' ');
export function matchItem(name:string,items:Item[],inventoryItemId?:string):Item|undefined{return findStock(items,ingredientName(name),inventoryItemId)}

const unitAliases:Record<string,string>={
 'milliliter':'ml','milliliters':'ml','centiliter':'cl','centiliters':'cl','l':'liter','liters':'liter',
 'g':'gram','gr':'gram','grammen':'gram','kilogram':'kg','kilogrammen':'kg',
 'pellet':'pellets','theelepel':'thee lepel','theelepels':'thee lepel','thee lepels':'thee lepel',
 'fles':'flessen','blik':'blikken','fust':'fusten','pak':'pakken','krat':'kratten','stuk':'stuks',
};
const normalizeUnit=(unit:string)=>{const normalized=normalizeText(unit);return lookup(unitAliases,normalized)||normalized};
const packageUnits=new Set(['flessen','blikken','fusten','pakken','kratten','stuks']);
const volumeFactors:Record<string,number>={ml:1,cl:10,liter:1000};
const weightFactors:Record<string,number>={gram:1,kg:1000};
const volumeFactor=(unit:string)=>lookup(volumeFactors,unit);
const weightFactor=(unit:string)=>lookup(weightFactors,unit);
function volumeMl(item:Item):number|null{
 if(item.packageVolumeMl!=null)return Number.isFinite(item.packageVolumeMl)&&item.packageVolumeMl>0?item.packageVolumeMl:null;
 const match=(item.brand||'').match(/(\d+(?:[.,]\d+)?)\s*(cl|ml|liter|l)\b/i);
 if(!match)return null;
 const size=Number(match[1].replace(',','.'));return Number.isFinite(size)&&size>0?size*(match[2].toLowerCase()==='ml'?1:match[2].toLowerCase()==='cl'?10:1000):null;
}
export function unitsPerStockUnit(item:Item,unit:string):number|null{
 const u=normalizeUnit(item.unit),v=normalizeUnit(unit);
 if(u===v)return 1;
 const uVolume=volumeFactor(u),vVolume=volumeFactor(v),uWeight=weightFactor(u),vWeight=weightFactor(v);
 if(uVolume&&vVolume)return uVolume/vVolume;
 if(uWeight&&vWeight)return uWeight/vWeight;
 if(packageUnits.has(u)&&vVolume){const ml=volumeMl(item);return ml==null?null:ml/vVolume}
 return null;
}
function unitGroup(unit:string,item?:Item):{dimension:string;factor:number}{
 const volume=volumeFactor(unit),weight=weightFactor(unit);
 if(volume)return {dimension:'volume',factor:volume};
 if(weight)return {dimension:'weight',factor:weight};
 // A package and a liquid volume are interchangeable only for the same linked
 // inventory product with a known package volume.
 if(item&&packageUnits.has(unit)&&normalizeUnit(item.unit)===unit){
  const ml=volumeMl(item);
  if(ml!=null)return {dimension:'volume',factor:ml};
 }
 return {dimension:'unit:'+unit,factor:1};
}

/** Consolidate needs by resolved inventory identity and compatible unit before
 * applying the margin, deducting stock or rounding order quantities. */
export function aggregateNeeds(needs:Need[],items:Item[]):Need[]{
 const groups=new Map<string,{need:Need;factor:number;total:number}>();
 for(const n of needs){
  const item=matchItem(n.name,items,n.inventoryItemId);
  const name=item?.name||ingredientName(n.name);
  const inventoryItemId=item?.id||n.inventoryItemId;
  const unit=normalizeUnit(n.unit);
  const {dimension,factor}=unitGroup(unit,item);
  // Missing explicit links must never silently fall back to another product.
  const key=JSON.stringify([inventoryItemId?'id':'name',inventoryItemId||normalizeText(name),dimension]);
  const previous=groups.get(key);
  if(previous){
   previous.total+=n.amount*factor;
   // For a mixture of package counts and volume, display the actual volume.
   if(volumeFactor(unit)&&!volumeFactor(previous.need.unit)){
    previous.need.unit=unit;previous.factor=factor;
   }
  }else groups.set(key,{need:{name,unit,amount:0,inventoryItemId},factor,total:n.amount*factor});
 }
 return [...groups.values()].map(({need,factor,total})=>({...need,amount:total/factor})).sort((a,b)=>a.name.localeCompare(b.name,'nl')||a.unit.localeCompare(b.unit,'nl'));
}
export function purchaseLines(needs:Need[],items:Item[],margin:number):PurchaseLine[]{return aggregateNeeds(needs,items).map(n=>{
 const item=matchItem(n.name,items,n.inventoryItemId),amount=n.amount*(1+margin/100);
 const factor=item?unitsPerStockUnit(item,n.unit):null;
 const stock=item?.quantity!=null&&factor!=null?item.quantity*factor:null;
 const shortage=stock==null?null:Math.max(0,amount-stock);
 const purchaseQuantity=shortage!=null&&factor!=null&&item?(packageUnits.has(normalizeUnit(item.unit))?Math.max(0,Math.ceil(shortage/factor-1e-10)):shortage/factor):null;
 const cost=item?.price!=null&&purchaseQuantity!=null?purchaseQuantity*item.price:null;
 return {...n,amount,stock,shortage,purchaseQuantity,purchaseUnit:item?.unit??null,supplier:item?.supplier||'Niet ingesteld',price:item?.price??null,cost,inventoryName:item?.name||null}
})}
