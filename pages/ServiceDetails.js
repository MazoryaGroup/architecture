import { dictionary } from "../code/language.js";
import { getPublicService, getPublicServices, publicServiceHref } from "../code/publicApi.js";
import "../css/serviceDetails.css";

const photos = {
  "space-planning": ["stair", "detail-4", "gallery-1", "detail-4"],
  "residential-interior": ["wide-0", "detail-2", "wide-2", "wide-0"],
  "commercial-interior": ["dining", "frame-0", "detail-0", "gallery-1"],
  "modular-kitchen": ["frame-3", "detail-3", "wide-2", "frame-3"],
};
const paths = [
  "M3 3h18v18H3zM12 3v7m0 5v6M3 12h5m8 0h5",
  "M3 4h7v14a3.5 3.5 0 0 1-7 0zM10 10l5-5 5 5L10 20M14 15h7v6H7M6 17h1",
  "M3 13v-2a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v7H3zM5 9V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M5 18v2m14-2v2",
  "M4 5h16v14H4zM8 9h8M8 13h5",
];
const svg = path => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"
  aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = svg("M4 20 20 4M5 4h15v15");
const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const photo = (src, hero = false, alt="") => `<img alt="${esc(alt)}" src="${esc(src)}"
  ${hero ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
const localPhoto=(slug,index)=>"/images/asma-detail/"+(Object.hasOwn(photos,slug)?photos[slug][index]:["wide-0","detail-2","wide-2","detail-4"][index])+".webp";
function actualPhoto(service,index,hero=false){
  const src=service.images[index]?.src || localPhoto(service.slug,index);
  return photo(src,hero,service.images[index]?.src?service.title:"");
}
export default async function ServiceDetails({slug, lang = "en",signal} = {}) {
  const fa = lang === "fa";
  const locale = fa ? "fa" : "en";
  const ui = dictionary(locale)?.ui?.serviceDetails ?? {};
  const t = (key,en,pr) => esc(ui[key] || (fa?pr:en));
  const [data,relatedResult] = await Promise.all([
    getPublicService(slug,locale,signal),
    getPublicServices(locale,signal).then(items=>({items,failed:false}),()=>({items:[],failed:true})),
  ]);
  signal?.throwIfAborted();
  const related=relatedResult.items.filter(item=>item.slug&&item.slug!==data.slug)
    .filter((item,i,a)=>a.findIndex(v=>v.slug===item.slug)===i).slice(0,4);
  const numbers = new Intl.NumberFormat(locale);
  const icons = data.slug === "residential-interior" ? [0,1,2] : [0,3,1];
  const all=t("allServices","All services","همه خدمات");
  return `<article class="asd" lang="${locale}" dir="${fa ? "rtl" : "ltr"}">
    <div class="asd-lead">
      <div class="asd-hero">
        ${actualPhoto(data,0,true)}
        <div><a href="#/service">${all}</a>
          ${data.category ? `<span> / ${esc(data.category)}</span>` : ""}
          <h1>${esc(data.title)}</h1>
        </div>
      </div>
      ${data.intro?`<div class="asd-intro">
        <h2>${t("approach","Our approach","رویکرد ما")}</h2>
        <p>${esc(data.intro)}</p>
      </div>`:""}
      <a class="asd-book" href="#/dashboard/consultation">${t("bookAConsultation","Book a consultation","رزرو مشاوره")}${arrow}</a>
    </div>
    ${data.items.length?`<section class="asd-items">
      <h2>${t("whatYouReceive","What you receive","آنچه دریافت می‌کنید")}</h2>
      <ul>${data.items.map((item,i)=>`<li><span>${svg(paths[icons[i] ?? 3])}</span>${esc(item)}</li>`).join("")}</ul>
    </section>`:""}
    ${data.steps.length?`<section class="asd-process">
      <h2>${t("designProcess","Design process","فرایند طراحی")}</h2>
      <div class="asd-pair">${actualPhoto(data,1)}${actualPhoto(data,2)}</div>
      <ol>${data.steps.map((step,i)=>`<li>
        <span aria-hidden="true">${numbers.format(i+1)}</span>
        ${step.title ? `<h3>${esc(step.title)}</h3>` : ""}
        ${step.description ? `<p>${esc(step.description)}</p>` : ""}
      </li>`).join("")}</ol>
    </section>`:""}
    ${related.length||relatedResult.failed?`<section class="asd-related">
      <div><h2>${t("otherServices","Other services","سایر خدمات")}</h2><a href="#/service">${all}${arrow}</a></div>
      ${related.length?`<div class="asd-cards">${related.map(item=>`<a href="${esc(publicServiceHref(item.slug))}">
        <div>${photo(item.images[0]?.src||localPhoto(item.slug,3))}</div><span>${esc(item.title)}</span>${arrow}
      </a>`).join("")}</div>`:`<p role="status">${fa?"دریافت سایر خدمات موقتاً ممکن نیست.":"Other services are temporarily unavailable."}</p>`}
    </section>`:""}
  </article>`;
}
