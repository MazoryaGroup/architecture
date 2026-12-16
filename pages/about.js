import { section } from "../code/language.js";

import "../css/about.css";

const about = section("about");

function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function loadAbout(lang, signal) {
  const copy = { ...about[lang] };
  const endpoint = import.meta.env.VITE_ABOUT_API_URL;
  if (endpoint) {
    const url = new URL(endpoint, location.origin);
    url.searchParams.set("lang", lang);
    const response = await fetch(url, {
      signal, headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("About HTTP " + response.status);
    const body = await response.json();
    const data = body?.data ?? body;
    for (const key of Object.keys(copy)) {
      const value = data?.[key];
      if (key === "years") {
        if (Number.isSafeInteger(value) && value >= 0) copy.years = value;
      } else if (typeof value === "string" && value.trim()) {
        copy[key] = value;
      }
    }
  }
  return Object.fromEntries(Object.entries(copy).map(
    ([key, value]) => [key, escapeText(value)]
  ));
}

const photo = (name, priority = false) =>
  `<img src="/images/${name}.webp" alt="" decoding="async"
    ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;

const link = (path, label) =>
  `<a class="ab-btn" href="#/${path}">${label}</a>`;

const tag = text =>
  `<div class="ab-tag"><span aria-hidden="true">✳</span> ${text}</div>`;

export default async function About({ lang = "en", signal } = {}) {
  const locale = lang === "fa" ? "fa" : "en";
  const c = await loadAbout(locale, signal);
  const hero = [1,2,3,4,5,6,7].map(n =>
    photo("about-three-hero-image-" + n, n === 4)
  ).join("");
  const mosaic = ["image-three","red-ball","image-four",
    "image-two","image-five","image-six"]
    .map(name => photo("overview-" + name)).join("");
  const gallery = [1,2,3,4,5].map(n => {
    const name = "gallery-image-v" + n;
    return `<a class="ui-lightbox" href="/images/${name}.webp"
      aria-label="${c.viewGallery} ${n}">${photo(name)}</a>`;
  }).join("");

  return `
    <div class="ab">
      <section class="ab-hero">
        ${tag(c.eyebrow)}
        <h1>${c.title}</h1>
        <p>${c.description}</p>
        ${link("contact", c.start)}
        <div class="ab-strip">${hero}</div>
      </section>

      <section class="ab-wrap ab-story">
        <div>
          ${tag(c.aboutLabel)}
          <h2>${c.aboutTitle} ${c.aboutAccent}</h2>
        </div>
        ${link("project", c.design)}
        <p>${c.intro1}</p>
        <p>${c.intro2}</p>
      </section>

      <section class="ab-build">
        <div class="ab-scenes" aria-hidden="true">${mosaic}</div>
        <div class="ab-copy">
          <h2>${c.overviewTitle}</h2>
          ${link("contact", c.renovate)}
        </div>
      </section>

      <section class="ab-wrap ab-why">
        ${tag(c.whyLabel)}
        <h2>${c.whyHeading}</h2>
        <div class="ab-grid">
          ${photo("about-main-image")}
          <div>
            <p>${c.whyText}</p>
            ${link("project", c.explore)}
            <div class="ab-years">
              <bdi dir="ltr">${Number(c.years).toLocaleString(locale)}+</bdi>
              ${c.experience}
            </div>
          </div>
          ${photo("about-overview-image")}
        </div>
      </section>

      <section class="ab-wrap ab-gallery">
        <img src="/images/instagram-icon.svg" alt="" loading="lazy">
        <h2>${c.galleryTitle} ${c.galleryAccent}</h2>
        ${link("gallery", c.viewGallery)}
        <div class="ab-photos">${gallery}</div>
      </section>
    </div>`;
}
