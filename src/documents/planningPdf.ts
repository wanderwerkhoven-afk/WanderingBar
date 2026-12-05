import type {EventData} from '../types/event';
import {orderedEventSchedule} from '../planning/eventSchedule.ts';
import {formatEventDate} from '../eventDates.ts';
import {esc,wrap,serializePdf} from './pdfPrimitives.ts';

type PlanningEvent=Pick<EventData,'title'|'date'|'service'|'guests'|'arrival'|'start'|'end'|'departure'|'city'|'address'|'logisticsNotes'|'staff'|'schedule'>;
type PlanningRow={label:string;value:string;detail?:string;done?:boolean};
type PlanningSection={title:string;rows:PlanningRow[]};
const valueOrDash=(value?:string)=>value?.trim()||'—';

export function planningSections(event:PlanningEvent):PlanningSection[]{
 return [
  {title:'Planning & logistiek',rows:[
   {label:'Dienst',value:valueOrDash(event.service)},
   {label:'Gasten',value:String(event.guests)},
   {label:'Aankomst',value:valueOrDash(event.arrival)},
   {label:'Start evenement',value:valueOrDash(event.start)},
   {label:'Einde evenement',value:valueOrDash(event.end)},
   {label:'Vertrek',value:valueOrDash(event.departure)},
   {label:'Locatie',value:valueOrDash(event.city)},
   {label:'Adres',value:valueOrDash(event.address)},
   {label:'Logistieke opmerkingen',value:valueOrDash(event.logisticsNotes)},
  ]},
  {title:'Personeel',rows:(event.staff||[]).map(person=>({
   label:[valueOrDash(person.start),valueOrDash(person.end)].join(' – '),
   value:valueOrDash(person.name),
   detail:person.role?.trim()||undefined,
  }))},
  {title:'Draaiboek',rows:orderedEventSchedule(event).map(activity=>({
   label:valueOrDash(activity.time),
   value:activity.title?.trim()||'Activiteit',
   detail:activity.description?.trim()||undefined,
   done:activity.done,
  }))},
 ];
}

export function buildPlanningPdf(event:PlanningEvent):Uint8Array{
 const sections=planningSections(event);
 const pages:string[][]=[];let page:string[]=[];let y=0,top=0;
 const left=42,right=553,bottom=53,step=12,gap=4;
 const text=(s:string,x:number,baseline:number,size=10,bold=false,color='0.17 0.12 0.09')=>page.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm ('+esc(s)+') Tj ET');
 const rule=(baseline:number)=>page.push('0.86 0.82 0.77 RG 0.5 w '+left+' '+baseline+' m '+right+' '+baseline+' l S');
 const startPage=()=>{
  page=[];pages.push(page);
  text('Eventplanning',left,798,19,true);
  text('WANDERING BAR',435,801,9,true,'0.42 0.27 0.17');
  const titles=wrap(event.title||'Evenement',511,11),shown=titles.slice(0,3);
  if(titles.length>3)shown[2]+=' ...';
  let headerY=778;
  for(const title of shown){text(title,left,headerY,11,true);headerY-=13}
  text(formatEventDate(event.date),left,headerY-1,9,false,'0.38 0.32 0.28');
  rule(headerY-10);y=headerY-29;top=y;
 };
 const sectionHeading=(title:string)=>{
  text(title,left,y,13,true,'0.42 0.27 0.17');y-=19;
 };
 const lines=(value:string,width:number,size=10)=>value.split(/\r\n|\n|\r/).flatMap(line=>wrap(line,width,size));
 const rowLayout=(row:PlanningRow)=>{
  const labels=lines(row.label,138,10),values=lines(row.value,351,10);
  const details=row.detail?lines(row.detail,351,9):[];
  if(row.done)details.push('Afgerond');
  const mainCount=Math.max(labels.length,values.length),count=mainCount+details.length;
  return {labels,values,details,mainCount,count,height:count*step+gap};
 };
 startPage();
 for(const section of sections){
  const layouts=section.rows.map(rowLayout);
  const firstHeight=layouts[0]?.height??step+gap;
  if(y<top&&y-bottom<Math.min(19+firstHeight,top-bottom))startPage();
  sectionHeading(section.title);
  if(!layouts.length){
   text(section.title==='Personeel'?'Nog geen personeel ingepland.':'Nog geen activiteiten gepland.',left,y,10,false,'0.38 0.32 0.28');y-=step+gap;
  }
  for(const {labels,values,details,mainCount,count,height} of layouts){
   if(y<top-19&&y-bottom<Math.min(height,top-bottom-19)){
    startPage();sectionHeading(section.title+' (vervolg)');
   }
   for(let i=0;i<count;i++){
    if(y<bottom){startPage();sectionHeading(section.title+' (vervolg)')}
    if(i<mainCount){
     if(labels[i])text(labels[i],left,y,10,true);
     if(values[i])text(values[i],190,y,10,section.title!=='Planning & logistiek');
    }else if(details[i-mainCount])text(details[i-mainCount],190,y,9,false,'0.38 0.32 0.28');
    y-=step;
   }
   rule(y+5);y-=gap;
  }
  y-=13;
 }
 for(const [index,commands] of pages.entries()){
  page=commands;rule(43);text('Wandering Bar  |  Eventplanning',left,29,8,false,'0.42 0.36 0.31');
  text('Pagina '+(index+1)+' / '+pages.length,481,29,8);
 }
 return serializePdf(pages);
}

export function downloadPlanningPdf(event:PlanningEvent):void{
 const data=buildPlanningPdf(event);
 const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});const url=URL.createObjectURL(blob);
 const slug=event.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90)||'evenement';
 const link=document.createElement('a');link.href=url;link.download='Wandering-Bar-Planning-'+slug+'.pdf';
 document.body.appendChild(link);try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
