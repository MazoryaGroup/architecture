import { translator } from "../code/language.js";
import { getPublicProjects, getProjectCategories, getFeaturedProjects, publicProjectHref } from "../code/publicApi.js";
import "../css/projects.css";

const escape = s => String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg>';
const moveIcon = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>';
const href = p => escape(publicProjectHref(p.slug));
const img = (p,hero=false) => p.src ? `<img alt="${escape(p.title)}" src="${escape(p.src)}"
  ${hero?'fetchpriority="high"':'loading="lazy"'} decoding="async">` : "";
const slide = p => `${img(p,true)}<strong><b>${escape(p.title)}</b> ${arrow}</strong>`;
const emptyMessage=(lang,failed=false)=>lang==="fa"?(failed?"دریافت پروژه‌ها موقتاً ممکن نیست.":"در این دسته پروژه‌ای منتشر نشده است."):(failed?"Projects are temporarily unavailable.":"No published projects in this category.");
function results(page,t,lang) {
  const list=page.items;
  const pagination=page.lastPage>1?`<div class="pj-bar pj-pagination">
    <button type="button" data-page="${page.page-1}" ${page.page<=1?"disabled":""}>${escape(t.previous)}</button>
    <span>${new Intl.NumberFormat(lang).format(page.page)} / ${new Intl.NumberFormat(lang).format(page.lastPage)}</span>
    <button type="button" data-page="${page.page+1}" ${page.page>=page.lastPage?"disabled":""}>${escape(t.next)}</button>
  </div>`:"";
  if(!list.length)return `<p role="status">${escape(emptyMessage(lang))}</p>${pagination}`;
  const cards = list.map(p=>`<a href="${href(p)}"><div>${img(p)}</div><span>${escape(p.title)} ${arrow}</span></a>`);
  const batches = [];
  for(let i=0;i<cards.length;i+=4){
    const part=cards.slice(i,i+4);
    batches.push(`<div class="pj-pack" data-count="${part.length}">${part.join("")}</div>`);
  }
  const picked = list.find(p=>p.src)||list[0];
  return `<div class="pj-grid">
    ${batches.join("")}
  </div>
  ${pagination}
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
    this.pending?.abort();
    this.events = new AbortController();
    const on=(el,key,fn)=>el?.addEventListener(key,fn,{signal:this.events.signal});
    const {initial,slides,t,lang,failed}=JSON.parse(this.dataset.config);
    const hero=this.querySelector(".pj-hero");
    const lead=hero?.querySelector("a");
    const output=this.querySelector(".pj-results"),status=this.querySelector("[data-pj-status]");
    const filters=[...this.querySelectorAll("[data-group]")];
    let current=0,page=initial,group="",loading=false;
    const move=delta=>{
      if(!lead||!slides.length||!Number.isFinite(delta))return;
      current=(current+delta+slides.length)%slides.length;
      lead.href=publicProjectHref(slides[current].slug);
      lead.innerHTML=slide(slides[current]);
      const label=hero.querySelector("[data-pj-featured]");
      if(label)label.textContent="✳ "+(slides[current].featured?t.featured:t.heading);
    };
    hero?.querySelectorAll("[data-move]").forEach(b=>on(b,"click",()=>move(+b.dataset.move)));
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
      if(!start||!e.changedTouches?.length)return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.5))move((dx<0)!==rtl?1:-1);
    });
    const fetchPage=async(nextGroup,nextPage)=>{
      if(!this.isConnected||!Number.isSafeInteger(nextPage)||nextPage<1)return;
      this.pending?.abort();
      const controller=new AbortController();this.pending=controller;
      loading=true;
      output.setAttribute("aria-busy","true");
      if(status)status.textContent=lang==="fa"?"در حال دریافت پروژه‌ها…":"Loading projects…";
      try{
        const next=await getPublicProjects(lang,{category:nextGroup,page:nextPage,signal:controller.signal});
        if(controller.signal.aborted||!this.isConnected||this.pending!==controller)return;
        page=next;group=nextGroup;
        filters.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.group===group)));
        output.innerHTML=results(page,t,lang);
        if(status)status.textContent="";
      }catch(e){
        if(controller.signal.aborted||!this.isConnected||this.pending!==controller)return;
        if(status)status.textContent=lang==="fa"?"دریافت پروژه‌ها انجام نشد؛ فیلتر فعلی حفظ شده است. دوباره تلاش کنید.":"Unable to load projects. The previous results are unchanged. Please retry.";
      }finally{
        if(this.pending===controller&&!controller.signal.aborted&&this.isConnected){
          loading=false;output.removeAttribute("aria-busy");
        }
      }
    };
    for(const button of filters)on(button,"click",()=>fetchPage(button.dataset.group,1));
    on(output,"click",e=>{
      const button=e.target.closest("[data-page],[data-pj-retry]");
      if(!button||button.disabled)return;
      if(button.hasAttribute("data-pj-retry")){fetchPage(group,1);return;}
      const value=Number(button.dataset.page);
      if(!loading&&value>=1&&value<=page.lastPage&&value!==page.page)fetchPage(group,value);
    });
    function select(e) {
      const row=e.target.closest("[data-i]");
      if(!row || (e.type==="pointerover" && e.pointerType!=="mouse"))return;
      if(row.querySelector("button").getAttribute("aria-pressed")==="true")return;
      const p=page.items[Number(row.dataset.i)];
      if(!p)return;
      output.querySelectorAll("[data-i]").forEach(r=>
        r.querySelector("button").setAttribute("aria-pressed",String(r===row)));
      const preview=output.querySelector(".pj-preview");
      if(!preview)return;
      preview.href=publicProjectHref(p.slug);
      preview.setAttribute("aria-label",p.title);
      preview.innerHTML=img(p);
    }
    for(const evt of ["pointerover","focusin","click"])on(output,evt,select);
  }
  disconnectedCallback(){this.pending?.abort();this.events?.abort();}
}
if(!customElements.get("asma-projects")) customElements.define("asma-projects",ProjectArchive);

export default async function Projects({lang="en",signal}={}){
  const locale=lang==="fa"?"fa":"en",label=translator(locale,"projects"),t=label("archive");
  if(typeof t!=="object" || !t?.index)throw Error("Run node merge-projects.mjs");
  const [listResult,categoryResult,featuredResult]=await Promise.allSettled([
    getPublicProjects(locale,{signal}),getProjectCategories(locale,signal),getFeaturedProjects(locale,signal)
  ]);
  signal?.throwIfAborted();
  const failed=listResult.status==="rejected";
  const initial=failed?{items:[],page:1,lastPage:1}:listResult.value;
  const groups=[{key:"",title:t.all|| (locale==="fa"?"همه":"All")}];
  const categories=categoryResult.status==="fulfilled"?categoryResult.value:[];
  // Preserve server category keys; fall back to category names present in
  // loaded records if the standalone categories API is unavailable.
  for(const c of [...categories,...initial.items.map(item=>item.category).filter(Boolean)]){
    if(c.key&&!groups.some(g=>g.key===c.key))groups.push(c);
  }
  const featured=featuredResult.status==="fulfilled"?featuredResult.value.map(p=>({...p,featured:true})):[];
  const slides=[...featured,...initial.items.filter(p=>p.featured),...initial.items].filter((p,i,a)=>p.src&&a.findIndex(x=>x.slug===p.slug&&x.src)===i);
  const first=slides[0];
  return `<asma-projects class="pj" dir="${locale==="fa"?"rtl":"ltr"}" data-config="${escape(JSON.stringify({initial,slides,t,lang:locale,failed}))}">
    ${first?`<section class="pj-hero">
      <a aria-live="polite" href="${href(first)}">${slide(first)}</a>
      <span data-pj-featured>✳ ${escape(first.featured?t.featured:t.heading)}</span>
      ${slides.length>1?`<div>${[-1,1].map(n=>`<button type="button" data-move="${n}" aria-label="${escape(n<0?t.previous:t.next)}">${moveIcon}</button>`).join("")}</div>`:""}
    </section>`:""}
    <div class="pj-bar"><h1>✳ ${escape(t.heading)}</h1>
      ${groups.length>1?`<div>${groups.map(g=>`<button type="button" data-group="${escape(g.key)}" aria-pressed="${g.key===""}">${escape(g.title)}</button>`).join("")}</div>`:""}
    </div>
    <p data-pj-status role="status"></p>
    <div class="pj-results">${failed?`<p role="alert">${escape(emptyMessage(locale,true))}</p><button type="button" data-pj-retry>${locale==="fa"?"تلاش مجدد":"Try again"}</button>`:results(initial,t,locale)}</div>
  </asma-projects>`;
}
