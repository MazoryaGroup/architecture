import { apiRequest, ApiError } from "./api.js";
import { publicText, publicImageUrl } from "./publicApi.js";

const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const text=value=>typeof value==="string"?value.trim():"";
const locale=lang=>lang==="fa"?"fa":"en";

// Accept a singleton settings object or a key/value settings collection.
export function unwrapSiteSettings(body){
  let data=record(body)&&Object.hasOwn(body,"data")?body.data:body;
  if(record(data))data=data.settings??data.site_settings??data;
  if(record(data)&&Array.isArray(data.data))data=data.data;
  if(Array.isArray(data)){
    const settings=Object.create(null);
    for(const item of data){
      if(!record(item))continue;
      const key=text(item.key??item.name);
      if(!key||!Object.hasOwn(item,"value")||["__proto__","prototype","constructor"].includes(key))continue;
      settings[key]=item.value;
    }
    if(data.length&&!Object.keys(settings).length)throw new ApiError("Unexpected site settings response.",502);
    return settings;
  }
  if(!record(data))throw new ApiError("Unexpected site settings response.",502);
  return data;
}

export function normalizePhoneDigits(value){
  return String(value??"").replace(/[۰-۹٠-٩]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".includes(d)?"۰۱۲۳۴۵۶۷۸۹".indexOf(d):"٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
export function phoneLink(value){
  const raw=normalizePhoneDigits(value).trim();
  if(!/^\+?[\d() .-]+$/.test(raw))return "";
  const number=raw.replace(/[^\d+]/g,"");
  return /^\+?\d{5,20}$/.test(number)?number:"";
}
export function validContactEmail(value){
  return typeof value==="string"&&value.length<=255&&/^[^\s@<>:";,/\\?#%]+@[^\s@<>:";,/\\?#%]+\.[^\s@<>:";,/\\?#%]+$/.test(value);
}
export function normalizeContactSettings(body,lang){
  return contactFromSettings(unwrapSiteSettings(body),lang);
}
function contactFromSettings(settings,lang){
  const sources=[structured(settings.contact),structured(settings.contact_info),structured(settings.contact_details),settings].filter(record);
  const read=keys=>{
    for(const source of sources){
      const val=publicText(source,keys,locale(lang));
      if(val)return val;
    }
    return "";
  };
  const phone=read(["phone","contact_phone","phone_number","office_phone","tel","telephone","mobile"]);
  const email=read(["email","contact_email","email_address","office_email"]);
  const address=read(["address","contact_address","office_address","studio_address"]);
  const tel=phoneLink(phone);
  return {
    phone:tel?phone:"",
    tel,
    email:validContactEmail(email)?email:"",
    address,
  };
}

export async function getSiteSettings(lang,signal){
  return unwrapSiteSettings(await apiRequest("/site-settings?lang="+locale(lang),{auth:false,signal}));
}
export async function getContactSettings(lang,signal){
  return contactFromSettings(await getSiteSettings(lang,signal),lang);
}

// Public footer settings. Keep the existing Contact exports intact.
function structured(value){
  if(typeof value==="string"&&/^[\[{]/.test(value.trim())){
    try{return JSON.parse(value);}catch{return null;}
  }
  return value;
}
function readSources(sources,keys,lang){
  for(const source of sources){
    const value=publicText(source,keys,locale(lang));
    if(value)return value;
  }
  return "";
}
function readLogo(sources,keys,lang){
  for(const source of sources)for(const key of keys){
    const translated=publicText(source,[key],locale(lang));
    const raw=source?.[key];
    for(const candidate of [translated,raw?.[locale(lang)],raw?.image_url,raw]){
      const url=publicImageUrl(candidate);
      if(url)return url;
    }
  }
  return "";
}
function safeSocialUrl(value){
  if(record(value)){
    if([false,0,"0","false"].includes(value.is_active)||[false,0,"0","false"].includes(value.enabled))return "";
    value=value.url??value.href??value.link??value.value;
  }
  const string=text(value);
  if(!/^https?:\/\//i.test(string)||/[\\\x00-\x20\x7f]/.test(string))return "";
  try{
    const url=new URL(string);
    return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.href:"";
  }catch{return "";}
}
const platforms={
  instagram:"Instagram",linkedin:"LinkedIn",pinterest:"Pinterest",telegram:"Telegram",
  whatsapp:"WhatsApp",youtube:"YouTube",facebook:"Facebook",x:"X",twitter:"X",
  tiktok:"TikTok",behance:"Behance",dribbble:"Dribbble",
};
function platformKey(value){
  const key=text(value).toLowerCase().replace(/[\s_-]+/g,"");
  return Object.hasOwn(platforms,key)?(key==="twitter"?"x":key):"";
}
function normalizeSocialLinks(sources){
  const result=new Map();
  const add=(name,value)=>{
    const key=platformKey(name);
    const url=safeSocialUrl(value);
    if(key&&url&&!result.has(key))result.set(key,{key,name:platforms[key],url});
  };
  // Accept explicit links as a map or array; never display generic platform
  // homepages or fabricate an account if no URL was configured.
  for(const source of sources){
    for(const key of ["social_links","socials","social_media","social","social_urls"]){
      const list=structured(source?.[key]);
      if(Array.isArray(list))for(const item of list){
        if(record(item))add(item.platform??item.name??item.key??item.type,item);
      }
      else if(record(list))for(const [name,value] of Object.entries(list))add(name,value);
    }
    for(const key of Object.keys(platforms)){
      for(const value of [source?.[key+"_url"],source?.[key+"_link"],source?.[key]]){
        add(key,value);
      }
    }
  }
  return [...result.values()];
}
export function normalizeFooterSettings(body,lang){
  const settings=unwrapSiteSettings(body);
  const footer=structured(settings.footer),branding=structured(settings.branding),site=structured(settings.site);
  const sources=[footer,branding,structured(settings.brand),site,structured(settings.general),settings].filter(record);
  const brandName=readSources(sources,["brand_name","site_name","company_name","site_title","name"],lang);
  const brandLabel=readSources(sources,["footer_label","brand_label","brandLabel","tagline","slogan"],lang);
  const description=readSources([footer].filter(record),["description","text","about","brand_description"],lang)
    ||readSources(sources,["footer_description","footer_text","brand_description","site_description","about_us","description"],lang);
  const copyright=readSources(sources,["footer_copyright","copyright_text","copyright"],lang);
  // A footer-specific logo takes priority over the generic site logo.
  const logo=readLogo(sources,["footer_logo_url","footer_logo","footer_logo_path"],lang)
    ||readLogo(sources,["logo_url","logo","logo_path","brand_logo","site_logo"],lang);
  return {brandName,brandLabel,description,copyright,logo,contact:contactFromSettings(settings,lang),
    socials:normalizeSocialLinks([footer,structured(settings.contact),structured(settings.contact_info),settings].filter(record))};
}
export async function getFooterSettings(lang,signal){
  return normalizeFooterSettings(await apiRequest("/site-settings?lang="+locale(lang),{auth:false,signal}),lang);
}
