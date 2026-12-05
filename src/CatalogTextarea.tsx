import {useLayoutEffect,useRef,type TextareaHTMLAttributes} from 'react';
import {fitCatalogTextarea} from './catalogTextareaSizing';

/** Refit on value and width changes, including saved text and mobile reflow. */
export default function CatalogTextarea({value,rows=3,...props}:TextareaHTMLAttributes<HTMLTextAreaElement>){
 const field=useRef<HTMLTextAreaElement>(null);
 useLayoutEffect(()=>{
  if(field.current)fitCatalogTextarea(field.current);
 },[value,rows]);
 useLayoutEffect(()=>{
  const element=field.current;
  if(!element)return;
  let width=element.clientWidth,active=true;
  const onResize=()=>{
   if(element.clientWidth===width)return;
   width=element.clientWidth;
   fitCatalogTextarea(element);
   width=element.clientWidth;
  };
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(onResize):null;
  observer?.observe(element);
  window.addEventListener('resize',onResize);
  document.fonts?.ready.then(()=>{if(active)fitCatalogTextarea(element)});
  return()=>{active=false;observer?.disconnect();window.removeEventListener('resize',onResize)};
 },[]);
 return <textarea {...props} ref={field} value={value} rows={rows}/>;
}
