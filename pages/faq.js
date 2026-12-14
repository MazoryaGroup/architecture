import { section, translator } from "../code/language.js";
import "../css/faq.css";
const mock = section("faq");

const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

async function loadFaq(lang, signal) {
  const endpoint = import.meta.env.VITE_FAQ_API_URL;
  if (!endpoint) return mock[lang];
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("FAQ HTTP " + response.status);
  const body = await response.json();
  const data = body?.data ?? body;
  const items = Array.isArray(data) ? data : data?.items;
  if (
    !Array.isArray(items) ||
    !items.every(
      (item) =>
        typeof item?.question === "string" && typeof item.answer === "string",
    )
  )
    throw new Error("Invalid FAQ response");
  const copy = { ...mock[lang], items };
  for (const key of ["label", "title", "heading", "button"])
    if (typeof data[key] === "string") copy[key] = data[key];
  return copy;
}

// code/interactions.js handles click, Enter, Space and aria-expanded.
function item({ question, answer }, index) {
  return `<div class="faq-v2-item faq-item-customized">
    <div class="hflex faq-item-top faq-top-gap" id="faq-question-${index}" aria-controls="faq-answer-${index}" aria-expanded="false">
      <div class="hflex faq-v4-top-question">
        <div class="h6-heading">${escape(question)}</div>
      </div>
      <div class="vflex faq-item-icon-wrapper" aria-hidden="true">
        <div class="plus-icon"></div>
        <div class="minus-icon"></div>
      </div>
    </div>
    <div class="faq-item-text overflow-hidden faq-item-text-v2" role="region" id="faq-answer-${index}" aria-labelledby="faq-question-${index}" hidden>
      <div class="faq-para"><p class="gap-off">${escape(answer)}</p></div>
    </div>
  </div>`;
}

export default async function Faq({ lang = "en", signal } = {}) {
  const locale = lang === "fa" ? "fa" : "en";
  const copy = await loadFaq(locale, signal);
  return `<section class="hero-v6">
  <div class="blockcontainer container ui-container">
    <div class="vflex hero-v6-main-wrapper desktop-text-center">
      <div class="hflex tag-wrapper gap-md">
        <div class="hflex tag-icon"><img alt="" loading="lazy" src="/images/star-icon-789cdb.svg" /></div>
        <div class="sub-text text-color-white">${escape(copy.label)}</div>
      </div>
      <h1 class="gap-off gap-tiny text-color-white">${escape(copy.title)}</h1>
      <div>
        <a class="button-v1 variant-7 radius-xs overflow-hidden ui-inline-block" href="#/contact">
          <div class="vflex button-v1-icon-wrapper overflow-hidden">
            <img alt="" class="button-arrow-v1" loading="lazy" src="/images/arrow.svg" />
            <img alt="" class="button-arrow-v2" loading="lazy" src="/images/button-arrow.svg" />
          </div>
          <div class="vflex button-v1-text-wrapper overflow-hidden">
            <div class="button-text top-text variant-7">${escape(copy.button)}</div>
            <div aria-hidden="true" class="button-text bottom-text variant-7">${escape(copy.button)}</div>
          </div>
          <div class="button-circle variant-7 radius-l"></div>
        </a>
      </div>
      <div class="blur-v5"></div>
    </div>
  </div>
  <div class="hero-v6-image-wrapper">
    <img
      alt=""
      class="hero-v6-main-image variant-13"
      sizes="(max-width: 3840px) 100vw, 3840px"
      src="/images/faq-hero-image.webp"
      srcset="
        /images/faq-hero-image-p-500.webp   500w,
        /images/faq-hero-image-p-800.webp   800w,
        /images/faq-hero-image-p-1080.webp 1080w,
        /images/faq-hero-image-p-1600.webp 1600w,
        /images/faq-hero-image-p-2000.webp 2000w,
        /images/faq-hero-image-p-2600.webp 2600w,
        /images/faq-hero-image-p-3200.webp 3200w,
        /images/faq-hero-image.webp        3840w
      "
    />
  </div>
  <div class="vflex overlay-v4 variant-13"></div>
</section>
<section class="faq-v3">
  <div class="blockcontainer container-tiny ui-container">
    <div class="vflex faq-v4-main-wrapper">
      <div class="vflex faq-v4-top desktop-text-center gap-l">
        <div class="hflex tag-wrapper gap-md">
          <div class="hflex tag-icon">
            <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
          </div>
          <div class="sub-text">${escape(copy.label)}</div>
        </div>
        <h2 class="gap-off">${escape(copy.heading)}</h2>
      </div>
      <div class="vflex desktop-full-width faq-v4-bottom">
        ${copy.items.length ? copy.items.map(item).join("") : `<p role="status">${translator(locale, "faq")("noQuestionsPublishedYet")}</p>`}
      </div>
    </div>
  </div>
</section>`;
}
