/** Keep all text visible without overwriting a user's manually resized height. */
export function fitCatalogTextarea(field: HTMLTextAreaElement): void {
 const computed=getComputedStyle(field);
 const pixels=(value:string)=>Number.parseFloat(value)||0;
 const border=pixels(computed.borderTopWidth)+pixels(computed.borderBottomWidth);
 const padding=pixels(computed.paddingTop)+pixels(computed.paddingBottom);
 const lineHeight=pixels(computed.lineHeight);
 const minimum=field.rows*lineHeight+padding+border;
 const previousHeight=field.style.height,previousOverflow=field.style.overflowY;
 // Measure the intrinsic text height rather than the current (possibly enlarged) box.
 field.style.minHeight='0px';
 field.style.height='0px';
 field.style.overflowY='hidden';
 const naturalHeight=field.scrollHeight+border;
 field.style.height=previousHeight;
 field.style.overflowY=previousOverflow;
 field.style.minHeight=Math.ceil(Math.max(minimum,naturalHeight))+'px';
}
