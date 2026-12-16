import { section, translator } from "../code/language.js";
import "../css/projects.css";

const local = section("projects");
// Only for the six sample records. API photos and categories take precedence.
const samples = new Map([
  ["azure-bay-residence", ["villa","villa"]],
  ["ocean-crest-living", ["gallery-1","residential"]],
  ["coastal-luxury-lifestyle", ["gallery-0","residential"]],
  ["harmony-interiors", ["gallery-3","residential"]],
  ["vistara-spaces", ["gallery-2","villa"]],
  ["the-art-of-living", ["dining","commercial"]]
]);
const escape = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const category = value => {
  const name = String(value?.slug ?? value ?? "").trim().toLowerCase();
  return new Map([["مسکونی","residential"],["تجاری","commercial"],["ویلا","villa"],["villas","villa"]]).get(name) || name;
};
async function loadProjects(lang, signal) {
  const api = import.meta.env.VITE_PROJECTS_API_URL;
  let data = local[lang];
  if (api) {
    const url = new URL(api,location.origin);
    url.searchParams.set("lang",lang);
    const res = await fetch(url,{signal,headers:{Accept:"application/json"}});
    if (!res.ok) throw Error("Projects HTTP " + res.status);
    const json = await res.json();
    data = json?.data ?? json;
  }
  const projects = Array.isArray(data) ? data : data?.projects;
  if (!Array.isArray(projects)) throw Error("Invalid projects response");
  const items = projects.map(item => {
    const {slug,title} = item;
    if (typeof slug !== "string" || !/^[a-z0-9_-]+$/i.test(slug) || typeof title !== "string")
      throw Error("Invalid project");
    const demo = !api && samples.get(slug);
    const src = demo ? "/images/asma-projects/"+demo[0]+".webp" : item.src;
    if (typeof src !== "string" || !/^(?:https?:\/\/|\/(?!\/))/i.test(src)) throw Error("Invalid project image");
    return {slug,title,src,demo:Boolean(demo),srcset:demo ? "" : item.srcset,
      group:category(item.category ?? (demo ? demo[1] : "")),
      featured:Boolean(item.featured || item.is_marked || (demo && demo[0]==="villa"))};
  });
  return items;
}

