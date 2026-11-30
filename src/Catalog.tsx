import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {imageToBase64} from './eventImage';
import {readMenuCatalog,writeMenuCatalog,type MenuEntry,type MenuKind} from './data/menuCatalog';
import {readStoredInventory,writeStoredInventory} from './repositories/inventoryRepository';
import {isStockProduct,linkedInventory,exactMatches,makeStockItem} from './data/productLinks';
import {useSharedInventoryImage} from './data/sharedProductImage';
import {writeInventoryImage} from './cloud/inventoryImages';
import type {Item} from './types/inventory';
import 'flag-icons/css/flag-icons.min.css';
import './Catalog.css';

// Country flags are derived from the wine's existing country field, not stored separately.
const wineCountryCodes:Record<string,string>={
 'nederland':'nl','netherlands':'nl','frankrijk':'fr','france':'fr',
 'italië':'it','italie':'it','italy':'it','spanje':'es','spain':'es',
 'duitsland':'de','germany':'de','oostenrijk':'at','austria':'at',
 'portugal':'pt','belgië':'be','belgie':'be','belgium':'be',
 'griekenland':'gr','greece':'gr','hongarije':'hu','hungary':'hu',
 'roemenië':'ro','roemenie':'ro','romania':'ro','kroatië':'hr','kroatie':'hr','croatia':'hr',
 'slovenië':'si','slovenie':'si','slovenia':'si','zwitserland':'ch','switzerland':'ch',
 'verenigd koninkrijk':'gb','engeland':'gb','united kingdom':'gb','england':'gb',
 'verenigde staten':'us','amerika':'us','usa':'us','united states':'us',
 'argentinië':'ar','argentinie':'ar','argentina':'ar','chili':'cl','chile':'cl',
 'zuid-afrika':'za','zuid afrika':'za','south africa':'za',
 'australië':'au','australie':'au','australia':'au',
 'nieuw-zeeland':'nz','nieuw zeeland':'nz','new zealand':'nz',
 'canada':'ca','brazilië':'br','brazil':'br','brazilie':'br',
 'uruguay':'uy','georgië':'ge','georgie':'ge','georgia':'ge',
 'libanon':'lb','lebanon':'lb','israël':'il','israel':'il',
 'turkije':'tr','turkey':'tr','türkiye':'tr','bulgarije':'bg','bulgaria':'bg',
 'tsjechië':'cz','tsjechie':'cz','czech republic':'cz',
 'moldavië':'md','moldavie':'md','moldova':'md',
 'noord-macedonië':'mk','noord macedonië':'mk','noord-macedonie':'mk','noord macedonie':'mk','north macedonia':'mk','macedonië':'mk','macedonie':'mk','macedonia':'mk',
 'china':'cn','japan':'jp','india':'in'
};
function WineCountryFlag({country}:{country?:string}){
 const label=country?.trim();
 if(!label)return null;
 const code=wineCountryCodes[label.toLocaleLowerCase('nl')] || (/^[a-z]{2}$/i.test(label)?label.toLowerCase():'');
 return code?<span className="catalog-wine-country-flag" title={label} aria-label={'Herkomst: '+label} role="img"><span className={'fi fi-'+code} aria-hidden="true"/></span>:null;
}
function CatalogProductImage({entry}:{entry:MenuEntry}){
 const [gallImage,setGallImage]=useState('');
 const [failed,setFailed]=useState(false);
 const [previewOpen,setPreviewOpen]=useState(false);
 const [hoverRect,setHoverRect]=useState<{top:number;left:number;width:number;height:number}|null>(null);
 useEffect(()=>{if(!previewOpen)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setPreviewOpen(false)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[previewOpen]);
 useEffect(()=>{
  setGallImage('');setFailed(false);
  if(entry.type!=='Wijn'||entry.image||entry.imageUrl||!entry.sourceUrl)return;
  let active=true;
  try{
   const url=new URL(entry.sourceUrl);
   if(url.protocol!=='https:'||!(url.hostname==='gall.nl'||url.hostname==='www.gall.nl'))return;
   // Fetch only public product metadata; never modify the saved catalog.
   fetch('https://api.microlink.io?url='+encodeURIComponent(url.href),{signal:AbortSignal.timeout(10000)})
    .then(response=>response.ok?response.json():null)
    .then(result=>{const image=result?.data?.image?.url;if(active&&typeof image==='string'&&/^https:\/\//i.test(image))setGallImage(image)})
    .catch(()=>{});
  }catch{/* Invalid or unavailable product URL: show placeholder. */}
  return()=>{active=false};
 },[entry.type,entry.image,entry.imageUrl,entry.sourceUrl]);
 const stock=linkedInventory(entry);
 const sharedImage=useSharedInventoryImage(stock);
 const src=sharedImage||entry.image||entry.imageUrl||gallImage;
 useEffect(()=>{if(!hoverRect)return;const dismiss=()=>setHoverRect(null);window.addEventListener('scroll',dismiss,true);window.addEventListener('resize',dismiss);return()=>{window.removeEventListener('scroll',dismiss,true);window.removeEventListener('resize',dismiss)}},[hoverRect]);
 return <><div className="catalog-product-media">{entry.type==='Wijn'&&<WineCountryFlag country={entry.country}/>}{src&&!failed?<button type="button" className="catalog-product-image-button" onMouseEnter={event=>{if(!window.matchMedia("(hover: hover) and (pointer: fine)").matches)return;const card=event.currentTarget.closest(".catalog-product-card");if(!card)return;const r=card.getBoundingClientRect();setHoverRect({top:r.top,left:r.left,width:r.width,height:r.height})}} onMouseLeave={()=>setHoverRect(null)} onClick={()=>{setHoverRect(null);setPreviewOpen(true)}} aria-label={'Bekijk productfoto van '+entry.name+' op volledig scherm'} title="Foto vergroten"><img src={src} alt={entry.name} loading="lazy" onError={()=>setFailed(true)}/><span className="catalog-product-zoom-hint">Vergroten</span></button>:<span className="catalog-product-placeholder" aria-hidden="true">{entry.type==='Wijn'?'W':entry.type==='Speciaalbier'?'B':entry.type==='G&T'?'G':'C'}</span>}</div>{hoverRect&&!previewOpen&&src&&!failed&&createPortal(<div className="catalog-hover-preview" aria-hidden="true" style={{top:Math.max(8,hoverRect.top),left:hoverRect.left,width:hoverRect.width,height:Math.min(hoverRect.height,window.innerHeight-16)}}><img src={src} alt=""/><span className="catalog-hover-preview-close">×</span></div>,document.body)}{previewOpen&&src&&!failed&&createPortal(<div className="catalog-image-lightbox" role="dialog" aria-modal="true" aria-label={'Productfoto van '+entry.name} onClick={()=>setPreviewOpen(false)}><div className="catalog-image-lightbox-inner" onClick={event=>event.stopPropagation()}><button type="button" className="catalog-image-lightbox-close" onClick={()=>setPreviewOpen(false)} aria-label="Sluit foto">×</button><img src={src} alt={entry.name}/><p>{entry.name}</p></div></div>,document.body)}</>;
}
const cocktailCategories=['Signature','Classics','Show'] as const;
const beerStyleOrder=['Pils','Lager','Witbier','Weizen','Dunkelweizen','Pale Ale','IPA','Blond','Dubbel','Tripel','Saison','Bock','Porter','Stout','Fruitbier','Alcoholvrij','Alcoholvrij IPA','Overig'];
const beerClusters=[
 {id:'Licht en toegankelijk',styles:['Pils','Lager']},
 {id:'Tarwebieren',styles:['Witbier','Weizen','Dunkelweizen']},
 {id:'Hoppige bieren',styles:['Pale Ale','IPA']},
 {id:'Belgische en kruidige stijlen',styles:['Blond','Dubbel','Tripel','Saison']},
 {id:'Donkere bieren',styles:['Bock','Porter','Stout']},
 {id:'Fruitbier',styles:['Fruitbier']},
 {id:'Alcoholvrij',styles:['Alcoholvrij','Alcoholvrij IPA']},
 {id:'Overig',styles:['Overig']},
];
function isTapBeer(entry:MenuEntry){return entry.beerPackaging==='Tap'||(!entry.beerPackaging&&/BLADE|\\bfust\\b/i.test(entry.name))}
function beerCluster(entry:MenuEntry){
 const style=entry.beerStyle||'';
 return beerClusters.find(group=>group.styles.includes(style))?.id||'Overig';
}
const displayBeerStyle=(style?:string)=>style==='Alcoholvrij IPA'?'Alcoholvrij':style;
const beerNameCompare=(a:MenuEntry,b:MenuEntry)=>a.name.localeCompare(b.name,'nl',{sensitivity:'base',numeric:true});
function compareBeerEntries(a:MenuEntry,b:MenuEntry){
 const aTap=a.beerPackaging==='Tap'||(!a.beerPackaging&&/BLADE|\\bfust\\b/i.test(a.name));
 const bTap=b.beerPackaging==='Tap'||(!b.beerPackaging&&/BLADE|\\bfust\\b/i.test(b.name));
 if(aTap!==bTap)return aTap?-1:1;
 if(aTap)return beerNameCompare(a,b);
 const ai=beerStyleOrder.indexOf(displayBeerStyle(a.beerStyle)||'');
 const bi=beerStyleOrder.indexOf(displayBeerStyle(b.beerStyle)||'');
 const aRank=ai<0?beerStyleOrder.length:ai;
 const bRank=bi<0?beerStyleOrder.length:bi;
 return aRank-bRank||beerNameCompare(a,b);
}
const kinds:MenuKind[]=['Cocktail','Mocktail','Wijn','Speciaalbier','G&T'];
export default function Catalog(){
 const [kind,setKind]=useState<MenuKind>('Cocktail');
 const [entries,setEntries]=useState(readMenuCatalog);
 useEffect(()=>{const refresh=()=>setEntries(readMenuCatalog());window.addEventListener('barback-cloud-updated',refresh);return()=>window.removeEventListener('barback-cloud-updated',refresh)},[]);
 const [inventory,setInventory]=useState<Item[]>(()=>readStoredInventory()??[]);
 useEffect(()=>{const refresh=()=>setInventory(readStoredInventory()??[]);window.addEventListener('storage',refresh);window.addEventListener('barback-inventory-updated',refresh);return()=>{window.removeEventListener('storage',refresh);window.removeEventListener('barback-inventory-updated',refresh)}},[]);
 const [editing,setEditing]=useState<MenuEntry|null>(null);
 const [original,setOriginal]=useState('');
 const closeEditor=()=>{setEditing(null);setError('')};
 const [error,setError]=useState('');
 const [saveToast,setSaveToast]=useState('');
 useEffect(()=>{if(!saveToast)return;const timer=window.setTimeout(()=>setSaveToast(''),3500);return()=>window.clearTimeout(timer)},[saveToast]);
 const [imageBusy,setImageBusy]=useState(false);
 const [beerClusterFilter,setBeerClusterFilter]=useState('Alle bieren');
 const [cocktailFilter,setCocktailFilter]=useState('Alle cocktails');
 const [mocktailFilter,setMocktailFilter]=useState('Alle mocktails');
 const [wineSearch,setWineSearch]=useState('');
 const [wineGrape,setWineGrape]=useState('Alle druiven');
 const mocktailEntries=entries.filter(entry=>entry.type==='Mocktail');
 const shownMocktails=mocktailEntries.filter(entry=>mocktailFilter==='Alle mocktails'||(mocktailFilter==='Niet ingedeeld'?!entry.mocktailCategory:entry.mocktailCategory===mocktailFilter));
 const cocktailEntries=entries.filter(entry=>entry.type==='Cocktail');
 const shownCocktails=cocktailEntries.filter(entry=>cocktailFilter==='Alle cocktails'||(cocktailFilter==='Niet ingedeeld'?!entry.cocktailCategory:entry.cocktailCategory===cocktailFilter));
 const beerEntries=entries.filter(entry=>entry.type==='Speciaalbier');
 const shownBeers=beerEntries.filter(entry=>beerClusterFilter==='Alle bieren'||(beerClusterFilter==='Tapbier'?isTapBeer(entry):!isTapBeer(entry)&&beerCluster(entry)===beerClusterFilter)).sort(compareBeerEntries);
 const wineEntries=entries.filter(entry=>entry.type==='Wijn');
 const wineGrapes=[...new Set(wineEntries.flatMap(entry=>(entry.grapes||'').split(',').map(grape=>grape.trim()).filter(Boolean)))].sort((a,b)=>a.localeCompare(b,'nl'));
 const shownWines=wineEntries.filter(entry=>(wineGrape==='Alle druiven'||entry.grapes?.split(',').some(grape=>grape.trim()===wineGrape))&&[entry.name,entry.grapes,entry.country,entry.region].join(' ').toLocaleLowerCase('nl').includes(wineSearch.trim().toLocaleLowerCase('nl')));

 const exportDatasheet=(type:'Speciaalbier'|'Wijn')=>{
  const columns=['Naam','Type','Bierstijl','Biercluster','Verpakking','Alcoholpercentage (%)','Smaakprofiel','Wijnsoort','Druiven','Land','Regio','Productlink','Menukaart 3 regels','Menukaart 2 regels','Menukaart 1 regel'];
  const rows=entries.filter(entry=>entry.type===type).sort((a,b)=>a.name.localeCompare(b.name,'nl')).map(entry=>[
   entry.name,entry.type,entry.beerStyle||'',entry.type==='Speciaalbier'?beerCluster(entry):'',entry.beerPackaging||'',
   entry.alcoholPercentage??'',entry.tasteProfile||'',entry.wineCategory||'',entry.grapes||'',entry.country||'',entry.region||'',entry.sourceUrl||'',
   entry.menuDescriptionFull||'',entry.menuDescriptionShort||'',entry.menuDescriptionKeywords||''
  ]);
  const csv=[columns,...rows].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(';')).join('\\r\\n');
  const url=URL.createObjectURL(new Blob(['\\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=type==='Speciaalbier'?'wanderingbar-bieren-datasheet.csv':'wanderingbar-wijnen-datasheet.csv';
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const persist=(next:MenuEntry[],successMessage?:string)=>{try{writeMenuCatalog(next);setEntries(next);closeEditor();setError('');if(successMessage)setSaveToast(successMessage)}catch{setError('Opslaan mislukt. Controleer de beschikbare opslagruimte.')}};
 const save=async()=>{if(!editing||imageBusy)return;const name=editing.name.trim();if(!name){setError('Vul een naam in.');return}if(entries.some(x=>x.name.toLowerCase()===name.toLowerCase()&&x.name!==original)){setError('Deze naam bestaat al.');return}
 setImageBusy(true);setError('');
 const previousInventory=readStoredInventory()??[];let changedInventory=false;
 try{
  let entry:MenuEntry={...editing,name};let stock=linkedInventory(entry,previousInventory);
  if(entry.inventoryItemId&&!stock)throw new Error('Het gekoppelde inventarisartikel bestaat niet meer. Kies opnieuw een voorraadartikel.');
  if(isStockProduct(entry)&&!stock){
   const matches=exactMatches(entry,previousInventory);
   if(matches.length===1){stock=matches[0];entry={...entry,inventoryItemId:stock.id}}
   else if(matches.length===0){stock=makeStockItem(entry);entry={...entry,inventoryItemId:stock.id}}
   else throw new Error('Er zijn meerdere inventarisartikelen met deze naam. Kies eerst het juiste artikel bij Voorraadkoppeling.');
  }
  if(stock){
   const updated={...stock,name:entry.name};
   if(entry.image&&entry.image.startsWith('data:image/')){
    const ref='img_'+crypto.randomUUID();await writeInventoryImage(ref,entry.image);
    updated.image='';updated.imageRef=ref;updated.imageUrl='';entry={...entry,image:undefined,imageUrl:undefined};
   }else if(entry.imageUrl&&entry.imageUrl!==stock.imageUrl){updated.imageUrl=entry.imageUrl;updated.image='';updated.imageRef='';}
   const nextInventory=previousInventory.some(item=>item.id===updated.id)?previousInventory.map(item=>item.id===updated.id?updated:item):[...previousInventory,updated];
   writeStoredInventory(nextInventory);changedInventory=true;setInventory(nextInventory);
  }
  const next=original?entries.map(x=>x.name===original?entry:x):[...entries,entry];
  writeMenuCatalog(next);setEntries(next);closeEditor();
  setSaveToast(original?`Wijzigingen voor ${name} zijn opgeslagen`:`${name} is toegevoegd aan ${entry.type==='Speciaalbier'?'speciaalbier':entry.type==='G&T'?'gin-tonic':entry.type.toLocaleLowerCase('nl')} catalogus`);
 }catch(error){if(changedInventory){try{writeStoredInventory(previousInventory);setInventory(previousInventory)}catch{/* Preserve error for manual recovery. */}}setError(error instanceof Error?error.message:'Opslaan mislukt.')}finally{setImageBusy(false)}
};
 const remove=(name:string)=>{if(!window.confirm('Dit recept verwijderen uit de catalogus? Bestaande evenementgegevens blijven bewaard.'))return;persist(entries.filter(x=>x.name!==name))};
 return <section className="catalog-page">{saveToast&&<div className="catalog-save-toast" role="status" aria-live="polite"><span aria-hidden="true">✓</span>{saveToast}</div>}{!editing&&<><div className="catalog-heading"><h2>Catalogus</h2><p>Beheer wat The Wandering Bar kan serveren. Ingrediënten zijn gekoppeld aan de inventaris en inkoop.</p>{(kind==='Speciaalbier'||kind==='Wijn')&&<button type="button" onClick={()=>exportDatasheet(kind)}>↓ Datasheet exporteren ({kind==='Speciaalbier'?beerEntries.length:wineEntries.length})</button>}</div><div className="catalog-tabs">{kinds.map(k=><button type="button" key={k} className={kind===k?'selected':''} onClick={()=>{setKind(k);closeEditor()}}>{k==='Speciaalbier'?'Bieren':k==='Wijn'?'Wijnen':k==='G&T'?'Gin & tonic':k==='Cocktail'?'Cocktails':'Mocktails'}</button>)}</div>{kind==='Wijn'?<><div className="catalog-card"><h3>Wijncatalogus ({wineEntries.length})</h3>{error&&<p role="alert">{error}</p>}<p>Wijnen uit je opgeslagen catalogus. Filter op druif of zoek op wijnnaam, regio en land.</p><div className="catalog-wine-filters"><input aria-label="Zoek wijn" placeholder="Zoek wijn, druif, regio of land…" value={wineSearch} onChange={e=>setWineSearch(e.target.value)}/><select aria-label="Filter druivensoort" value={wineGrape} onChange={e=>setWineGrape(e.target.value)}><option>Alle druiven</option>{wineGrapes.map(grape=><option key={grape}>{grape}</option>)}</select></div><small>{shownWines.length} wijnen gevonden</small></div><button className="catalog-add" type="button" onClick={()=>{setOriginal('');setError('');setEditing({name:'',type:'Wijn',ingredients:[]})}}>+ Nieuwe wijn</button><div className="catalog-product-grid">{shownWines.map(entry=><article className="catalog-card catalog-product-card" key={entry.name}><div className="catalog-product-top"><span className="catalog-product-type">{entry.type==='Wijn'?(entry.wineCategory||'Wijn'):entry.type==='Speciaalbier'?(entry.beerStyle||'Bier'):entry.type}</span>{entry.alcoholPercentage!=null&&<span className="catalog-product-abv">{entry.alcoholPercentage.toLocaleString('nl-NL')}% alc.</span>}</div><CatalogProductImage entry={entry}/>{isStockProduct(entry)&&<div className="catalog-stock-status">{linkedInventory(entry,inventory)?(()=>{const item=linkedInventory(entry,inventory)!;return item.quantity===null?'Voorraad nog niet geteld':`Voorraad: ${item.quantity} ${item.unit}`})():'Nog niet gekoppeld aan inventaris'}</div>}<div className="catalog-row catalog-product-heading"><strong>{entry.name}</strong><button type="button" onClick={()=>{setOriginal(entry.name);setEditing({...entry,ingredients:entry.ingredients.map(i=>[...i] as [string,number,string])});setError('')}}>Bewerken</button></div><p>{[entry.wineCategory,entry.grapes,entry.region,entry.country,entry.alcoholPercentage!=null?entry.alcoholPercentage.toLocaleString('nl-NL')+'%':null].filter(Boolean).join(' · ')}</p>{entry.tasteProfile&&<p>{entry.tasteProfile}</p>}{entry.sourceUrl&&<a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">Bekijk bij Gall & Gall</a>}<div className="catalog-product-footer"><button className="catalog-delete" type="button" onClick={()=>remove(entry.name)}>Verwijderen</button></div></article>)}</div></>:kind==='Speciaalbier'?<><div className="catalog-card catalog-beer-filter"><h3>Biercatalogus ({beerEntries.length})</h3><label htmlFor="beer-cluster-filter">Filter op biercluster</label><select id="beer-cluster-filter" value={beerClusterFilter} onChange={event=>setBeerClusterFilter(event.target.value)}><option value="Alle bieren">Alle bieren</option><option value="Tapbier">Tapbier</option>{beerClusters.map(group=><option key={group.id} value={group.id}>{group.id}</option>)}</select><small>{shownBeers.length} bieren gevonden</small></div><button className="catalog-add" type="button" onClick={()=>{setOriginal('');setError('');setEditing({name:'',type:'Speciaalbier',ingredients:[],tasteProfile:''})}}>+ Nieuw bier</button><div className="catalog-product-grid">{shownBeers.map(entry=><article className="catalog-card catalog-product-card" key={entry.name}><div className="catalog-product-top"><span className="catalog-product-type">{displayBeerStyle(entry.beerStyle)||'Bier'}</span>{entry.beerPackaging&&<span className="catalog-product-packaging">{entry.beerPackaging}</span>}{entry.alcoholPercentage!=null&&<span className="catalog-product-abv">{entry.alcoholPercentage.toLocaleString('nl-NL')}% alc.</span>}</div><CatalogProductImage entry={entry}/>{isStockProduct(entry)&&<div className="catalog-stock-status">{linkedInventory(entry,inventory)?(()=>{const item=linkedInventory(entry,inventory)!;return item.quantity===null?'Voorraad nog niet geteld':`Voorraad: ${item.quantity} ${item.unit}`})():'Nog niet gekoppeld aan inventaris'}</div>}<div className="catalog-row catalog-product-heading"><strong>{entry.name}</strong><button type="button" onClick={()=>{setOriginal(entry.name);setEditing({...entry,ingredients:entry.ingredients.map(i=>[...i] as [string,number,string])});setError('')}}>Bewerken</button></div><p>{entry.tasteProfile&&entry.tasteProfile!=='Flesbier'&&entry.tasteProfile!=='BLADE 8 L'?entry.tasteProfile:(!entry.beerStyle||!entry.beerPackaging?'Nog geen biersoort of verpakking ingevuld':'')}</p>{entry.sourceUrl&&<a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">Bekijk leverancier / product</a>}<div className="catalog-product-footer"><button className="catalog-delete" type="button" onClick={()=>remove(entry.name)}>Verwijderen</button></div></article>)}</div></>:<>{kind==='Mocktail'&&<div className="catalog-card catalog-cocktail-filter"><h3>Mocktailcatalogus ({mocktailEntries.length})</h3><label htmlFor="mocktail-category-filter">Filter op mocktailcategorie</label><select id="mocktail-category-filter" value={mocktailFilter} onChange={event=>setMocktailFilter(event.target.value)}><option>Alle mocktails</option>{cocktailCategories.map(category=><option key={category}>{category}</option>)}<option>Niet ingedeeld</option></select><small>{shownMocktails.length} mocktails gevonden</small></div>}{kind==='Cocktail'&&<div className="catalog-card catalog-cocktail-filter"><h3>Cocktailcatalogus ({cocktailEntries.length})</h3><label htmlFor="cocktail-category-filter">Filter op cocktailcategorie</label><select id="cocktail-category-filter" value={cocktailFilter} onChange={event=>setCocktailFilter(event.target.value)}><option>Alle cocktails</option>{cocktailCategories.map(category=><option key={category}>{category}</option>)}<option>Niet ingedeeld</option></select><small>{shownCocktails.length} cocktails gevonden</small></div>}<button className="catalog-add" type="button" onClick={()=>{setOriginal('');setError('');setEditing({name:'',type:kind,ingredients:[]})}}>+ {kind==='Cocktail'||kind==='Mocktail'?'Nieuw recept':'Nieuw menu-item'}</button><div className="catalog-product-grid">{(kind==='Cocktail'?shownCocktails:kind==='Mocktail'?shownMocktails:entries.filter(e=>e.type===kind)).map(entry=><article className="catalog-card catalog-product-card" key={entry.name}><div className="catalog-product-top"><span className="catalog-product-type">{entry.type==='Wijn'?(entry.wineCategory||'Wijn'):entry.type==='Speciaalbier'?'Bier':entry.type==='Cocktail'?(entry.cocktailCategory||'Cocktail'):entry.type==='Mocktail'?(entry.mocktailCategory||'Mocktail'):entry.type}</span>{entry.alcoholPercentage!=null&&<span className="catalog-product-abv">{entry.alcoholPercentage.toLocaleString('nl-NL')}% alc.</span>}</div><CatalogProductImage entry={entry}/>{isStockProduct(entry)&&<div className="catalog-stock-status">{linkedInventory(entry,inventory)?(()=>{const item=linkedInventory(entry,inventory)!;return item.quantity===null?'Voorraad nog niet geteld':`Voorraad: ${item.quantity} ${item.unit}`})():'Nog niet gekoppeld aan inventaris'}</div>}<div className="catalog-row catalog-product-heading"><strong>{entry.name}</strong><button type="button" onClick={()=>{setOriginal(entry.name);setEditing({...entry,ingredients:entry.ingredients.map(i=>[...i] as [string,number,string])});setError('')}}>Bewerken</button></div><p>{entry.ingredients.map(([n,a,u])=>a+' '+u+' '+n).join(' · ')||'Nog geen ingrediënten'}</p><div className="catalog-product-footer"><button className="catalog-delete" type="button" onClick={()=>remove(entry.name)}>Verwijderen</button></div></article>)}</div></>}</>}{editing&&<div className="catalog-editor-page"><div className="catalog-editor-heading"><button type="button" className="catalog-back" onClick={closeEditor}>← Terug naar catalogus</button><p>Catalogus / {editing.type}</p></div><form className="catalog-editor" onSubmit={e=>{e.preventDefault();save()}}> <h3>{original?'Recept bewerken':'Nieuw recept'}</h3>{isStockProduct(editing)&&<label>Voorraadkoppeling<select value={editing.inventoryItemId||''} onChange={e=>setEditing({...editing,inventoryItemId:e.target.value||undefined})}><option value="">Geen koppeling {isStockProduct(editing)?'(automatisch koppelen of aanmaken bij opslaan)':''}</option>{inventory.filter(item=>item.category==='Dranken').sort((a,b)=>a.name.localeCompare(b.name,'nl')).map(item=><option key={item.id} value={item.id}>{item.name} · {item.subcategory}</option>)}</select></label>}<p className="catalog-photo-hint">Gekoppelde producten delen hun naam en afbeelding. Voorraad en inkoop blijven in de inventaris.</p>{editing.type==='Wijn'&&<p className="catalog-photo-hint">Bij wijnen met een Gall & Gall-productlink wordt de productfoto automatisch opgezocht. Een eigen upload krijgt voorrang.</p>}<label>Afbeeldingslink (https)<input type="url" placeholder="https://…/productfoto.jpg" value={editing.imageUrl||''} onChange={e=>setEditing({...editing,imageUrl:e.target.value})}/></label><label>Productfoto<input type="file" accept="image/*" disabled={imageBusy} onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;setImageBusy(true);setError('');try{const image=await imageToBase64(file);setEditing(current=>current?{...current,image}:current)}catch(error){setError(error instanceof Error?error.message:'Afbeelding verwerken mislukt.')}finally{setImageBusy(false)}}}/></label>{imageBusy&&<p role="status">Foto verwerken…</p>}{editing.image&&<div className="catalog-image-preview"><img src={editing.image} alt={'Productfoto van '+editing.name}/><button type="button" onClick={()=>setEditing({...editing,image:undefined})}>Foto verwijderen</button></div>}<label>Naam<input required value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label><label>Type<select value={editing.type} onChange={e=>setEditing({...editing,type:e.target.value as MenuKind})}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>{editing.type==='Wijn'&&<><label>Druivensoort(en)<input value={editing.grapes||''} onChange={e=>setEditing({...editing,grapes:e.target.value})}/></label><label>Wijnsoort<select value={editing.wineCategory||'Wit'} onChange={e=>setEditing({...editing,wineCategory:e.target.value})}>{['Wit','Rood','Rosé','Mousserend'].map(v=><option key={v}>{v}</option>)}</select></label><label>Land<input value={editing.country||''} onChange={e=>setEditing({...editing,country:e.target.value})}/></label><label>Regio<input value={editing.region||''} onChange={e=>setEditing({...editing,region:e.target.value})}/></label><label>Alcoholpercentage<input type="number" min="0" max="100" step="0.1" value={editing.alcoholPercentage??''} onChange={e=>setEditing({...editing,alcoholPercentage:e.target.value===''?undefined:Number(e.target.value)})}/></label><label>Smaakprofiel<textarea rows={3} value={editing.tasteProfile||''} onChange={e=>setEditing({...editing,tasteProfile:e.target.value})}/></label><label>Bronlink<input type="url" value={editing.sourceUrl||''} onChange={e=>setEditing({...editing,sourceUrl:e.target.value})}/></label></>}{editing.type==='Mocktail'&&<label>Mocktailcategorie<select value={editing.mocktailCategory||''} onChange={e=>setEditing({...editing,mocktailCategory:e.target.value as MenuEntry['mocktailCategory']})}><option value="">Niet ingedeeld</option>{cocktailCategories.map(category=><option key={category} value={category}>{category}</option>)}</select></label>}{editing.type==='Cocktail'&&<label>Cocktailcategorie<select value={editing.cocktailCategory||''} onChange={e=>setEditing({...editing,cocktailCategory:e.target.value as MenuEntry['cocktailCategory']})}><option value="">Niet ingedeeld</option>{cocktailCategories.map(category=><option key={category} value={category}>{category}</option>)}</select></label>}{editing.type==='Speciaalbier'?<><label>Biersoort<select value={displayBeerStyle(editing.beerStyle)||''} onChange={e=>setEditing({...editing,beerStyle:e.target.value})}><option value="">Selecteer biersoort</option>{['Blond','Tripel','Dubbel','IPA','Alcoholvrij IPA','Pale Ale','Witbier','Weizen','Dunkelweizen','Lager','Pils','Stout','Porter','Saison','Fruitbier','Bock','Alcoholvrij','Overig'].map(style=><option key={style} value={style}>{style}</option>)}</select></label><label>Verpakking<select value={editing.beerPackaging||''} onChange={e=>setEditing({...editing,beerPackaging:e.target.value as MenuEntry['beerPackaging']})}><option value="">Selecteer verpakking</option><option value="Fles">Fles</option><option value="Blik">Blik</option><option value="Tap">Tap (BLADE / fust)</option></select></label><label>Alcoholpercentage (%)<input type="number" min="0" max="100" step="0.1" inputMode="decimal" placeholder="Bijv. 5.5" value={editing.alcoholPercentage??''} onChange={e=>setEditing({...editing,alcoholPercentage:e.target.value===''?undefined:Number(e.target.value)})}/></label><label>Smaakprofiel<textarea rows={3} placeholder="Bijv. fruitig · hoppig · licht bitter" value={editing.tasteProfile||''} onChange={e=>setEditing({...editing,tasteProfile:e.target.value})}/></label><label>Product- of leverancierslink<input type="url" placeholder="https://…" value={editing.sourceUrl||''} onChange={e=>setEditing({...editing,sourceUrl:e.target.value})}/></label></>:<><h4>Ingrediënten per glas</h4>{editing.ingredients.map(([name,amount,unit],i)=><div className="catalog-ingredient" key={i}><IngredientSearch items={inventory} selectedId={editing.ingredientInventoryIds?.[name]||''} onSelect={item=>{const links={...editing.ingredientInventoryIds};if(item){if(name!==item.name)delete links[name];links[item.name]=item.id;setEditing({...editing,ingredients:editing.ingredients.map((row,j)=>j===i?[item.name,row[1],row[2]]:row),ingredientInventoryIds:links})}else{delete links[name];setEditing({...editing,ingredientInventoryIds:links})}}}/><input aria-label="Ingrediënt" placeholder="Ingrediënt" value={name} onChange={e=>setEditing({...editing,ingredients:editing.ingredients.map((row,j)=>j===i?([e.target.value,row[1],row[2]] as [string,number,string]):row),ingredientInventoryIds:Object.fromEntries(Object.entries(editing.ingredientInventoryIds||{}).map(([key,id])=>[key===name?e.target.value:key,id]))})}/><input aria-label="Hoeveelheid" type="number" min="0" step="any" value={amount} onChange={e=>setEditing({...editing,ingredients:editing.ingredients.map((row,j)=>j===i?([row[0],Number(e.target.value),row[2]] as [string,number,string]):row)})}/><input aria-label="Eenheid" placeholder="ml" value={unit} onChange={e=>setEditing({...editing,ingredients:editing.ingredients.map((row,j)=>j===i?([row[0],row[1],e.target.value] as [string,number,string]):row)})}/><button type="button" onClick={()=>setEditing({...editing,ingredients:editing.ingredients.filter((_,j)=>i!==j),ingredientInventoryIds:Object.fromEntries(Object.entries(editing.ingredientInventoryIds||{}).filter(([key])=>key!==name))})}>×</button></div>)}<button type="button" onClick={()=>setEditing({...editing,ingredients:[...editing.ingredients,['',0,'ml'] as [string,number,string]]})}>+ Ingrediënt</button></>}<fieldset className="catalog-menu-descriptions"><legend>Teksten voor de eventmenukaart</legend><p className="catalog-photo-hint">Vul per product de gewenste tekst in. De eventmenukaart kiest automatisch de bijbehorende variant. Laat een veld leeg om de bestaande beschrijving als terugval te gebruiken.</p><label>Uitgebreid (3 regels)<textarea rows={3} placeholder="Volledige productomschrijving" value={editing.menuDescriptionFull||''} onChange={e=>setEditing({...editing,menuDescriptionFull:e.target.value})}/></label><label>Kort (2 regels)<textarea rows={2} placeholder="Beknopte omschrijving" value={editing.menuDescriptionShort||''} onChange={e=>setEditing({...editing,menuDescriptionShort:e.target.value})}/></label><label>Steekwoorden (1 regel)<input placeholder="Bijv. fruitig · fris · kruidig" value={editing.menuDescriptionKeywords||''} onChange={e=>setEditing({...editing,menuDescriptionKeywords:e.target.value})}/></label></fieldset>{error&&<p role="alert">{error}</p>}<div className="catalog-actions"><button type="button" onClick={closeEditor}>Annuleren</button><button type="submit">Opslaan</button></div></form></div>}</section>
}

function IngredientSearch({items,selectedId,onSelect}:{items:Item[];selectedId:string;onSelect:(item:Item|null)=>void}){
 const [query,setQuery]=useState(''),[open,setOpen]=useState(false);
 const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('nl');
 const selected=items.find(item=>item.id===selectedId);
 const words=normalize(query.trim()).split(/\s+/).filter(Boolean);
 const matches=items.filter(item=>(item.category==='Dranken'||item.category==='Garneringen')&&words.every(word=>normalize([item.name,item.brand,item.subcategory].filter(Boolean).join(' ')).includes(word))).sort((a,b)=>a.name.localeCompare(b.name,'nl'));
 return <div className="catalog-ingredient-search"><input type="search" aria-label="Zoek voorraadartikel" placeholder={selected?selected.name:'Zoek ingrediënt in voorraad…'} value={open?query:selected?.name||''} onFocus={()=>{setOpen(true);setQuery('')}} onChange={e=>{setQuery(e.target.value);setOpen(true)}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);setQuery('')}if(e.key==='Enter'){e.preventDefault();if(matches.length===1){onSelect(matches[0]);setOpen(false);setQuery('')}}}}/><button type="button" className="catalog-search-toggle" aria-label={open?'Zoeken sluiten':'Ingrediënt zoeken'} onClick={()=>{setOpen(!open);setQuery('')}}>{open?'×':'⌕'}</button>{open&&<div className="catalog-ingredient-results"><button type="button" onClick={()=>{onSelect(null);setOpen(false);setQuery('')}}>Handmatig ingrediënt (zonder koppeling)</button>{matches.slice(0,12).map(item=><button type="button" key={item.id} onClick={()=>{onSelect(item);setOpen(false);setQuery('')}}><strong>{item.name}</strong><small>{[item.subcategory,item.brand].filter(Boolean).join(' · ')}</small></button>)}{matches.length===0&&<small>Geen ingrediënten gevonden.</small>}{matches.length>12&&<small>{matches.length} resultaten — typ verder om te verfijnen.</small>}</div>}</div>
}
