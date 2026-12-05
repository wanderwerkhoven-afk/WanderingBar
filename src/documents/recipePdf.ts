import type {MenuEntry} from '../data/menuCatalog';
import {formatEventDate} from '../eventDates.ts';
import {esc,wrap,serializePdf} from './pdfPrimitives.ts';

type RecipeEvent={title:string;date:string};
type RecipeRow={name:string;type:MenuEntry['type'];ingredients:{name:string;amount:string}[]};
const quantityFormat=new Intl.NumberFormat('nl-NL',{maximumFractionDigits:6});

/** Keep the event menu order, not the currently visible catalog filter. */
export function selectRecipeEntries(selectedNames:string[],catalog:MenuEntry[]):MenuEntry[]{
 const entries=new Map(catalog.map(entry=>[entry.name,entry]));
 return [...new Set(selectedNames)].flatMap(name=>{const entry=entries.get(name);return entry?[entry]:[]});
}
export function recipeRows(entries:MenuEntry[]):RecipeRow[]{
 return entries.map(entry=>({name:entry.name,type:entry.type,ingredients:(entry.ingredients||[]).map(([name,amount,unit])=>({
  name,
  amount:Number.isFinite(amount)?[quantityFormat.format(amount),unit].filter(Boolean).join(' '):'Hoeveelheid onbekend',
 }))}));
}

export function buildRecipePdf(event:RecipeEvent,entries:MenuEntry[]):Uint8Array{
 const rows=recipeRows(entries);
 if(!rows.some(row=>row.ingredients.length))throw new Error('Er zijn geen recepten met ingrediënten geselecteerd.');
 const pages:string[][]=[];let page:string[]=[];let y=0,top=0;
 const bottom=53;
 const text=(s:string,x:number,baseline:number,size=10,bold=false,color='0.17 0.12 0.09')=>page.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm ('+esc(s)+') Tj ET');
 const rule=(baseline:number)=>page.push('0.86 0.82 0.77 RG 0.5 w 42 '+baseline+' m 553 '+baseline+' l S');
 const startPage=()=>{
  page=[];pages.push(page);
  text('Recepten',42,798,19,true);
  text('WANDERING BAR',435,801,9,true,'0.42 0.27 0.17');
  const titles=wrap(event.title||'Evenement',511,11);
  const shown=titles.slice(0,3);if(titles.length>3)shown[2]+=' ...';
  let headerY=778;
  for(const title of shown){text(title,42,headerY,11,true);headerY-=13}
  text([formatEventDate(event.date),'Hoeveelheden per glas'].filter(Boolean).join('  |  '),42,headerY-1,9,false,'0.38 0.32 0.28');
  rule(headerY-10);y=headerY-29;top=y;
 };
 const heading=(row:RecipeRow,continued=false)=>{
  const lines=wrap(row.name+(continued?' (vervolg)':''),511,12);
  for(const line of lines){if(y<bottom)startPage();text(line,42,y,12,true);y-=15}
 };
 startPage();
 for(const row of rows){
  const ingredients=row.ingredients.map(item=>({names:wrap(item.name,365,10),amounts:wrap(item.amount,125,10)}));
  const headingHeight=wrap(row.name,511,12).length*15;
  const contentHeight=ingredients.length?ingredients.reduce((sum,item)=>sum+Math.max(item.names.length,item.amounts.length)*12,0):12;
  const height=headingHeight+contentHeight+11;
  if((height<=top-bottom&&y-height<bottom)||y-headingHeight-12<bottom)startPage();
  heading(row);
  if(!ingredients.length){text('Geen ingrediënten vastgelegd.',53,y,9,false,'0.38 0.32 0.28');y-=12}
  for(const item of ingredients){
   const count=Math.max(item.names.length,item.amounts.length);
   if(count*12<=top-bottom-30&&y-count*12<bottom){startPage();heading(row,true)}
   for(let i=0;i<count;i++){
    if(y<bottom){startPage();heading(row,true)}
    if(item.names[i])text(item.names[i],53,y,10);
    if(item.amounts[i])text(item.amounts[i],428,y,10,true);
    y-=12;
   }
  }
  rule(y+4);y-=11;
 }
 for(const [index,commands] of pages.entries()){
  page=commands;rule(43);text('Wandering Bar  |  Recepturen per glas',42,29,8,false,'0.42 0.36 0.31');
  text('Pagina '+(index+1)+' / '+pages.length,481,29,8);
 }
 return serializePdf(pages);
}

export function downloadRecipePdf(event:RecipeEvent,entries:MenuEntry[]):void{
 const data=buildRecipePdf(event,entries);
 const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});const url=URL.createObjectURL(blob);
 const slug=event.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90)||'evenement';
 const link=document.createElement('a');link.href=url;link.download='Wandering-Bar-Recepten-'+slug+'.pdf';
 document.body.appendChild(link);try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
