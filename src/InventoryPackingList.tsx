import {useMemo,useState} from 'react';
import {canSelectForPacking,indexPackingInventory,makeLinkedPackingItem,makeManualPackingItem,packingInventoryItem,packingItemName} from './planning/inventoryPacking';
import type {PackingItem} from './types/event';
import type {Item} from './types/inventory';
import InventoryItemSearch from './InventoryItemSearch';

type Props={packing:PackingItem[];items:Item[];fallbackOptions?:PackingItem[];onChange:(packing:PackingItem[])=>void};

export default function InventoryPackingList({packing,items,fallbackOptions=[],onChange}:Props){
 const [selectedId,setSelectedId]=useState('');
 const [quantity,setQuantity]=useState('');
 const [manualName,setManualName]=useState('');
 const [manualQuantity,setManualQuantity]=useState('1');
 const [manualUnit,setManualUnit]=useState('stuks');
 const manualAddition=makeManualPackingItem(packing,manualName,Number(manualQuantity),manualUnit);
 const inventory=useMemo(()=>indexPackingInventory(items),[items]);
 const fallbackItems:Item[]=fallbackOptions.map(row=>({id:'workshop-preset:'+row.name,name:row.name,unit:row.unit,category:'Bar & materialen',subcategory:'Workshopstandaard',quantity:null,location:'',notes:''}));
 const fallback= fallbackItems.find(item=>item.id===selectedId);
 const selected=inventory.get(selectedId)||fallback;
 const options=[...inventory.values()].filter(item=>canSelectForPacking(packing,item.id)).concat(fallbackItems);
 const changeSelection=(item:Item|null)=>{
  setSelectedId(item?.id??'');
  setQuantity(item?'1':'');
 };
 const count=Number(quantity);
 const addition=fallback&&Number.isFinite(count)&&count>0?{id:packing.reduce((max,row)=>Math.max(max,row.id),0)+1,name:fallback.name,unit:fallback.unit,quantity:count,done:false}:makeLinkedPackingItem(packing,inventory,selectedId,count);
 const save=()=>{
  if(!addition)return;
  onChange([...packing,addition]);
  changeSelection(null);
 };
 const update=(id:number,transform:(row:PackingItem)=>PackingItem)=>
  onChange(packing.map(row=>row.id===id?transform(row):row));

 return <>
  {packing.map(row=>{
   const item=packingInventoryItem(row,inventory);
   const name=packingItemName(row,inventory);
   const changedUnit=item&&item.unit.trim()!==row.unit;
   const note=!row.inventoryItemId?'Niet gekoppeld':!item?'Artikel niet beschikbaar in de inventaris':
    changedUnit?'Inventariseenheid is nu '+item.unit+'. Opgeslagen eenheid blijft behouden.':null;
   return <div className="ed-packing-row" key={row.id}>
    <input type="checkbox" aria-label={name+' ingepakt'} checked={row.done} onChange={e=>update(row.id,current=>({...current,done:e.target.checked}))}/>
    <div className="ed-packing-name"><strong>{name}</strong>{note&&<small>{note}</small>}</div>
    <label className="ed-packing-amount"><input type="number" min="0" step="any" aria-label={'Aantal '+name} value={row.quantity} onChange={e=>{
     const count=Number(e.target.value);
     if(!Number.isFinite(count)||count<0)return;
     update(row.id,current=>({...current,quantity:count,done:count===current.quantity&&current.done}));
    }}/><span>{row.unit}</span></label>
    <div className="ed-packing-actions">
     <button type="button" className="ed-edit-button" aria-label={name+' uit paklijst verwijderen'} onClick={()=>onChange(packing.filter(item=>item.id!==row.id))}>×</button>
    </div>
   </div>;
  })}
  <section className="ed-packing-picker" aria-labelledby="packing-inventory-title">
   <h3 id="packing-inventory-title" tabIndex={-1}>Toevoegen vanuit inventaris</h3>
   {inventory.size===0&&fallbackItems.length===0?<p className="ed-muted">Geen inventarisartikelen beschikbaar. Je kunt hieronder een los artikel toevoegen.</p>:<>
    <InventoryItemSearch items={options} selectedId={selectedId} onSelect={changeSelection}
     label="Zoek in inventaris" placeholder="Zoek een artikel, bijv. shaker of glazen…"
     details={item=>[item.category,item.subcategory,item.brand,item.location,item.unit].filter(Boolean).join(' · ')}
     searchText={item=>[item.name,item.category,item.subcategory,item.brand,item.location,item.unit].filter(Boolean).join(' ')}
     emptyLabel={options.length?'Geen artikelen gevonden.':'Alle beschikbare artikelen staan al op de paklijst.'}/>
    {selected&&<div className="ed-packing-picker-footer">
     <label className="ed-field ed-packing-picker-quantity">Aantal ({selected.unit})
      <input type="number" min="0" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)}/>
     </label>
     <button type="button" className="ed-packing-save" disabled={!addition} onClick={save}>+ Toevoegen aan paklijst</button>
    </div>}
    {selected&&<p className="ed-muted ed-packing-stock">Voorraad: {selected.quantity==null?'onbekend':selected.quantity.toLocaleString('nl-NL')+' '+selected.unit}.</p>}
   </>}
   <details className="ed-packing-manual">
    <summary>+ Los artikel toevoegen</summary>
    <form onSubmit={e=>{
     e.preventDefault();
     if(!manualAddition)return;
     onChange([...packing,manualAddition]);
     setManualName('');setManualQuantity('1');setManualUnit('stuks');
    }}>
     <p className="ed-muted">Alleen voor dit evenement, zonder voorraadkoppeling.</p>
     <label className="ed-field">Artikelnaam<input required value={manualName} onChange={e=>setManualName(e.target.value)} placeholder="Bijv. Servetten"/></label>
     <div className="ed-fields">
      <label className="ed-field">Aantal<input required type="number" min="0" step="any" value={manualQuantity} onChange={e=>setManualQuantity(e.target.value)}/></label>
      <label className="ed-field">Eenheid<input required value={manualUnit} onChange={e=>setManualUnit(e.target.value)} placeholder="stuks, kg, set…"/></label>
     </div>
     <button type="submit" className="ed-packing-save" disabled={!manualAddition}>+ Toevoegen aan paklijst</button>
    </form>
   </details>
  </section>
 </>;
}
