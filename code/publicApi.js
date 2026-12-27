import { apiRequest, ApiError, API_BASE_URL } from "./api.js";

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const unwrap = body => record(body) && Object.hasOwn(body, "data") ? body.data : body;
const str = value => typeof value === "string" ? value.trim() : "";
const own = (obj, key) => record(obj) && Object.hasOwn(obj, key);
const langOf = lang => lang === "fa" ? "fa" : "en";
const invalidate = label => new ApiError("Unexpected " + label + " response.", 502);

function localized(value, lang) {
  return str(value) || str(value?.[lang]);
}
function translation(item, lang) {
  if (Array.isArray(item?.translations)) {
    return item.translations.find(t => (t?.lang ?? t?.locale ?? t?.language) === lang) ?? {};
  }
  return record(item?.translations?.[lang]) ? item.translations[lang] : {};
}
export function publicText(item, keys, lang) {
  lang = langOf(lang);
  const t = translation(item, lang);
  // Prefer actual requested-language fields across all aliases before a
  // generic string. A base English title must not override a Persian name
  // supplied in the translations relation.
  for (const key of keys) {
    const value = str(item?.[key + "_" + lang]) || localized(t?.[key], lang) || str(item?.[key]?.[lang]);
    if (value) return value;
  }
  for (const key of keys) {
    const value=str(item?.[key]);
    if(value)return value;
  }
  return "";
}

// Only display plain text in the homepage excerpt; never inject HTML from API.
function excerpt(value) {
  const plain = str(value).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").trim();
  const chars = Array.from(plain);
  return chars.length > 240 ? chars.slice(0,239).join("") + "…" : plain;
}

function safeHttpUrl(value, base) {
  const text = str(value);
  if (!text || /[\\\x00-\x20\x7f]/.test(text) || text.startsWith("//")) return "";
  try {
    const url = new URL(text, base);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return "";
    return url.href;
  } catch {
    return "";
  }
}

/**
 * Public Laravel media only. A same-origin /api/v1 proxy uses /storage;
 * absolute VITE_API_BASE_URL uses its backend origin. An optional
 * VITE_PUBLIC_MEDIA_URL can point to a separate **public** media directory.
 * Never use this for authenticated client project files.
 */
