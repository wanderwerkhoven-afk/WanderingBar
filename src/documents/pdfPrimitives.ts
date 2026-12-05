const pageWidth=595.28,pageHeight=841.89;
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
// Windows-1252 for Helvetica/WinAnsi. Common Dutch accents and punctuation
// are retained; controls are removed and unsupported glyphs are replaced.
const special:Record<number,number>={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
export const esc=(s:string)=>Array.from(clean(s).normalize('NFC')).map(c=>{
 const n=c.codePointAt(0)!;return String.fromCharCode(special[n]??(n>=32&&n<=255?n:63));
}).join('').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
const bytes=(s:string)=>Uint8Array.from(s,c=>c.charCodeAt(0));
// Conservative glyph-width estimates, with extra room for wide letters.
// Long words are split too, so arbitrarily long recipe lines cannot clip.
const width=(s:string,size:number)=>Array.from(s).reduce((sum,c)=>sum+(/[WMwm@%]/.test(c)?1:/[ilI.,:;!| ']/.test(c)?0.38:0.72)*size,0);
export function wrap(s:string,maxWidth:number,size:number):string[]{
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
export function serializePdf(pages:string[][]):Uint8Array{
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

