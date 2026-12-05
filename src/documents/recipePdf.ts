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
 const bottom=53,left=42,right=553,columnGap=21,columnWidth=(right-left-columnGap)/2;
 const columnX=[left,left+columnWidth+columnGap],amountOffset=165;
 const text=(s:string,x:number,baseline:number,size=10,bold=false,color='0.17 0.12 0.09')=>page.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm ('+esc(s)+') Tj ET');
 const rule=(baseline:number,x=left,end=right)=>page.push('0.86 0.82 0.77 RG 0.5 w '+x+' '+baseline+' m '+end+' '+baseline+' l S');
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
 type Line={name?:string;amount?:string;heading?:boolean;notice?:boolean;height:number};
 const cards=rows.map(row=>{
  const lines:Line[]=wrap(row.name,columnWidth,12).map(name=>({name,heading:true,height:15}));
  for(const item of row.ingredients){
   const names=wrap(item.name,amountOffset-15,10);
   const amounts=wrap(item.amount,columnWidth-amountOffset-4,10);
   for(let i=0;i<Math.max(names.length,amounts.length);i++)lines.push({name:names[i],amount:amounts[i],height:12});
  }
  if(!row.ingredients.length)lines.push({name:'Geen ingrediënten vastgelegd.',notice:true,height:12});
  return {row,lines,height:lines.reduce((sum,line)=>sum+line.height,0),position:0};
 });
 startPage();
 // Match the menu grid: 1 left, 2 right, then 3 left, 4 right.
 // Keep each pair together when it fits; unusually long cards flow onto new pages.
 for(let index=0;index<cards.length;index+=2){
  const pair=cards.slice(index,index+2);
  const pairHeight=Math.max(...pair.map(card=>card.height))+15;
  if(y<top&&y-Math.min(pairHeight,top-bottom)<bottom)startPage();
  while(pair.some(card=>card.position<card.lines.length)){
   const rowY=y;
   let lowest=rowY;
   for(const [column,card] of pair.entries()){
    if(card.position>=card.lines.length)continue;
    const x=columnX[column];let cursor=rowY;
    if(card.position>0){
     const label=wrap(card.row.name,columnWidth,11)[0];
     const continuation=wrap(label+' (vervolg)',columnWidth,11);
     for(const line of continuation){text(line,x,cursor,11,true);cursor-=14}
    }
    while(card.position<card.lines.length&&cursor>=bottom){
     const line=card.lines[card.position++];
     if(line.name)text(line.name,x+(line.heading?0:5),cursor,line.heading?12:line.notice?9:10,!!line.heading,line.notice?'0.38 0.32 0.28':undefined);
     if(line.amount)text(line.amount,x+amountOffset,cursor,10,true);
     cursor-=line.height;
    }
    rule(cursor+4,x,x+columnWidth);
    lowest=Math.min(lowest,cursor);
   }
   y=lowest-15;
   if(pair.some(card=>card.position<card.lines.length))startPage();
  }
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
