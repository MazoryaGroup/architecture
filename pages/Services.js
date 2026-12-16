import { section } from "../code/language.js";
import "../css/services.css";

const translations = section("services");
const asset = "/images/asma-services/";
const slides = ["stair","frame-0","frame-2"];
const services = [
  ["planning","space-planning","stair","frame-2"],
  ["residential","residential-interior","frame-0","frame-1"],
  ["commercial","commercial-interior","frame-1","frame-0"],
  ["kitchen","modular-kitchen","frame-3","frame-1"]
];
const icons = [
  '<path d="M5 33l4-8C-5 5 35-5 38 14c2 11-9 17-21 14Z"/>',
  '<path d="M20 2 37 10v20l-17 8-17-8V10Zm0 36V19L3 10m17 9 17-9M11 6l17 9v8"/>',
  '<path d="M3 9h23v25H3zM14 4h23v23H14zM3 21h6m11 0h6M14 13v6"/>',
  '<path d="M1 34h38M5 34V17l22-9v26M1 18 31 6M10 34V22h11v12m13 0v-8m0 0c-7 0 0-13 0-13s7 13 0 13Z"/>'
];
const svg = path => `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor"
  stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const arrow = svg('<path stroke-width="2.5" d="M7 33 33 7M8 7h25v25"/>');
const escape = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const image = (name, attr='loading="lazy"') =>
  `<img src="${asset}${name}.webp" alt="" decoding="async" ${attr}>`;

async function loadServices(locale, signal) {
  const local = translations[locale];
  const endpoint = import.meta.env.VITE_SERVICES_API_URL;
  if (!endpoint) return local;
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang",locale);
  const response = await fetch(url,{signal,headers:{Accept:"application/json"}});
  if (!response.ok) throw new Error("Services HTTP " + response.status);
  const payload = await response.json();
  const data = payload?.data ?? payload;
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Invalid services data");
  const copy = {...local};
  for (const key of Object.keys(local)) {
    if (typeof local[key] === "string" && typeof data[key] === "string" && data[key].trim())
      copy[key] = data[key];
  }
  return copy;
}

// All listeners belong to this page instance, including after a locale switch.
class AsmaServices extends HTMLElement {
  connectedCallback() {
    this.events?.abort();
    this.events = new AbortController();
    const on = (el,type,fn) => el.addEventListener(type,fn,{signal:this.events.signal});
    const frames = [...this.querySelectorAll(".sv-slide")];
    const status = this.querySelector(".sv-status");
    let active = 0;
    const move = step => {
      active = (active + step + frames.length) % frames.length;
      frames.forEach((frame,i) => frame.classList.toggle("is-on",i === active));
      status.textContent = frames[active].dataset.caption;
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
      if (!start) return;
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
      photos[j].classList.toggle("is-on",j === i);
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
  const data = await loadServices(locale,signal);
  const t = key => escape(data[key] ?? "");
  if (!data.lineOne || !data.scenes || !data.stages)
    throw Error("Run node merge-services.mjs to update lang/fa.json and lang/en.json");
  const project = (slug,key,photo) =>
    `<a href="#/project/${slug}">${image(photo)}<span>${t(key)} ${arrow}</span></a>`;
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
        ${services.map(([key,slug],i)=>`<div class="sv-item ${i===1?"is-on":""}">
          <button type="button" aria-controls="sv-${key}" aria-expanded="${i===1}">${t(key)}</button>
          <div class="sv-info" id="sv-${key}" ${i===1?"":"hidden"}>${t(key+"Hint")}</div>
          <a href="#/service/${slug}" aria-label="${t("readMore")} — ${t(key)}">${arrow}</a>
        </div>`).join("")}
      </div>
      <div class="sv-visual" aria-hidden="true">
        ${services.map(([,,large,small],i)=>`<div class="sv-pair ${i===1?"is-on":""}">${image(large)}${image(small)}</div>`).join("")}
      </div>
    </section>
    <section class="sv-process">
      <h2>${t("journey")}</h2>
      <ol>${icons.map((icon,i)=>`<li>${svg(icon)}${escape(data.stages[i])}</li>`).join("")}</ol>
    </section>
    <section class="sv-work">
      <div><h2>${t("featured")}</h2><a href="#/project">${t("seeAll")} ${arrow}</a></div>
      <div class="sv-cards">
        ${project("harmony-interiors","harmony","frame-2")}
        ${project("coastal-luxury-lifestyle","coastal","frame-3")}
      </div>
    </section>
  </asma-services>`;
}
