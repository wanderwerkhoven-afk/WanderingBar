import type {EventData} from '../types/event.ts';
import type {EventProductionRow} from './eventProduction.ts';
import type {WorkshopPreparation} from './workshopPreparation.ts';
import {isCocktailWorkshop} from './workshopPricing.ts';

export type AutoPrepItem={key:string;signature:string;title:string;description:string;ingredients?:{name:string;amount:number;unit:string}[];instructions?:string;review?:boolean};
const fmt=(n:number)=>n.toLocaleString('nl-NL',{maximumFractionDigits:6});
const norm=(s:string)=>s.toLocaleLowerCase('nl').replace(/[^\p{L}\p{N}]/gu,'');
/** Derive from current production and full-bottle requirements, never mutate inventory. */
export function automaticPreplist(event:Pick<EventData,'service'|'packing'>,production:EventProductionRow[],workshop:WorkshopPreparation):AutoPrepItem[]{
 const rows:AutoPrepItem[]=[];
 const add=(key:string,data:Omit<AutoPrepItem,'key'|'signature'>)=>rows.push({key,signature:JSON.stringify(data),...data});
 for(const {line,kind,instructions} of production){
  const review=kind!=='automatic';
  add('recipe:'+JSON.stringify([line.inventoryItemId||line.name,line.unit]),{
   title:(review?'Recept controleren: ':'Maken: ')+line.name,
   description:[line.shortage!=null&&line.shortage>0?'Te bereiden: '+fmt(line.shortage)+' '+line.unit:'Benodigde hoeveelheid controleren',line.recipeIssue,kind==='manual'?'Handmatig omrekenen en recept controleren.':''].filter(Boolean).join('\n'),
   ingredients:line.recipeProduction?.ingredients.map(({name,amount,unit})=>({name,amount,unit})),
   instructions,review,
  });
 }
 if(!isCocktailWorkshop(event.service))return rows;
 for(const bottle of workshop.bottles){
  if(!bottle.bottles)continue;
  add('fill:'+bottle.inventoryItemId,{title:'Flesjes vullen: '+bottle.name,description:fmt(bottle.bottles)+' × '+bottle.capacity+' ml ('+(bottle.kind==='thin'?'dun':'dik')+') · totaal '+fmt(bottle.filledMl)+' ml'});
 }
 if(workshop.bottles.length){
  const count=workshop.bottles.reduce((sum,b)=>sum+b.bottles,0);
  add('workshop:labels',{title:'Flesjes labelen',description:fmt(count)+' labels met schilderstape en zwarte stift. Noteer per flesje de inhoud:\n'+workshop.bottles.map(b=>fmt(b.bottles)+' × '+b.name+' ('+b.capacity+' ml)').join('\n')});
 }
 const ice=(event.packing||[]).filter(p=>p.quantity>0&&(['ijsklonten','ijsblokken','ijsblokjes','ijsblokjesvoorcocktails'].includes(norm(p.name))||p.workshopPreset?.key==='ijsklonten'));
 add('workshop:ice',{title:'IJsblokken halen',description:ice.length?'Volgens paklijst: '+ice.map(p=>fmt(p.quantity)+' '+p.unit+' '+p.name).join(', ')+'. Controleer de benodigde hoeveelheid en regel gekoeld vervoer.':'Hoeveelheid bepalen en ijs ophalen; regel gekoeld vervoer.'});
 for(const issue of workshop.issues)add('workshop:issue:'+issue,{title:'Workshopberekening controleren',description:issue,review:true});
 return rows;
}
export function isPrepDone(item:AutoPrepItem,checks:Record<string,string>|undefined):boolean{return checks?.[item.key]===item.signature}
