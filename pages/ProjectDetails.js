import "../css/projectDetails.css";
import { loadProjectDetails, mediaUrl } from "../code/projectDetailsApi.js";
import { dictionary } from "../code/language.js";

const words = {
  fa: {
    projects: "پروژه‌ها", story: "روایت پروژه", gallery: "گالری پروژه",
    all: "همه", photos: "تصویر", more: "تصویر دیگر", tour: "تور مجازی ۳۶۰°",
    related: "پروژه‌های مرتبط", archive: "همه پروژه‌ها", enlarge: "بزرگ‌نمایی",
    next: "تصویر بعدی", prev: "تصویر قبلی", close: "بستن", of: "از",
    living: "نشیمن", kitchen: "آشپزخانه", bedroom: "اتاق خواب",
    details: "جزئیات", exterior: "نمای بیرونی", bathroom: "حمام", other: "سایر"
  },
  en: {
    projects: "Projects", story: "Project story", gallery: "Project gallery",
    all: "All", photos: "photos", more: "more photos", tour: "360° virtual tour",
    related: "Related projects", archive: "All projects", enlarge: "Enlarge",
    next: "Next image", prev: "Previous image", close: "Close", of: "of",
    living: "Living room", kitchen: "Kitchen", bedroom: "Bedroom",
    details: "Details", exterior: "Exterior", bathroom: "Bathroom", other: "Other"
  }
};
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));
const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const expand = icon("M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6");
const arrow = icon("M4 20 20 4M5 4h15v15");
const orbit = icon("M2 12a10 5 0 1 0 20 0a10 5 0 1 0-20 0M9 14l3 3-3 3M12 3v8");
const step = icon("M5 12h14m-6-6 6 6-6 6");

