import {section, translator} from "../code/language.js";
import "../css/blog.css";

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
const endpoint=import.meta.env.VITE_BLOG_API_URL;
const subscribe=import.meta.env.VITE_NEWSLETTER_API_URL;
const categories=["all","interior","architecture","materials"];
const covers=["dining","wide-2","detail-4","wide-0","detail-2","wide-3","frame-3","gallery-1"];
const tags=["interior","materials","architecture","interior","interior","materials","interior","architecture"];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean=s=>String(s??"").toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200c\u064b-\u065f]/g,"");
const arrow='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 17 17 3M3 3h14v14"/></svg>';
const photo=name=>'/images/asma-journal/'+name+'.webp';
function image(src){
 try{
  if(src){const url=new URL(src,location.origin);if(/^https?:$/.test(url.protocol))return url.href}
 }catch{}
 return photo("wide-0");
}
function readState(){
 const p=new URLSearchParams(location.hash.split("?")[1]);
 const page=Number(p.get("page"));
 return {page:Number.isSafeInteger(page)&&page>0?page:1,q:p.get("q")||"",category:categories.includes(p.get("category"))?p.get("category"):"all"};
}
function href({page=1,q="",category="all"}={}){
 const p=new URLSearchParams();
 if(q)p.set("q",q);
 if(category!=="all")p.set("category",category);
 if(page>1)p.set("page",page);
 return "#/blog"+(p.size?"?"+p:"");
}
async function load(lang,state,signal){
 const {page,q,category}=state;
 if(!endpoint){
  const copy=blog[lang].journal;
  const items=blog[lang].posts.map((post,i)=>({...post,
   image:covers[i]?photo(covers[i]):post.image,
   category:post.category||tags[i]||"interior",excerpt:post.excerpt||(i===0?copy.deck:"")
  }));
  const ordered=[0,2,1,3,4,7,5,6].map(i=>items[i]).filter(Boolean).concat(items.slice(8));
  const results=ordered.filter(p=>(category==="all"||p.category===category)&&
    clean([p.title,p.excerpt,p.author?.name??p.author,copy[p.category]].join(" ")).includes(clean(q)));
  return {posts:results.slice((page-1)*6,page*6),last:Math.max(1,Math.ceil(results.length/6))};
 }
 const url=new URL(endpoint,location.origin);
 for(const [k,v] of Object.entries({lang,page,per_page:6,q,category:category==="all"?"":category})){
  if(v!=="")url.searchParams.set(k,v);
 }
 const response=await fetch(url,{signal,headers:{Accept:"application/json"}});
 if(!response.ok)throw Error("Blog HTTP "+response.status);
 const body=await response.json(),meta=body.meta??body;
 const last=meta.last_page??page;
 if(!Array.isArray(body.data)||!Number.isSafeInteger(last)||last<1)throw Error("Invalid blog response");
 return {posts:body.data,last};
}
function article(post,type,c){
 const slug=post.slug??post.blog_slug;
 if(typeof slug!=="string"||!/^[\p{L}\p{M}\p{N}_\u200c-]+$/u.test(slug)||!post.title)throw Error("Invalid article");
 const link="#/blog-post/"+encodeURIComponent(slug);
 const category=post.category?.slug??post.category;
 const label=categories.includes(category)?c[category]:post.category?.name??(typeof category==="string"?category:"");
 const title=esc(post.title),date=esc(post.date),lead=type==="lead";
 const media=`<div class="aj-photo"><img alt="" ${lead?'fetchpriority="high"':'loading="lazy"'} src="${esc(image(post.image||post.image_1))}"></div>`;
 const details=lead?`<div class="aj-copy"><small>${esc(c.featured)}</small><h2>${title}</h2>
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
  const {posts,last}=await load(lang,state,signal);
  const lead=state.page===1&&!state.q&&state.category==="all"&&posts.length;
  const list=posts.slice(lead?1:0);
  return `<asma-journal class="aj" lang="${lang}" dir="${lang==="fa"?"rtl":"ltr"}">
   <div class="aj-top"><h1>${esc(c.title)}</h1>
   <form role="search"><input type="search" name="q" maxlength="160" value="${esc(state.q)}" placeholder="${esc(c.search)}" aria-label="${esc(c.search)}">
   <button aria-label="${esc(c.search)}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></form></div>
   ${lead?article(posts[0],"lead",c):""}
   <div class="aj-bar"><h2>${esc(state.q?c.results:c.latest)}</h2>
   <div>${categories.map(k=>`<a href="${href({...state,page:1,category:k})}" ${state.category===k?'aria-current="true"':""}>${esc(c[k])}</a>`).join("")}</div></div>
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
  this.addEventListener("submit",this);
  this.addEventListener("error",this,true);
 }
 disconnectedCallback(){this.request?.abort()}
 async handleEvent(e){
  const form=e.target;
  if(e.type==="error"){
   if(form.tagName==="IMG"&&!form.dataset.fallback){form.dataset.fallback="1";form.src=photo("wide-0")}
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
   const r=await fetch(subscribe,{method:"POST",signal:this.request.signal,
    headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify({email:form.elements.email.value.trim(),lang:this.lang})});
   if(!r.ok||r.headers.get("content-type")?.includes("text/html"))throw Error();
   const body=r.status===204?{}:await r.json();
   if(body?.success===false||body?.error)throw Error();
   output.textContent=c.success;
   form.reset();
  }catch{output.textContent=c.failed}
  finally{button.disabled=false}
 }
}
if(!customElements.get("asma-journal"))customElements.define("asma-journal",Journal);