const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg>';
const moveIcon = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>';
const href = p => "#/project/"+p.slug;
const img = (p,hero=false) => `<img alt="" src="${escape(p.src)}"
  ${p.srcset ? `srcset="${escape(p.srcset)}" sizes="${hero?"96vw":"(max-width:640px) 94vw, 48vw"}"` : ""}
  ${hero?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
const slide = p => `${img(p,true)}<strong><b>${escape(p.title)}</b> ${arrow}</strong>`;
function results(list,t,all) {
  const gallery = all && list.length===samples.size && list.every(p=>p.demo)
    ? list.filter(p=>!["azure-bay-residence","the-art-of-living"].includes(p.slug)) : list;
  const cards = gallery.map(p=>`<a href="${href(p)}"><div>${img(p)}</div><span>${escape(p.title)} ${arrow}</span></a>`);
  const batches = [];
  for(let i=0;i<cards.length;i+=4){
    const part=cards.slice(i,i+4);
    batches.push(`<div class="pj-pack" data-count="${part.length}">${part.join("")}</div>`);
  }
  const picked = list.find(p=>p.slug==="the-art-of-living") || list[0];
  return `<div class="pj-grid">
    ${batches.join("")}
  </div>
  <section class="pj-index">
    <h2>${escape(t.index)}</h2>
    <div class="pj-body">
      <div class="pj-rows">${list.map((p,i)=>`<div class="pj-row" data-i="${i}">
        <button type="button" aria-label="${escape(t.preview+" — "+p.title)}" aria-pressed="${p===picked}">${escape(p.title)}</button>
        <a aria-label="${escape(t.open+" — "+p.title)}" href="${href(p)}">${arrow}</a>
      </div>`).join("")}</div>
      <a class="pj-preview" href="${href(picked)}" aria-label="${escape(picked.title)}">${img(picked)}</a>
    </div>
  </section>`;
}
class ProjectArchive extends HTMLElement {
  connectedCallback() {
    this.events?.abort();
    this.events = new AbortController();
    const on=(el,key,fn)=>el.addEventListener(key,fn,{signal:this.events.signal});
    const {items,t}=JSON.parse(this.dataset.config);
    const slides=[...items.filter(p=>p.featured),...items.filter(p=>!p.featured)];
    const hero=this.querySelector(".pj-hero");
    const lead=hero.querySelector("a");
    const output=this.querySelector(".pj-results");
    const filters=[...this.querySelectorAll("[data-group]")];
    let current=0, list=items;
    const move=delta=>{
      current=(current+delta+slides.length)%slides.length;
      lead.href=href(slides[current]);
      lead.innerHTML=slide(slides[current]);
    };
    hero.querySelectorAll("[data-move]").forEach(b=>on(b,"click",()=>move(+b.dataset.move)));
    const rtl=this.dir==="rtl";
    on(hero,"keydown",e=>{
      if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
      e.preventDefault();
      move((e.key==="ArrowRight")!==rtl ? 1 : -1);
    });
    let start;
    on(hero,"touchstart",e=>{start=e.touches.length===1 ? e.touches[0] : null;});
    on(hero,"touchcancel",()=>{start=null;});
    on(hero,"touchend",e=>{
      if(!start)return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.5))move((dx<0)!==rtl?1:-1);
    });
    for(const button of filters) on(button,"click",()=>{
      const group=button.dataset.group;
      list=group==="all"?items:items.filter(p=>p.group===group);
      filters.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
      output.innerHTML=results(list,t,group==="all");
    });
    function select(e) {
      const row=e.target.closest("[data-i]");
      if(!row || (e.type==="pointerover" && e.pointerType!=="mouse"))return;
      if(row.querySelector("button").getAttribute("aria-pressed")==="true")return;
      const p=list[Number(row.dataset.i)];
      output.querySelectorAll("[data-i]").forEach(r=>
        r.querySelector("button").setAttribute("aria-pressed",String(r===row)));
      const preview=output.querySelector(".pj-preview");
      preview.href=href(p);
      preview.setAttribute("aria-label",p.title);
      preview.innerHTML=img(p);
    }
    for(const evt of ["pointerover","focusin","click"])on(output,evt,select);
  }
  disconnectedCallback(){this.events?.abort();}
}
if(!customElements.get("asma-projects")) customElements.define("asma-projects",ProjectArchive);

export default async function Projects({lang="en",signal}={}){
  const locale=lang==="fa"?"fa":"en";
  const items=await loadProjects(locale,signal);
  const label=translator(locale,"projects");
  const t=label("archive");
  if(typeof t!=="object" || !t?.index)throw Error("Run node merge-projects.mjs");
  if(!items.length)return `<section class="pj"><h1>${escape(t.heading)}</h1><p role="status">${escape(label("noProjectsPublishedYet"))}</p></section>`;
  const groups=["all",...["residential","commercial","villa"].filter(g=>items.some(p=>p.group===g))];
  const featured=items.find(p=>p.featured)||items[0];
  return `<asma-projects class="pj" dir="${locale==="fa"?"rtl":"ltr"}" data-config="${escape(JSON.stringify({items,t}))}">
    <section class="pj-hero">
      <a aria-live="polite" href="${href(featured)}">${slide(featured)}</a>
      <span>✳ ${escape(t.featured)}</span>
      ${items.length>1?`<div>${[-1,1].map(n=>`<button type="button" data-move="${n}" aria-label="${escape(n<0?t.previous:t.next)}">${moveIcon}</button>`).join("")}</div>`:""}
    </section>
    <div class="pj-bar"><h1>✳ ${escape(t.heading)}</h1>
      ${groups.length>1?`<div>${groups.map(g=>`<button type="button" data-group="${g}" aria-pressed="${g==="all"}">${escape(t[g])}</button>`).join("")}</div>`:""}
    </div>
    <div class="pj-results">${results(items,t,true)}</div>
  </asma-projects>`;
}
