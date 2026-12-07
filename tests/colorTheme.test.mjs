import {test} from 'node:test';
import {equal,ok,match,deepEqual} from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {COLOR_THEMES,COLOR_THEME_KEY,readColorTheme,saveColorTheme,applyColorTheme} from '../src/appearance/colorTheme.ts';

test('color theme is local, restores after reopening, and defaults safely',()=>{
 const values=new Map();
 const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 equal(readColorTheme(storage),'coffee');
 equal(saveColorTheme('sage',storage),true);
 equal(readColorTheme(storage),'sage');
 deepEqual([...values],[ [COLOR_THEME_KEY,'sage'] ]);
 for(const id of ['aperitivo','midnight','rose','verde','copper','golden-hour']){
  equal(saveColorTheme(id,storage),true);
  equal(readColorTheme(storage),id);
 }
 values.set(COLOR_THEME_KEY,'unrecognized');
 equal(readColorTheme(storage),'coffee');
 equal(readColorTheme({getItem(){throw Error()}}),'coffee');
 equal(saveColorTheme('ocean',{setItem(){throw Error()}}),false);
});

test('applying a theme updates the whole document and browser color',()=>{
 const attributes={};
 const page={documentElement:{dataset:{}},querySelector:selector=>{
  equal(selector,'meta[name="theme-color"]');
  return {setAttribute:(name,value)=>{attributes[name]=value}};
 }};
 for(const theme of COLOR_THEMES){
  applyColorTheme(theme.id,page);
  equal(page.documentElement.dataset.barbackTheme,theme.id);
  equal(attributes.content,theme.swatches[0]);
 }
 applyColorTheme('coffee',{...page,querySelector:()=>null});
});

const luminance=hex=>{
 const rgb=hex.match(/../g).map(part=>parseInt(part,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
};
const contrast=(one,two)=>{
 const a=luminance(one),b=luminance(two);
 return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
};
test('alternative palettes keep core text and action contrast readable',async()=>{
 const css=await readFile(new URL('../src/appearance/colorTheme.css',import.meta.url),'utf8');
 for(const theme of COLOR_THEMES.filter(t=>t.id!=='coffee')){
  const palette=css.split(`[data-barback-theme="${theme.id}"] {`)[1].split('}')[0];
  const colors=Object.fromEntries([...palette.matchAll(/--bar-([a-z-]+):#([a-f0-9]{6})/g)].map(([,role,value])=>[role,value]));
  equal('#'+colors.canvas,theme.swatches[0]);
  ok(contrast(colors.brand,colors.surface)>=4.5,`${theme.id}: action label on surface`);
  for(const [text,background] of [['ink','canvas'],['ink','surface'],['muted','panel'],['muted','highlight']]){
   ok(contrast(colors[text],colors[background])>=4.5,`${theme.id}: ${text} on ${background}`);
  }
  for(const button of ['brand','brand-mid','accent']){
   ok(contrast(colors['on-brand']??'ffffff',colors[button])>=4.5,`${theme.id}: action text on ${button}`);
  }
 }
 const main=await readFile(new URL('../src/main.tsx',import.meta.url),'utf8');
 const gate=await readFile(new URL('../src/cloud/CloudGate.tsx',import.meta.url),'utf8');
 const sync=await readFile(new URL('../src/cloud/storageSync.ts',import.meta.url),'utf8');
 match(main,/applyColorTheme\(readColorTheme\(\)\);\s*createRoot/);
 match(gate,/<ColorThemePicker\/>\s*<button className="cloud-secondary cloud-profile-logout"/);
 ok(!sync.includes(COLOR_THEME_KEY));
});

test('Rosé Spritz uses dark raspberry surfaces and light text with the existing stored ID',async()=>{
 const css=await readFile(new URL('../src/appearance/colorTheme.css',import.meta.url),'utf8');
 const block=css.split('[data-barback-theme="rose"] {')[1].split('}')[0];
 const colors=Object.fromEntries([...block.matchAll(/--bar-([a-z-]+):#([a-f0-9]{6})/g)].map(([,role,value])=>[role,value]));
 for(const role of ['canvas','shell-top','shell-bottom','header-top','header-bottom','surface','panel','white-surface']){
  ok(luminance(colors[role])<0.08,`Rosé: ${role} stays dark`);
 }
 ok(contrast(colors.ink,colors.surface)>=4.5);
 ok(contrast(colors['on-brand'],colors.brand)>=4.5);
 ok(css.includes(':root[data-barback-theme="rose"] :is(.shell,.cloud-profile-page){color-scheme:dark}'));
 equal(readColorTheme({getItem:()=> 'rose'}),'rose');
});
