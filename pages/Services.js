import { section } from "../code/language.js";
import { getPublicServices, getFeaturedProjects, publicServiceHref, publicProjectHref } from "../code/publicApi.js";
import "../css/services.css";

const translations = section("services");
const asset = "/images/asma-services/";
const slides = ["stair","frame-0","frame-2"];
// Approved presentation assets only. Never use the mock service titles/slugs as data.
const illustration = {
  "space-planning":["stair","frame-2"],
  "residential-interior":["frame-0","frame-1"],
  "commercial-interior":["frame-1","frame-0"],
  "modular-kitchen":["frame-3","frame-1"],
};
const icons = [
  '<path d="M5 33l4-8C-5 5 35-5 38 14c2 11-9 17-21 14Z"/>',
  '<path d="M20 2 37 10v20l-17 8-17-8V10Zm0 36V19L3 10m17 9 17-9M11 6l17 9v8"/>',
  '<path d="M3 9h23v25H3zM14 4h23v23H14zM3 21h6m11 0h6M14 13v6"/>',
  '<path d="M1 34h38M5 34V17l22-9v26M1 18 31 6M10 34V22h11v12m13 0v-8m0 0c-7 0 0-13 0-13s7 13 0 13Z"/>'
];
const svg = path => `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor"
  stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const arrow = svg('<path stroke-width="2.5" d="M7 33 33 7M8 7h25v25"/>');
const escape = s => String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const image = (name, attr='loading="lazy"') =>
  `<img src="${asset}${name}.webp" alt="" decoding="async" ${attr}>`;
const uploaded = (src,alt="") => `<img src="${escape(src)}" alt="${escape(alt)}" loading="lazy" decoding="async">`;
function servicePair(service) {
  const fallback = Object.hasOwn(illustration,service.slug) ? illustration[service.slug] : ["frame-0","frame-2"];
  return (service.images[0]?.src ? uploaded(service.images[0].src) : image(fallback[0])) +
    (service.images[1]?.src ? uploaded(service.images[1].src) : service.images[0]?.src ? uploaded(service.images[0].src) : image(fallback[1]));
}

// All listeners belong to this page instance, including after a locale switch.
class AsmaServices extends HTMLElement {
  connectedCallback() {
    this.events?.abort();
    this.events = new AbortController();
    const on = (el,type,fn) => el?.addEventListener(type,fn,{signal:this.events.signal});
    const frames = [...this.querySelectorAll(".sv-slide")];
    const status = this.querySelector(".sv-status");
    let active = 0;
    const move = step => {
      if (!frames.length || !Number.isFinite(step)) return;
      active = (active + step + frames.length) % frames.length;
      frames.forEach((frame,i) => frame.classList.toggle("is-on",i === active));
      if (status) status.textContent = frames[active].dataset.caption;
    };
    this.querySelectorAll("[data-step]").forEach(b =>
      on(b,"click",() => move(Number(b.dataset.step))));
    const hero = this.querySelector(".sv-hero");
    const rtl = this.dir === "rtl";
    on(hero,"keydown",e => {
      if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      move((e.key === "ArrowRight") !== rtl ? 1 : -1);
    });
    let start;
    on(hero,"touchstart",e => { start = e.touches.length === 1 ? e.touches[0] : null; });
    on(hero,"touchcancel",() => { start = null; });
    on(hero,"touchend",e => {
      if (!start || !e.changedTouches?.length) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(50,Math.abs(dy)*1.5)) move((dx < 0) !== rtl ? 1 : -1);
    });
    const rows = [...this.querySelectorAll(".sv-item")];
    const photos = [...this.querySelectorAll(".sv-pair")];
    const select = i => rows.forEach((row,j) => {
      row.classList.toggle("is-on",j === i);
      row.querySelector("button").setAttribute("aria-expanded",String(j === i));
      row.querySelector(".sv-info").hidden = j !== i;
      photos[j]?.classList.toggle("is-on",j === i);
    });
    rows.forEach((row,i) => {
      on(row,"pointerenter",e => { if(e.pointerType === "mouse" && !rows.some(r=>r.querySelector(":focus-visible"))) select(i); });
      on(row,"click",() => select(i));
      on(row,"focusin",() => select(i));
    });
  }
  disconnectedCallback() { this.events?.abort(); }
}
if (!customElements.get("asma-services")) customElements.define("asma-services",AsmaServices);

export default async function Services({lang="en",signal}={}) {
  const locale = lang === "fa" ? "fa" : "en";
  const data = translations[locale];
  const t = key => escape(data?.[key] ?? "");
  const ui = (en,fa) => locale==="fa"?fa:en;
  if (!data?.lineOne || !Array.isArray(data.scenes) || !Array.isArray(data.stages))
    throw Error("Run node merge-services.mjs to update lang/fa.json and lang/en.json");
  const [result, featured] = await Promise.allSettled([
    getPublicServices(locale,signal),getFeaturedProjects(locale,signal),
  ]);
  signal?.throwIfAborted();
  const services = result.status==="fulfilled"?result.value:[];
  const projects = featured.status==="fulfilled"?featured.value:[];
  const first = services.length > 1 ? 1 : 0;
  const serviceMessage=result.status==="rejected"?ui("Services are temporarily unavailable.","دریافت خدمات موقتاً ممکن نیست."):ui("No services have been published yet.","هنوز خدمتی منتشر نشده است.");
  const projectMessage=featured.status==="rejected"?ui("Featured projects are temporarily unavailable.","دریافت پروژه‌های منتخب موقتاً ممکن نیست."):ui("No featured projects yet.","هنوز پروژه منتخبی منتشر نشده است.");
  const project = p => `<a href="${escape(publicProjectHref(p.slug))}">${p.image?.src ? uploaded(p.image.src,p.title) : ""}<span>${escape(p.title)} ${arrow}</span></a>`;
  return `<asma-services class="sv" dir="${locale === 'fa' ? 'rtl' : 'ltr'}">
    <section class="sv-hero">
      ${slides.map((name,i)=>`<div class="sv-slide ${i===0?"is-on":""}" data-caption="${escape(data.scenes[i])}">
        ${image(name,i===0?'fetchpriority="high"':'fetchpriority="low"')}</div>`).join("")}
      <div class="sv-lead">
        <span><i aria-hidden="true">✳</i> ${t("heroLabel")}</span>
        <h1>${t("lineOne")}<br>${t("lineTwo")}</h1>
        <a href="#/contact">${t("consult")} ${arrow}</a>
      </div>
      <div class="sv-controls">
        ${[-1,1].map(n=>`<button type="button" data-step="${n}" aria-label="${t(n<0?"previous":"next")}">${svg('<path stroke-width="2" d="M4 20h32M20 5l16 15-16 15"/>')}</button>`).join("")}
      </div>
      <span class="sv-status" aria-live="polite">${escape(data.scenes[0])}</span>
    </section>
    <section class="sv-offer">
      <div class="sv-list">
        <h2><i aria-hidden="true">✳</i> ${t("serviceHeading")}</h2>
        ${services.length ? services.map((service,i)=>`<div class="sv-item ${i===first?"is-on":""}">
          <button type="button" aria-controls="sv-live-${i}" aria-expanded="${i===first}">${escape(service.title)}</button>
          <div class="sv-info" id="sv-live-${i}" ${i===first?"":"hidden"}>${escape(service.description)}</div>
          ${service.slug?`<a href="${escape(publicServiceHref(service.slug))}" aria-label="${t("readMore")} — ${escape(service.title)}">${arrow}</a>`:""}
        </div>`).join("") : `<p role="status">${escape(serviceMessage)}</p>`}
      </div>
      ${services.length?`<div class="sv-visual" aria-hidden="true">
        ${services.map((service,i)=>`<div class="sv-pair ${i===first?"is-on":""}">${servicePair(service)}</div>`).join("")}
      </div>`:""}
    </section>
    <section class="sv-process">
      <h2>${t("journey")}</h2>
      <ol>${icons.map((icon,i)=>`<li>${svg(icon)}${escape(data.stages[i])}</li>`).join("")}</ol>
    </section>
    <section class="sv-work">
      <div><h2>${t("featured")}</h2><a href="#/project">${t("seeAll")} ${arrow}</a></div>
      ${projects.length?`<div class="sv-cards">${projects.map(project).join("")}</div>`:`<p role="status">${escape(projectMessage)}</p>`}
    </section>
  </asma-services>`;
}
