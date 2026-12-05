import {serviceMenuKinds} from '../data/menuCatalog.ts';
import {beerBarPacking,normalizeBeerBarPlan} from './beerBar.ts';
import type {EventData,PackingItem,ScheduleItem} from '../types/event';

type ServicePreset={
 packing:readonly string[];
 startTitle:string;
 endTitle:string;
};
const workshop:ServicePreset={
 packing:['Workshopsets (shakers, jiggers en strainers)','Receptkaarten','Workshopglazen','Snij- en garneerset'],
 startTitle:'Start cocktailworkshop',
 endTitle:'Afronden cocktailworkshop',
};
const catering:ServicePreset={
 packing:['Barset (shakers, jiggers en strainers)','Cocktailglazen en serveermateriaal','Koeling voor dranken en garnering','Snij- en garneerset'],
 startTitle:'Start cocktailservice',
 endTitle:'Afronden cocktailservice',
};
const mobileBar:ServicePreset={
 packing:['Mobiele baropstelling','Barset (shakers, jiggers en strainers)','Cocktailglazen en serveermateriaal','Koeling voor dranken en garnering'],
 startTitle:'Mobiele cocktailbar openen',
 endTitle:'Mobiele cocktailbar sluiten',
};
const wine:ServicePreset={
 packing:['Wijnglazen','Openers en kurkentrekkers','Wijnkoeling en serveermateriaal'],
 startTitle:'Wijnbar openen',
 endTitle:'Wijnbar sluiten',
};
const beer:ServicePreset={
 packing:['Bierglazen','Flesopeners','Serveermateriaal voor bier'],
 startTitle:'Speciaalbierbar openen',
 endTitle:'Speciaalbierbar sluiten',
};
const gin:ServicePreset={
 packing:['G&T-glazen','Barset voor G&T','Snij- en garneerset','Koeling voor tonic en garnering'],
 startTitle:'G&T-bar openen',
 endTitle:'G&T-bar sluiten',
};

function getPreset(service?:string):ServicePreset|undefined{
 const label=service?.trim().toLowerCase()??'';
 if(/cocktail\s*workshop/.test(label))return workshop;
 if(label==='cocktail catering')return catering;
 if(label==='mobiele cocktailbar')return mobileBar;
 const kinds=serviceMenuKinds(service);
 if(kinds.length===1){
  if(kinds[0]==='Wijn')return wine;
  if(kinds[0]==='Speciaalbier')return beer;
  if(kinds[0]==='G&T')return gin;
 }
 return undefined;
}

/** One checklist group per suggestion, not a calculated number of glasses or tools. */
export function suggestedPacking(event:Pick<EventData,'service'>):PackingItem[]{
 return (getPreset(event.service)?.packing??[]).map((name,index)=>({
  id:index+1,name,quantity:1,unit:'set',done:false,
 }));
}

type ScheduleAnchors=Pick<EventData,'service'|'arrival'|'start'|'end'|'departure'>;
const validTime=(time?:string)=>time&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)?time:'';

/** Reuse confirmed logistics times; leave unknown times editable and blank. */
export function suggestedSchedule(event:ScheduleAnchors):ScheduleItem[]{
 const preset=getPreset(event.service);
 if(!preset)return [];
 const rows=[['Aankomst en opbouw',event.arrival],[preset.startTitle,event.start],[preset.endTitle,event.end],['Opruimen en vertrek',event.departure]] as const;
 return rows.map(([title,time],index)=>({id:index+1,time:validTime(time),title,description:'',done:false}));
}

export type GeneratedPackingItem=PackingItem & {key:string};
type GeneratedPackingEvent=Pick<EventData,'service'|'beerBarPlan'> & {generatedPackingChecks?:Record<string,number>};
const generatedKey=(name:string,unit:string)=>JSON.stringify(['beer',name,unit]);

/** Automatic entries never replace or mutate editable packing rows. Checks apply to an exact quantity. */
export function generatedPacking(event:GeneratedPackingEvent):GeneratedPackingItem[]{
 if(getPreset(event.service)!==beer)return [];
 const rows=new Map<string,GeneratedPackingItem>();
 for(const item of beerBarPacking(normalizeBeerBarPlan(event.beerBarPlan))){
  if(!Number.isFinite(item.quantity)||item.quantity<=0)continue;
  const key=generatedKey(item.name,item.unit);
  const existing=rows.get(key);
  if(existing)existing.quantity+=item.quantity;
  else rows.set(key,{...item,key});
 }
 const checks=event.generatedPackingChecks;
 return [...rows.values()].map(item=>({...item,done:checks?.[item.key]===item.quantity}));
}

/** On source changes, forget removed or changed rows so a later repeat cannot restore a stale check. */
export function pruneGeneratedPackingChecks(event:GeneratedPackingEvent):Record<string,number>{
 return Object.fromEntries(generatedPacking(event).filter(item=>item.done).map(item=>[item.key,item.quantity]));
}
