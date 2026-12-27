import {section, translator} from "../code/language.js";
import "../css/blog.css";
import {loadBlog,getBlogCategories} from "../code/blogApi.js";
import {publicBlogHref} from "../code/publicApi.js";

// Older language packs can omit content.blog.journal or individual keys.
const defaults={
  "fa": {
    "title": "مجله آسما",
    "search": "جستجو در مجله",
    "featured": "مقاله منتخب",
    "read": "خواندن مقاله",
    "latest": "تازه‌ترین مقاله‌ها",
    "results": "نتایج جستجو",
    "all": "همه",
    "interior": "طراحی داخلی",
    "architecture": "معماری",
    "materials": "متریال",
    "newsletter": "نامه‌های آسما",
    "intro": "منتخبی از نوشته‌های معماری و طراحی داخلی را در ایمیلت بخوان.",
    "email": "ایمیل شما",
    "join": "عضویت",
    "offline": "عضویت در خبرنامه هنوز فعال نشده است.",
    "success": "درخواست عضویت ثبت شد.",
    "failed": "ثبت درخواست انجام نشد. دوباره تلاش کن.",
    "reset": "نمایش همه",
    "deck": "از نور بالای میز تا فاصله‌ میان صندلی‌ها، جزئیات کوچک چطور حال‌وهوای یک خانه را تغییر می‌دهند؟"
  },
  "en": {
    "title": "ASMA Journal",
    "search": "Search the journal",
    "featured": "Editor’s pick",
    "read": "Read article",
    "latest": "Latest articles",
    "results": "Search results",
    "all": "All",
    "interior": "Interiors",
    "architecture": "Architecture",
    "materials": "Materials",
    "newsletter": "Letters from ASMA",
    "intro": "Selected stories on architecture and interiors, delivered to your inbox.",
    "email": "Your email",
    "join": "Subscribe",
    "offline": "Subscriptions are not available yet.",
    "success": "Your subscription request was received.",
    "failed": "Could not subscribe. Please try again.",
    "reset": "Show all",
    "deck": "From the light above a table to the distance between chairs, how do small details change the way a home feels?"
  }
};
const original=section("blog");
function withJournal(lang) {
  const source=original[lang];
  const journal={...defaults[lang]};
  for(const key of Object.keys(journal)){
    const value=source?.journal?.[key];
    if(typeof value==="string")journal[key]=value;
  }
  return {...source,journal};
}
const blog={fa:withJournal("fa"),en:withJournal("en")};
const subscribe=import.meta.env.VITE_NEWSLETTER_API_URL;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const arrow='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 17 17 3M3 3h14v14"/></svg>';
function readState(){
 const p=new URLSearchParams(location.hash.split("?")[1]);
 const page=Number(p.get("page"));
 return {page:Number.isSafeInteger(page)&&page>0?page:1,q:(p.get("q")||"").trim().slice(0,160),category:(p.get("category")||"all").slice(0,100)};
}
function href({page=1,q="",category="all"}={}){
 const p=new URLSearchParams();
 if(q)p.set("q",q);
 if(category!=="all")p.set("category",category);
 if(page>1)p.set("page",page);
 return "#/blog"+(p.size?"?"+p:"");
}
function article(post,type,c){
 const link=esc(publicBlogHref(post.slug));
 const label=post.category?.title||"";
 const title=esc(post.title),date=esc(post.date),lead=type==="lead";
 const media=`<div class="aj-photo">${post.image?.src?`<img alt="${title}" ${lead?'fetchpriority="high"':'loading="lazy"'} src="${esc(post.image.src)}" decoding="async">`:""}</div>`;
 const details=lead?`<div class="aj-copy"><small>${esc(post.featured?c.featured:c.latest)}</small><h2>${title}</h2>
 ${post.excerpt?`<p>${esc(post.excerpt)}</p>`:""}
 <div class="aj-read"><span>${esc(c.read)} ${arrow}</span>${date}</div></div>`:
 `<div class="aj-copy"><div class="aj-meta"><span>${esc(label)}</span>${date}</div><h3>${title}${type==="card"?arrow:""}</h3></div>`;
 return `<a class="aj-${type}" href="${link}">${lead?details+media:media+details}${type==="row"?arrow:""}</a>`;
}
function newsletter(c){
 return `<aside class="aj-letter"><div><h2>${esc(c.newsletter)}</h2><p>${esc(c.intro)}</p></div>
 <form data-sub><div><input type="email" name="email" autocomplete="email" required maxlength="254" aria-label="${esc(c.email)}" placeholder="${esc(c.email)}"><button>${esc(c.join)}</button></div><output role="status"></output></form></aside>`;
}
function pages(state,last,lang,t){
 if(last===1&&state.page===1)return "";
 const n=state.page,fmt=new Intl.NumberFormat(lang);
 const link=(page,label,rel="")=>`<a href="${href({...state,page})}" ${rel?'rel="'+rel+'" aria-label="'+esc(t(rel==="prev"?"previous":"next"))+'"':""} ${page===n?'aria-current="page"':""}>${label}</a>`;
 const start=Math.max(1,Math.min(n-2,last-4));
 const nums=Array.from({length:Math.min(5,last)},(_,i)=>link(start+i,fmt.format(start+i))).join("");
 return `<nav aria-label="${esc(t("blogPages"))}">${n>1?link(Math.min(last,n-1),"‹","prev"):""}${nums}${n<last?link(n+1,"›","next"):""}</nav>`;
}
export function loading(lang){
 return `<div class="aj" role="status">${esc(translator(lang,"blog")("loading"))}</div>`;
}
export default async function Blog({lang="en",signal}={}){
 lang=lang==="fa"?"fa":"en";
 const c=blog[lang].journal,t=translator(lang,"blog"),state=readState();
 try{
  const [result,categoryResult]=await Promise.allSettled([
   loadBlog(lang,state.page,signal,{category:state.category==="all"?"":state.category,q:state.q,perPage:6}),
   getBlogCategories(lang,signal)
  ]);
  signal?.throwIfAborted();
  if(result.status==="rejected")throw result.reason;
  const {posts,last,current}=result.value;
  state.page=current;
  const filters=new Map([["all",c.all]]);
  for(const item of categoryResult.status==="fulfilled"?categoryResult.value:[]){
   if(item.key!=="all")filters.set(item.key,item.title);
  }
  for(const p of posts){
   if(p.category&&!filters.has(p.category.key))filters.set(p.category.key,p.category.title);
  }
  if(!filters.has(state.category))filters.set(state.category,state.category);
  const lead=state.page===1&&!state.q&&state.category==="all"?(posts.find(p=>p.featured)||posts[0]):null;
  const list=posts.filter(p=>p!==lead);
  return `<asma-journal class="aj" lang="${lang}" dir="${lang==="fa"?"rtl":"ltr"}">
   <div class="aj-top"><h1>${esc(c.title)}</h1>
   <form role="search"><input type="search" name="q" maxlength="160" value="${esc(state.q)}" placeholder="${esc(c.search)}" aria-label="${esc(c.search)}">
   <button aria-label="${esc(c.search)}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></form></div>
   ${lead?article(lead,"lead",c):""}
   <div class="aj-bar"><h2>${esc(state.q?c.results:c.latest)}</h2>
   <div>${[...filters].map(([k,label])=>`<a href="${href({...state,page:1,category:k})}" ${state.category===k?'aria-current="true"':""}>${esc(label)}</a>`).join("")}</div></div>
   ${categoryResult.status==="rejected"?`<p role="status" class="aj-state">${lang==="fa"?"دسته‌بندی‌ها کامل دریافت نشدند.":"Some categories could not be loaded."}</p>`:""}
   ${!posts.length||state.q?`<p class="aj-state">${!posts.length?esc(t("noArticlesOnThisPage")):""} <a href="#/blog">${esc(c.reset)}</a></p>`:""}
   <div class="aj-grid">${list.slice(0,3).map(p=>article(p,"card",c)).join("")}</div>
   ${posts.length?newsletter(c):""}
   ${list.slice(3).map(p=>article(p,"row",c)).join("")}
   ${pages(state,last,lang,t)}
  </asma-journal>`;
 }catch(error){
  if(signal?.aborted)throw error;
  console.error(error);
  return `<div class="aj" role="alert">${esc(t("couldNotLoadArticles"))} <button class="action" id="retry">${esc(t("retry"))}</button></div>`;
 }
}
class Journal extends HTMLElement{
 connectedCallback(){
  this.events?.abort();
  this.events=new AbortController();
  this.addEventListener("submit",this,{signal:this.events.signal});
  this.addEventListener("error",this,{capture:true,signal:this.events.signal});
 }
 disconnectedCallback(){this.request?.abort();this.events?.abort()}
 async handleEvent(e){
  const form=e.target;
  if(e.type==="error"){
   if(form.tagName==="IMG")form.hidden=true
   return;
  }
  e.preventDefault();
  if(form.matches('[role="search"]')){
   location.hash=href({...readState(),page:1,q:form.elements.q.value.trim()});
   return;
  }
  const c=blog[this.lang].journal,output=form.querySelector("output"),button=form.querySelector("button");
  if(!subscribe){output.textContent=c.offline;return}
  if(button.disabled)return;
  this.request=new AbortController();
  button.disabled=true;
  output.textContent="…";
  try{
   const r=await fetch(subscribe,{method:"POST",credentials:"omit",signal:this.request.signal,
    headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify({email:form.elements.email.value.trim(),lang:this.lang})});
   if(!r.ok||r.headers.get("content-type")?.includes("text/html"))throw Error();
   const body=r.status===204?{}:await r.json();
   if(body?.is_status===false||body?.success===false||body?.error)throw Error();
   output.textContent=c.success;
   form.reset();
  }catch{output.textContent=c.failed}
  finally{button.disabled=false}
 }
}
if(!customElements.get("asma-journal"))customElements.define("asma-journal",Journal);
