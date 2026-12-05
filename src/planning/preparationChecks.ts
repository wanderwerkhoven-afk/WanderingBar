import {parseEventDate} from '../eventDates.ts';
import type {EventData} from '../types/event';

export type PreparationTarget='details'|'menu'|'buy'|'make'|'check'|'packing'|'schedule'|'actions';
export type PreparationCheck={target:PreparationTarget;label:string;detail?:string};
type PreparationInputs={
 menuRequired:boolean;menuReady:boolean;
 purchaseRows:ReadonlyArray<{category:'buy'|'make'|'check'}>;
 generatedPacking:ReadonlyArray<{done:boolean}>;
};
const countLabel=(n:number,singular:string,plural:string)=>n+' '+(n===1?singular:plural);

/** Top-level preparation blockers; checking off unrelated tasks never hides another blocker. */
export function getPreparationChecks(event:EventData,inputs:PreparationInputs):PreparationCheck[]{
 const checks:PreparationCheck[]=[];
 const missingDetails=[
  !parseEventDate(event.date)&&'datum',
  !event.address?.trim()&&'adres',
  !event.start?.trim()&&'starttijd',
 ].filter(Boolean);
 if(missingDetails.length)checks.push({target:'details',label:'Eventdetails aanvullen',detail:missingDetails.join(', ')});
 if(inputs.menuRequired&&!inputs.menuReady)checks.push({target:'menu',label:'Drankselectie en aantallen afronden'});
 for(const target of ['check','buy','make'] as const){
  const n=inputs.purchaseRows.filter(row=>row.category===target).length;
  if(n)checks.push({target,label:countLabel(n,'product','producten')+({check:' controleren',buy:' inkopen',make:' zelf maken'}[target])});
 }
 const packing=(event.packing??[]).filter(row=>row.quantity>0);
 const toPack=packing.filter(row=>!row.done).length+inputs.generatedPacking.filter(row=>!row.done).length;
 if(toPack)checks.push({target:'packing',label:countLabel(toPack,'paklijstregel','paklijstregels')+' afvinken'});
 else if(!packing.length&&!inputs.generatedPacking.length)checks.push({target:'packing',label:'Paklijst samenstellen'});
 const schedule=(event.schedule??[]).filter(row=>row.title.trim());
 const withoutTime=schedule.filter(row=>!row.time.trim()).length;
 if(!schedule.length)checks.push({target:'schedule',label:'Draaiboek samenstellen'});
 else if(withoutTime)checks.push({target:'schedule',label:countLabel(withoutTime,'tijdstip','tijdstippen')+' invullen in het draaiboek'});
 const openActions=(event.tasks??[]).filter(row=>!row.done&&row.title.trim()).length;
 if(openActions)checks.push({target:'actions',label:countLabel(openActions,'actie','acties')+' afronden'});
 return checks;
}
