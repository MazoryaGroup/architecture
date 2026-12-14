import { section } from "../code/language.js";
import "../css/notFound.css";
const mock = section("notFound");

const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export default function NotFound({ lang = "en" } = {}) {
  const copy = lang === "fa" ? mock.fa : mock.en;
  return `<div class="utility-page-content desktop-text-center utility-page-content-v2">
  <div class="error-icon">
    <img
      alt="404"
      sizes="(max-width: 956px) 100vw, 956px"
      src="/images/404-icon.webp"
      srcset="/images/404-icon-p-500.webp 500w, /images/404-icon-p-800.webp 800w, /images/404-icon.webp 956w"
    />
  </div>
  <h1 class="h3-heading gap-off gap-md">${escape(copy.title)}</h1>
  <div class="error-text gap-md">
    ${escape(copy.description)}
  </div>
  <a class="button-v1 radius-xs overflow-hidden ui-inline-block" href="#/home-one">
    <div class="vflex button-v1-icon-wrapper overflow-hidden">
      <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
      <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
    </div>
    <div class="vflex button-v1-text-wrapper overflow-hidden">
      <div class="button-text top-text">${escape(copy.button)}</div>
      <div aria-hidden="true" class="button-text bottom-text">${escape(copy.button)}</div>
    </div>
    <div class="button-circle radius-l"></div>
  </a>
</div>`;
}
