import {useState} from 'react';
import {BookOpen,ChevronDown,ChevronUp,Plus,X} from 'lucide-react';
import InventoryItemSearch from './InventoryItemSearch';
import CatalogTextarea from './CatalogTextarea';
import {inventoryRecipeIngredient,inventoryRecipeIngredientName,inventoryRecipeOptions,inventoryRecipeText,usesLiterRecipeBasis,isLiterRecipeBasis,normalizeRecipeToLiter,LITER_RECIPE_YIELD} from './data/inventoryRecipes';
import type {Item,InventoryRecipeIngredient} from './types/inventory';

type Props={draft:Item;items:readonly Item[];onChange:(item:Item)=>void};
export default function InventoryRecipeEditor({draft,items,onChange}:Props){
 const [open,setOpen]=useState(false);
 const rows=draft.recipeIngredients??[];
 const hasRecipe=!!inventoryRecipeText(draft,items);
 const options=inventoryRecipeOptions(items,draft.id).filter(item=>!rows.some(row=>row.inventoryItemId===item.id));
 const literBasis=usesLiterRecipeBasis(draft);
 const [converted,setConverted]=useState(false);
 const update=(next:InventoryRecipeIngredient[])=>onChange({...draft,recipeIngredients:next,...(literBasis&&!rows.length&&next.length?{recipeYield:{...LITER_RECIPE_YIELD}}:{})});
 const toggle=()=>{
  if(!open&&literBasis&&!isLiterRecipeBasis(draft)){
   const normalized=normalizeRecipeToLiter(draft);
   if(normalized&&rows.length){onChange(normalized);setConverted(true)}
  }
  setOpen(!open);
 };
 const patch=(index:number,value:Partial<InventoryRecipeIngredient>)=>update(rows.map((row,i)=>i===index?{...row,...value}:row));
 return <section className="inventory-recipe-editor">
  <button type="button" className="inventory-recipe-editor-toggle" aria-expanded={open} onClick={toggle}>
   <span>{hasRecipe?<BookOpen size={18}/>:<Plus size={18}/>} {hasRecipe?'Recept bewerken':'Recept toevoegen'}</span>{open?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
  </button>
  {open&&<div className="inventory-recipe-editor-body">
   <p className="inventory-recipe-hint">Voeg ingrediënten uit de inventaris toe en geef de hoeveelheid en eenheid voor dit recept op.</p>
   {literBasis?<div className="inventory-recipe-basis">
    <strong>Vaste receptbasis: 1.000 ml eindproduct</strong>
    <p className="inventory-recipe-hint">Vul de ingrediënten in voor één liter daadwerkelijk bereid eindproduct. Het totaal van de ingevoerde ingrediënten hoeft niet 1.000 ml te zijn.</p>
    {converted&&<p className="inventory-recipe-hint" role="status">De eerder vastgelegde vloeibare receptopbrengst is omgerekend naar 1.000 ml.</p>}
    {rows.length>0&&!isLiterRecipeBasis(draft)&&<div className="inventory-recipe-basis-confirm">
     <p>Bij dit bestaande recept is geen omrekenbare literbasis bekend. Controleer of de hoeveelheden hieronder voor 1.000 ml eindproduct zijn en pas ze indien nodig aan.</p>
     <button type="button" className="inventory-recipe-basis-confirm-button" onClick={()=>onChange({...draft,recipeYield:{...LITER_RECIPE_YIELD}})}>Bevestig recept voor 1.000 ml</button>
    </div>}
   </div>:<>
    <h3>Opbrengst van het recept</h3>
    <div className="inventory-recipe-yield">
     <label>Hoeveelheid eindproduct<input type="number" min="0" step="any" placeholder="Bijv. 1000" value={draft.recipeYield?.amount||''} onChange={e=>onChange({...draft,recipeYield:e.target.value===''?undefined:{amount:Number(e.target.value),unit:draft.recipeYield?.unit??draft.unit}})}/></label>
     <label>Eenheid<input value={draft.recipeYield?.unit??draft.unit} onChange={e=>onChange({...draft,recipeYield:{amount:draft.recipeYield?.amount??0,unit:e.target.value}})}/></label>
    </div>
    <p className="inventory-recipe-hint">Geef de opbrengst op in een passende eenheid, bijvoorbeeld gram of stuks.</p>
   </>}
   <h3>{literBasis?'Ingrediënten voor 1.000 ml':'Ingrediënten'}</h3>
   {rows.map((row,index)=>{
    const name=inventoryRecipeIngredientName(row,items);
    return <div className="inventory-recipe-ingredient" key={row.inventoryItemId+'-'+index}>
     <strong>{name}</strong>
     <label>Hoeveelheid<input type="number" min="0" step="any" required aria-label={'Hoeveelheid '+name} value={row.amount||''} onChange={e=>patch(index,{amount:Number(e.target.value)})}/></label>
     <label>Eenheid<input required aria-label={'Eenheid '+name} value={row.unit} onChange={e=>patch(index,{unit:e.target.value})}/></label>
     <button type="button" className="inventory-recipe-remove" aria-label={name+' verwijderen uit recept'} onClick={()=>update(rows.filter((_,i)=>i!==index))}><X size={17}/></button>
    </div>;
   })}
   <InventoryItemSearch items={options} selectedId="" onSelect={item=>{if(item)update([...rows,inventoryRecipeIngredient(item)])}}
    label="Ingrediënt toevoegen uit inventaris" placeholder="Zoek ingrediënt in inventaris…"
    details={item=>[item.subcategory,item.unit].filter(Boolean).join(' · ')} emptyLabel="Geen beschikbare ingrediënten gevonden."/>
   <label>Bereiding / bestaande recepttekst<CatalogTextarea rows={4} value={draft.recipe??''} placeholder="Beschrijf de bereidingswijze…" onChange={e=>onChange({...draft,recipe:e.target.value})}/></label>
   <p className="inventory-recipe-hint">Het recept wordt opgeslagen wanneer je het artikel opslaat.</p>
  </div>}
 </section>;
}
