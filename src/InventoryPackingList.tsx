import {useMemo,useState} from 'react';
import {canSelectForPacking,indexPackingInventory,makeLinkedPackingItem,packingInventoryItem,packingItemName} from './planning/inventoryPacking';
import type {PackingItem} from './types/event';
import type {Item} from './types/inventory';
import InventoryItemSearch from './InventoryItemSearch';

type Props={packing:PackingItem[];items:Item[];onChange:(packing:PackingItem[])=>void};

export default function InventoryPackingList({packing,items,onChange}:Props){
 const [selectedId,setSelectedId]=useState('');
 const [quantity,setQuantity]=useState('');
 const [replacingId,setReplacingId]=useState<number>();
 const inventory=useMemo(()=>indexPackingInventory(items),[items]);
 const editing=packing.find(row=>row.id===replacingId);
 const selected=inventory.get(selectedId);
 const options=[...inventory.values()].filter(item=>canSelectForPacking(packing,item.id,replacingId));
 const reset=()=>{setReplacingId(undefined);setSelectedId('');setQuantity('')};
 const beginLink=(row:PackingItem)=>{
  const item=packingInventoryItem(row,inventory);
  setReplacingId(row.id);setSelectedId(item?.id??'');
  setQuantity(item?.unit.trim()===row.unit?String(row.quantity):'');
  document.getElementById('packing-inventory-title')?.focus();
 };
 const changeSelection=(item:Item|null)=>{
  setSelectedId(item?.id??'');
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
    <InventoryItemSearch items={options} selectedId={selectedId} onSelect={changeSelection}
     label="Zoek in inventaris" placeholder="Zoek een artikel, bijv. shaker of glazen…"
     details={item=>[item.category,item.subcategory,item.brand,item.location,item.unit].filter(Boolean).join(' · ')}
     searchText={item=>[item.name,item.category,item.subcategory,item.brand,item.location,item.unit].filter(Boolean).join(' ')}
     emptyLabel={options.length?'Geen artikelen gevonden.':'Alle beschikbare artikelen staan al op de paklijst.'}/>
    {(selected||editing)&&<div className="ed-packing-picker-footer">
     {selected&&<label className="ed-field ed-packing-picker-quantity">Aantal ({selected.unit})
      <input type="number" min="0" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)}/>
     </label>}
     {selected&&<button type="button" className="ed-packing-save" disabled={!replacement} onClick={save}>{editing?'Koppeling opslaan':'+ Toevoegen aan paklijst'}</button>}
     {editing&&<button type="button" className="ed-edit-button" onClick={reset}>Annuleren</button>}
    </div>}
    {selected&&<p className="ed-muted ed-packing-stock">Voorraad: {selected.quantity==null?'onbekend':selected.quantity.toLocaleString('nl-NL')+' '+selected.unit}.</p>}
   </>}
  </section>
 </>;
}
