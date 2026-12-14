import {test} from 'node:test';
import {equal,deepEqual,match,doesNotMatch} from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {savedMailOffers,selectMailOffer,offerMailContent} from '../src/mail/savedMailOffers.ts';
import {createOfferMailDraft,defaultTemplates,newDraft,buildMailVariables,renderMail,defaultBrand} from '../src/mail/mailModel.ts';

const base={id:'QUOTE-1',createdAt:'2026-12-10',client:'Klant BV',validUntil:'2026-12-24',eventTitle:'Oude eventnaam',eventDate:'2026-12-30',eventCity:'Enkhuizen',eventAddress:'',notes:'Afspraak',total:100,subtotal:100,vat:{subtotal:100,vat9:0,vat21:21,vat0:0,vatTotal:21,totalIncludingVat:121}};
const workshop={...base,guests:10,packageName:'Cocktailworkshop',cocktails:['A','B'],pricePerPerson:10,workshopTotal:100,travelCost:0};
const catering={...base,plan:{cocktails:20,secondBartender:false},classicCount:20,signatureCount:0,classicTotal:80,signatureTotal:0,barTotal:20,secondBartenderTotal:0,travelCost:0};
const custom={...base,createdAt:'2026-12-11',lines:[{description:'Service',quantity:2,rate:50,amount:100}]};
const event={id:1,title:'Nieuwe eventnaam',date:'2027-01-10',city:'Amsterdam',guests:15,contact:'Jan Klant',contactEmail:'jan@example.com',cateringQuotes:[catering],workshopQuotes:[workshop],customQuotes:[custom]};
test('saved quotes of all three types have distinct selectable IDs and original amounts',()=>{
  const offers=savedMailOffers(event);
  deepEqual(offers.map(o=>o.key),['custom:QUOTE-1','catering:QUOTE-1','workshop:QUOTE-1']);
  for(const offer of offers){
    equal(offer.context.validUntil,base.validUntil);
    equal(offer.context.client,base.client);
    match(offer.context.priceRows.at(-1).value,/121,00/);
  }
  equal(savedMailOffers({id:2}).length,0);
});
test('selecting a saved offer fills a draft without a link, and switching events clears the old recipient and data',()=>{
  const draft=newDraft(defaultTemplates.find(t=>t.id==='offerte'));
  const offer=savedMailOffers(event)[2];
  const selected={...draft,...selectMailOffer(draft,event,offer)};
  deepEqual(selected.offerRef,{kind:'workshop',quoteId:'QUOTE-1'});
  equal(selected.to,event.contactEmail);
  equal(selected.content.offerCtaUrl,'');
  equal(selected.content.offerValidUntil,base.validUntil);
  equal(selected.content.offerProposalRows.find(r=>r.label==='Deelnemers').value,'10');
  const synced=offerMailContent({...selected.content,offerPriceRows:[{label:'Verouderd',value:'€ 9'}]},offer);
  equal(synced.offerPriceRows[0].label,'Cocktailworkshop');
  const switched=selectMailOffer({...selected,cc:'private@example.com',bcc:'hidden@example.com'},{id:2,contactEmail:'other@example.com'});
  equal(switched.offerRef,undefined);equal(switched.to,'other@example.com');equal(switched.cc,'');equal(switched.bcc,'');
  deepEqual(switched.content.offerPriceRows,[]);
  const html=renderMail(synced,defaultBrand,buildMailVariables(event,synced));
  match(html,/QUOTE-1/);match(html,/121,00/);doesNotMatch(html,/>Bekijk jullie offerte →</);
  deepEqual(createOfferMailDraft(offer.context).offerRef,selected.offerRef);
});
test('mail editor selects existing quote, has no manual offer URL field and blocks unlinked send',async()=>{
 const page=await readFile(new URL('../src/MailStudio.tsx',import.meta.url),'utf8');
 match(page,/savedMailOffers\(event\)/);
 match(page,/downloadQuotePdf\(selectedOffer.quote\)/);
 match(page,/isOffer&&!selectedOffer/);
 doesNotMatch(page,/Link naar offerte \(PDF\)/);
});
