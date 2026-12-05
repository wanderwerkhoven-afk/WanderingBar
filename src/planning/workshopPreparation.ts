import type {MenuEntry} from '../data/menuCatalog';
import type {Item} from '../types/inventory';
import type {EventData} from '../types/event';
import type {GeneratedPackingItem} from './preparationPresets';
import {aggregateNeeds,matchItem,type Need} from './purchaseLines.ts';
import {isCocktailWorkshop} from './workshopPricing.ts';

export const WORKSHOP_BOTTLES={thin:{name:'Workshopflesje dun',capacity:140},thick:{name:'Workshopflesje dik',capacity:100}} as const;
export const WORKSHOP_TOOLS=['Bostonshaker','Jigger','Hawthorne strainer','Barspoon','Muddler'] as const;
type BottleKind=keyof typeof WORKSHOP_BOTTLES;
type WorkshopEvent=Pick<EventData,'service'|'guests'|'menu'|'quantities'|'generatedPackingChecks'>;
type Dose={ml:number;count:number};
export type WorkshopBottleLine={name:string;inventoryItemId:string;kind:BottleKind;capacity:number;exactMl:number;filledMl:number;bottles:number;doses:Dose[]};
export type WorkshopPreparation={exactNeeds:Need[];filledNeeds:Need[];bottles:WorkshopBottleLine[];issues:string[]};
const whole=(n:number)=>Number.isFinite(n)?Math.max(0,Math.ceil(n)):0;
const norm=(s:string)=>s.trim().toLocaleLowerCase('nl').replace(/[^\p{L}\p{N}]/gu,'');
const mlFactors:Record<string,number>={ml:1,milliliter:1,milliliters:1,cl:10,centiliter:10,centiliters:10,l:1000,liter:1000,liters:1000};
function bottleKind(item:Item):BottleKind|undefined{
 if(item.category!=='Dranken')return;
 const category=norm(item.subcategory);
 if(category==='sappen')return 'thick';
 if(['spirits','likeuren','siropen'].includes(category))return 'thin';
}

/** Pack whole servings, largest first; never combine the remnants of separate bottles.
 * Equal portions are optimal. Mixed portions use a deterministic conservative best-fit
 * arrangement, represented as counts of free capacities instead of one entry per guest. */
export function countWorkshopBottles(doses:readonly Dose[],capacity:number):number{
 if(!Number.isFinite(capacity)||capacity<=0)return 0;
 const available=new Map<number,number>();
 let bottles=0;
 const epsilon=1e-9;
 const add=(free:number,count:number)=>{if(count>0&&free>epsilon){const key=Math.round(free*1e9)/1e9;available.set(key,(available.get(key)||0)+count)}};
 for(const dose of [...doses].sort((a,b)=>b.ml-a.ml)){
  if(!Number.isFinite(dose.ml)||dose.ml<=0)continue;
  let count=whole(dose.count);
  if(dose.ml>capacity+epsilon){bottles+=Math.ceil(dose.ml/capacity)*count;continue}
  for(const [free,bins] of [...available.entries()].sort((a,b)=>a[0]-b[0])){
   const per=Math.floor((free+epsilon)/dose.ml);
   if(!per||!count)continue;
   const full=Math.min(bins,Math.floor(count/per));
   count-=full*per;
   let used=full;
   add(free-per*dose.ml,full);
   if(count&&used<bins){
    const n=Math.min(count,per);
    add(free-n*dose.ml,1);count-=n;used++;
   }
   if(used){const left=(available.get(free)||0)-used;if(left>0)available.set(free,left);else available.delete(free)}
  }
  if(count){
   const per=Math.max(1,Math.floor((capacity+epsilon)/dose.ml));
   const full=Math.floor(count/per),remainder=count%per;
   bottles+=full+(remainder?1:0);
   add(capacity-per*dose.ml,full);
   if(remainder)add(capacity-remainder*dose.ml,1);
  }
 }
 return bottles;
}

