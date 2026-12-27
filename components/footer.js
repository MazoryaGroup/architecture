import "../css/footer.css";
import "../css/footer-settings.css";
import en from "../lang/en.json";
import fa from "../lang/fa.json";
import { getFooterSettings } from "../code/siteSettingsApi.js";

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LOCAL_LOGO="/asset/img/logo2.png";
const BRAND="DUNA";

const icons = {
  instagram: `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="1"
              fill="currentColor" stroke="none"/>
    </svg>
  `,

  linkedin: `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3H5a2 2 0 0 0-2 2v14
        a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5
        a2 2 0 0 0-2-2ZM8.5 18H6V9h2.5ZM7.25
        7.8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM18 18h-2.5v-4.5c0-1.2-.5-2-1.6-2
        -1.2 0-1.9.8-1.9 2V18H9.5V9H12v1.2
        a3.1 3.1 0 0 1 2.7-1.4c2.1 0 3.3
        1.4 3.3 4Z"/>
    </svg>
  `,

  pinterest: `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-3.6 19.3
        c-.1-1.6 0-2.2.3-3.5l1.3-5.5
        s-.3-.7-.3-1.7c0-1.6.9-2.8 2-2.8
        1 0 1.4.7 1.4 1.5 0 1-.6 2.4-.9 3.8
        -.3 1.2.6 2.1 1.7 2.1
        2 0 3.4-2.6 3.4-5.5
        0-2.2-1.5-3.9-4.3-3.9
        -3.1 0-5.1 2.3-5.1 4.9
        0 .9.3 1.6.7 2.1l-.3 1.1
        c-.1.2-.3.3-.5.2
        -1.4-.6-2-2.1-2-3.8
        0-2.9 2.4-6.4 7.3-6.4
        3.9 0 6.5 2.8 6.5 5.8
        0 4-2.2 7-5.5 7
        -1.1 0-2.1-.6-2.5-1.3
        l-.7 2.8c-.3 1.2-.8 2.4-1.4 3.4
        A10 10 0 1 0 12 2Z"/>
    </svg>
  `,

  arrow: `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.6"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6"/>
    </svg>
  `,

  external: `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.5"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7 17 17 7M7 7h10v10"/>
    </svg>
  `,
  telegram:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 21 3l-4 18-6-5-4 3v-5l11-8-9 10"/></svg>`,
  whatsapp:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.1-4A9 9 0 1 1 9 20l-5 1Z"/><path d="M9 8c-1 0-1.5 1.7-.5 3.5s2.4 3.3 4.2 4.1 3.3 0 3.3-1l-3-1.5-1 1c-1.6-.8-2-1.3-2.8-2.8l1-1Z"/></svg>`,
  youtube:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3Z"/></svg>`,
  facebook:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M14 21v-8h3l.5-3H14V8c0-1 .5-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8"/></svg>`,
  x:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 4 12 16h4L8 4H4Zm16 0L4 20"/></svg>`,
};

const pageLinks = [
  { key: "home", url: "#/home-one" },
  { key: "about", url: "#/about-one" },
  { key: "projects", url: "#/project" },
  { key: "blog", url: "#/blog-one" },
  { key: "contact", url: "#/contact-one" },
];
const serviceLinks = [
  { key: "architecture", url: "#/service-one" },
  { key: "interior", url: "#/service-one" },
  { key: "ai", url: "#/service-one" },
  { key: "visualization", url: "#/service-one" },
  { key: "consultation", url: "#/contact-one" },
];

const year=()=>new Date().getFullYear();
const copyright=(name,copy)=>["© "+year()+" "+name+".",copy].filter(Boolean).join(" ");
const localDescription=t=>[t.brandLine1,t.brandLine2].filter(Boolean).join("\n");

export default function footer(isFa = false) {
  const t = (isFa ? fa : en).footer;

  return `
    <footer class="asma-footer"
            dir="${isFa ? "rtl" : "ltr"}"
            lang="${isFa ? "fa" : "en"}">
      <div class="af-container">
        <div class="af-grid">
          <div class="af-brand">
            <a href="#/home" class="af-logo" aria-label="${BRAND}">
              <img src="${LOCAL_LOGO}" alt="${BRAND}" />
            </a>
            <span class="af-brand-label">
              ${esc(t.brandLabel)}
            </span>
            <p class="af-brand-description">${esc(localDescription(t))}</p>
            <div class="af-contact" hidden></div>
          </div>

          <nav class="af-column" aria-label="${esc(t.pagesTitle)}">
            <h3 class="af-title">${esc(t.pagesTitle)}</h3>
            <ul class="af-links">
              ${pageLinks.map(item=>`
                <li><a href="${item.url}">${esc(t.pages[item.key])}</a></li>
              `).join("")}
            </ul>
          </nav>

          <nav class="af-column" aria-label="${esc(t.servicesTitle)}">
            <h3 class="af-title">${esc(t.servicesTitle)}</h3>
            <ul class="af-links">
              ${serviceLinks.map(item=>`
                <li><a href="${item.url}">${esc(t.services[item.key])}</a></li>
              `).join("")}
            </ul>
          </nav>

          <div class="af-whitelist">
            <h3 class="af-whitelist-title">${esc(t.whitelist.title)}</h3>
            <p class="af-whitelist-description">${esc(t.whitelist.description)}</p>
            <form class="af-form" id="af-whitelist-form">
              <div class="af-input-wrapper">
                <input type="email" name="email" dir="ltr"
                  placeholder="${esc(t.whitelist.placeholder)}"
                  aria-label="${esc(t.whitelist.placeholder)}"
                  autocomplete="email" maxlength="254" required>
                <button type="submit" class="af-submit" aria-label="${esc(t.whitelist.submit)}">
                  ${icons.arrow}
                </button>
              </div>
              <span class="af-form-note">${esc(t.whitelist.note)}</span>
              <p class="af-form-feedback" role="status" aria-live="polite"></p>
            </form>
          </div>
        </div>

        <div class="af-bottom">
          <div class="af-copyright">${esc(copyright(BRAND,t.copyright))}</div>
          <div class="af-social" hidden></div>
          <div class="af-credit">
            <a href="https://mazoryagroup.com/" target="_blank" rel="noopener noreferrer">
              <span>${esc(t.developed)}</span>
              <strong>Mazorya Group</strong>
              ${icons.external}
            </a>
          </div>
        </div>
      </div>
    </footer>
  `;
}

