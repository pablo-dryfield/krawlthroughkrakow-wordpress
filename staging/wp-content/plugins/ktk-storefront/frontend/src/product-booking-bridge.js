import {createElement,useState,useEffect} from 'react';
let engine;let promise;
const message='Booking tools could not load. Please try again or contact us.';
export function bookingEngineAvailable(){return Boolean(engine);}
export function loadBookingEngine(){promise ??= import('./product-booking-engine').then(value=>{engine=value;return value;});return promise;}
function required(name){if(!engine)throw new Error('Booking engine used before readiness: '+name);return engine[name];}
export default function ProductConfigurator(props){return createElement(required('ProductConfigurator'),props);}
export function CustomSelect(props){return createElement(required('CustomSelect'),props);}
export function resolveAddonMaxQuantity(...args){return required('resolveAddonMaxQuantity')(...args);}
export function getCountryOptions(...args){return required('getCountryOptions')(...args);}
export function getCountryCallingCode(...args){return required('getCountryCallingCode')(...args);}
export function normalizeContactPhone(...args){return required('normalizeContactPhone')(...args);}
export function normalizePhoneInput(...args){return required('normalizePhoneInput')(...args);}
export function phoneForApi(...args){if(!engine&&!String(args[0]||'').trim())return '';return required('phoneForApi')(...args);}
export function useBookingEngine(enabled){
 const[ready,setReady]=useState(Boolean(engine));const[error,setError]=useState('');
 useEffect(()=>{
  if(!enabled)return;if(engine){setReady(true);return;}
  let active=true,started=false,observer;
  const start=()=>{if(started)return;started=true;observer?.disconnect();document.removeEventListener('focusin',intent,true);document.removeEventListener('pointerover',intent,true);loadBookingEngine().then(()=>{if(active)setReady(true);}).catch(()=>{if(active)setError(message);});};
  const intent=event=>{const target=event.target?.closest?.('a[href]');if(!target)return;try{const url=new URL(target.href,window.location.href);if(url.origin===window.location.origin&&['#book','#build-your-booking'].includes(url.hash))start();}catch{}};
  const section=document.querySelector('#ktk-storefront-root #build-your-booking');
  if(!section||typeof IntersectionObserver==='undefined')start();
  else{observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))start();},{rootMargin:'1000px 0px'});observer.observe(section);document.addEventListener('focusin',intent,true);document.addEventListener('pointerover',intent,true);}
  return()=>{active=false;observer?.disconnect();document.removeEventListener('focusin',intent,true);document.removeEventListener('pointerover',intent,true);};
 },[enabled]);return{ready,error};
}
