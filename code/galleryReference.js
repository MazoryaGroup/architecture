import { section } from "./language.js";
export const catalog = [
  ["wide-0","living"],["detail-0","details"],["detail-1","details"],
  ["detail-2","bedroom"],["detail-4","details"],["detail-3","kitchen"],
  ["detail-5","bath"],["wide-2","details"],["wide-1","exterior"],
  ["gallery-1","details"],["wide-3","living"],["gallery-0","living"],
  ["gallery-2","exterior"],["gallery-3","bedroom"],["villa","exterior"],
  ["dining","living"],["frame-3","kitchen"],["frame-0","living"],["stair","details"]
];
export const source = id => "/images/asma-gallery/"+id+".webp";
const key="asma:gallery:reference";
let cached;
export function setReference(id){
  cached=id;
  try { if(id)sessionStorage.setItem(key,id); else sessionStorage.removeItem(key); } catch {}
}
export function getReference(){
  let id=cached;
  if(id===undefined)try{id=sessionStorage.getItem(key);}catch{}
  return catalog.some(([k])=>k===id)?{id,src:source(id)}:null;
}
export function galleryReference(tab,lang){
  if(!["studio","questionnaire"].includes(tab)||!getReference())return "";
  return '<asma-reference lang="'+(lang==="fa"?"fa":"en")+'"></asma-reference>';
}
if(!customElements.get("asma-reference"))customElements.define("asma-reference",class extends HTMLElement {
  connectedCallback(){
    const ref=getReference();
    if(!ref){this.remove();return;}
    const t=section("gallery")[this.lang];
    this.innerHTML='<aside class="d-box" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px"><img width="96" height="72" style="border-radius:10px;object-fit:cover"><strong></strong><button type="button" class="d-text" style="margin-inline-start:auto"></button></aside>';
    this.querySelector("img").src=ref.src;
    this.querySelector("img").alt=t.pictures[catalog.findIndex(([k])=>k===ref.id)];
    this.querySelector("strong").textContent=t.reference;
    const button=this.querySelector("button");
    button.textContent=t.remove;
    button.onclick=()=>{setReference(null);this.remove();};
  }
});
