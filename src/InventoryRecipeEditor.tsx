import {useState} from 'react';
import {BookOpen,ChevronDown,ChevronUp,Plus,X} from 'lucide-react';
import InventoryItemSearch from './InventoryItemSearch';
import CatalogTextarea from './CatalogTextarea';
import {inventoryRecipeIngredient,inventoryRecipeIngredientName,inventoryRecipeOptions,inventoryRecipeText} from './data/inventoryRecipes';
import type {Item,InventoryRecipeIngredient} from './types/inventory';

type Props={draft:Item;items:readonly Item[];onChange:(item:Item)=>void};
export default function InventoryRecipeEditor({draft,items,onChange}:Props){
 const [open,setOpen]=useState(false);
 const rows=draft.recipeIngredients??[];
 const hasRecipe=!!inventoryRecipeText(draft,items);
 const options=inventoryRecipeOptions(items,draft.id).filter(item=>!rows.some(row=>row.inventoryItemId===item.id));
 const update=(next:InventoryRecipeIngredient[])=>onChange({...draft,recipeIngredients:next});
 const patch=(index:number,value:Partial<InventoryRecipeIngredient>)=>update(rows.map((row,i)=>i===index?{...row,...value}:row));
 return <section className="inventory-recipe-editor">
  <button type="button" className="inventory-recipe-editor-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
   <span>{hasRecipe?<BookOpen size={18}/>:<Plus size={18}/>} {hasRecipe?'Recept bewerken':'Recept toevoegen'}</span>{open?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
  </button>
  {open&&<div className="inventory-recipe-editor-body">
   <p className="inventory-recipe-hint">Voeg ingrediënten uit de inventaris toe en geef de hoeveelheid en eenheid voor dit recept op.</p>
   <h3>Opbrengst van het recept</h3>
   <div className="inventory-recipe-yield">
    <label>Hoeveelheid eindproduct<input type="number" min="0" step="any" placeholder="Bijv. 1000" value={draft.recipeYield?.amount||''} onChange={e=>onChange({...draft,recipeYield:e.target.value===''?undefined:{amount:Number(e.target.value),unit:draft.recipeYield?.unit??draft.unit}})}/></label>
    <label>Eenheid<input value={draft.recipeYield?.unit??draft.unit} onChange={e=>onChange({...draft,recipeYield:{amount:draft.recipeYield?.amount??0,unit:e.target.value}})}/></label>
   </div>
   <p className="inventory-recipe-hint">Bijvoorbeeld 1000 ml eindproduct. Met deze opbrengst worden ingrediënten voor evenementen automatisch omgerekend.</p>
   <h3>Ingrediënten</h3>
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
