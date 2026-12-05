import {useId,useRef,useState} from 'react';
import {Search,X} from 'lucide-react';
import type {Item} from './types/inventory';
import './InventoryItemSearch.css';

type Props={
 items:readonly Item[];selectedId:string;onSelect:(item:Item|null)=>void;
 placeholder:string;label:string;manualLabel?:string;emptyLabel:string;
 details:(item:Item)=>string;searchText?:(item:Item)=>string;includeItem?:(item:Item)=>boolean;
};
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('nl');

/** The catalog's inline search, shared with the event packing list. */
export default function InventoryItemSearch({items,selectedId,onSelect,placeholder,label,manualLabel,emptyLabel,details,searchText,includeItem}:Props){
 const [query,setQuery]=useState(''),[open,setOpen]=useState(false);
 const input=useRef<HTMLInputElement>(null),results=useRef<HTMLDivElement>(null);
 const skipOpen=useRef(false);
 const id=useId();
 const selected=items.find(item=>item.id===selectedId);
 const words=normalize(query.trim()).split(/\s+/).filter(Boolean);
 const matches=items.filter(item=>{
  if(includeItem&&!includeItem(item))return false;
  const haystack=normalize(searchText?.(item)??[item.name,item.brand,item.subcategory].filter(Boolean).join(' '));
  return words.every(word=>haystack.includes(word));
 }).sort((a,b)=>a.name.localeCompare(b.name,'nl'));
 const close=()=>{setOpen(false);setQuery('')};
 const focusWithoutOpening=()=>{skipOpen.current=true;input.current?.focus();skipOpen.current=false};
 const choose=(item:Item|null)=>{onSelect(item);close();focusWithoutOpening()};

 return <div className="inventory-item-search" onBlur={e=>{
  if(!e.currentTarget.contains(e.relatedTarget))close();
 }} onKeyDown={e=>{
  if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();close();focusWithoutOpening()}
 }}>
  <input ref={input} type="search" aria-label={label} aria-controls={open?id:undefined} autoComplete="off"
   placeholder={selected?selected.name:placeholder} value={open?query:selected?.name||''}
   onFocus={()=>{if(!skipOpen.current){setOpen(true);setQuery('')}}}
   onChange={e=>{setQuery(e.target.value);setOpen(true)}}
   onKeyDown={e=>{
    if(e.key==='ArrowDown'&&open){e.preventDefault();results.current?.querySelector('button')?.focus()}
    if(e.key==='Enter'&&open){e.preventDefault();if(matches.length===1)choose(matches[0])}
   }}/>
  <button type="button" className="inventory-item-search-toggle" aria-label={open?'Zoeken sluiten':label} aria-controls={open?id:undefined} aria-expanded={open}
   onClick={()=>{if(open){close();focusWithoutOpening()}else{setOpen(true);setQuery('');input.current?.focus()}}}>{open?<X size={18}/>:<Search size={18}/>}</button>
  {open&&<div ref={results} id={id} className="inventory-item-search-results" role="group" aria-label="Zoekresultaten" onKeyDown={e=>{
   if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
   e.preventDefault();
   const buttons=Array.from(results.current?.querySelectorAll('button')??[]);
   const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
   if(e.key==='ArrowUp'&&index===0){focusWithoutOpening();return}
   buttons[index+(e.key==='ArrowDown'?1:-1)]?.focus();
  }}>
   {manualLabel&&<button type="button" onClick={()=>choose(null)}>{manualLabel}</button>}
   {matches.slice(0,12).map(item=><button type="button" key={item.id} onClick={()=>choose(item)}><strong>{item.name}</strong>{details(item)&&<small>{details(item)}</small>}</button>)}
   {matches.length===0&&<small role="status">{emptyLabel}</small>}
   {matches.length>12&&<small>{matches.length} resultaten. Typ verder om te verfijnen.</small>}
  </div>}
 </div>;
}
