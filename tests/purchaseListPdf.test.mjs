import {test} from 'node:test';
import {deepEqual,equal,match,throws} from 'node:assert/strict';
import {purchaseLines} from '../src/planning/purchaseLines.ts';
import {buildPurchaseListPdf,purchaseListRows} from '../src/documents/purchaseListPdf.ts';

const event={title:'High Christmas’s cocktail',date:'2026-12-05',purchaseMargin:0};
const item=(id,name,quantity,unit,recipe)=>({id,name,quantity,unit,recipe});
const need=(name,amount,unit,inventoryItemId)=>({name,amount,unit,inventoryItemId});

test('checklist uses consolidated total required, not stock shortage, and keeps saved recipe',()=>{
 const items=[item('honey','Honingstroop',100,'ml','Honing (60%)\nWater (40%)'),item('dry','Dry-ice',0,'pellets')];
 const needs=[need('Honingstroop',120,'ml','honey'),need('Honingsiroop',80,'ML'),need('Dry-ice',48,'Pellets'),need('Dry-ice',8,'pellets','dry')];
 const lines=purchaseLines(needs,items,0);
 deepEqual(purchaseListRows(lines,items),[
  {name:'Dry-ice',amount:'56 pellets',recipe:''},
  {name:'Honingstroop',amount:'200 ml',recipe:'Honing (60%)\nWater (40%)'},
 ]);
 equal(lines.find(line=>line.name==='Honingstroop').shortage,100);
});
test('recipe lookup honors stable inventory ID without guessing on missing or ambiguous matches',()=>{
 const items=[item('a','Siroop',0,'ml','Recept A'),item('b','Siroop',0,'ml','Recept B')];
 const rows=purchaseListRows(purchaseLines([need('Siroop',10,'ml','b'),need('Siroop',20,'ml','missing'),need('Siroop',5,'ml')],items,0),items);
 deepEqual(rows.map(row=>row.recipe),['Recept B','','']);
});
test('A4 PDF contains checkboxes, quantities, escaped recipe and correct PDF offsets',()=>{
 const items=[item('h','Honingstroop',0,'ml','Honing (60%)\nWater (40%)')];
 const data=buildPurchaseListPdf(event,purchaseLines([need('Honingstroop',200,'ml','h'),need('Café',10,'ml')],items,0),items);
 const pdf=Buffer.from(data).toString('latin1');
 match(pdf,/^%PDF-1\.4/);match(pdf,/\/Count 1 /);
 match(pdf,/3 0 obj\n<< \/Type \/Font .*\/BaseFont \/Helvetica /);
 match(pdf,/4 0 obj\n<< \/Type \/Font .*\/BaseFont \/Helvetica-Bold /);
 match(pdf,/\/Font << \/F1 3 0 R \/F2 4 0 R >>/);
 match(pdf,/Honingstroop/);match(pdf,/200 ml/);match(pdf,/Café/);
 equal(pdf.includes('Honing \\(60%\\)'),true);
 equal(pdf.includes('Water \\(40%\\)'),true);
 equal((pdf.match(/11 11 re S/g)||[]).length,2);
 const offset=Number(pdf.match(/startxref\n(\d+)/)[1]);
 equal(pdf.slice(offset,offset+4),'xref');
 const records=pdf.slice(offset).split('\n').filter(line=>/^\d{10} 00000 n /.test(line));
 records.forEach((record,i)=>equal(pdf.slice(Number(record.slice(0,10)),Number(record.slice(0,10))+String(i+1).length+6),(i+1)+' 0 obj'));
});
test('multiple pages keep all products and long recipe lines, without duplicate checkboxes',()=>{
 const recipe=Array.from({length:100},(_,i)=>'Receptregel '+(i+1)).join('\n');
 const items=[item('long','Lange siroop',0,'ml',recipe)];
 const needs=[need('Lange siroop',5,'ml','long'),...Array.from({length:55},(_,i)=>need('Product '+(i+1),10,'gram'))];
 const pdf=Buffer.from(buildPurchaseListPdf(event,purchaseLines(needs,items,0),items)).toString('latin1');
 equal(Number(pdf.match(/\/Count (\d+)/)[1])>2,true);
 equal((pdf.match(/11 11 re S/g)||[]).length,56);
 match(pdf,/Receptregel 100/);match(pdf,/Product 55/);match(pdf,/recept vervolg/);
});
test('zero needs are excluded and empty PDF is blocked',()=>{
 const lines=purchaseLines([need('Gin',0,'ml')],[],0);
 deepEqual(purchaseListRows(lines,[]),[]);
 throws(()=>buildPurchaseListPdf(event,lines,[]),/geen producten/);
});

test('compact A4 fits 40 ordinary product rows on one page',()=>{
 const needs=Array.from({length:40},(_,i)=>need('Product '+(i+1),100,'ml'));
 const pdf=Buffer.from(buildPurchaseListPdf(event,purchaseLines(needs,[],0),[])).toString('latin1');
 match(pdf,/\/Count 1 /);
 equal((pdf.match(/11 11 re S/g)||[]).length,40);
});
test('compact A4 fits a typical 26-product event with multi-line recipes on one page',()=>{
 const items=Array.from({length:5},(_,i)=>item('recipe-'+i,'Siroop '+i,0,'ml','Honing (60%)\nWater (40%)'));
 const needs=[...items.map(i=>need(i.name,200,'ml',i.id)),...Array.from({length:21},(_,i)=>need('Product '+i,100,'ml'))];
 const pdf=Buffer.from(buildPurchaseListPdf(event,purchaseLines(needs,items,0),items)).toString('latin1');
 match(pdf,/\/Count 1 /);
 equal((pdf.match(/11 11 re S/g)||[]).length,26);
 equal((pdf.match(/Water \\\(40%\\\)/g)||[]).length,5);
});
