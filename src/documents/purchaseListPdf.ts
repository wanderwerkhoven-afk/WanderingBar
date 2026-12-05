import type {Item} from '../types/inventory';
import {inventoryRecipeText} from '../data/inventoryRecipes.ts';
import type {PurchaseLine} from '../planning/purchaseLines';
import {matchItem} from '../planning/purchaseLines.ts';
import {formatEventDate} from '../eventDates.ts';
import {esc,wrap,serializePdf} from './pdfPrimitives.ts';

type PurchaseListEvent={title:string;date:string;purchaseMargin?:number};
export type PurchaseListPdfOptions={title?:string;subtitle?:string;fileLabel?:string;noteForLine?:(line:PurchaseLine)=>string};
type PurchaseListRow={name:string;amount:string;recipe:string};
const quantityFormat=new Intl.NumberFormat('nl-NL',{maximumFractionDigits:6});

/** Use the exact computed event requirement (not the package count or shortage).
 * Recipes come only from the resolved inventory item, not a guessed recipe. */
export function purchaseListRows(lines:PurchaseLine[],items:Item[],options:PurchaseListPdfOptions={}):PurchaseListRow[]{
 return lines.filter(line=>Number.isFinite(line.amount)&&line.amount>0).map(line=>({
  name:line.name,
  amount:quantityFormat.format(line.amount)+' '+line.unit,
  recipe:[options.noteForLine?.(line),purchaseRecipeText(line,items)].filter(Boolean).join('\n'),
 }));
}

function purchaseRecipeText(line:PurchaseLine,items:Item[]):string{
 const item=matchItem(line.name,items,line.inventoryItemId);
 if(line.recipeProduction){
  const ingredients=line.recipeProduction.ingredients.map(row=>row.name+' – '+quantityFormat.format(row.amount)+' '+row.unit);
  return ['Zelf maken: '+quantityFormat.format(line.shortage!)+' '+line.unit,...ingredients,item?.recipe?.trim()?'Bereiding / opgeslagen recepttekst (receptbasis):\n'+item.recipe.trim():''].filter(Boolean).join('\n');
 }
 const basis=inventoryRecipeText(item,items);
 if(line.recipeIssue)return [line.recipeIssue,basis].filter(Boolean).join('\n');
 if(item?.recipeIngredients?.length&&line.shortage===0)return 'Voldoende voorraad; geen productie nodig.';
 return basis;
}
const bottom=53;
// Compact, printable A4 checklist: keep a full-size pen-friendly checkbox,
// but use tighter text leading and just a small gap between product groups.
const productSize=10,productStep=12,recipeSize=9,recipeStep=11,rowGap=4;
/** Pure A4 writer; each product has one printable, empty vector checkbox.
 * Normal product/recipe groups stay together. Oversized recipes continue
 * across pages without duplicating the checkbox or dropping recipe text. */
export function buildPurchaseListPdf(event:PurchaseListEvent,lines:PurchaseLine[],items:Item[],options:PurchaseListPdfOptions={}):Uint8Array{
 const rows=purchaseListRows(lines,items,options);
 if(!rows.length)throw new Error('Er zijn nog geen producten met een benodigde hoeveelheid.');
 const pages:string[][]=[];let page:string[]=[];let y=0,top=0;
 const text=(s:string,x:number,baseline:number,size=10,bold=false,color='0.17 0.12 0.09')=>page.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm ('+esc(s)+') Tj ET');
 const rule=(baseline:number)=>page.push('0.86 0.82 0.77 RG 0.5 w 42 '+baseline+' m 553 '+baseline+' l S');
 const startPage=()=>{
  page=[];pages.push(page);
  text('WANDERING BAR',435,801,9,true,'0.42 0.27 0.17');
  text(options.title||'Inkooplijst',42,798,19,true);
  const titleLines=wrap(event.title||'Evenement',511,11);
  // Event title is repeated on every page; the checklist never loses vertical space to an unbounded header.
  const visibleTitle=titleLines.slice(0,3);
  if(titleLines.length>3)visibleTitle[2]+=' ...';
  let headerY=778;
  for(const title of visibleTitle){text(title,42,headerY,11,true);headerY-=13}
  const margin=event.purchaseMargin??0;
  text([formatEventDate(event.date),options.subtitle||'Totale benodigde hoeveelheid (incl. '+quantityFormat.format(margin)+'% inkoopmarge)'].filter(Boolean).join('  |  '),42,headerY-1,8.5,false,'0.38 0.32 0.28');
  rule(headerY-10);
  text('PRODUCT',66,headerY-22,8.5,true,'0.42 0.27 0.17');text('NODIG',435,headerY-22,8.5,true,'0.42 0.27 0.17');
  rule(headerY-27);y=headerY-39;top=y;
 };
 startPage();
 for(const row of rows){
  const names=wrap(row.name,345,productSize);
  const amounts=wrap(row.amount,115,productSize);
  const recipeLines=row.recipe.split(/\r\n|\n|\r/).filter(s=>s.trim()).flatMap(s=>wrap(s.trim().replace(/^=\s*/,''),449,recipeSize).map((line,i)=>({line,first:i===0})));
  const headingHeight=Math.max(names.length,amounts.length)*productStep;
  const rowHeight=headingHeight+recipeLines.length*recipeStep+rowGap;
  if((rowHeight<=top-bottom&&y-rowHeight<bottom)||(y-headingHeight-rowGap<bottom))startPage();
  // Keep names/quantities readable; the checkbox is on the first line only.
  const count=Math.max(names.length,amounts.length);
  for(let i=0;i<count;i++){
   if(y<bottom){startPage()}
   if(i===0)page.push('0.23 0.19 0.16 RG 0.9 w 43 '+(y-2)+' 11 11 re S');
   if(names[i])text(names[i],66,y,productSize,true);
   if(amounts[i])text(amounts[i],435,y,productSize,true);
   y-=productStep;
  }
  for(const recipe of recipeLines){
   if(y<bottom){
    startPage();
    for(const line of wrap(row.name+' (recept vervolg)',475,recipeSize)){if(y<bottom)startPage();text(line,66,y,recipeSize,true);y-=recipeStep}
   }
   if(recipe.first)text('=',79,y,recipeSize,false,'0.42 0.27 0.17');
   text(recipe.line,96,y,recipeSize,false,'0.32 0.28 0.25');y-=recipeStep;
  }
  rule(y+5);y-=rowGap;
 }
 for(const [index,commands] of pages.entries()){
  page=commands;rule(43);text('Wandering Bar  |  Afvinken na controle of gereedmaken',42,29,8,false,'0.42 0.36 0.31');
  text('Pagina '+(index+1)+' / '+pages.length,481,29,8);
 }
 return serializePdf(pages);
}

export function downloadPurchaseListPdf(event:PurchaseListEvent,lines:PurchaseLine[],items:Item[],options:PurchaseListPdfOptions={}):void{
 const data=buildPurchaseListPdf(event,lines,items,options);
 const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});const url=URL.createObjectURL(blob);
 const slug=event.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90)||'evenement';
 const link=document.createElement('a');link.href=url;link.download='Wandering-Bar-'+(options.fileLabel||'Inkooplijst')+'-'+slug+'.pdf';
 document.body.appendChild(link);try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
