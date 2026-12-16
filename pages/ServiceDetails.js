import { dictionary } from "../code/language.js";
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
const photo = (name, hero = false) => `<img alt="" src="/images/asma-detail/${name}.webp"
  ${hero ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;

export default function ServiceDetails({slug, lang = "en"} = {}) {
  const fa = lang === "fa";
  const locale = fa ? "fa" : "en";
  const {content, ui} = dictionary(locale);
  const details = content.serviceDetails;
  if (!Object.hasOwn(photos, slug) || !details?.[slug]) {
    throw Object.assign(new Error("Service not found"), {status: 404});
  }
  const data = details[slug];
  const [cover, main, inset] = photos[slug];
  const title = id => esc(content.services[details[id].key]);
  const t = key => esc(ui.serviceDetails[key]);
  const related = Object.keys(photos).filter(id => id !== slug && details[id]);
  const numbers = new Intl.NumberFormat(locale);
  const icons = data.key === "residential" ? [0,1,2] : [0,3,1];
  return `<article class="asd" lang="${locale}" dir="${fa ? "rtl" : "ltr"}">
    <div class="asd-lead">
      <div class="asd-hero">
        ${photo(cover,true)}
        <div><a href="#/service">${t("allServices")}</a>
          ${data.category ? `<span> / ${esc(data.category)}</span>` : ""}
          <h1>${title(slug)}</h1>
        </div>
      </div>
      <div class="asd-intro">
        <h2>${t("approach") || t("designProcess")}</h2>
        <p>${esc(data.intro)}</p>
      </div>
      <a class="asd-book" href="#/dashboard/consultation">${t("bookAConsultation")}${arrow}</a>
    </div>
    <section class="asd-items">
      <h2>${t("whatYouReceive")}</h2>
      <ul>${data.items.map((item,i)=>`<li><span>${svg(paths[icons[i] ?? 3])}</span>${esc(item)}</li>`).join("")}</ul>
    </section>
    <section class="asd-process">
      <h2>${t("designProcess")}</h2>
      <div class="asd-pair">${photo(main)}${photo(inset)}</div>
      <ol>${data.steps.map((step,i)=>`<li>
        <span aria-hidden="true">${numbers.format(i+1)}</span>
        ${data.stepTitles?.[i] ? `<h3>${esc(data.stepTitles[i])}</h3>` : ""}
        <p>${esc(step)}</p>
      </li>`).join("")}</ol>
    </section>
    <section class="asd-related">
      <div><h2>${t("otherServices")}</h2><a href="#/service">${t("allServices")}${arrow}</a></div>
      <div class="asd-cards">${related.map(id=>`<a href="#/service/${id}">
        <div>${photo(photos[id][3])}</div><span>${title(id)}</span>${arrow}
      </a>`).join("")}</div>
    </section>
  </article>`;
}