function address(value) {
  try { return mediaUrl(value, location.origin); } catch { return ""; }
}
function picture(item, fallback, hero = false) {
  const src = address(item?.src);
  if (!src) return "";
  const sources = typeof item.srcset === "string" ? item.srcset.split(",").map(entry => {
    const [url, width, extra] = entry.trim().split(/\s+/);
    const valid = address(url);
    return valid && !extra && /^\d+w$/.test(width) ? valid + " " + width : "";
  }).filter(Boolean).join(", ") : "";
  const sizes = item.sizes || (hero ? "94vw" : "(max-width: 700px) 92vw, 55vw");
  return `<img alt="${esc(item.alt || fallback)}" src="${esc(src)}"
    ${sources ? `srcset="${esc(sources)}" sizes="${esc(sizes)}"` : ""}
    ${hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
function tourLink(value) {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (/^#\/[a-z\d_/-]+(?:\?[^\s]*)?$/i.test(url)) return url;
  if (!/^(?:https?:\/\/|\/(?!\/))/i.test(url)) return "";
  return address(url);
}
function room(item, labels) {
  const group = item.category ?? item.room ?? item.space;
  const id = String(group?.slug ?? group?.name ?? group ?? "").trim();
  const key = id.toLowerCase().replace(/^living[-_ ]room$/, "living");
  const known = ["living","kitchen","bedroom","bathroom","exterior","details","other"];
  return known.includes(key) ? labels[key] : String(group?.name || id || labels.other);
}
function labelCount(n, lang, label) {
  const word = lang === "en" && n === 1 ? label.replace(/photos$/, "photo") : label;
  return new Intl.NumberFormat(lang).format(n) + " " + word;
}

export default async function ProjectDetails({slug, lang = "en", signal}) {
  lang = lang === "fa" ? "fa" : "en";
  let d;
  if (import.meta.env.DEV && import.meta.env.VITE_PROJECT_DETAILS_DEMO === "true") {
    const response = await fetch("/asma-demo/" + lang + ".json", {signal});
    if (!response.ok) throw Error("Missing ASMA demo data");
    const samples = await response.json();
    if (!Object.hasOwn(samples,slug)) throw Object.assign(Error("Unknown demo project"),{status:404});
    d = samples[slug];
  } else {
    d = await loadProjectDetails(slug, lang, signal);
  }
  const w = {...words[lang], ...dictionary(lang).ui?.projectDetails};
  const archive = esc(d.allProjectsUrl || "#/project");
  const projectType = d.category?.name || (typeof d.category === "string" ? d.category : "") || d.labels.work;
  const tour = tourLink(d.tourUrl ?? d.tour_url ?? d.virtual_tour_url);
  const facts = ["location","area","year","client","status"]
    .filter(k => d[k] != null && String(d[k]).trim())
    .map(k => `<div><dt>${esc(d.labels[k])}</dt><dd><bdi>${esc(d[k])}</bdi></dd></div>`).join("");
  const photos = d.gallery.filter(item => address(item?.src));
  const groups = [...new Set(photos.map(item => room(item,w)))];
  const filters = groups.length > 1 ? `<div class="pd-tabs" role="group" aria-label="${esc(w.gallery)}">
    ${[w.all,...groups].map((v,i) => `<button type="button" data-filter="${i}" aria-pressed="${i===0}">${esc(v)}</button>`).join("")}</div>` : "";
  const slides = photos.map((item,i) => `
    <button type="button" class="pd-photo" data-group="${groups.indexOf(room(item,w))+1}"
      data-full="${esc(address(item.full) || address(item.src))}">
      ${picture(item,d.title+" "+(i+1))}<i>${expand}</i><span hidden></span>
    </button>`).join("");
  const related = d.related.filter(p => p.slug !== slug && address(p.image?.src))
    .map(p => `<a href="#/project/${encodeURIComponent(p.slug)}">
      ${picture(p.image,p.title)}<strong>${esc(p.title)} ${arrow}</strong></a>`).join("");
  const cover = address(d.cover?.src);
  const count = esc(labelCount(photos.length,lang,w.photos));
  return `<asma-project class="pd" dir="${lang==="fa"?"rtl":"ltr"}" lang="${lang}"
    data-more="${esc(w.more)}" data-of="${esc(w.of)}">
    <div class="pd-path"><a href="${archive}">${esc(w.projects)}</a>${icon("M9 5l7 7-7 7")}${esc(projectType)}</div>
    <div class="pd-title"><h1>${esc(d.title)}</h1>
      ${tour ? `<a class="pd-tour" href="${esc(tour)}">${orbit}${esc(w.tour)}</a>` : ""}
    </div>
    ${cover ? `<div class="pd-hero">
      <button type="button" data-cover="${esc(address(d.cover.full) || cover)}" aria-label="${esc(w.enlarge)} · ${esc(d.title)}">
        ${picture(d.cover,d.title,true)}<i>${expand}</i>
      </button>
      ${photos.length?`<button type="button" data-jump>${icon("M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z")}${count}${icon("M5 9l7 7 7-7")}</button>`:""}
    </div>` : ""}
    <div class="pd-info">
      <section><small>${esc(d.labels.overview || w.story)}</small>
        ${d.overviewTitle || d.overview_title ? `<h2>${esc(d.overviewTitle || d.overview_title)}</h2>` : ""}
        <p>${esc(d.overview)}</p>
      </section>
      ${facts ? `<dl>${facts}</dl>` : ""}
    </div>
    ${photos.length ? `<section class="pd-gallery" tabindex="-1">
      <div class="pd-row"><h2>${esc(w.gallery)}</h2><output aria-live="polite"></output>${filters}</div>
      <div class="pd-grid">${slides}</div>
      <div class="pd-thumbs"></div>
    </section>` : ""}
    <section class="pd-related"><div class="pd-row">
      ${related ? `<h2>${esc(w.related)}</h2>` : ""}
      <a href="${archive}">${esc(d.labels.button || w.archive)} ${arrow}</a>
    </div><div class="pd-cards">${related}</div></section>
    <dialog aria-label="${esc(w.gallery)}">
      <img alt=""><button type="button" data-close aria-label="${esc(w.close)}">${icon("M5 5l14 14M19 5 5 19")}</button>
      <button type="button" data-step="-1" aria-label="${esc(w.prev)}">${step}</button>
      <button type="button" data-step="1" aria-label="${esc(w.next)}">${step}</button>
      <div aria-live="polite"></div>
    </dialog>
  </asma-project>`;
}

class ProjectView extends HTMLElement {
  connectedCallback() {
    // Defer setup until the router has inserted the complete page.
    queueMicrotask(() => { if (this.isConnected && !this.events) this.start(); });
  }
  disconnectedCallback() {
    this.events?.abort();
    this.events = null;
    this.querySelector("dialog[open]")?.close();
  }
  start() {
    this.events = new AbortController();
    const on = (el,key,fn) => el?.addEventListener(key,fn,{signal:this.events.signal});
    const find = s => this.querySelector(s);
    const all = s => [...this.querySelectorAll(s)];
    const gallery = find(".pd-gallery"), box = find("dialog"), cover = find("[data-cover]");
    const grid = find(".pd-grid"), thumbs = find(".pd-thumbs"), output = find("output");
    const mobile = matchMedia("(max-width:700px)");
    const buttons = all(".pd-photo"), filters = all("[data-filter]");
    const num = new Intl.NumberFormat(this.lang);
    const rtl = () => this.dir === "rtl";
    let list = buttons, index = 0, viewing = [], position = 0;
    const count = (i,n) => num.format(i+1) + " " + this.dataset.of + " " + num.format(n);
    const select = (i,scroll=false) => {
      if (!list.length) return;
      index = (i+list.length)%list.length;
      output.textContent = count(index,list.length);
      grid.dataset.size = Math.min(3,list.length);
      buttons.forEach(b => {b.hidden=true;});
      list.forEach((b,k) => {
        b.hidden = mobile.matches ? k!==index : k>2;
        b.dataset.slot = k;
        const extra = b.querySelector("span");
        extra.hidden = mobile.matches || k!==2 || list.length<=3;
        if(!extra.hidden) extra.textContent = labelCount(list.length-3,this.lang,this.dataset.more);
        thumbs.children[k].setAttribute("aria-pressed",String(k===index));
      });
      if(scroll && mobile.matches) thumbs.children[index].scrollIntoView({block:"nearest",inline:"nearest"});
    };
    const filter = id => {
      if (!gallery) return;
      filters.forEach(b => b.setAttribute("aria-pressed",String(b.dataset.filter===id)));
      list = buttons.filter(b => id==="0" || b.dataset.group===id);
      thumbs.replaceChildren(...list.map((b,k)=>{
        const thumb = document.createElement("button");
        thumb.type="button";
        thumb.dataset.thumb=k;
        const img=b.querySelector("img").cloneNode();
        img.sizes="64px";
        thumb.append(img);
        return thumb;
      }));
      thumbs.hidden = list.length<2;
      select(0);
    };
    const show = i => {
      position=(i+viewing.length)%viewing.length;
      const b=viewing[position], img=box.querySelector("img");
      img.src=b.dataset.full || b.dataset.cover;
      img.alt=b.querySelector("img").alt;
      box.querySelector("div").textContent=img.alt+" · "+count(position,viewing.length);
      all("[data-step]").forEach(el=>el.hidden=viewing.length<2);
      if(!box.open)box.showModal();
    };
    filter("0");
    on(mobile,"change",()=>select(index));
    on(this,"click",e=>{
      const b=e.target.closest("button");
      if(!b) return;
      const a=b.dataset;
      if("jump" in a){
        gallery.focus({preventScroll:true});
        gallery.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
      } else if("filter" in a) filter(a.filter);
      else if("thumb" in a) select(+a.thumb,true);
      else if("cover" in a){viewing=[cover,...buttons];show(0);}
      else if("full" in a){viewing=list;show(!b.querySelector("span").hidden?3:list.indexOf(b));}
      else if("step" in a)show(position+Number(a.step));
      else if("close" in a)box.close();
    });
    on(box,"click",e=>{if(e.target===box)box.close()});
    on(box,"close",()=>{
      const k=list.indexOf(viewing[position]);
      if(mobile.matches && k>=0 && viewing===list) select(k,true);
    });
    on(box,"keydown",e=>{
      if(!["ArrowRight","ArrowLeft"].includes(e.key))return;
      e.preventDefault();
      show(position+((e.key==="ArrowRight")!==rtl()?1:-1));
    });
    for(const surface of [grid,box]){
      let start;
      on(surface,"touchstart",e=>{start=e.touches.length===1?e.touches[0]:null});
      on(surface,"touchend",e=>{
        if(!start || (surface===grid&&!mobile.matches))return;
        const end=e.changedTouches[0], dx=end.clientX-start.clientX, dy=end.clientY-start.clientY;
        start=null;
        if(Math.abs(dx)<45 || Math.abs(dx)<Math.abs(dy)*1.5)return;
        if(e.cancelable)e.preventDefault();
        const delta=(dx>0)===rtl()?1:-1;
        if(surface===box)show(position+delta);else select(index+delta,true);
      });
    }
  }
}
if(!customElements.get("asma-project"))customElements.define("asma-project",ProjectView);
