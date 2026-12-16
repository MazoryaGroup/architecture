import { section, dictionary } from "../code/language.js";
import "../css/blogDetails.css";
const mock = section("blogDetails");

const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const validSlug = (value) =>
  typeof value === "string" && /^[\p{L}\p{M}\p{N}_\u200c-]+$/u.test(value);

async function loadArticle(raw, lang, signal) {
  let slug;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    slug = "";
  }
  const endpoint = import.meta.env.VITE_BLOG_DETAILS_API_URL;
  if (!validSlug(slug) || (!endpoint && !Object.hasOwn(mock[lang], slug))) {
    throw Object.assign(new Error("Article not found"), { status: 404 });
  }
  if (!endpoint) return mock[lang][slug];
  const url = new URL(endpoint, location.origin);
  url.pathname =
    url.pathname.replace(/\/+$/, "") + "/" + encodeURIComponent(slug);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw Object.assign(new Error("Article HTTP " + response.status), {
      status: response.status,
    });
  const body = await response.json();
  const data = body?.data ?? body;
  if (data?.slug !== slug || !data.title || !Array.isArray(data.sections))
    throw new Error("Invalid article");
  return data;
}

const labels = {
  fa: {
    journal: "مجله آسما", interior: "طراحی داخلی", materials: "متریال", architecture: "معماری",
    toc: "در این مقاله", share: "اشتراک‌گذاری", copy: "کپی لینک", copied: "لینک کپی شد.",
    manual: "لینک را کپی کنید", minute: "دقیقه مطالعه", minutes: "دقیقه مطالعه",
    summary: "جمع‌بندی", points: "نکات کلیدی", related: "مقاله‌های مرتبط", all: "همه مقاله‌ها",
    offline: "اشتراک‌گذاری پس از انتشار مقاله فعال می‌شود."
  },
  en: {
    journal: "ASMA Journal", interior: "Interior design", materials: "Materials", architecture: "Architecture",
    toc: "In this article", share: "Share", copy: "Copy link", copied: "Link copied.",
    manual: "Copy this link", minute: "min read", minutes: "min read",
    summary: "Summary", points: "Key points", related: "Related articles", all: "All articles",
    offline: "Sharing is available when the article is published."
  }
};

