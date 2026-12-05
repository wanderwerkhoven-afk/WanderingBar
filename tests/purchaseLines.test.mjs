import {test} from 'node:test';
import {deepEqual,equal} from 'node:assert/strict';
import {aggregateNeeds,purchaseLines} from '../src/planning/purchaseLines.ts';

const need=(name,amount,unit,inventoryItemId)=>({name,amount,unit,inventoryItemId});
const stock=(id,name,quantity,unit,extra={})=>({id,name,quantity,unit,...extra});
test('user examples: case, spaces, legacy links and aliases consolidate',()=>{
 const items=[stock('honey','Honingstroop',0,'ml')];
 const result=purchaseLines([
  need('Dry-ice',48,'Pellets'),need('dry-ice',8,' pellets '),
  need('Honingstroop',1200,'ml','honey'),need('Honingsiroop',200,'ML'),
  need('Soya licithine',12,'Thee lepel'),need('Soya licithine',2,'theelepels'),
 ],items,0);
 deepEqual(result.map(({name,amount,unit})=>[name.toLowerCase(),amount,unit]),[
  ['dry-ice',56,'pellets'],['honingstroop',1400,'ml'],['soya licithine',14,'thee lepel'],
 ]);
 equal(result[0].stock,null);equal(result[1].shortage,1400);
});
test('sum before using stock, margin and rounding to whole bottles',()=>{
 const items=[stock('gin','Gin',1,'flessen',{packageVolumeMl:700,price:20})];
 const [line]=purchaseLines([need('Gin',600,'ml','gin'),need('gin',600,'ML')],items,10);
 equal(Math.round(line.amount),1320);equal(line.stock,700);
 equal(Math.round(line.shortage),620);equal(line.purchaseQuantity,1);equal(line.cost,20);
});
test('mixed compatible units and package counts use the same stock only once',()=>{
 const items=[stock('juice','Appelsap',1,'flessen',{packageVolumeMl:1000})];
 const [line]=purchaseLines([need('Appelsap',1,'fles','juice'),need('Appelsap',200,'ml'),need('Appelsap',0.5,'liter')],items,0);
 equal(line.unit,'ml');equal(line.amount,1700);equal(line.stock,1000);equal(line.shortage,700);equal(line.purchaseQuantity,1);
 const [weight]=aggregateNeeds([need('Suiker',100,'gram'),need('suiker',0.2,'kg')],[]);
 equal(weight.amount,300);equal(weight.unit,'gram');
});
test('distinct explicit IDs, ambiguous names and missing IDs remain separate',()=>{
 const items=[stock('a','Gin',1,'ml'),stock('b','Gin',2,'ml')];
 const lines=purchaseLines([need('Gin',3,'ml','a'),need('Gin',4,'ml','b'),need('Gin',5,'ml'),need('Gin',6,'ml','missing')],items,0);
 equal(lines.length,4);
 equal(lines.find(line=>line.inventoryItemId==='a').stock,1);
 equal(lines.find(line=>line.inventoryItemId==='b').stock,2);
 equal(lines.find(line=>line.inventoryItemId==='missing').stock,null);
 equal(lines.find(line=>!line.inventoryItemId).stock,null);
});
test('incompatible units are not guessed and unknown stock stays unknown',()=>{
 const items=[stock('lec','Soya licithine',null,'gram')];
 const lines=purchaseLines([need('Soya licithine',3,'theelepel','lec'),need('Soya licithine',8,'gram','lec')],items,0);
 equal(lines.length,2);equal(lines.every(line=>line.stock===null&&line.shortage===null),true);
});

test('unchanged applesap behavior and unique inventory name ignoring extra spaces',()=>{
 const [line]=purchaseLines([need('Appelsap',240,'ml'),need(' appelsap ',320,'ml','juice')],[stock('juice','Appelsap',null,'flessen',{packageVolumeMl:1000})],0);
 equal(line.amount,560);equal(line.stock,null);
 const [spaced]=aggregateNeeds([need('Cold Brew Earl Grey',20,'ML'),need('Cold Brew  Earl Grey',10,'ml','tea')],[stock('tea','Cold Brew  Earl Grey',0,'ml')]);
 equal(spaced.amount,30);equal(spaced.inventoryItemId,'tea');
});
test('unknown package volume does not combine packages and liquid or invent stock',()=>{
 const lines=purchaseLines([need('Gin',1,'flessen','gin'),need('Gin',100,'ml','gin')],[stock('gin','Gin',1,'flessen',{brand:'0 ml'})],0);
 equal(lines.length,2);equal(lines.find(line=>line.unit==='ml').stock,null);
});
