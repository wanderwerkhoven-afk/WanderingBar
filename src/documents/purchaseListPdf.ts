import type {Item} from '../types/inventory';
import type {PurchaseLine} from '../planning/purchaseLines';
import {matchItem} from '../planning/purchaseLines.ts';
import {formatEventDate} from '../eventDates.ts';

type PurchaseListEvent={title:string;date:string;purchaseMargin?:number};
type PurchaseListRow={name:string;amount:string;recipe:string};
const quantityFormat=new Intl.NumberFormat('nl-NL',{maximumFractionDigits:1});

/** Use the exact computed event requirement (not the package count or shortage).
 * Recipes come only from the resolved inventory item, not a guessed recipe. */
export function purchaseListRows(lines:PurchaseLine[],items:Item[]):PurchaseListRow[]{
 return lines.filter(line=>Number.isFinite(line.amount)&&line.amount>0).map(line=>({
  name:line.name,
  amount:quantityFormat.format(line.amount)+' '+line.unit,
  recipe:matchItem(line.name,items,line.inventoryItemId)?.recipe?.trim()||'',
 }));
}

const pageWidth=595.28,pageHeight=841.89,bottom=53;
// Compact, printable A4 checklist: keep a full-size pen-friendly checkbox,
// but use tighter text leading and just a small gap between product groups.
const productSize=10,productStep=12,recipeSize=9,recipeStep=11,rowGap=4;
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
// Windows-1252 for Helvetica/WinAnsi. Common Dutch accents and punctuation
// are retained; controls are removed and unsupported glyphs are replaced.
const special:Record<number,number>={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
const esc=(s:string)=>Array.from(clean(s).normalize('NFC')).map(c=>{
 const n=c.codePointAt(0)!;return String.fromCharCode(special[n]??(n>=32&&n<=255?n:63));
}).join('').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
const bytes=(s:string)=>Uint8Array.from(s,c=>c.charCodeAt(0));
// Conservative glyph-width estimates, with extra room for wide letters.
// Long words are split too, so arbitrarily long recipe lines cannot clip.
const width=(s:string,size:number)=>Array.from(s).reduce((sum,c)=>sum+(/[WMwm@%]/.test(c)?1:/[ilI.,:;!| ']/.test(c)?0.38:0.72)*size,0);
function wrap(s:string,maxWidth:number,size:number):string[]{
 const rows:string[]=[];let row='';
 for(const word of clean(s).split(' ')){
  if(!word)continue;
  if(width([row,word].filter(Boolean).join(' '),size)<=maxWidth){row=[row,word].filter(Boolean).join(' ');continue}
  if(row){rows.push(row);row=''}
  for(const c of word){if(row&&width(row+c,size)>maxWidth){rows.push(row);row=''}row+=c}
 }
 if(row)rows.push(row);
 return rows.length?rows:[''];
}
function serializePdf(pages:string[][]):Uint8Array{
 const objects:string[]=['','<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 const pageIds:number[]=[];
 for(const page of pages){
  const stream=page.join('\n')+'\n';const contentId=objects.length;
  objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
  const pageId=objects.length;objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pageWidth+' '+pageHeight+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+contentId+' 0 R >>');pageIds.push(pageId);
 }
 objects[2]='<< /Type /Pages /Count '+pageIds.length+' /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] >>';
 let pdf='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const offsets=[0];
 for(let i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const xref=pdf.length;pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let i=1;i<objects.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
 return bytes(pdf+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
}

/** Pure A4 writer; each product has one printable, empty vector checkbox.
 * Normal product/recipe groups stay together. Oversized recipes continue
 * across pages without duplicating the checkbox or dropping recipe text. */
export function buildPurchaseListPdf(event:PurchaseListEvent,lines:PurchaseLine[],items:Item[]):Uint8Array{
 const rows=purchaseListRows(lines,items);
 if(!rows.length)throw new Error('Er zijn nog geen producten met een benodigde hoeveelheid.');
 const pages:string[][]=[];let page:string[]=[];let y=0,top=0;
 const text=(s:string,x:number,baseline:number,size=10,bold=false,color='0.17 0.12 0.09')=>page.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm ('+esc(s)+') Tj ET');
 const rule=(baseline:number)=>page.push('0.86 0.82 0.77 RG 0.5 w 42 '+baseline+' m 553 '+baseline+' l S');
 const startPage=()=>{
  page=[];pages.push(page);
  text('WANDERING BAR',435,801,9,true,'0.42 0.27 0.17');
  text('Inkooplijst',42,798,19,true);
  const titleLines=wrap(event.title||'Evenement',511,11);
  // Event title is repeated on every page; the checklist never loses vertical space to an unbounded header.
  const visibleTitle=titleLines.slice(0,3);
  if(titleLines.length>3)visibleTitle[2]+=' ...';
  let headerY=778;
  for(const title of visibleTitle){text(title,42,headerY,11,true);headerY-=13}
  const margin=event.purchaseMargin??0;
  text([formatEventDate(event.date),'Totale benodigde hoeveelheid (incl. '+quantityFormat.format(margin)+'% inkoopmarge)'].filter(Boolean).join('  |  '),42,headerY-1,8.5,false,'0.38 0.32 0.28');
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

export function downloadPurchaseListPdf(event:PurchaseListEvent,lines:PurchaseLine[],items:Item[]):void{
 const data=buildPurchaseListPdf(event,lines,items);
 const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});const url=URL.createObjectURL(blob);
 const slug=event.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90)||'evenement';
 const link=document.createElement('a');link.href=url;link.download='Wandering-Bar-Inkooplijst-'+slug+'.pdf';
 document.body.appendChild(link);try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