// Keep the local articles consistent with the journal archive.
const samples = new Map([
  ["how-modern-interior-design-balance-aesthetics", ["dining", "interior", "wide-0", "wide-2"]],
  ["trending-and-innovation-in-interior-design", ["wide-2", "materials", "frame-3", "dining"]],
  ["transforming-spaces-into-experiences", ["detail-4", "architecture", "gallery-1", "wide-0"]],
  ["turning-spaces-into-inspiring-lifestyle-experiences", ["wide-0", "interior", "detail-2", "wide-3"]],
  ["delivering-spaces-that-inspire-comfort-style-and-functionality", ["detail-2", "interior", "wide-0", "dining"]],
  ["redefining-interiors-through-thoughtful-inspiring-design", ["wide-3", "materials", "wide-2", "frame-3"]],
  ["designing-interiors-that-reflect-comfort-and-elegance", ["frame-3", "interior", "detail-2", "wide-0"]],
  ["building-immersive-spaces-that-inspire-connection", ["gallery-1", "architecture", "wide-3", "detail-4"]]
]);
const array = v => Array.isArray(v) ? v : [];
const text = v => typeof v === "string" ? v.trim() : "";
const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon("M4 20 20 4M5 4h15v15");
const chevron = icon("M5 9l7 7 7-7");
function safeURL(value) {
  if (!text(value)) return "";
  try {
    const url = new URL(value,location.origin);
    return ["https:","http:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

function photo(item, alt, sample, hero = false) {
  const original = safeURL(item?.src ?? item);
  const src = sample ? "/images/asma-article/" + sample + ".webp" : original;
  if (!src) return "";
  const sources = !sample && text(item?.srcset).split(",").map(entry => {
    const [url,width,extra] = entry.trim().split(/\s+/);
    const safe = safeURL(url);
    return safe && !extra && /^\d+w$/.test(width) ? safe+" "+width : "";
  }).filter(Boolean).join(", ");
  return `<img alt="${esc(sample ? alt : item?.alt ?? alt)}" src="${esc(src)}"
    ${sample && original ? `data-fallback="${esc(original)}"` : ""}
    ${sources ? `sizes="${esc(item.sizes || "100vw")}" srcset="${esc(sources)}"` : ""}
    decoding="async" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}
function share(w,title) {
  const url = encodeURIComponent(location.href);
  const networks = location.protocol === "file:" ? "" : `
    <a target="_blank" rel="noopener noreferrer" aria-label="Telegram" href="https://t.me/share/url?url=${url}&amp;text=${encodeURIComponent(title)}">
      ${icon("M2 11l20-8-4 18-7-6-4 3v-5l11-7-9 9")}</a>
    <a target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" href="https://www.linkedin.com/sharing/share-offsite/?url=${url}">
      ${icon("M6 4a2 2 0 1 1-4 0a2 2 0 1 1 4 0M3 9v12h3V9zM10 9h3v2c4-5 9-2 9 2v8h-4v-7q-2-5-5 0v7h-3z")}</a>`;
  return `<div class="ar-share"><span>${esc(w.share)}</span>
    <div><button type="button" data-copy title="${esc(w.copy)}" aria-label="${esc(w.copy)}">
    ${icon("M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2")}</button>${networks}</div>
    <output role="status"></output><input hidden dir="ltr" readonly aria-label="${esc(w.manual)}"></div>`;
}

export default async function BlogDetails({slug,lang="en",signal}={}) {
  lang = lang==="fa" ? "fa" : "en";
  const d = await loadArticle(slug,lang,signal);
  const w = {...labels[lang], ...dictionary(lang).ui?.article};
  const sampleFor = key => import.meta.env.VITE_BLOG_DETAILS_API_URL ? null : samples.get(key);
  const sample = sampleFor(d.slug);
  const category = text(d.category?.name) || text(d.category) || text(d.category?.slug) || sample?.[1];
  const topic = ["materials","interior","architecture"].includes(category) ? w[category] : category;
  const author = text(d.author?.name) || text(d.author);
  const parts = array(d.sections).filter(Boolean).map(s => ({
    title:text(s.title), paragraphs:array(s.paragraphs).map(text).filter(Boolean)
  })).filter(s => s.title || s.paragraphs.length);
  const points = array(d.summary?.points).map(text).filter(Boolean);
  const note = text(d.summary?.description) || text(d.summary);
  const summary = note || points.length || text(d.summary?.title);
  const headings = parts.map(s=>s.title);
  if (summary) headings.push(text(d.summary?.title)||w.summary);
  const wordCount = [...headings,...parts.flatMap(s=>s.paragraphs),note,...points]
    .join(" ").trim().split(/\s+/).filter(Boolean).length;
  const duration = Number(d.reading_time ?? d.readingTime);
  const minutes = Number.isFinite(duration)&&duration>0 ? Math.ceil(duration) : Math.max(1,Math.ceil(wordCount/200));
  const read = new Intl.NumberFormat(lang).format(minutes)+" "+(minutes===1?w.minute:w.minutes);
  const meta = [author,text(d.date),read].filter(Boolean)
    .map((v,i)=>`<bdi${i===0 && author && d.role ? ` title="${esc(d.role)}"` : ""}>${esc(v)}</bdi>`).join("");
  const cover = photo(d.cover ?? d.image,d.title,sample?.[0],true);
  const images = array(d.images).map((v,i)=>photo(v,"",sample?.[i+2])).filter(Boolean);
  const pictures = images.length ? `<div class="ar-photos">${images.join("")}</div>` : "";
  const body = parts.map((p,i)=>`
    <section data-section="${i}" tabindex="-1">
      ${p.title ? `<h2>${esc(p.title)}</h2>` : ""}
      ${p.paragraphs.map(v=>`<p>${esc(v)}</p>`).join("")}
    </section>${i===0 ? pictures : ""}`).join("");
  const takeaway = summary ? `<section class="ar-note" data-section="${parts.length}" tabindex="-1">
    <h2>${esc(headings.at(-1))}</h2>${note ? `<p>${esc(note)}</p>` : ""}
    ${points.length ? `<details><summary>${esc(w.points)} ${chevron}</summary>
      <ul>${points.map(v=>`<li>${esc(v)}</li>`).join("")}</ul></details>` : ""}
    </section>` : "";
  const entries = headings.map((v,i)=>v ? `<button type="button" data-go="${i}">${esc(v)}</button>`:"").join("");
  const cards = array(d.related).filter(p=>validSlug(p?.slug) && p.slug!==d.slug && text(p.title))
    .map(p=>`<a href="#/blog-post/${encodeURIComponent(p.slug)}">
      ${photo(p.image ?? p.cover,"",sampleFor(p.slug)?.[0])}
      <strong>${esc(p.title)} ${arrow}</strong></a>`).join("");
  return `<asma-article class="ar" lang="${lang}" dir="${lang==="fa"?"rtl":"ltr"}"
    data-success="${esc(w.copied)}" data-manual="${esc(w.manual)}" data-offline="${esc(w.offline)}">
    <div class="ar-progress" aria-hidden="true"></div>
    <article>
      <div class="ar-head">
        <div class="ar-path"><a href="#/blog">${esc(w.journal)}</a>${topic ? `<span>/</span>${esc(topic)}` : ""}</div>
        <h1>${esc(d.title)}</h1>
        <div class="ar-meta">${meta}</div>
      </div>
      ${cover ? `<div class="ar-cover">${cover}</div>` : ""}
      <div class="ar-layout">
        <div class="ar-side">
        ${entries ? `<nav class="ar-toc" aria-label="${esc(w.toc)}">
          <button type="button" data-toggle aria-expanded="false" aria-controls="ar-links">${esc(w.toc)}${chevron}</button>
          <strong>${esc(w.toc)}</strong><div id="ar-links">${entries}</div>
        </nav>` : ""}
        ${share(w,d.title)}</div>
        <div class="ar-copy">${body || pictures}${takeaway}</div>
      </div>
    </article>
    ${cards ? `<section class="ar-related">
      <div><h2>${esc(w.related)}</h2><a href="#/blog">${esc(w.all)} ${arrow}</a></div>
      <div class="ar-cards">${cards}</div></section>` : ""}
  </asma-article>`;
}

// Public pages are inserted as HTML. Keep listeners scoped to this article.
class ArticleView extends HTMLElement {
  connectedCallback(){
    queueMicrotask(()=>{if(this.isConnected && !this.events)this.start()});
  }
  disconnectedCallback(){
    this.events?.abort();
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
    this.events=null;
  }
  start(){
    this.events=new AbortController();
    const {signal}=this.events;
    const find=s=>this.querySelector(s);
    const bar=document.getElementById("header");
    const article=find("article"), content=find(".ar-copy"), toc=find(".ar-toc");
    const links=[...this.querySelectorAll("[data-go]")];
    const sections=links.map(b=>find(`[data-section="${b.dataset.go}"]`));
    const toggle=find("[data-toggle]");
    const progress=find(".ar-progress");
    const resize=()=>{
      const h=bar?.offsetHeight||0;
      this.style.setProperty("--ar-header",h+"px");
      schedule();
    };
    const update=()=>{
      this.frame=0;
      const top=Math.max(0,bar?.getBoundingClientRect().bottom||0);
      const rect=article.getBoundingClientRect();
      progress.style.top=top+"px";
      const fraction=(top-rect.top)/Math.max(1,rect.height-innerHeight+top);
      progress.style.transform="scaleX("+Math.max(0,Math.min(1,fraction))+")";
      let current=0;
      sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=top+60)current=i});
      if(content.getBoundingClientRect().bottom<=innerHeight+8)current=links.length-1;
      links.forEach((b,i)=>{
        if(i===current)b.setAttribute("aria-current","location");
        else b.removeAttribute("aria-current");
      });
    };
    const schedule=()=>{if(!this.frame)this.frame=requestAnimationFrame(update)};
    this.observer=new ResizeObserver(resize);
    for(const node of [bar,article,toc])if(node)this.observer.observe(node);
    resize();
    window.addEventListener("scroll",schedule,{passive:true,signal});
    window.addEventListener("resize",schedule,{signal});
    const fallback=img=>{
      if(img.dataset.fallback){
        const src=img.dataset.fallback;
        delete img.dataset.fallback;
        img.removeAttribute("srcset");
        img.src=src;
      }
    };
    this.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement)fallback(e.target)}, {capture:true,signal});
    this.querySelectorAll("img[data-fallback]").forEach(img=>{if(img.complete&&!img.naturalWidth)fallback(img)});
    this.addEventListener("click",e=>{
      const button=e.target.closest("button");
      if(!button)return;
      if(button===toggle){
        toggle.setAttribute("aria-expanded",String(toggle.getAttribute("aria-expanded")!=="true"));
      }else if(button.hasAttribute("data-go")){
        toggle.setAttribute("aria-expanded","false");
        const section=sections[links.indexOf(button)];
        section.focus({preventScroll:true});
        section.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
      }else if(button.hasAttribute("data-copy"))this.copyLink();
    },{signal});
  }
  async copyLink(){
    const out=this.querySelector("output"),input=this.querySelector(".ar-share input");
    input.hidden=true;
    if(location.protocol==="file:"){out.textContent=this.dataset.offline;return}
    const link=location.href;
    try{
      await navigator.clipboard.writeText(link);
      out.textContent=this.dataset.success;
    }catch{
      out.textContent=this.dataset.manual;
      input.hidden=false;
      input.value=link;
      input.focus();
      input.select();
    }
  }
}
if(!customElements.get("asma-article"))customElements.define("asma-article",ArticleView);
