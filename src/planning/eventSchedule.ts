import type {EventData,ScheduleItem} from '../types/event';

const validTime=(time:string|undefined):time is string=>!!time&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
const minutes=(time:string)=>{const [hour,minute]=time.split(':').map(Number);return hour*60+minute;};

/** The screen and PDF share one chronological order, including overnight events. */
export function orderedEventSchedule(event:Pick<EventData,'arrival'|'departure'|'schedule'>):ScheduleItem[]{
 const anchor=validTime(event.arrival)?event.arrival:'00:00';
 const overnight=validTime(event.departure)&&event.departure<anchor;
 const key=(time:string)=>validTime(time)?minutes(time)+(overnight&&time<anchor?1440:0):Infinity;
 return [...(event.schedule||[])].sort((a,b)=>key(a.time)-key(b.time));
}
