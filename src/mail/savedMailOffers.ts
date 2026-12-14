import type {EventData} from '../types/event';
import type {CateringQuote} from '../planning/cateringDocuments';
import type {WorkshopQuote} from '../planning/workshopQuotes';
import type {CustomQuote} from '../planning/customDocuments';
import type {MailOfferContext,MailRow,MailDraft,MailContent} from './mailModel';
const euros=(value:number)=>new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR'}).format(value);
const vatRows=(vat?:{subtotal:number;vat9:number;vat21:number;vat0:number;vatTotal:number;totalIncludingVat:number}):MailRow[]=>vat?[{label:'Subtotaal excl. btw',value:euros(vat.subtotal)},...(vat.vat9?[{label:'Btw 9%',value:euros(vat.vat9)}]:[]),...(vat.vat21?[{label:'Btw 21%',value:euros(vat.vat21)}]:[]),...(vat.vat0?[{label:'Btw 0%',value:euros(vat.vat0)}]:[]),{label:'Totaal incl. btw',value:euros(vat.totalIncludingVat)}]:[];
const offerBase=(event:EventData,kind:MailOfferContext['kind'],id:string,client:string,validUntil:string,proposalRows:MailRow[],priceRows:MailRow[]):MailOfferContext=>({eventId:String(event.id),kind,quoteId:id,client,validUntil,proposalRows,priceRows,contactName:event.contact||'',recipientEmail:event.contactEmail||''});
export const cateringMailOffer=(event:EventData,q:CateringQuote)=>{const proposalRows:MailRow[]=[{label:'Cocktails',value:String(q.plan.cocktails)},...(q.classicCount?[{label:'Classic cocktails',value:String(q.classicCount)}]:[]),...(q.signatureCount?[{label:'Signature cocktails',value:String(q.signatureCount)}]:[]),...(q.plan.secondBartender? [{label:'Tweede bartender',value:'Inbegrepen'}]:[])];if(q.notes)proposalRows.push({label:'Opmerking',value:q.notes});const priceRows:MailRow[]=[{label:'Barservice',value:euros(q.barTotal)},...(q.classicTotal?[{label:'Classic cocktails',value:euros(q.classicTotal)}]:[]),...(q.signatureTotal?[{label:'Signature cocktails',value:euros(q.signatureTotal)}]:[]),...(q.secondBartenderTotal?[{label:'Tweede bartender',value:euros(q.secondBartenderTotal)}]:[]),...(q.travelCost?[{label:'Reiskosten',value:euros(q.travelCost)}]:[]),...vatRows(q.vat)];if(!q.vat)priceRows.push({label:'Totaal excl. btw',value:euros(q.total)});return offerBase(event,'catering',q.id,q.client,q.validUntil,proposalRows,priceRows)};
export const workshopMailOffer=(event:EventData,q:WorkshopQuote)=>{const proposalRows:MailRow[]=[{label:'Workshop',value:q.packageName},{label:'Deelnemers',value:String(q.guests)},{label:'Cocktails',value:q.cocktails.join(', ')}];if(q.notes)proposalRows.push({label:'Opmerking',value:q.notes});const priceRows:MailRow[]=[{label:'Cocktailworkshop',value:euros(q.workshopTotal)},...(q.travelCost?[{label:'Reiskosten',value:euros(q.travelCost)}]:[]),...vatRows(q.vat)];if(!q.vat)priceRows.push({label:'Totaal excl. btw',value:euros(q.total)});return offerBase(event,'workshop',q.id,q.client,q.validUntil,proposalRows,priceRows)};
export const customMailOffer=(event:EventData,q:CustomQuote)=>{const proposalRows:MailRow[]=[...q.lines.map(line=>({label:line.description,value:String(line.quantity)+' × '+euros(line.rate)})),...(q.notes?[{label:'Opmerking',value:q.notes}]:[])];const priceRows:MailRow[]=[...q.lines.map(line=>({label:line.description,value:euros(line.amount)})),...vatRows(q.vat)];if(!q.vat)priceRows.push({label:'Totaal excl. btw',value:euros(q.total)});return offerBase(event,'custom',q.id,q.client,q.validUntil,proposalRows,priceRows)};

export type SavedMailOffer={context:MailOfferContext;quote:CateringQuote|WorkshopQuote|CustomQuote;key:string;label:string};
export function savedMailOffers(event?:EventData):SavedMailOffer[]{
 if(!event)return [];
 const entry=(context:MailOfferContext,quote:SavedMailOffer['quote'],kindLabel:string):SavedMailOffer=>({context,quote,key:context.kind+':'+context.quoteId,label:kindLabel+' · '+quote.id+' · '+quote.createdAt+' · '+euros(quote.vat?.totalIncludingVat??quote.total)});
 return [
  ...(event.cateringQuotes||[]).map(q=>entry(cateringMailOffer(event,q),q,'Catering')),
  ...(event.workshopQuotes||[]).map(q=>entry(workshopMailOffer(event,q),q,'Workshop')),
  ...(event.customQuotes||[]).map(q=>entry(customMailOffer(event,q),q,'Maatwerk')),
 ].sort((a,b)=>b.quote.createdAt.localeCompare(a.quote.createdAt));
}
export function selectMailOffer(draft:MailDraft,event:EventData|undefined,offer?:SavedMailOffer):Partial<MailDraft>{
 const greeting=!event?.contact?.trim()&&/^(Hoi|Hi) \{\{contact_firstname\}\},$/.test(draft.content.greeting)?'Beste,':draft.content.greeting;
 const sameEvent=Boolean(event&&String(event.id)===draft.eventId);
 const content:MailContent={...draft.content,greeting,offerNumber:offer?.context.quoteId||'',offerClient:offer?.context.client||'',offerValidUntil:offer?.context.validUntil||'',offerProposalRows:offer?.context.proposalRows||[],offerPriceRows:offer?.context.priceRows||[],offerCtaUrl:''};
 return {eventId:event?String(event.id):'',to:sameEvent?draft.to||event?.contactEmail||'':event?.contactEmail||'',cc:sameEvent?draft.cc:'',bcc:sameEvent?draft.bcc:'',offerRef:offer?{kind:offer.context.kind,quoteId:offer.context.quoteId}:undefined,content};
}
export function offerMailContent(content:MailContent, offer:SavedMailOffer):MailContent{
 return {...content,offerNumber:offer.context.quoteId,offerClient:offer.context.client,offerValidUntil:offer.context.validUntil,offerProposalRows:offer.context.proposalRows,offerPriceRows:offer.context.priceRows,offerCtaUrl:''};
}
