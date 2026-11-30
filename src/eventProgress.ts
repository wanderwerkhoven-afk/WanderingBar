import type {EventData} from './types/event';

/** Derive checklist progress from current event data, never stale persisted progress. */
export function eventProgress(event:EventData):number{
 const items=[...(event.tasks??[]).filter(t=>t.title.trim()),...(event.schedule??[]).filter(t=>t.title.trim()),...(event.packing??[]).filter(t=>t.quantity>0)];
 return items.length?Math.round(100*items.filter(t=>t.done).length/items.length):0;
}
