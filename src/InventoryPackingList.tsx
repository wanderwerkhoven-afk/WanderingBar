import {useMemo,useState} from 'react';
import {canSelectForPacking,indexPackingInventory,makeLinkedPackingItem,packingInventoryItem,packingItemName} from './planning/inventoryPacking';
import type {PackingItem} from './types/event';
import type {Item} from './types/inventory';

const searchable=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().toLocaleLowerCase('nl');
const optionLabel=(item:Item)=>[item.name,item.brand,item.location,item.unit].filter(Boolean).join(' · ');
type Props={packing:PackingItem[];items:Item[];onChange:(packing:PackingItem[])=>void};

export default function InventoryPackingList({packing,items,onChange}:Props){
 const [query,setQuery]=useState('');
 const [selectedId,setSelectedId]=useState('');
 const [quantity,setQuantity]=useState('');
 const [replacingId,setReplacingId]=useState<number>();
 const inventory=useMemo(()=>indexPackingInventory(items),[items]);
 const editing=packing.find(row=>row.id===replacingId);
 const selected=inventory.get(selectedId);
 const options=[...inventory.values()]
  .filter(item=>canSelectForPacking(packing,item.id,replacingId))
  .filter(item=>item.id===selectedId||searchable([optionLabel(item),item.category,item.subcategory].join(' ')).includes(searchable(query)))
  .sort((a,b)=>(a.category??'').localeCompare(b.category??'','nl')||optionLabel(a).localeCompare(optionLabel(b),'nl'));
 const groups=new Map<string,Item[]>();
 for(const item of options){
  const key=item.category||'Overig';
  const group=groups.get(key);
  if(group)group.push(item);else groups.set(key,[item]);
 }
 const reset=()=>{setReplacingId(undefined);setSelectedId('');setQuery('');setQuantity('')};
 const beginLink=(row:PackingItem)=>{
  const item=packingInventoryItem(row,inventory);
  setReplacingId(row.id);setQuery('');setSelectedId(item?.id??'');
  setQuantity(item?.unit.trim()===row.unit?String(row.quantity):'');
  document.getElementById('packing-inventory-title')?.focus();
 };
 const changeSelection=(id:string)=>{
  setSelectedId(id);
  const item=inventory.get(id);
  setQuantity(!item?'':!editing?'1':item.unit.trim()===editing.unit?String(editing.quantity):'');
 };
 const replacement=makeLinkedPackingItem(packing,inventory,selectedId,Number(quantity),replacingId);
 const save=()=>{
  if(!replacement)return;
  onChange(replacingId===undefined?[...packing,replacement]:packing.map(row=>row.id===replacingId?replacement:row));
  reset();
 };
 const update=(id:number,transform:(row:PackingItem)=>PackingItem)=>
  onChange(packing.map(row=>row.id===id?transform(row):row));

 return <>
  {packing.map(row=>{
   const item=packingInventoryItem(row,inventory);
   const name=packingItemName(row,inventory);
   const changedUnit=item&&item.unit.trim()!==row.unit;
   const note=!row.inventoryItemId?'Niet gekoppeld':!item?'Artikel niet beschikbaar in de inventaris':
    changedUnit?'Inventariseenheid is nu '+item.unit+'. Koppel opnieuw om die te gebruiken.':null;
   return <div className="ed-packing-row" key={row.id}>
    <input type="checkbox" aria-label={name+' ingepakt'} checked={row.done} onChange={e=>update(row.id,current=>({...current,done:e.target.checked}))}/>
    <div className="ed-packing-name"><strong>{name}</strong>{note&&<small>{note}</small>}</div>
    <label className="ed-packing-amount"><input type="number" min="0" step="any" aria-label={'Aantal '+name} value={row.quantity} onChange={e=>{
     const count=Number(e.target.value);
     if(!Number.isFinite(count)||count<0)return;
     update(row.id,current=>({...current,quantity:count,done:count===current.quantity&&current.done}));
    }}/><span>{row.unit}</span></label>
    <div className="ed-packing-actions">
     <button type="button" className="ed-edit-button" aria-label={'Inventarisartikel koppelen voor '+name} onClick={()=>beginLink(row)}>{row.inventoryItemId?'Wijzigen':'Koppelen'}</button>
     <button type="button" className="ed-edit-button" aria-label={name+' uit paklijst verwijderen'} onClick={()=>{if(replacingId===row.id)reset();onChange(packing.filter(item=>item.id!==row.id))}}>×</button>
    </div>
   </div>;
  })}
  <section className="ed-packing-picker" aria-labelledby="packing-inventory-title">
   <h3 id="packing-inventory-title" tabIndex={-1}>{editing?'Inventarisartikel koppelen aan '+editing.name:'Toevoegen vanuit inventaris'}</h3>
   {inventory.size===0?<p className="ed-muted">Voeg eerst een artikel met een eenheid toe onder Inventaris.</p>:<>
    <div className="ed-fields">
     <label className="ed-field">Zoek in inventaris<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Bijv. shaker, glazen of servetten"/></label>
     <label className="ed-field">Inventarisartikel<select value={options.some(item=>item.id===selectedId)?selectedId:''} onChange={e=>changeSelection(e.target.value)}>
      <option value="">{options.length?'Kies een artikel':'Geen artikelen gevonden'}</option>
      {[...groups].map(([category,group])=><optgroup key={category} label={category}>{group.map(item=><option key={item.id} value={item.id}>{optionLabel(item)}</option>)}</optgroup>)}
     </select></label>
     {selected&&<label className="ed-field">Aantal ({selected.unit})<input type="number" min="0" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>}
    </div>
    {selected&&<p className="ed-muted">Voorraad: {selected.quantity==null?'onbekend':selected.quantity.toLocaleString('nl-NL')+' '+selected.unit}. Toevoegen of afvinken wijzigt de voorraad niet.</p>}
    <div className="ed-inline-tools">
     <button type="button" disabled={!replacement} onClick={save}>{editing?'Koppeling opslaan':'+ Toevoegen aan paklijst'}</button>
     {editing&&<button type="button" className="ed-edit-button" onClick={reset}>Annuleren</button>}
    </div>
   </>}
  </section>
 </>;
}
