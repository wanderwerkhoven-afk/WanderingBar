import {useState,useEffect} from 'react';
import {auth} from './firebase';
import type {EventData} from './types/event';
import {defaultBrand,defaultTemplates,migrateDefaultTemplates,newDraft,renderMail,interpolate,accents,defaultInvoiceIntro,defaultInvoiceOutro,closingOptions,buildMailVariables,formatMailDate,createOfferMailDraft,findUnresolvedMailVariables,mailVariableDefinitions,sampleMailVariables,type MailBrand,type MailContent,type MailDraft,type MailTemplate,type MailOfferContext} from './mail/mailModel';
import {savedMailOffers,selectMailOffer,offerMailContent} from './mail/savedMailOffers';
import {downloadQuotePdf} from './documents/quotePdf';
import {sendEmailJsMail} from './mail/emailjs';
import './MailStudio.css';
type Workspace={drafts:MailDraft[];templates:MailTemplate[];brand:MailBrand};
const initial=():Workspace=>({drafts:[],templates:structuredClone(defaultTemplates),brand:{...defaultBrand}});
const storageKey=()=> 'wandering-barback-mail-studio-v1:'+auth.currentUser?.uid;
function readWorkspace():Workspace{try{const raw=localStorage.getItem(storageKey());if(raw){const w=JSON.parse(raw);if(Array.isArray(w.drafts)&&Array.isArray(w.templates)&&w.brand){const next={...w,templates:migrateDefaultTemplates(w.templates)};if(JSON.stringify(next.templates)!==JSON.stringify(w.templates)){try{localStorage.setItem(storageKey(),JSON.stringify(next))}catch{/* preserve the readable workspace if cleanup cannot be written */}}return next}}}catch{/* keep original storage untouched */}return initial()}
export default function MailStudio({events,initialOffer}:{events:EventData[];initialOffer?:MailOfferContext|null;onClose?:()=>void}){
const [workspace,setWorkspace]=useState(readWorkspace);
const [page,setPage]=useState<'home'|'editor'|'brand'>('home');
const [draft,setDraft]=useState<MailDraft|null>(null);
const [preview,setPreview]=useState(false);
const [homePreview,setHomePreview]=useState<MailTemplate|null>(null);
const [selectedDraftEvent,setSelectedDraftEvent]=useState<string|null>(null);

const [message,setMessage]=useState('');
const [attachments,setAttachments]=useState<File[]>([]);
const [brand,setBrand]=useState<MailBrand>(workspace.brand);
const [dirty,setDirty]=useState(false);
const [saveState,setSaveState]=useState<'idle'|'saved'|'error'>('idle');
const [savePulse,setSavePulse]=useState(0);
const [sendState,setSendState]=useState<'idle'|'sending'|'sent'|'error'>('idle');
const [sendMessage,setSendMessage]=useState('');
const [sendPulse,setSendPulse]=useState(0);
useEffect(()=>{if(!initialOffer)return;const next=createOfferMailDraft(initialOffer);setDraft(next);setAttachments([]);setPreview(false);setDirty(false);setSaveState('idle');setSendState('idle');setSendMessage('');setPage('editor');setMessage('')},[initialOffer]);
useEffect(()=>{const guard=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[dirty]);
function persist(next:Workspace){try{if(!auth.currentUser)throw Error('Geen actief account');localStorage.setItem(storageKey(),JSON.stringify(next));setWorkspace(next);setMessage('Lokaal opgeslagen.');setDirty(false);return true}catch{setMessage('Opslaan mislukt. Controleer de browseropslag.');return false}}
function leave(next:typeof page){if(dirty&&!window.confirm('Niet-opgeslagen wijzigingen verlaten?'))return;setDirty(false);setPage(next);setMessage('')}
function open(t:MailTemplate){setDraft(newDraft(t));setAttachments([]);setPreview(false);setDirty(false);setSaveState('idle');setSendState('idle');setSendMessage('');setPage('editor');setMessage('')}
function update(p:Partial<MailDraft>){setDraft(d=>d?{...d,...p}:d);setDirty(true);setSaveState('idle');setSendState('idle');setSendMessage('');setMessage('')}
function patch(p:Partial<MailContent>){setDraft(d=>d?{...d,content:{...d.content,...p}}:d);setDirty(true);setSaveState('idle');setSendState('idle');setSendMessage('');setMessage('')}
const draftEventGroups=Array.from(new Set(workspace.drafts.map(d=>d.eventId||''))).map(id=>({id,title:id?events.find(e=>String(e.id)===id)?.title||'Onbekend evenement':'Zonder evenement',count:workspace.drafts.filter(d=>(d.eventId||'')===id).length}));
const visibleDrafts=selectedDraftEvent===null?workspace.drafts:workspace.drafts.filter(d=>(d.eventId||'')===selectedDraftEvent);
const event=events.find(e=>String(e.id)===draft?.eventId);
const isOffer=draft?.content.layout==='offerte';
const offers=isOffer?savedMailOffers(event):[];
const selectedOffer=offers.find(o=>o.context.kind===draft?.offerRef?.kind&&o.context.quoteId===draft?.offerRef?.quoteId);
const effectiveContent=draft?(isOffer?(selectedOffer?offerMailContent(draft.content,selectedOffer):{...draft.content,offerCtaUrl:''}):draft.content):null;
const quote=selectedOffer?.quote;
const variableEvent=event&&quote?{...event,title:quote.eventTitle,date:quote.eventDate,city:quote.eventCity,guests:'guests' in quote?quote.guests:event.guests}:event;
const vars=buildMailVariables(variableEvent,effectiveContent);
const html=effectiveContent&&(!isOffer||selectedOffer)?renderMail(effectiveContent,workspace.brand,vars):'';
function chooseEvent(id:string){
 if(!draft)return;
 const next=events.find(e=>String(e.id)===id);
 if(!isOffer){update({eventId:id});return}
 const saved=savedMailOffers(next);
 update(selectMailOffer(draft,next,saved.length===1?saved[0]:undefined));
}
function chooseOffer(key:string){
 if(!draft)return;
 update(selectMailOffer(draft,event,offers.find(o=>o.key===key)));
}
function downloadSelectedOffer(){
 if(!selectedOffer)return;
 try{downloadQuotePdf(selectedOffer.quote)}catch(error){setMessage(error instanceof Error?error.message:'PDF genereren mislukt.')}
}
function save(){if(!draft)return;const d={...draft,content:effectiveContent||draft.content,updatedAt:new Date().toISOString()};const ok=persist({...workspace,drafts:[d,...workspace.drafts.filter(x=>x.id!==d.id)]});if(ok){setDraft(d);setSaveState('saved')}else setSaveState('error');setSavePulse(x=>x+1)}
async function send(){if(!draft)return;if(draft.content.layout==='offerte'&&!draft.eventId){setSendState('error');setSendMessage('Kies eerst het evenement waarvoor deze offerte is opgesteld.');setSendPulse(x=>x+1);return}if(isOffer&&!selectedOffer){setSendState('error');setSendMessage('Selecteer eerst een opgeslagen offerte bij dit evenement.');setSendPulse(x=>x+1);return}if(!draft.to.trim()){setSendState('error');setSendMessage('Vul eerst een ontvanger in.');setSendPulse(x=>x+1);return}if(!draft.content.subject.trim()){setSendState('error');setSendMessage('Vul eerst een onderwerp in.');setSendPulse(x=>x+1);return}const unresolved=findUnresolvedMailVariables(interpolate(draft.content.subject,vars)+'\n'+html);if(unresolved.length){setSendState('error');setSendMessage('Vul eerst de ontbrekende velden in: '+unresolved.map(key=>'{{'+key+'}}').join(', ')+'.');setSendPulse(x=>x+1);return}setSendState('sending');setSendMessage('');try{await sendEmailJsMail({to:draft.to,cc:draft.cc,bcc:draft.bcc,subject:interpolate(draft.content.subject,vars),html,fromName:workspace.brand.name,eventName:vars.event_name,eventDate:vars.event_date,eventLocation:vars.event_location,contactName:vars.contact_name});setSendState('sent');setSendMessage('E-mail succesvol verstuurd.');setSendPulse(x=>x+1)}catch(error){setSendState('error');setSendMessage(error instanceof Error?'Verzenden mislukt: '+error.message:'Verzenden mislukt. Controleer de EmailJS-instellingen.');setSendPulse(x=>x+1)}}
function removeDraft(d:MailDraft){if(!window.confirm('Dit concept verwijderen?'))return;const drafts=workspace.drafts.filter(x=>x.id!==d.id);if(selectedDraftEvent!==null&&!drafts.some(x=>(x.eventId||'')===selectedDraftEvent))setSelectedDraftEvent(null);persist({...workspace,drafts})}
function download(){if(!draft||!html)return;const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='wandering-bar-mail.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const field=(label:string,key:keyof MailContent,multi=false)=>{const fallback=key==='invoiceIntro'?defaultInvoiceIntro:key==='invoiceOutro'?defaultInvoiceOutro:'';const value=String(draft?.content[key]??fallback);return <label key={key}>{label}{multi?<textarea rows={8} value={value} onChange={e=>patch({[key]:e.target.value})}/>:<input value={value} onChange={e=>patch({[key]:e.target.value})}/>}</label>};
return <section className="mail-studio"><div className="ms-hero"><small>WANDERING BAR / MAIL STUDIO</small><h2>Let's keep in touch.</h2><p>Persoonlijke communicatie, op onze manier.</p><span>Testverzending via EmailJS</span></div>
<nav className="ms-nav">{(['home','brand'] as const).map((p,i)=><button key={p} className={page===p?'active':''} onClick={()=>leave(p)}>{['Overzicht','Huisstijl'][i]}</button>)}</nav>
{message&&<p role="status">{message}</p>}
{page==='home'&&<><h3>Nieuwe e-mail</h3><div className="ms-grid">{workspace.templates.map(t=><button key={t.id} aria-pressed={homePreview?.id===t.id} onClick={()=>setHomePreview(t)}>{t.name}<span>{homePreview?.id===t.id?'⌄':'›'}</span></button>)}</div>{homePreview&&<section className="ms-template-preview" aria-label={'Preview '+homePreview.name}><div className="ms-template-preview-header"><h3>{homePreview.name}</h3><button type="button" className="ms-preview-close" onClick={()=>setHomePreview(null)} aria-label="Sluit preview">× Sluiten</button></div><p style={{marginBottom:12}}>Preview van de HTML-mail.</p><iframe title={'HTML-e-mailvoorbeeld: '+homePreview.name} srcDoc={renderMail(homePreview.content,workspace.brand,sampleMailVariables)} sandbox="" style={{display:'block',width:'100%',height:740,border:'1px solid #517183',borderRadius:16,background:'#f8f0e8'}}/><button className="ms-primary ms-use-template" onClick={()=>open(homePreview)}>Gebruik deze template</button></section>}<h3>Concepten ({workspace.drafts.length})</h3>{workspace.drafts.length>0&&<div className="ms-draft-categories" aria-label="Concepten filteren op evenement"><button type="button" className={selectedDraftEvent===null?'active':''} aria-pressed={selectedDraftEvent===null} onClick={()=>setSelectedDraftEvent(null)}>Alle concepten <span>{workspace.drafts.length}</span></button>{draftEventGroups.map(group=><button type="button" key={group.id||'unassigned'} className={selectedDraftEvent===group.id?'active':''} aria-pressed={selectedDraftEvent===group.id} onClick={()=>setSelectedDraftEvent(group.id)}>{group.title}<span>{group.count}</span></button>)}</div>}{!workspace.drafts.length&&<p>Nog geen opgeslagen concepten.</p>}{workspace.drafts.length>0&&!visibleDrafts.length&&<p>Geen concepten voor dit evenement.</p>}{visibleDrafts.map(d=><div className="ms-list" key={d.id}><button onClick={()=>{setDraft(structuredClone(d));setAttachments([]);setPreview(false);setPage('editor');setDirty(false);setSaveState('idle');setMessage('')}}>{d.content.subject||'Zonder onderwerp'}<small>{new Date(d.updatedAt).toLocaleString('nl-NL')}</small></button><button onClick={()=>removeDraft(d)}>Verwijder</button></div>)}<h3>Verzonden</h3><p>Verzendhistorie wordt nog niet bijgehouden.</p></>}
{page==='brand'&&<div className="ms-panel"><h3>Centrale huisstijl</h3>{(['name','person','phone','email','slogan','primary'] as const).map((k,i)=><label key={k}>{['Merknaam','Naam','Telefoon','E-mail','Slogan','Hoofdkleur'][i]}<input type={k==='primary'?'color':'text'} value={brand[k]} onChange={e=>{setBrand(b=>({...b,[k]:e.target.value}));setDirty(true)}}/></label>)}<button className="ms-primary" onClick={()=>persist({...workspace,brand})}>Huisstijl opslaan</button></div>}
{page==='editor'&&draft&&<div className="ms-panel"><h3>E-mail opstellen</h3><div className="ms-nav"><button className={!preview?'active':''} onClick={()=>setPreview(false)}>Bewerken</button><button className={preview?'active':''} onClick={()=>setPreview(true)}>HTML-voorbeeld</button></div>{preview?(isOffer&&!selectedOffer?<p role="status">Kies eerst een opgeslagen offerte om de mail te bekijken.</p>:<><p style={{marginBottom:12}}>Preview van de HTML-mail.</p><iframe title="HTML-e-mailvoorbeeld" srcDoc={html} sandbox="" style={{display:"block",width:"100%",height:"740px",border:"1px solid #517183",borderRadius:16,background:"#f8f0e8"}}/></>):<>
<section className="ms-form-section">
<div className="ms-section-heading"><h4>Ontvangers</h4><p>Kies het evenement en stel in wie de e-mail ontvangt.</p></div>
<label className="ms-event-field">Evenement<select value={draft.eventId} onChange={e=>chooseEvent(e.target.value)}><option value="">Geen evenement</option>{events.map(e=><option key={e.id} value={String(e.id)}>{e.title} · {e.date}</option>)}</select></label>
{isOffer&&<div className="ms-offer-selection"><label>Opgeslagen offerte<select value={selectedOffer?.key||''} onChange={e=>chooseOffer(e.target.value)} disabled={!event||offers.length===0}><option value="">{!event?'Kies eerst een evenement':offers.length?'Selecteer een offerte':'Geen opgeslagen offertes'}</option>{offers.map(o=><option key={o.key} value={o.key}>{o.label}</option>)}</select></label>
{event&&!offers.length&&<p className="ms-hint">Maak eerst een offerte aan bij Financiën van dit evenement.</p>}
{draft.offerRef&&!selectedOffer&&<p role="alert" className="ms-hint">De eerder geselecteerde offerte is niet meer beschikbaar. Kies een nieuwe.</p>}
{selectedOffer&&<div className="ms-offer-summary"><div><strong>{selectedOffer.context.quoteId}</strong><small>{selectedOffer.context.client} · Geldig t/m {formatMailDate(selectedOffer.context.validUntil)}</small></div><button type="button" onClick={downloadSelectedOffer}>PDF downloaden</button></div>}
<p className="ms-hint">De gekozen offerte wordt in de e-mail weergegeven. De PDF kan je hier downloaden, maar EmailJS stuurt nog geen PDF-bijlage mee.</p></div>}
<div className="ms-recipient-grid">
<label className="ms-recipient-to">Aan<input value={draft.to} onChange={e=>update({to:e.target.value})} placeholder="naam@voorbeeld.nl"/></label>
<label>CC<input value={draft.cc} onChange={e=>update({cc:e.target.value})} placeholder="Optioneel"/></label>
<label>BCC<input value={draft.bcc} onChange={e=>update({bcc:e.target.value})} placeholder="Optioneel"/></label>
</div>
{!isOffer&&<div className="ms-variable-help"><div><strong>Personalisatievelden</strong><p>Gebruik deze velden in onderwerp en tekst. Kies een evenement om de evenementgegevens te vullen; de offertegeldigheid wordt standaard op 14 dagen gezet.</p></div><div className="ms-token-list">{mailVariableDefinitions.map(variable=><code key={variable.key} title={variable.label}>{'{{'+variable.key+'}}'}</code>)}</div></div>}
</section>
<section className="ms-form-section">
<div className="ms-section-heading"><h4>Berichtinhoud</h4><p>Pas het onderwerp, de kop en de persoonlijke boodschap aan.</p></div>
{field('Onderwerp','subject')}
<div className="ms-copy-grid">{draft.content.layout!=='offerte'&&<>{field('Headerlabel','eyebrow')}{field('Hoofdtitel','headline')}{field('Ondertitel','subtitle')}</>}{field('Aanhef','greeting')}</div>
{field('Persoonlijke boodschap','body',true)}
{draft.content.layout==='wrap-up'||draft.content.layout==='offerte'?<label className="ms-closing-choice">Afsluiter<select value={draft.content.closingVariant??'proost'} onChange={e=>patch({closingVariant:e.target.value as MailContent['closingVariant']})}>{closingOptions.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>:field('Afsluiting','closing')}
{isOffer&&selectedOffer&&<details className="ms-offer-details"><summary>Offertegegevens bekijken</summary><dl>{[...selectedOffer.context.proposalRows,...selectedOffer.context.priceRows].map((row,i)=><div key={i}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl></details>}
{isOffer&&<details className="ms-offer-details"><summary>Tekst akkoord of aanpassen</summary>{field('Afsluitende tekst','offerFollowup',true)}</details>}</section>
<section className="ms-form-section">
<div className="ms-section-heading"><h4>Huisstijl</h4><p>Kies een accentkleur voor dit bericht.</p></div>
<label className="ms-color-label">Contrastkleur</label><div className="ms-colors">{accents.map(c=><button key={c} aria-label={'Kleur '+c} aria-pressed={draft.content.accent===c} style={{background:c}} onClick={()=>patch({accent:c})}>{draft.content.accent===c?'✓':''}</button>)}<input aria-label="Eigen contrastkleur" type="color" value={draft.content.accent} onChange={e=>patch({accent:e.target.value})}/></div>
</section>
{!isOffer&&<section className="ms-form-section ms-extra-section"><div className="ms-section-heading"><h4>Extra onderdelen</h4><p>Voeg optioneel bonusmateriaal, informatie of bestanden toe.</p></div><label className="ms-check"><input type="checkbox" checked={draft.content.showGift} onChange={e=>patch({showGift:e.target.checked})}/> Bonusmateriaal / links</label>
{draft.content.showGift&&<>{draft.content.layout==='wrap-up'?<p className="ms-hint">De kop van dit onderdeel wordt weergegeven als transparante PNG.</p>:field('Titel','giftTitle')}{field('Toelichting','giftText',true)}{field('Beschikbaarheid / deadline','giftDeadline')}{field('Tekst onder de deadline','giftDisclaimer',true)}{draft.content.links.map((l,i)=><div className="ms-repeat" key={i}><label>Knoptekst<input value={l.label} onChange={e=>patch({links:draft.content.links.map((x,j)=>j===i?{...x,label:e.target.value}:x)})}/></label><label>URL<input value={l.url} onChange={e=>patch({links:draft.content.links.map((x,j)=>j===i?{...x,url:e.target.value}:x)})}/></label><button onClick={()=>patch({links:draft.content.links.filter((_,j)=>j!==i)})}>Verwijder link</button></div>)}<button onClick={()=>patch({links:[...draft.content.links,{label:'Open bestand',url:''}]})}>+ Link toevoegen</button></>}
<label className="ms-check"><input type="checkbox" checked={draft.content.showDetails} onChange={e=>patch({showDetails:e.target.checked})}/> {draft.content.layout==='wrap-up'?'Factuurgegevens':'Factuur- / informatieblok'}</label>
{draft.content.showDetails&&<>{draft.content.layout==='wrap-up'&&field('Aankondiging boven factuur','invoiceIntro',true)}{draft.content.details.map((r,i)=><div className="ms-repeat" key={i}><label>Label<input value={r.label} onChange={e=>patch({details:draft.content.details.map((x,j)=>i===j?{...x,label:e.target.value}:x)})}/></label><label>Waarde<input value={r.value} onChange={e=>patch({details:draft.content.details.map((x,j)=>i===j?{...x,value:e.target.value}:x)})}/></label><button onClick={()=>patch({details:draft.content.details.filter((_,j)=>j!==i)})}>Verwijder regel</button></div>)}<button onClick={()=>patch({details:[...draft.content.details,{label:'',value:''}]})}>+ Regel toevoegen</button>{draft.content.layout==='wrap-up'&&field('Bericht onder factuur','invoiceOutro',true)}</>}
<><label>Bijlagen selecteren<input type="file" multiple onChange={e=>{setAttachments(a=>[...a,...Array.from(e.target.files||[])]);e.target.value=''}}/></label><p className="ms-hint">Bijlagen zijn alleen in deze sessie geselecteerd; ze worden nog niet opgeslagen of meegestuurd met de e-mail.</p>{attachments.map((f,i)=><div className="ms-list" key={i}><span>{f.name} ({Math.ceil(f.size/1024)} KB)</span><button onClick={()=>setAttachments(a=>a.filter((_,j)=>i!==j))}>Verwijder</button></div>)}</>
</section>}
</>}<div className="ms-actions"><button className={'ms-primary ms-save-button'+(saveState==='saved'?' is-saved':saveState==='error'?' is-error':'')} onClick={save} aria-live="polite">{saveState!=='idle'&&<span key={savePulse} className="ms-save-feedback" aria-hidden="true">{saveState==='saved'?'✓':'!'}</span>}{saveState==='saved'?'Opgeslagen':saveState==='error'?'Opslaan mislukt':'Concept opslaan'}</button><button onClick={download} disabled={!html}>HTML exporteren</button><button key={sendPulse} className={'ms-primary ms-send-button'+(sendState==='sending'?' is-sending':sendState==='sent'?' is-sent':sendState==='error'?' is-error':'')} onClick={send} disabled={sendState==='sending'||!draft.to.trim()||(isOffer&&!selectedOffer)} aria-live="polite">{sendState==='sending'?<span className="ms-send-spinner" aria-hidden="true"/>:<span className={'ms-send-icon'+(sendState==='sent'?' is-sent':sendState==='error'?' is-error':'')} aria-hidden="true">{sendState==='sent'?'✓':sendState==='error'?'!':'✉'}</span>}{sendState==='sending'?'E-mail wordt verstuurd…':sendState==='sent'?'E-mail verstuurd':sendState==='error'?'Verzenden mislukt':'E-mail versturen'}</button></div>{sendMessage&&sendState==='error'&&<p className="ms-send-feedback is-error" role="alert">{sendMessage}</p>}</div>}
<p className="ms-hint">Concepten, templates en huisstijl worden op dit apparaat per ingelogd account opgeslagen. E-mailverzending loopt via EmailJS; er is nog geen verzendhistorie of Firestore-synchronisatie.</p></section>}