export function publicImageUrl(value) {
  const text = record(value) ? str(value.src) || str(value.url) || str(value.path) : str(value);
  if (!text || /[\\\x00-\x1f\x7f]/.test(text) || text.startsWith("//")) return "";
  // URLs must use HTTP(S); reject javascript:, data:, blob:, etc.
  if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return safeHttpUrl(text, location.origin);
  if (text.split(/[/?#]/).some(p => p === ".." || p === "." || /%2e/i.test(p))) return "";
  let origin;
  try { origin = new URL(API_BASE_URL, location.origin).origin; }
  catch { return ""; }
  // Local design assets are not backend uploads.
  if (text.startsWith("/images/") || text.startsWith("/asset/")) return safeHttpUrl(text, location.origin);
  if (text.startsWith("/") && !text.startsWith("/storage/")) return safeHttpUrl(text, origin);
  const raw = text.replace(/^\/?storage\//, "").replace(/^\/+/, "");
  if (!raw) return "";
  const configured = str(import.meta.env.VITE_PUBLIC_MEDIA_URL);
  const root = configured ? safeHttpUrl(configured, origin) : origin + "/storage/";
  if (!root) return "";
  // URI-encode only relative file paths, including filenames containing spaces.
  try {
    const encoded = raw.split("/").map(part => encodeURIComponent(decodeURIComponent(part))).join("/");
    return safeHttpUrl(root.replace(/\/+$/, "") + "/" + encoded, origin);
  } catch { return ""; }
}
function imageFor(item, keys, fallbackIndex = 0) {
  const candidates = [...keys.map(k => item?.[k])];
  if (Array.isArray(item?.images)) candidates.push(...item.images.slice(fallbackIndex));
  for (const candidate of candidates) {
    const src = publicImageUrl(candidate);
    if (src) return {src};
  }
  return null;
}
function listFrom(body, keys, name) {
  const data = unwrap(body);
  const values = [...keys.map(key => data?.[key]), data];
  for (const v of values) {
    if (Array.isArray(v)) return v;
    if (Array.isArray(v?.data)) return v.data;
    if (Array.isArray(v?.items)) return v.items;
  }
  throw invalidate(name);
}
const falseFlag = value => value === false || value === 0 || value === "0" || value === "false";
function publicRecord(item) {
  return record(item) &&
    !["is_active","is_published","published"].some(key => own(item,key) && falseFlag(item[key])) &&
    !["draft","archived","inactive","unpublished","disabled"].includes(str(item.status).toLowerCase());
}
function validateList(rows, list, label) {
  if (rows.some(item=>!record(item)) || (rows.length && !list.length && rows.some(publicRecord))) throw invalidate(label);
  return list;
}
function slugOf(value) {
  const slug = str(value);
  return slug && slug !== "." && slug !== ".." && !/[\/\\%?#\x00-\x20\x7f]/.test(slug) ? slug : "";
}
function formattedDate(value, lang) {
  const date = str(value);
  if (!date) return "";
  // A localized formatted date is already safe plain text. Only parse ISO/SQL.
  if (!/^\d{4}-\d{2}-\d{2}(?:$|[T ])/u.test(date)) return date;
  const normalized = date.length === 10 ? date + "T12:00:00Z" :
    date.replace(" ", "T") + (/Z$|[+\-]\d\d:?\d\d$/i.test(date) ? "" : "Z");
  const d = new Date(normalized);
  if (!Number.isFinite(d.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", {year:"numeric", month:"long", day:"numeric",timeZone:"Asia/Tehran"}).format(d);
}

export function normalizePublicServices(body, lang) {
  const rows = listFrom(body, ["services"], "services");
  const items = [];
  for (const item of rows) {
    if (!publicRecord(item)) continue;
    const title = publicText(item,["title","name"],lang);
    if (!title) continue;
    const description = excerpt(publicText(item,["short_description","summary","description","excerpt"],lang));
    const image = imageFor(item,["image_url","cover_image_url","thumbnail_url","cover_url","image","image_path","cover_image","thumbnail"]);
    const second = imageFor(item,["image2_url","second_image_url","image2","second_image"],1);
    items.push({title,description,slug:slugOf(item.slug ?? translation(item,langOf(lang)).slug),images:[image,second].filter((v,i,a)=>v && a.findIndex(x=>x?.src===v.src)===i)});
  }
  return validateList(rows,items,"services");
}

export function normalizePublicBlogs(body, lang) {
  const rows = listFrom(body, ["blogs","posts","articles"], "blogs");
  const seen = new Set(), items = [];
  for (const item of rows) {
    if (!publicRecord(item)) continue;
    const title = publicText(item,["title","name"],lang);
    const slug = slugOf(item.slug ?? translation(item,langOf(lang)).slug);
    if (!title || !slug || seen.has(slug)) continue;
    seen.add(slug);
    items.push({
      title,slug,
      date:formattedDate(str(item.published_at)||str(item.date)||str(item.created_at),langOf(lang)),
      image:imageFor(item,["thumbnail_url","image_url","cover_image_url","featured_image_url","cover_url","thumbnail","image","image_path","cover_image","featured_image"]),
    });
  }
  return validateList(rows,items,"blogs");
}

export async function getPublicServices(lang, signal) {
  return normalizePublicServices(await apiRequest("/services?lang=" + langOf(lang), {auth:false,signal}), lang);
}
export async function getPublicBlogs(lang, {perPage = 3,signal} = {}) {
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) throw new TypeError("Invalid article page size.");
  return normalizePublicBlogs(await apiRequest("/blogs?lang=" + langOf(lang) + "&per_page=" + perPage,{auth:false,signal}),lang);
}

export function normalizeHomeSettings(body, lang) {
  const data = unwrap(body);
  const settings = record(data?.settings) ? data.settings : record(data?.site_settings) ? data.site_settings : data;
  if (!record(settings)) throw invalidate("site settings");
  const home = record(settings.home) ? settings.home : {};
  const source = Array.isArray(home.stats) ? home.stats : Array.isArray(settings.home_stats) ? settings.home_stats : [];
  const stats = source.flatMap(s => {
    const title = publicText(s,["title","label"],lang);
    const value = s?.value;
    if (!title || (typeof value!=="number" && (typeof value!=="string" || !value.trim() || !/^\d+(?:\.\d+)?$/.test(value.trim()))) || !Number.isFinite(Number(value)) || Number(value)<0) return [];
    return [{title,value:Number(value),description:publicText(s,["description"],lang),suffix:str(s?.suffix)}];
  }).slice(0,3);
  // Do not infer panoramas from general site images; require explicit fields.
  const panorama = record(home.panorama) ? home.panorama : record(settings.home_panorama) ? settings.home_panorama : null;
  return {
    stats,
    panorama:panorama ? {
      src:publicImageUrl(panorama.src ?? panorama.url ?? panorama.image_url),
      preview:publicImageUrl(panorama.preview ?? panorama.poster ?? panorama.preview_url),
    } : null,
  };
}
export async function getHomeSettings(lang, signal) {
  return normalizeHomeSettings(await apiRequest("/site-settings?lang=" + langOf(lang),{auth:false,signal}),lang);
}

// Calls are independent, concurrent and abortable. No sample services,
// sample articles, false stats, or JWT are sent or shown in the live homepage.
export async function loadHome(lang = "en", signal) {
  const [services,posts,settings] = await Promise.allSettled([
    getPublicServices(lang,signal), getPublicBlogs(lang,{perPage:3,signal}), getHomeSettings(lang,signal),
  ]);
  signal?.throwIfAborted();
  const ok = result => result.status === "fulfilled";
  return {
    services:ok(services) ? services.value.slice(0,7) : [],
    solutions:[],
    posts:ok(posts) ? posts.value.slice(0,3) : [],
    stats:ok(settings) ? settings.value.stats : [],
    panorama:ok(settings) ? settings.value.panorama : null,
    errors:{services:!ok(services),posts:!ok(posts),settings:!ok(settings)},
  };
}

// Public service detail uses the slug from the actual API, not the old
// four-item mock catalogue. Decode one route segment and reject path injection.
export function decodePublicSlug(rawSlug) {
  if (typeof rawSlug !== "string") return "";
  try { return slugOf(decodeURIComponent(rawSlug)); }
  catch { return ""; }
}
export function publicServiceHref(value) {
  const slug = slugOf(value);
  return slug ? "#/service/" + encodeURIComponent(slug) : "#/service";
}
export function publicProjectHref(value) {
  const slug = slugOf(value);
  return slug ? "#/project/" + encodeURIComponent(slug) : "#/project";
}
const plainText = value => str(value).replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").trim();
function localizedArray(item, keys, lang) {
  const t = translation(item,langOf(lang));
  for (const key of keys) {
    const values = [item?.[key+"_"+langOf(lang)],t?.[key],item?.[key]?.[langOf(lang)],item?.[key]];
    for (let v of values) {
      // Some Laravel casts serialize arrays as JSON strings.
      if (typeof v === "string" && v.trim().startsWith("[")) {
        try { v=JSON.parse(v); } catch { continue; }
      }
      if (Array.isArray(v)) return v;
    }
  }
  return [];
}
function serviceImages(item) {
  const images = [
    imageFor(item,["image_url","cover_image_url","cover_url","image","image_path","cover_image"]),
    imageFor(item,["image2_url","second_image_url","image2","second_image"],1),
    imageFor(item,["image3_url","third_image_url","image3","third_image"],2),
  ];
  if (Array.isArray(item.images)) for (const v of item.images) {
    const src=publicImageUrl(v);if(src)images.push({src});
  }
  return images.filter((v,i,a)=>v && a.findIndex(x=>x?.src===v.src)===i);
}
export function normalizePublicService(body, lang, expectedSlug) {
  const data = unwrap(body);
  const item = record(data?.service) ? data.service : data;
  if (!record(item)) throw invalidate("service detail");
  if (!publicRecord(item)) throw new ApiError("Service not found.",404);
  const title=publicText(item,["title","name"],lang);
  const rawSlug=item.slug ?? translation(item,langOf(lang)).slug;
  const slug=rawSlug==null?expectedSlug:slugOf(rawSlug);
  if (!title || !slug || slug!==expectedSlug) throw invalidate("service detail");
  const intro=plainText(publicText(item,["description","intro","content","summary","short_description"],lang));
  const category=publicText(item.category,["title","name","label"],lang)
    || publicText(item,["category_name","category"],lang);
  const items=localizedArray(item,["items","deliverables","features"],lang).map(v=>
    plainText(typeof v==="string"?v:publicText(v,["title","name","description","text"],lang))).filter(Boolean);
  const stepTitles=localizedArray(item,["step_titles","stepTitles"],lang);
  const steps=localizedArray(item,["steps","process_steps"],lang).map((v,i)=>{
    const title=plainText(typeof v==="string"?localized(stepTitles[i],langOf(lang)):publicText(v,["title","name"],lang));
    const description=plainText(typeof v==="string"?v:publicText(v,["description","text","content"],lang));
    return {title,description};
  }).filter(v=>v.title||v.description);
  return {slug,title,intro,category,items,steps,images:serviceImages(item)};
}
export async function getPublicService(rawSlug, lang, signal) {
  const slug=decodePublicSlug(rawSlug);
  if(!slug)throw new ApiError("Service not found.",404);
  const body=await apiRequest("/services/"+encodeURIComponent(slug)+"?lang="+langOf(lang),{auth:false,signal});
  return normalizePublicService(body,lang,slug);
}
export function normalizeFeaturedProjects(body, lang) {
  const items=normalizePublicProjectPage(body,lang).items;
  return items.filter(item=>!item.explicitlyNotFeatured);
}
export async function getFeaturedProjects(lang,signal){
  return normalizeFeaturedProjects(await apiRequest("/projects?lang="+langOf(lang)+"&per_page=2&featured=1",{auth:false,signal}),lang).slice(0,2);
}

// Public portfolio. This intentionally never calls /client/projects.
const positiveInt=value => {
  if(typeof value!=="number" && (typeof value!=="string"||!/^\d+$/.test(value)))return null;
  const n=Number(value);return Number.isSafeInteger(n)&&n>0?n:null;
};
const trueFlag=value=>value===true||value===1||value==="1"||value==="true";
function scalar(value) {
  return typeof value==="string"?value.trim():typeof value==="number"&&Number.isFinite(value)?String(value):"";
}
function categoryKey(value){
  const v=scalar(value);
  return v&&v.length<=100&&!/[\x00-\x1f\x7f]/.test(v)?v:"";
}
const knownCategories={
  residential:{en:"Residential",fa:"مسکونی"},commercial:{en:"Commercial",fa:"تجاری"},villa:{en:"Villa",fa:"ویلا"},
  villas:{en:"Villas",fa:"ویلا"},
};
function normalizeCategory(value,lang){
  const locale=langOf(lang);
  const key=categoryKey(record(value)?value.slug??value.value??value.key??value.id??value.name:value);
  if(!key)return null;
  const title=(record(value)?publicText(value,["name","title","label"],locale):"") ||
    (Object.hasOwn(knownCategories,key.toLowerCase())?knownCategories[key.toLowerCase()][locale]:key);
  return {key,title};
}
function projectCategory(item,lang){
  const raw=item.category??item.project_category??item.category_slug??item.category_name??item.category_id;
  let c=normalizeCategory(raw,lang);
  if(item.category_slug){
    const key=categoryKey(item.category_slug);
    if(key)c={key,title:publicText(item,["category_name","category_title"],lang)||c?.title||key};
  }
  return c;
}
function safePicture(value,lang){
  const src=publicImageUrl(record(value)?str(value.src)||str(value.url)||str(value.image_url)||str(value.image)||str(value.path):value);
  if(!src)return null;
  if(!record(value))return {src};
  const full=publicImageUrl(value.full??value.full_url??value.original_url);
  const category=normalizeCategory(value.category??value.room??value.space,lang);
  return {src,...(full?{full}:{}),alt:publicText(value,["alt","caption","title"],lang),...(category?{category:{slug:category.key,name:category.title}}:{})};
}
function coverPicture(item,lang){
  for(const v of [item.cover,item.cover_image_url,item.image_url,item.thumbnail_url,item.cover_url,item.src,item.image,item.cover_image,item.image_path,item.thumbnail]){
    const p=safePicture(v,lang);if(p)return p;
  }
  for(const v of localizedArray(item,["gallery","gallery_images","images"],lang)){
    const p=safePicture(v,lang);if(p)return p;
  }
  return null;
}
function normalizeProjectCard(item,lang){
  if(!publicRecord(item))return null;
  const slug=slugOf(item.slug??translation(item,langOf(lang)).slug),title=publicText(item,["title","name"],lang);
  if(!title||!slug)return null;
  const category=projectCategory(item,lang);
  const flags=["is_featured","featured","is_marked"].filter(key=>own(item,key)).map(key=>item[key]);
  const featured=flags.some(trueFlag);
  const image=coverPicture(item,lang);
  return {slug,title,image,src:image?.src||"",group:category?.key||"",category,featured,
    explicitlyNotFeatured:flags.length>0&&flags.every(falseFlag)};
}
function projectCards(rows,lang){
  const seen=new Set(),items=[];
  for(const row of rows){
    const card=normalizeProjectCard(row,lang);
    if(!card||seen.has(card.slug))continue;seen.add(card.slug);items.push(card);
  }
  return validateList(rows,items,"projects");
}
export function normalizePublicProjectPage(body,lang,requestedPage=1){
  const data=unwrap(body);
  const rows=listFrom(body,["projects"],"projects");
  const items=projectCards(rows,lang);
  const meta=[data?.projects?.meta,data?.projects?.pagination,data?.projects,data?.meta,data?.pagination,data,body?.meta,body?.pagination,body];
  const read=k=>meta.map(x=>positiveInt(x?.[k])).find(Boolean)??null;
  const page=read("current_page")??requestedPage;
  const perPage=read("per_page"),total=read("total");
  const lastPage=Math.max(page,read("last_page")??(perPage&&total?Math.ceil(total/perPage):page));
  return {items,page,lastPage};
}
export async function getPublicProjects(lang,{page=1,perPage=12,category="",signal}={}){
  if(!positiveInt(page)||!positiveInt(perPage)||perPage>100||typeof category!=="string"||(category&&!categoryKey(category)))throw new TypeError("Invalid project filters.");
  const query=new URLSearchParams({lang:langOf(lang),per_page:String(perPage),page:String(page)});
  if(category)query.set("category",category);
  return normalizePublicProjectPage(await apiRequest("/projects?"+query,{auth:false,signal}),lang,page);
}
export function normalizeProjectCategories(body,lang){
  const rows=listFrom(body,["categories","project_categories"],"project categories");
  const seen=new Set();
  return rows.flatMap(v=>{
    if(record(v)&&["is_active","is_published"].some(k=>own(v,k)&&falseFlag(v[k])))return [];
    const c=normalizeCategory(v,lang);
    if(!c||seen.has(c.key))return [];
    seen.add(c.key);return [c];
  });
}
export async function getProjectCategories(lang,signal){
  return normalizeProjectCategories(await apiRequest("/projects/categories?lang="+langOf(lang),{auth:false,signal}),lang);
}

function galleryFrom(item,lang,cover){
  const list=localizedArray(item,["gallery","gallery_images","images","photos"],lang);
  const out=[],seen=new Set(cover?[cover.src]:[]);
  for(const v of [...list,item.image2_url??item.image2,item.image3_url??item.image3]){
    const p=safePicture(v,lang);
    if(!p||seen.has(p.src))continue;seen.add(p.src);out.push(p);
  }
  return out;
}
export function normalizePublicProjectDetail(body,lang,expectedSlug){
  const data=unwrap(body);
  if(!record(data))throw invalidate("project detail");
  if(own(data,"project")&&!record(data.project))throw new ApiError("Project not found.",404);
  const item=record(data.project)?data.project:data;
  if(!publicRecord(item))throw new ApiError("Project not found.",404);
  const title=publicText(item,["title","name"],lang);
  const sourceSlug=item.slug??translation(item,langOf(lang)).slug;
  const slug=sourceSlug==null?expectedSlug:slugOf(sourceSlug);
  if(!title||!slug||slug!==expectedSlug)throw invalidate("project detail");
  const cover=coverPicture(item,lang);
  const category=projectCategory(item,lang);
  const fact=(keys)=>{
    const translated=publicText(item,keys,lang);
    if(translated)return translated;
    for(const k of keys){const v=scalar(item[k]);if(v)return v;}return "";
  };
  const area=fact(["area","size"])||(scalar(item.area_m2)?scalar(item.area_m2)+(langOf(lang)==="fa"?" مترمربع":" m²"):"");
  const client=publicText(item.client,["name","title"],lang)||publicText(item,["client_name","client"],lang);
  const status=publicText(item,["project_status","status"],lang);
  const rawRelated=Array.isArray(item.related)?item.related:Array.isArray(data.related)?data.related:
    Array.isArray(item.related_projects)?item.related_projects:Array.isArray(data.related_projects)?data.related_projects:null;
  const related=rawRelated?projectCards(rawRelated,lang).filter(p=>p.slug!==slug).slice(0,4):null;
  return {slug,title,category:category?{slug:category.key,name:category.title}:null,
    overview:plainText(publicText(item,["overview","description","content","body","summary"],lang)),
    overviewTitle:publicText(item,["overview_title","overviewTitle"],lang),
    location:publicText(item.location,["name","title"],lang)||fact(["location","city","address"]),
    area,year:fact(["year","completion_year"]),client,
    status:["published","active","enabled"].includes(status.toLowerCase())?"":status,
    cover,gallery:galleryFrom(item,lang,cover),
    tourUrl:publicText(item,["tour_url","tourUrl","virtual_tour_url"],lang),
    related};
}
export async function getPublicProject(rawSlug,lang,signal){
  const slug=decodePublicSlug(rawSlug);
  if(!slug)throw new ApiError("Project not found.",404);
  return normalizePublicProjectDetail(await apiRequest("/projects/"+encodeURIComponent(slug)+"?lang="+langOf(lang),{auth:false,signal}),lang,slug);
}

// Public journal. Keep getPublicBlogs() unchanged for the homepage.
const blogCategories={
  interior:{fa:"طراحی داخلی",en:"Interiors"},
  architecture:{fa:"معماری",en:"Architecture"},
  materials:{fa:"متریال",en:"Materials"},
};
function blogCategory(value,lang){
  const c=normalizeCategory(value,lang);
  if(!c)return null;
  const explicit=record(value)?publicText(value,["name","title","label"],lang):"";
  return {...c,title:explicit||(Object.hasOwn(blogCategories,c.key)?blogCategories[c.key][langOf(lang)]:"")||c.title};
}
function articleCard(item,lang){
  if(!publicRecord(item))return null;
  const slug=slugOf(item.slug??item.blog_slug??translation(item,langOf(lang)).slug);
  const title=publicText(item,["title","name"],lang);
  if(!slug||!title)return null;
  let category=blogCategory(item.category??item.blog_category??item.category_slug??item.category_name??item.category_id,lang);
  if(item.category_slug){
    const key=categoryKey(item.category_slug);
    if(key)category={key,title:publicText(item,["category_name","category_title"],lang)||category?.title||blogCategory(key,lang)?.title||key};
  }
  if(category)category.title=publicText(item,["category_name","category_title"],lang)||category.title;
  const image=coverPicture(item,lang)||imageFor(item,["featured_image_url","featured_image","image_1"]);
  return {slug,title,image,category,
    excerpt:excerpt(publicText(item,["excerpt","short_description","summary","description"],lang)),
    author:publicText(item.author,["name","title"],lang)||publicText(item,["author_name","author"],lang),
    date:formattedDate(str(item.published_at)||str(item.date)||str(item.created_at),langOf(lang)),
    featured:["is_featured","featured","is_marked"].some(k=>trueFlag(item[k]))};
}
function articleCards(rows,lang){
  const out=[],seen=new Set();
  for(const row of rows){
    const item=articleCard(row,lang);
    if(!item||seen.has(item.slug))continue;
    seen.add(item.slug);out.push(item);
  }
  return validateList(rows,out,"blogs");
}
export function normalizePublicBlogPage(body,lang,requestedPage=1){
  const data=unwrap(body);
  const posts=articleCards(listFrom(body,["blogs","posts","articles"],"blogs"),lang);
  const container=data?.blogs??data?.posts??data?.articles;
  const meta=[container?.meta,container?.pagination,container,data?.meta,data?.pagination,data,body?.meta,body?.pagination,body];
  const read=k=>meta.map(v=>positiveInt(v?.[k])).find(Boolean)??null;
  const current=read("current_page")??requestedPage;
  const perPage=read("per_page"),total=read("total");
  const last=read("last_page")??(perPage&&total?Math.ceil(total/perPage):current);
  return {posts,current,last};
}
export async function getPublicBlogPage(lang,{page=1,perPage=6,category="",signal}={}){
  if(!positiveInt(page)||!positiveInt(perPage)||perPage>100||typeof category!=="string"||(category&&!categoryKey(category)))throw new TypeError("Invalid blog filters.");
  const params=new URLSearchParams({lang:langOf(lang),page:String(page),per_page:String(perPage)});
  if(category)params.set("category",category);
  return normalizePublicBlogPage(await apiRequest("/blogs?"+params,{auth:false,signal}),lang,page);
}
export function normalizeBlogCategories(body,lang){
  const seen=new Set();
  return listFrom(body,["categories","blog_categories"],"blog categories").flatMap(v=>{
    if(record(v)&&!publicRecord(v))return [];
    const c=blogCategory(v,lang);
    if(!c||seen.has(c.key))return [];
    seen.add(c.key);return [c];
  });
}
export async function getBlogCategories(lang,signal){
  return normalizeBlogCategories(await apiRequest("/blogs/categories?lang="+langOf(lang),{auth:false,signal}),lang);
}
export function publicBlogHref(value){
  const slug=slugOf(value);
  return slug?"#/blog-post/"+encodeURIComponent(slug):"#/blog";
}

// Accept both the structured DTO and a Laravel rich-editor content string.
// Render structured fields as escaped text; the detail view sanitizes rich HTML.
export function normalizePublicBlogDetail(body,lang,expectedSlug){
  const data=unwrap(body);
  if(!record(data))throw invalidate("blog detail");
  for(const key of ["blog","post","article"])if(own(data,key)&&!record(data[key]))throw new ApiError("Article not found.",404);
  const item=data.blog??data.post??data.article??data;
  if(!publicRecord(item))throw new ApiError("Article not found.",404);
  const rawSlug=item.slug??item.blog_slug??translation(item,langOf(lang)).slug;
  const card=articleCard({...item,slug:rawSlug??expectedSlug},lang);
  if(!card||card.slug!==expectedSlug)throw invalidate("blog detail");
  const sections=localizedArray(item,["sections"],lang).filter(record).map(s=>({
    title:publicText(s,["title","heading"],lang),
    paragraphs:localizedArray(s,["paragraphs"],lang).map(v=>typeof v==="string"?v:publicText(v,["text","content","description"],lang)).filter(Boolean),
    content:publicText(s,["content","body","description"],lang)
  }));
  const summary=record(item.summary)?item.summary:null;
  const relatedRaw=[item.related,item.related_blogs,item.related_posts,data.related,data.related_blogs,data.related_posts].find(Array.isArray);
  const images=galleryFrom(item,lang,card.image);
  return {...card,cover:card.image,images,sections,
    content:publicText(item,["content","body","article","description"],lang),
    reading_time:positiveInt(item.reading_time??item.readingTime),
    role:publicText(item.author,["role","job_title"],lang)||publicText(item,["author_role","role"],lang),
    summary:summary?{title:publicText(summary,["title"],lang),description:publicText(summary,["description","content"],lang),
      points:localizedArray(summary,["points"],lang).map(v=>typeof v==="string"?v:publicText(v,["text","title"],lang)).filter(Boolean)}:null,
    related:relatedRaw?articleCards(relatedRaw,lang).filter(p=>p.slug!==card.slug).slice(0,3):null};
}
export async function getPublicBlog(rawSlug,lang,signal){
  const slug=decodePublicSlug(rawSlug);
  if(!slug)throw new ApiError("Article not found.",404);
  const body=await apiRequest("/blogs/"+encodeURIComponent(slug)+"?lang="+langOf(lang),{auth:false,signal});
  return normalizePublicBlogDetail(body,lang,slug);
}