export function workshopPreparation(event:WorkshopEvent,catalog:readonly MenuEntry[],items:Item[]):WorkshopPreparation{
 const exactNeeds:Need[]=[],filledNeeds:Need[]=[],bottles:WorkshopBottleLine[]=[],issues:string[]=[];
 if(!isCocktailWorkshop(event.service))return {exactNeeds,filledNeeds,bottles,issues};
 const groups=new Map<string,{name:string;id:string;kind:BottleKind;doses:Map<number,number>}>();
 // A repeated ingredient within the same drink is one serving requirement.
 for(const name of new Set(event.menu||[])){
  const entry=catalog.find(row=>row.name===name&&(row.type==='Cocktail'||row.type==='Mocktail'));
  if(!entry){issues.push('Recept ontbreekt: '+name);continue}
  const count=whole(event.quantities?.[name]??event.guests);
  if(!count)continue;
  if(!entry.ingredients?.length){issues.push('Geen ingrediënten vastgelegd: '+name);continue}
  const perDrink=new Map<string,{name:string;id:string;kind:BottleKind;ml:number}>();
  for(const [ingredient,amount,unit] of entry.ingredients){
   if(!Number.isFinite(amount)||amount<=0)continue;
   const inventoryItemId=entry.ingredientInventoryIds?.[ingredient];
   const resolved=matchItem(ingredient,items,inventoryItemId);
   const item=resolved&&items.filter(i=>i.id===resolved.id).length===1?resolved:undefined;
   const need={name:ingredient,amount:amount*count,unit,inventoryItemId};
   exactNeeds.push(need);
   const factor=mlFactors[unit.trim().toLocaleLowerCase('nl')];
   const kind=item?bottleKind(item):undefined;
   if(!item&&factor)issues.push(ingredient+': koppel het inventarisartikel om het type flesje te bepalen.');
   if(kind&&!factor)issues.push(ingredient+': gebruik ml, cl of liter voor workshopflesjes.');
   if(!item||!kind||!factor){filledNeeds.push(need);continue}
   const previous=perDrink.get(item.id);
   if(previous)previous.ml+=amount*factor;
   else perDrink.set(item.id,{name:item.name,id:item.id,kind,ml:amount*factor});
  }
  for(const dose of perDrink.values()){
   const group=groups.get(dose.id)||{name:dose.name,id:dose.id,kind:dose.kind,doses:new Map<number,number>()};
   const ml=Math.round(dose.ml*1e9)/1e9;
   if(ml<=0){issues.push(dose.name+': dosering te klein om te berekenen.');filledNeeds.push({name:dose.name,inventoryItemId:dose.id,unit:'ml',amount:dose.ml*count});continue}
   group.doses.set(ml,(group.doses.get(ml)||0)+count);groups.set(dose.id,group);
  }
 }
 for(const group of groups.values()){
  const capacity=WORKSHOP_BOTTLES[group.kind].capacity;
  const doses=[...group.doses.entries()].map(([ml,count])=>({ml,count})).sort((a,b)=>b.ml-a.ml);
  if(doses.some(dose=>dose.ml>capacity))issues.push(group.name+': dosering groter dan één flesje; meerdere volle flesjes per dosering gerekend.');
  const exactMl=doses.reduce((sum,dose)=>sum+dose.ml*dose.count,0);
  const bottleCount=countWorkshopBottles(doses,capacity),filledMl=bottleCount*capacity;
  bottles.push({name:group.name,inventoryItemId:group.id,kind:group.kind,capacity,exactMl,filledMl,bottles:bottleCount,doses});
  filledNeeds.push({name:group.name,inventoryItemId:group.id,unit:'ml',amount:filledMl});
 }
 return {exactNeeds:aggregateNeeds(exactNeeds,items),filledNeeds:aggregateNeeds(filledNeeds,items),bottles:bottles.sort((a,b)=>a.name.localeCompare(b.name,'nl')),issues:[...new Set(issues)]};
}

/** Preset requirements are derived, never injected into saved manual packing. */
export function workshopPacking(event:WorkshopEvent,plan:WorkshopPreparation,items:Item[]):GeneratedPackingItem[]{
 if(!isCocktailWorkshop(event.service))return [];
 const rows:GeneratedPackingItem[]=[];
 const add=(name:string,quantity:number,signature:string)=>{
  if(!quantity)return;
  const matches=items.filter(item=>norm(item.name)===norm(name)&&norm(item.unit)==='stuks');
  const item=matches.length===1&&items.filter(other=>other.id===matches[0].id).length===1?matches[0]:undefined;
  const key=JSON.stringify(['workshop',name,signature,item?.id||'']);
  rows.push({id:rows.length+1,key,name:item?.name||name,quantity,unit:'stuks',inventoryItemId:item?.id,done:event.generatedPackingChecks?.[key]===quantity});
 };
 for(const tool of WORKSHOP_TOOLS)add(tool,whole(event.guests),'per persoon');
 for(const kind of ['thin','thick'] as const){
  const group=plan.bottles.filter(row=>row.kind===kind);
  add(WORKSHOP_BOTTLES[kind].name,group.reduce((sum,row)=>sum+row.bottles,0),JSON.stringify(group.map(row=>[row.inventoryItemId,row.bottles,row.doses]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))));
 }
 return rows;
}
