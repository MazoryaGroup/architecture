import { dictionary } from "../code/language.js";
import "../css/blogDetails.css";
import { getPublicBlog, getPublicBlogPage, publicBlogHref, publicImageUrl } from "../code/publicApi.js";

const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

const array = v => Array.isArray(v) ? v : [];
const text = v => typeof v === "string" ? v.trim() : "";
const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon("M4 20 20 4M5 4h15v15");
const chevron = icon("M5 9l7 7 7-7");
function photo(item, alt, hero = false) {
  const src = publicImageUrl(item?.src ?? item);
  if (!src) return "";
  return `<img alt="${esc(item?.alt || alt)}" src="${esc(src)}" decoding="async" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

// Laravel/Filament content may contain HTML. Rebuild it from an inert parsed
// document, allowing only article formatting and validated HTTP(S) URLs.
// Do not copy any attributes, event handlers, SVG, forms or executable markup.
const tags=new Set(["p","h2","h3","h4","h5","h6","strong","b","em","i","u","s","del","ul","ol","li","blockquote","pre","code","br","hr","figure","figcaption","table","thead","tbody","tr","th","td","a","img"]);
const discard=new Set(["script","style","iframe","object","embed","svg","math","form","input","button","template","link","meta","base","noscript","textarea","select","video","audio"]);
function safeLink(value){
  if(!value||/[\\\x00-\x20\x7f]/.test(value)||value.startsWith("//"))return "";
  try{
    const url=new URL(value,location.origin);
    return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.href:"";
  }catch{return "";}
}
function safeNode(node){
  if(node.nodeType===3)return esc(node.textContent);
  if(node.nodeType!==1)return "";
  const tag=node.localName.toLowerCase();
  if(discard.has(tag))return "";
  const html=[...node.childNodes].map(safeNode).join("");
  if(!tags.has(tag))return html;
  if(tag==="img")return photo({src:node.getAttribute("src"),alt:node.getAttribute("alt")},"");
  if(tag==="br"||tag==="hr")return "<"+tag+">";
  if(tag==="a"){
    const link=safeLink(node.getAttribute("href"));
    return link?`<a href="${esc(link)}" rel="noopener noreferrer">${html}</a>`:html;
  }
  return "<"+tag+">"+html+"</"+tag+">";
}
export function articleParts(value){
  if(!text(value))return [];
  if(!/<[a-z][^>]*>/i.test(value)){
    return [{title:"",paragraphs:value.split(/\n+/).map(text).filter(Boolean),html:""}];
  }
  const doc=document.createElement("template");
  doc.innerHTML=value;
  const result=[];
  let current={title:"",paragraphs:[],html:""};
  function flush(){if(current.title||current.html.trim())result.push(current);current={title:"",paragraphs:[],html:""};}
  function visit(node){
    if(node.nodeType===1&&["div","section","article","main"].includes(node.localName)){
      for(const child of node.childNodes)visit(child);return;
    }
    if(node.nodeType===1&&/^h[1-6]$/.test(node.localName)){
      flush();current.title=text(node.textContent);return;
    }
    current.html+=safeNode(node);
  }
  for(const node of doc.content.childNodes)visit(node);
  flush();
  return result;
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
  const d = await getPublicBlog(slug,lang,signal);
  // Only fetch related articles when the detail endpoint omitted that field.
  // A category is required; do not label arbitrary posts as related.
  if(d.related===null&&d.category?.key){
    try{
      const page=await getPublicBlogPage(lang,{category:d.category.key,perPage:4,signal});
      d.related=page.posts.filter(p=>p.slug!==d.slug&&p.category?.key===d.category.key).slice(0,3);
    }catch(error){if(signal?.aborted)throw error;}
  }
  signal?.throwIfAborted();
  const w = {...labels[lang], ...dictionary(lang).ui?.article};
  const topic=d.category?.title||"";
  const author=text(d.author);
  const structured=array(d.sections).filter(Boolean).flatMap(s=>{
    const title=text(s.title),paragraphs=array(s.paragraphs).map(text).filter(Boolean);
    if(paragraphs.length)return [{title,paragraphs,html:""}];
    const content=articleParts(s.content);
    if(content.length&&title&&!content[0].title)content[0].title=title;
    return content.length?content:title?[{title,paragraphs:[],html:""}]:[];
  });
  const parts=structured.length?structured:articleParts(d.content);
  const points = array(d.summary?.points).map(text).filter(Boolean);
  const note = text(d.summary?.description) || text(d.summary);
  const summary = note || points.length || text(d.summary?.title);
  const headings = parts.map(s=>s.title);
  if (summary) headings.push(text(d.summary?.title)||w.summary);
  const wordCount = [...headings,...parts.flatMap(s=>[...s.paragraphs,s.html.replace(/<[^>]*>/g," ")]),note,...points]
    .join(" ").trim().split(/\s+/).filter(Boolean).length;
  const duration = Number(d.reading_time ?? d.readingTime);
  const minutes = Number.isFinite(duration)&&duration>0 ? Math.ceil(duration) : wordCount?Math.max(1,Math.ceil(wordCount/200)):0;
  const read = minutes?new Intl.NumberFormat(lang).format(minutes)+" "+(minutes===1?w.minute:w.minutes):"";
  const meta = [author,text(d.date),read].filter(Boolean)
    .map((v,i)=>`<bdi${i===0 && author && d.role ? ` title="${esc(d.role)}"` : ""}>${esc(v)}</bdi>`).join("");
  const cover = photo(d.cover ?? d.image,d.title,true);
  const images = array(d.images).map(v=>photo(v,"")).filter(Boolean);
  const pictures = images.length ? `<div class="ar-photos">${images.join("")}</div>` : "";
  const body = parts.map((p,i)=>`
    <section data-section="${i}" tabindex="-1">
      ${p.title ? `<h2>${esc(p.title)}</h2>` : ""}
      ${p.paragraphs.map(v=>`<p>${esc(v)}</p>`).join("")}${p.html}
    </section>${i===0 ? pictures : ""}`).join("");
  const takeaway = summary ? `<section class="ar-note" data-section="${parts.length}" tabindex="-1">
    <h2>${esc(headings.at(-1))}</h2>${note ? `<p>${esc(note)}</p>` : ""}
    ${points.length ? `<details><summary>${esc(w.points)} ${chevron}</summary>
      <ul>${points.map(v=>`<li>${esc(v)}</li>`).join("")}</ul></details>` : ""}
    </section>` : "";
  const entries = headings.map((v,i)=>v ? `<button type="button" data-go="${i}">${esc(v)}</button>`:"").join("");
  const cards = array(d.related).filter(p=>p?.slug && p.slug!==d.slug && text(p.title))
    .map(p=>`<a href="${esc(publicBlogHref(p.slug))}">
      ${photo(p.image ?? p.cover,p.title)}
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
    const hideBroken=img=>{img.hidden=true;};
    this.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement)hideBroken(e.target)}, {capture:true,signal});
    this.querySelectorAll("img").forEach(img=>{if(img.complete&&!img.naturalWidth)hideBroken(img)});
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
