import "../css/serviceDetails.css";
import services from "../code/services.mock.json";
import details from "../code/serviceDetails.mock.json";

export default function ServiceDetails({ slug, lang = "en" }) {
  if (!Object.hasOwn(details, slug)) {
    throw Object.assign(new Error("Service not found"), { status: 404 });
  }

  const fa = lang === "fa";
  const t = (en, persian) => fa ? persian : en;
  const keys = Object.keys(details);
  const number = (i) => String(i + 1).padStart(2, "0")
    .replace(/\d/g, (digit) => fa ? "۰۱۲۳۴۵۶۷۸۹"[digit] : digit);
  const title = (id) => services[lang][details[id].key];
  const { image, [lang]: copy } = details[slug];
  const arrow = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20 20 4M5 4h15v15"/></svg>';

  return `<article class="sd">
    <div class="sd-hero">
      <div class="sd-lead">
        <a class="sd-index" href="#/service">
          <img src="/images/star-icon-789cdb.svg" alt="" width="17" height="17">
          ${t("All services", "همه خدمات")} <span>/</span> ${number(keys.indexOf(slug))}
        </a>
        <h1>${title(slug)}</h1>
        <p>${copy.intro}</p>
        <a class="sd-cta" href="#/dashboard/consultation">${t("Book a consultation", "رزرو مشاوره")} ${arrow}</a>
      </div>
      <img class="sd-photo" src="/images/${image}-p-1080.webp"
        srcset="/images/${image}-p-500.webp 500w, /images/${image}-p-1080.webp 1080w"
        sizes="(max-width:760px) 92vw, 48vw" fetchpriority="high" alt="${title(slug)}">
    </div>
    <section class="sd-block">
      <h2>${t("Design process", "مراحل طراحی")}</h2>
      <ol>${copy.steps.map((step,i) => `<li><span aria-hidden="true">${number(i)}</span>${step}</li>`).join("")}</ol>
    </section>
    <section class="sd-block">
      <h2>${t("What you receive", "آنچه تحویل می‌گیرید")}</h2>
      <ul>${copy.items.map(item => `<li>${item}</li>`).join("")}</ul>
    </section>
    <section class="sd-block">
      <h2>${t("Other services", "سایر خدمات")}</h2>
      <div>${keys.filter(id => id !== slug).map(id => `<a href="#/service/${id}">${title(id)} ${arrow}</a>`).join("")}</div>
    </section>
  </article>`;
}
