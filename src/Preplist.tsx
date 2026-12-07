import type {EventData,PrepItem} from './types/event';
import {isPrepDone,type AutoPrepItem} from './planning/preplist';

export default function Preplist({event,automatic,onChange}:{event:EventData;automatic:AutoPrepItem[];onChange:(updates:Partial<EventData>)=>void}){
 const manual=event.preplist||[];
 const checks=event.preplistChecks||{};
 const done=automatic.filter(item=>isPrepDone(item,checks)).length+manual.filter(item=>item.done).length;
 const update=(id:number,changes:Partial<PrepItem>)=>onChange({preplist:manual.map(item=>item.id===id?{...item,...changes}:item)});
 const toggle=(item:AutoPrepItem,value:boolean)=>{
  // Store signatures only for current completed items; obsolete calculations cannot be checked.
  const next=Object.fromEntries(automatic.filter(row=>row.key!==item.key&&isPrepDone(row,checks)).map(row=>[row.key,row.signature]));
  if(value)next[item.key]=item.signature;
  onChange({preplistChecks:next});
 };
 return <section className="ed-preplist" aria-labelledby="ed-preplist-title">
  <div className="ed-section-heading"><h2 id="ed-preplist-title">Preplist</h2><span className="ed-production-count">{done} / {automatic.length+manual.length} gereed</span></div>
  <p className="ed-muted">Voorbereidend werk vóór het inpakken en het draaiboek.</p>
  {automatic.length>0&&<><h3>Automatisch uit de planning</h3>{automatic.map(item=><article className="ed-prep-card" key={item.key}>
   <label className="ed-prep-check"><input type="checkbox" checked={isPrepDone(item,checks)} onChange={e=>toggle(item,e.target.checked)}/><strong>{item.title}</strong>{item.review&&<span className="ed-production-status is-check">Controle</span>}</label>
   <div className="ed-prep-body"><div>{item.description}</div>
    {(Boolean(item.ingredients?.length)||item.instructions)&&<details className="ed-production-instructions"><summary>Recept & bereidingswijze</summary>
     {item.ingredients?.map((ingredient,i)=><div key={i}>{ingredient.amount.toLocaleString('nl-NL',{maximumFractionDigits:6})} {ingredient.unit} — {ingredient.name}</div>)}
     {item.instructions&&<div>{item.instructions}</div>}
    </details>}
   </div>
  </article>)}</>}
  <h3>Eigen voorbereidingen</h3>
  {manual.map(item=><article className="ed-prep-card" key={item.id}>
   <div className="ed-prep-manual"><input aria-label="Voorbereiding afgerond" type="checkbox" checked={item.done} onChange={e=>update(item.id,{done:e.target.checked})}/><input aria-label="Naam voorbereiding" placeholder="Bijv. garnering snijden" value={item.title} onChange={e=>update(item.id,{title:e.target.value,done:false})}/><button type="button" aria-label="Voorbereiding verwijderen" className="ed-edit-button" onClick={()=>{if(!item.title.trim()&&!item.description.trim()||window.confirm('Deze voorbereiding verwijderen?'))onChange({preplist:manual.filter(row=>row.id!==item.id)})}}>×</button></div>
   <textarea aria-label="Beschrijving voorbereiding" placeholder="Beschrijving, benodigdheden of werkwijze" value={item.description} onChange={e=>update(item.id,{description:e.target.value,done:false})}/>
  </article>)}
  <button type="button" className="ed-edit-button" onClick={()=>onChange({preplist:[...manual,{id:Math.max(Date.now(),...manual.map(item=>item.id+1)),title:'',description:'',done:false}]})}>+ Voorbereiding toevoegen</button>
 </section>;
}
