import {BookOpen, ShoppingBasket, Package, ClipboardList, ExternalLink} from 'lucide-react';
import type {EventData} from './types/event';
import {readMenuCatalog} from './data/menuCatalog';
import {inventoryItems} from './inventoryPlanning';
import {eventDocumentData} from './documents/eventDocumentData';
import {buildRecipePdf} from './documents/recipePdf';
import {buildPurchaseListPdf} from './documents/purchaseListPdf';
import {buildPackingListPdf} from './documents/packingListPdf';
import {buildPlanningPdf} from './documents/planningPdf';
import {isCocktailWorkshop} from './planning/workshopPricing';
import {openPdf} from './documents/openPdf';

export default function DashboardDocuments({event}:{event:EventData|undefined|null}){
 const documents=[{label:'Recepten',Icon:BookOpen},{label:'Inkooplijst',Icon:ShoppingBasket},{label:'Paklijst',Icon:Package},{label:'Draaiboek',Icon:ClipboardList}] as const;
 function open(label:typeof documents[number]['label']){
  if(!event)return;
  try{
   if(label==='Draaiboek'){openPdf(buildPlanningPdf(event));return}
   const items=inventoryItems();
   const data=eventDocumentData(event,readMenuCatalog(),items);
   switch(label){
    case 'Recepten':openPdf(buildRecipePdf(event,data.recipeEntries));break;
    case 'Inkooplijst':openPdf(buildPurchaseListPdf(event,data.lines,items,isCocktailWorkshop(event.service)?data.workshopPdfOptions:undefined));break;
    case 'Paklijst':openPdf(buildPackingListPdf(event,data.packingPdfRows));break;
   }
  }catch(error){window.alert(error instanceof Error?error.message:'PDF openen mislukt.')}
 }
 return <section className="dashboard-documents" aria-label="PDF-documenten volgend evenement">
  {documents.map(({label,Icon})=><button key={label} type="button" disabled={!event} onClick={()=>open(label)} aria-label={label+' PDF openen'} className="dashboard-document card">
   <Icon size={23} aria-hidden="true"/><strong>{label}</strong><span>PDF <ExternalLink size={12} aria-hidden="true"/></span>
  </button>)}
 </section>
}
