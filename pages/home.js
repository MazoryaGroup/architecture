
import "../css/home.css";
import en from "../lang/en.json";
import fa from "../lang/fa.json";
import { loadHome } from "../code/api.js";

const html = String.raw;
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => entities[c]);
const number = (n, lang) =>
  String(n)
    .padStart(2, "0")
    .replace(/[0-9]/g, (x) => (lang === "fa" ? "۰۱۲۳۴۵۶۷۸۹"[x] : x));
const cover =
  '<div class="card-cover-wrap" aria-hidden="true">' + '<div class="card-cover"></div>'.repeat(5) + "</div>";
function picture(image, classes, alt) {
  const responsive = image.srcset
    ? `srcset="${escape(image.srcset)}" sizes="${escape(image.sizes || "100vw")}"`
    : "";
  return `<img class="${classes}" src="${escape(image.src)}" ${responsive} loading="lazy" alt="${alt}">`;
}

export default async function Home({ lang = "en", signal } = {}) {
  const copy = lang === "fa" ? fa.home : en.home;
  const data = await loadHome(lang, signal);
  // Escape content fields once before composing markup. Images are escaped in picture().
  for (const entry of [...data.stats, ...data.services, ...data.solutions, ...data.posts]) {
    for (const key of ["title", "description", "date", "suffix"])
      if (key in entry) entry[key] = escape(entry[key]);
  }
  const stats = (entries) =>
    entries
      .map((entry, index) => {
        return html`<div
          class="vflex about-text-col${index ? " about-text-col-v" + (index + 1) : ""} mobile-text-center"
        >
          <div class="vflex about-col-text-wrapper">
            <h3 class="gap-off">${entry.title}</h3>
            <p class="gap-off">${entry.description}</p>
          </div>
          <div class="line-v1 desktop-full-height"></div>
          <div class="line-bar"></div>
          <div class="h1-heading opacity-down">
            <span data-counter="${entry.value}">${entry.value}</span>${entry.suffix}
          </div>
        </div>`;
      })
      .join("");
  const services = (entries) =>
    entries
      .map((entry, index) => {
        return html`<div class="service-list-item-wrapper">
          <div class="text-color-white">${number(index + 1, lang)}</div>
          <div class="large-text-v2">${entry.title}</div>
        </div>`;
      })
      .join("");
  const leftPhotos = (entries) =>
    entries
      .map((entry, index) => {
        return html`${picture(entry.images[0], "service-left-image-v" + (index + 1), entry.title)}`;
      })
      .join("");
  const rightPhotos = (entries) =>
    entries
      .map((entry, index) => {
        return html`${picture(entry.images[1], "service-left-image-v" + (index + 1), entry.title)}`;
      })
      .join("");
  const solutions = (entries) =>
    entries
      .map((entry, index) => {
        return html`<div class="vflex service-v2-faq-wrapper${index === 0 ? " active" : ""}">
          <div class="hflex faq-top-wrapper">
            <h3 class="gap-off faq-text">${entry.title}</h3>
            <div class="arrow-icon">
              <img alt="" class="faq-arrow" loading="lazy" src="/images/arrow-8d3d12.svg" />
            </div>
          </div>
          <div class="hflex service-v2-faq-bottom-wrapper">
            <div class="faq-left radius-xs overflow-hidden">${picture(entry.image, "", entry.title)}</div>
            <p class="service-v2-faq-paragraph gap-off text-color-white">${entry.description}</p>
          </div>
          <div class="line-v5"></div>
        </div>`;
      })
      .join("");
  const posts = (entries) =>
    entries
      .map((entry, index) => {
        const url = "#/blog-post/" + encodeURIComponent(entry.slug);
        return html`<div class="ui-dyn-list">
          <div class="ui-dyn-items">
            <div class="ui-dyn-item">
              <div class="blog-v1-list-item">
                <a class="blog-v1-image-wrapper overflow-hidden radius-xs ui-inline-block" href="${url}">
                  ${cover} ${picture(entry.image, "blog-image-v" + (index + 1), entry.title)}
                  <div class="blog-tag-wrapper">
                    <div class="sub-text">${entry.date}</div>
                  </div>
                </a>
                <div class="hflex blog-v1-text-wrapper">
                  <div class="vflex blog-v1-content-left">
                    <a class="h4-heading" href="${url}">${entry.title}</a>
                    <a class="button-v2 ui-inline-block" href="${url}">
                      <div class="vflex button-v1-text-wrapper overflow-hidden">
                        <div class="button-text top-text variant-10">${copy.read}</div>
                        <div aria-hidden="true" class="button-text bottom-text button-text-color variant-10">
                          ${copy.read}
                        </div>
                        <div class="button-line variant-10"></div>
                      </div>
                      <div class="vflex button-v1-icon-wrapper overflow-hidden">
                        <img alt="" class="button-arrow-v1" loading="lazy" src="/images/arrow.svg" />
                        <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
                      </div>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>`;
      })
      .join("");
  const gallery = (entries) =>
    entries
      .map((entry, index) => {
        return html`<div class="sticky-image sticky-image-v${index + 1}">
          ${picture(entry, "radius-xs", "")}
        </div>`;
      })
      .join("");
  const hero = () =>
    html`<section class="hero-v1">
      <div class="vflex hero-v1-image-main-wrapper">
        <div class="vflex hero-v1-main-image-wrapper radius-xs overflow-hidden">
          <img
            alt="home-hero-image"
            class="hero-image-v1"
            fetchpriority="high"
            sizes="(max-width: 3756px) 100vw, 3756px"
            src="/images/home-hero-image.webp"
            srcset="
              /images/home-hero-image-p-500.webp   500w,
              /images/home-hero-image-p-800.webp   800w,
              /images/home-hero-image-p-1080.webp 1080w,
              /images/home-hero-image-p-1600.webp 1600w,
              /images/home-hero-image-p-2000.webp 2000w,
              /images/home-hero-image-p-2600.webp 2600w,
              /images/home-hero-image-p-3200.webp 3200w,
              /images/home-hero-image.webp        3756w
            "
          />
          <div class="overlay-v2"></div>
        </div>
      </div>
      <div class="vflex hero-v1-main-wrapper radius-xs landscape-text-center">
        <div class="vflex hero-v1-top-wrapper">
          <div class="hflex hero-v1-top-text-wrapper desktop-full-width">
            <div class="h4-heading text-color-white">${copy.intro}</div>
            <div class="vflex line-outer-wrapper landscape-display-none">
              <div class="hero-line desktop-full-width"></div>
            </div>
          </div>
          <div class="overflow-hidden">
            <div class="large-text-v1 text-color-white change-letter-spacing">${copy.brand}</div>
          </div>
          <div class="hflex hero-v1-top-text-wrapper desktop-full-width hero-v1-bottom-text-wrapper">
            <div class="hflex hero-v1-line-outer landscape-display-none">
              <div class="hero-line-v2"></div>
            </div>
            <div class="text-color-white">${copy.categories}</div>
          </div>
          <div class="overlay-v8"></div>
        </div>
        <div class="blockcontainer container desktop-full-width ui-container">
          <div class="hflex hero-v1-bottom-wrapper">
            <h1 class="gap-off hero-v1-title text-color-white">${copy.headline}</h1>
            <div>
              <a class="button-v1 variant-7 radius-xs overflow-hidden ui-inline-block" href="#/studio">
                <div class="vflex button-v1-icon-wrapper overflow-hidden">
                  <img alt="" class="button-arrow-v1" loading="lazy" src="/images/arrow.svg" />
                  <img alt="" class="button-arrow-v2" loading="lazy" src="/images/button-arrow.svg" />
                </div>
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text variant-7">${copy.design}</div>
                  <div aria-hidden="true" class="button-text bottom-text variant-7">${copy.design}</div>
                </div>
                <div class="button-circle variant-7 radius-l"></div>
              </a>
            </div>
          </div>
        </div>
      </div>
      <div class="overlay-v10"></div>
    </section>`;
  const about = () =>
    html`<section class="about-v1 overflow-hidden">
      <div class="background-image tab-display-none">
        <img alt="" loading="lazy" src="/images/pattern.svg" />
      </div>
      <div class="blockcontainer container ui-container">
        <div class="vflex about-v1-main-wrapper">
          <div class="vflex about-v1-top-wrapper desktop-text-center">
            <div class="hflex tag-wrapper gap-md">
              <div class="hflex tag-icon">
                <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
              </div>
              <div class="sub-text">${copy.about}</div>
            </div>
            <h2 class="gap-off gap-l">${copy.aboutLead} <span> ${copy.aboutEnd} </span></h2>
          </div>
          <div class="grid about-v1-bottom-wrapper desktop-full-width">
            <div class="about-v1-image-wrapper-v1 radius-xs overflow-hidden" id="grid-cell-2">
              ${cover}
              <img
                alt="home-one-service-image"
                loading="lazy"
                sizes="(max-width: 479px) 48vw, (max-width: 767px) 49vw, (max-width: 991px) 356px, 462px"
                src="/images/home-one-service-image-4d1986.webp"
                srcset="
                  /images/home-one-service-image-p-500-33fc08.webp 500w,
                  /images/home-one-service-image-4d1986.webp       646w
                "
              />
            </div>
            <div class="about-v1-image-wrapper-v2 radius-xs overflow-hidden">
              ${cover}
              <img
                alt="home-one-image"
                loading="lazy"
                sizes="(max-width: 479px) 48vw, (max-width: 767px) 49vw, (max-width: 991px) 356px, 462px"
                src="/images/home-one-image.webp"
                srcset="
                  /images/home-one-image-p-500.webp   500w,
                  /images/home-one-image-p-800.webp   800w,
                  /images/home-one-image-p-1080.webp 1080w,
                  /images/home-one-image.webp        1154w
                "
              />
            </div>
            <div class="about-v1-image-wrapper-v1 radius-xs overflow-hidden" id="grid-cell-3">
              ${cover}
              <img
                alt="home-one-about-image-v3"
                loading="lazy"
                sizes="(max-width: 479px) 48vw, (max-width: 767px) 49vw, (max-width: 991px) 356px, 462px"
                src="/images/home-one-about-image-v3.webp"
                srcset="
                  /images/home-one-about-image-v3-p-500.webp 500w,
                  /images/home-one-about-image-v3.webp       646w
                "
              />
            </div>
          </div>
        </div>
      </div>
    </section>`;
  const why = () =>
    html`<section class="about-v2">
      <div class="blockcontainer container ui-container">
        <div class="vflex about-v2-main-wrapper">
          <div class="hflex about-v2-top-wrapper gap-l mobile-text-center">
            <div class="vflex about-v2-top-left">
              <div class="hflex tag-wrapper gap-md">
                <div class="hflex tag-icon">
                  <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
                </div>
                <div class="sub-text">${copy.why}</div>
              </div>
              <h2 class="gap-off">${copy.whyLead} <span> ${copy.whyEnd} </span></h2>
            </div>
            <div class="about-v2-top-right">
              <a class="button-v1 radius-xs overflow-hidden ui-inline-block" href="#/pricing">
                <div class="vflex button-v1-icon-wrapper overflow-hidden">
                  <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
                  <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
                </div>
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text">${copy.start}</div>
                  <div aria-hidden="true" class="button-text bottom-text">${copy.start}</div>
                </div>
                <div class="button-circle radius-l"></div>
              </a>
            </div>
          </div>
          <div class="hflex about-v2-bottom-wrapper">
            <div class="hflex about-v2-bottom-left overflow-hidden">${stats(data.stats)}</div>
            <div class="about-v2-bottom-right radius-xs overflow-hidden">
              ${cover}
              <img
                alt="home-one-about-image"
                class="about-v2-main-image"
                loading="lazy"
                sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 918px"
                src="/images/home-one-about-image.webp"
                srcset="
                  /images/home-one-about-image-p-500.webp 500w,
                  /images/home-one-about-image-p-800.webp 800w,
                  /images/home-one-about-image.webp       918w
                "
              />
            </div>
          </div>
        </div>
      </div>
    </section>`;
  const serviceList = () =>
    html`<section class="service-v1">
      <div class="blockcontainer container ui-container">
        <div class="vflex service-v1-main-wrapper">
          <div class="hflex tag-wrapper gap-l">
            <div class="hflex tag-icon">
              <img alt="" loading="lazy" src="/images/star-icon-789cdb.svg" />
            </div>
            <div class="sub-text text-color-white">${copy.services}</div>
          </div>
          <div class="vflex service-v1-list mobile-bottom-gap">${services(data.services)}</div>
          <div class="service-v1-image-wrapper radius-xs overflow-hidden">${leftPhotos(data.services)}</div>
          <div class="service-v1-image-wrapper radius-xs overflow-hidden service-v1-image-wrapper-v2">
            ${rightPhotos(data.services)}
          </div>
        </div>
      </div>
    </section>`;
  const interior = () =>
    html`<section class="service-v2">
      <div class="blockcontainer container ui-container">
        <div class="hflex service-v2-main-wrapper">
          <div class="vflex servicxe-v2-left mobile-text-center">
            <div class="hflex tag-wrapper gap-md">
              <div class="hflex tag-icon">
                <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
              </div>
              <div class="sub-text">${copy.solutions}</div>
            </div>
            <h2 class="gap-off gap-md">${copy.solutionsLead} <span> ${copy.solutionsEnd} </span></h2>
            <div>
              <a class="button-v1 radius-xs overflow-hidden ui-inline-block" href="#/contact-two">
                <div class="vflex button-v1-icon-wrapper overflow-hidden">
                  <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
                  <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
                </div>
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text">${copy.start}</div>
                  <div aria-hidden="true" class="button-text bottom-text">${copy.start}</div>
                </div>
                <div class="button-circle radius-l"></div>
              </a>
            </div>
          </div>
          <div class="vflex service-v2-right overflow-hidden mobile-text-center">
            ${solutions(data.solutions)}
          </div>
        </div>
      </div>
    </section>`;
  const journal = () =>
    html`<section class="blog-v1">
      <div class="blockcontainer container ui-container">
        <div class="vflex blog-v1-main-wrapper">
          <div class="vflex blog-v1-top-wrapper desktop-text-center">
            <div class="hflex tag-wrapper gap-md">
              <div class="hflex tag-icon">
                <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
              </div>
              <div class="sub-text">${copy.blog}</div>
            </div>
            <h2 class="gap-off gap-l">${copy.blogLead} <span> ${copy.blogEnd} </span></h2>
          </div>
          <div class="hflex blog-v1-list desktop-full-width">${posts(data.posts)}</div>
        </div>
      </div>
    </section>`;
  const galleryBlock = () =>
    html`<section class="gallery-v1">
      <div class="sticky-wrapper-v1">
        <div class="gallery-background-image"></div>
        <div class="blockcontainer container ui-container">
          <div class="vflex gallery-v1-main-wrapper desktop-text-center">
            <div class="vflex gallery-v1-top-wrapper">
              <div class="hflex tag-wrapper gap-md">
                <div class="hflex tag-icon">
                  <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
                </div>
                <div class="sub-text">${copy.gallery}</div>
              </div>
              <h2 class="gap-off">${copy.galleryLead} <span> ${copy.galleryEnd} </span></h2>
            </div>
            <div class="vflex sticky-image-wrapper">
              <div class="large-text-v1 text-color-change">${copy.concept}</div>
              <div class="sticky-image-scroll">${gallery(data.gallery)}</div>
            </div>
            <div class="vflex gallery-bottom-wrapper">
              <p class="gap-off gap-md">${copy.galleryDescription}</p>
              <a class="button-v1 radius-xs overflow-hidden ui-inline-block" href="#/project">
                <div class="vflex button-v1-icon-wrapper overflow-hidden">
                  <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
                  <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
                </div>
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text">${copy.viewGallery}</div>
                  <div aria-hidden="true" class="button-text bottom-text">${copy.viewGallery}</div>
                </div>
                <div class="button-circle radius-l"></div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  return [hero(), about(), why(), serviceList(), interior(), journal(), galleryBlock()].join("");
}
