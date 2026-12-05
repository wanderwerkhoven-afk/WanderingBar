import type {PackingItem} from '../types/event';
import type {Item} from '../types/inventory';
import {indexPackingInventory,packingItemName} from '../planning/inventoryPacking.ts';
import {formatEventDate} from '../eventDates.ts';
import {esc,wrap,serializePdf} from './pdfPrimitives.ts';

type PackingListEvent={title:string;date:string;service?:string};
type PackingListRow={name:string;amount:string;done:boolean;section:'Uit de bierplanning'|'Uit de workshopplanning'|'Paklijst'};
const quantityFormat=new Intl.NumberFormat('nl-NL',{maximumFractionDigits:6});

/** Export the same names, quantities, units and order as the event tab. */
export function packingListRows(packing:readonly PackingItem[],automatic:readonly PackingItem[],items:readonly Item[],automaticSection:Exclude<PackingListRow['section'],'Paklijst'>='Uit de bierplanning'):PackingListRow[]{
 const inventory=indexPackingInventory(items);
 const valid=(row:PackingItem)=>Number.isFinite(row.quantity)&&row.quantity>0;
 const amount=(row:PackingItem)=>[quantityFormat.format(row.quantity),row.unit].filter(Boolean).join(' ');
 return [
  ...automatic.filter(valid).map((row):PackingListRow=>({name:row.name,amount:amount(row),done:row.done,section:automaticSection})),
  ...packing.filter(valid).map((row):PackingListRow=>({name:packingItemName(row,inventory),amount:amount(row),done:row.done,section:'Paklijst'})),
 ];
}

export function buildPackingListPdf(event:PackingListEvent,rows:readonly PackingListRow[]):Uint8Array{
 if(!rows.length)throw new Error('Er zijn nog geen artikelen met een positief aantal op de paklijst.');
 const pages:string[][]=[]; let page:string[]=[]; let y=0,top=0;
 const bottom=53,step=12,gap=4;
 const text=(s:string,x:number,baseline:number,size=10,bold=false,color='0.17 0.12 0.09')=>page.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm ('+esc(s)+') Tj ET');
 const rule=(baseline:number)=>page.push('0.86 0.82 0.77 RG 0.5 w 42 '+baseline+' m 553 '+baseline+' l S');
 let section:PackingListRow['section']|undefined;
 const grouped=rows.some(row=>row.section!=='Paklijst');
 const startPage=()=>{
  page=[];pages.push(page);section=undefined;
  text('Paklijst',42,798,19,true);
  text('WANDERING BAR',435,801,9,true,'0.42 0.27 0.17');
  const titles=wrap(event.title||'Evenement',511,11),shown=titles.slice(0,3);
  if(titles.length>3)shown[2]+=' ...';
  let headerY=778;
  for(const title of shown){text(title,42,headerY,11,true);headerY-=13}
  text([formatEventDate(event.date),rows.filter(row=>row.done).length+' van '+rows.length+' ingepakt'].filter(Boolean).join('  |  '),42,headerY-1,8.5,false,'0.38 0.32 0.28');
  rule(headerY-10);
  text('ARTIKEL',66,headerY-22,8.5,true,'0.42 0.27 0.17');
  text('AANTAL',435,headerY-22,8.5,true,'0.42 0.27 0.17');
  rule(headerY-27);y=headerY-39;top=y;
 };
 const showSection=(value:PackingListRow['section'])=>{
  if(section===value)return;
  if(grouped){text(value==='Paklijst'?'Handmatig toegevoegd':value,42,y,9,true,'0.42 0.27 0.17');y-=16}
  section=value;
 };
 startPage();
 for(const row of rows){
  const names=wrap(row.name,345,10),amounts=wrap(row.amount,115,10);
  const count=Math.max(names.length,amounts.length),height=count*step+gap;
  const sectionHeight=!grouped||section===row.section?0:16;
  if(y<top&&y-bottom<Math.min(height+sectionHeight,top-bottom))startPage();
  if(y-bottom<(grouped&&section!==row.section?16:0))startPage();
  showSection(row.section);
  for(let i=0;i<count;i++){
   if(y<bottom){startPage();showSection(row.section)}
   if(i===0){
    page.push('0.23 0.19 0.16 RG 0.9 w 43 '+(y-2)+' 11 11 re S');
    if(row.done)page.push('0.23 0.19 0.16 RG 1.2 w 45 '+(y+3)+' m 47.5 '+y+' l 52 '+(y+7)+' l S');
   }
   if(names[i])text(names[i],66,y,10,true);
   if(amounts[i])text(amounts[i],435,y,10,true);
   y-=step;
  }
  rule(y+5);y-=gap;
 }
 for(const [index,commands] of pages.entries()){
  page=commands;rule(43);text('Wandering Bar  |  Afvinken na inpakken',42,29,8,false,'0.42 0.36 0.31');
  text('Pagina '+(index+1)+' / '+pages.length,481,29,8);
 }
 return serializePdf(pages);
}

export function downloadPackingListPdf(event:PackingListEvent,rows:readonly PackingListRow[]):void{
 const data=buildPackingListPdf(event,rows);
 const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});const url=URL.createObjectURL(blob);
 const slug=event.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90)||'evenement';
 const link=document.createElement('a');link.href=url;link.download='Wandering-Bar-Paklijst-'+slug+'.pdf';
 document.body.appendChild(link);try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
