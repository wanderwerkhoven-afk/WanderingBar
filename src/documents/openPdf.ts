/** Open a PDF in the browser viewer without forcing a file download. */
export function openPdf(data:Uint8Array):void{
 const url=URL.createObjectURL(new Blob([new Uint8Array(data)],{type:'application/pdf'}));
 // A direct user gesture opens the viewer; noopener preserves the dashboard.
 const link=document.createElement('a');
 link.href=url;
 link.target='_blank';
 link.rel='noopener noreferrer';
 document.body.appendChild(link);
 try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