// The existing router calls initFooter(root,isFa) after each render. Keep
// footer() synchronous and hydrate only the footer fields, never the page.
// Share an in-flight request and briefly cache each language independently.
const cache=new Map(),pending=new Map();
const cacheTime=30_000;
function settingsFor(lang){
  const previous=cache.get(lang);
  if(previous&&Date.now()-previous.time<cacheTime)return Promise.resolve(previous.data);
  if(pending.has(lang))return pending.get(lang);
  const promise=getFooterSettings(lang).then(data=>{
    cache.set(lang,{data,time:Date.now()});
    return data;
  }).finally(()=>{if(pending.get(lang)===promise)pending.delete(lang);});
  pending.set(lang,promise);
  return promise;
}

function hydrateFooter(node,data,t){
  const name=data.brandName||BRAND;
  const logo=node.querySelector(".af-logo");
  const img=logo?.querySelector("img");
  if(logo)logo.setAttribute("aria-label",name);
  if(img){
    img.alt=name;
    const src=data.logo||LOCAL_LOGO;
    let usedLocal=src===LOCAL_LOGO;
    const fallback=()=>{
      if(!usedLocal){usedLocal=true;img.src=LOCAL_LOGO;return;}
      logo.textContent=name;
    };
    img.onerror=fallback;
    // Re-assign only if changed: preserves the local logo's completed load.
    if(img.getAttribute("src")!==src)img.src=src;
    else if(img.complete&&!img.naturalWidth)fallback();
  }else if(logo){
    const image=document.createElement("img");
    image.alt=name;
    image.onerror=()=>{logo.textContent=name;};
    image.src=data.logo||LOCAL_LOGO;
    logo.replaceChildren(image);
  }
  node.querySelector(".af-brand-label").textContent=data.brandLabel||t.brandLabel||"";
  node.querySelector(".af-brand-description").textContent=data.description||localDescription(t);
  // A configured copyright is the complete custom line, not appended to
  // another year/name. Mazorya Group developer credit remains untouched.
  node.querySelector(".af-copyright").textContent=data.copyright||copyright(name,t.copyright);

  const contact=node.querySelector(".af-contact");
  const c=data.contact;
  contact.innerHTML=[
    c.tel?`<a href="tel:${esc(c.tel)}"><bdi dir="ltr">${esc(c.phone)}</bdi></a>`:"",
    c.email?`<a href="mailto:${esc(c.email)}"><bdi dir="ltr">${esc(c.email)}</bdi></a>`:"",
    c.address?`<address>${esc(c.address)}</address>`:"",
  ].join("");
  contact.hidden=!c.tel&&!c.email&&!c.address;
  const social=node.querySelector(".af-social");
  social.innerHTML=data.socials.map(item=>`
    <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"
       aria-label="${esc(item.name)}" title="${esc(item.name)}">
      ${Object.hasOwn(icons,item.key)?icons[item.key]:icons.external}
    </a>`).join("");
  social.hidden=!data.socials.length;
  node.dataset.settings="ready";
}

const initialized=new WeakSet();
export function initFooter(root, isFa = false) {
  const t = (isFa ? fa : en).footer;
  const node=root.querySelector(".asma-footer");
  if(!node||initialized.has(node))return;
  initialized.add(node);
  const form=node.querySelector("#af-whitelist-form");
  // There is no whitelist POST endpoint in the existing DUNA collection.
  // Keep its current honest feedback; do not report a fictitious sign-up.
  form?.addEventListener("submit",event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const feedback=form.querySelector(".af-form-feedback");
    feedback.textContent=t.whitelist.unavailable||(isFa?"عضویت هنوز فعال نیست.":"Subscriptions are not available yet.");
    feedback.classList.add("is-visible");
  });
  const stillCurrent=()=>node.isConnected&&root.querySelector(".asma-footer")===node;
  node.dataset.settings="loading";
  // The promise may outlive a route or language change. Only the same live
  // footer node is permitted to receive this particular language's result.
  settingsFor(isFa?"fa":"en").then(data=>{
    if(stillCurrent())hydrateFooter(node,data,t);
  }).catch(()=>{
    if(!stillCurrent())return;
    node.dataset.settings="unavailable";
    // Keep local navigation/branding. Contacts and social links remain hidden.
    // Failure of public settings must never block the site's navigation.
  });
}
