import {test} from 'node:test';
import {deepEqual,equal,match} from 'node:assert/strict';
import {orderedEventSchedule} from '../src/planning/eventSchedule.ts';
import {buildPlanningPdf,planningSections} from '../src/documents/planningPdf.ts';
const activity=(id,time,title,description='',done=false)=>({id,time,title,description,done});
const event={title:'High Christmas’s cocktail',date:'2026-12-05',service:'High cocktail',guests:25,arrival:'18:00',start:'19:00',end:'01:00',departure:'02:00',city:'Enkhuizen',address:'Teststraat 1',logisticsNotes:'Ingang achter\nMeld bij bar',staff:[{id:1,name:'Wander',role:'Bartender',start:'18:00',end:'02:00'}],schedule:[activity(1,'00:30','Opruimen','Glazen tellen'),activity(2,'18:00','Opbouw','Bar opbouwen',true),activity(3,'','Nog plannen')]};
const pdf=e=>Buffer.from(buildPlanningPdf(e)).toString('latin1');
test('shared chronology keeps overnight order and untimed activities last without changing original',()=>{
 const before=structuredClone(event);
 deepEqual(orderedEventSchedule(event).map(row=>row.id),[2,1,3]);
 deepEqual(event,before);
});
test('planning includes all logistics, staff roles and times, and ordered activities with saved details',()=>{
 const sections=planningSections(event);
 deepEqual(sections.map(s=>s.title),['Planning & logistiek','Personeel','Draaiboek']);
 deepEqual(sections[2].rows.map(s=>s.value),['Opbouw','Opruimen','Nog plannen']);
 equal(sections[2].rows[0].done,true);
 const content=pdf(event);
 for(const value of ['Eventplanning','Teststraat 1','Ingang achter','Meld bij bar','Wander','Bartender','18:00','02:00','Bar opbouwen','Glazen tellen','Afgerond'])match(content,new RegExp(value));
 equal(content.indexOf('(Opbouw)')<content.indexOf('(Opruimen)'),true);
 match(content,/\/Count 1 /);
});
test('missing staff and schedules are explicit, and long text paginates',()=>{
 const empty=pdf({...event,staff:[],schedule:[]});
 match(empty,/Nog geen personeel ingepland/);match(empty,/Nog geen activiteiten gepland/);
 const long=pdf({...event,schedule:Array.from({length:120},(_,i)=>activity(i,'20:00','Activiteit '+i,'Omschrijving '+i))});
 equal(Number(long.match(/\/Count (\d+)/)[1])>1,true);
 match(long,/Omschrijving 119/);match(long,/Draaiboek \\\(vervolg\\\)/);
 equal((long.match(/\(Activiteit \d+\)/g)||[]).length,120);
});
