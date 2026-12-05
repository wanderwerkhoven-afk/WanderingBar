import {test} from 'node:test';
import {equal} from 'node:assert/strict';
import {fitCatalogTextarea} from '../src/catalogTextareaSizing.ts';

test('catalog textarea grows for multiline content, shrinks back to rows and preserves manual height',()=>{
 const old=globalThis.getComputedStyle;
 globalThis.getComputedStyle=()=>({borderTopWidth:'1px',borderBottomWidth:'1px',paddingTop:'10px',paddingBottom:'10px',lineHeight:'20px'});
 let contentHeight=160;
 const field={rows:3,style:{height:'',minHeight:'0px',overflowY:''},get scrollHeight(){
  equal(this.style.height,'0px');equal(this.style.minHeight,'0px');equal(this.style.overflowY,'hidden');return contentHeight;
 }};
 try{
  fitCatalogTextarea(field);
  equal(field.style.minHeight,'162px');equal(field.style.height,'');equal(field.style.overflowY,'');
  contentHeight=40;
  fitCatalogTextarea(field);
  equal(field.style.minHeight,'82px');
  field.style.height='200px';contentHeight=260;
  fitCatalogTextarea(field);
  equal(field.style.minHeight,'262px');equal(field.style.height,'200px');
  contentHeight=40;fitCatalogTextarea(field);
  equal(field.style.minHeight,'82px');equal(field.style.height,'200px');
 }finally{if(old)globalThis.getComputedStyle=old;else delete globalThis.getComputedStyle}
});
