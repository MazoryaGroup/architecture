import { section } from "../code/language.js";
import "../css/services.css";
const mock = section("services");

const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

async function loadServices(lang, signal) {
  const endpoint = import.meta.env.VITE_SERVICES_API_URL;
  if (!endpoint) return mock[lang];
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Services HTTP " + response.status);
  const body = await response.json();
  const data = body?.data ?? body;
  for (const [key, sample] of Object.entries(mock[lang])) {
    const value = data?.[key];
    if (
      typeof sample === "number"
        ? !Number.isSafeInteger(value) ||
          value < 0 ||
          (key === "satisfaction" && value > 100)
        : typeof value !== "string"
    )
      throw new Error("Invalid Services field: " + key);
  }
  return data;
}

export default async function Services({ lang = "en", signal } = {}) {
  const locale = lang === "fa" ? "fa" : "en";
  const data = await loadServices(locale, signal);
  const copy = Object.fromEntries(
    Object.keys(mock[locale]).map((key) => [key, escapeText(data[key])]),
  );
  const number = (n) =>
    String(n)
      .padStart(2, "0")
      .replace(/\d/g, (digit) =>
        Number(digit).toLocaleString(locale),
      );
  return `<section class="hero-v7">
  <div class="blockcontainer container ui-container">
    <div class="vflex hero-v7-main-wrapper">
      <div class="vflex hero-v7-inner-wrapper desktop-text-center">
        <div class="hflex tag-wrapper">
          <div class="hflex tag-icon">
            <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
          </div>
          <div class="sub-text"> ${copy.eyebrow}</div>
        </div>
        <div>
          <div class="overflow-hidden">
            <h1 class="gap-off" aria-label="${copy.title} ${copy.titleMiddle} ${copy.titleEnd}"> ${copy.title} </h1>
          </div>
          <div class="hflex hero-v7-bottom">
            <div class="overflow-hidden h1-bottom-gap-v1">
              <div class="h1-heading"> ${copy.titleMiddle}</div>
            </div>
            <div class="hero-v7-small-image-wrap-v2">
              <img alt="" src="/images/about-one-hero-small-image-v1.webp" />
            </div>
            <div class="overflow-hidden h1-bottom-gap-v1">
              <div class="h1-heading"> ${copy.titleEnd}</div>
            </div>
          </div>
        </div>
        <div class="overflow-hidden gap-tiny responsive-gap-off">
          <p class="gap-off hero-v7-description description-width-change"> ${copy.description} </p>
        </div>
        <div>
          <a class="button-v1 radius-xs overflow-hidden ui-inline-block" href="#/contact">
            <div class="vflex button-v1-icon-wrapper overflow-hidden">
              <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
              <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
            </div>
            <div class="vflex button-v1-text-wrapper overflow-hidden">
              <div class="button-text top-text"> ${copy.start}</div>
              <div aria-hidden="true" class="button-text bottom-text"> ${copy.start}</div>
            </div>
            <div class="button-circle radius-l"></div>
          </a>
        </div>
      </div>
    </div>
    <div class="hflex service-three-counter-wrapper">
      <div class="vflex">
        <div class="h1-heading" dir="ltr"><span data-counter="${copy.years}">${copy.years}</span> +
        </div>
        <div> ${copy.experience}
        </div>
      </div>
      <div class="vflex">
        <div class="h1-heading" dir="ltr"><span data-counter="${copy.projects}">${copy.projects}</span> +
        </div>
        <div> ${copy.completed}
        </div>
      </div>
      <div class="vflex">
        <div class="h1-heading" dir="ltr"><span data-counter="${copy.satisfaction}">${copy.satisfaction}</span> %
        </div>
        <div> ${copy.satisfied}
        </div>
      </div>
    </div>
    <div class="hero-v7-main-image radius-xs overflow-hidden">
      <img alt="" sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px" src="/images/service-three-hero-image.webp" srcset=" /images/service-three-hero-image-p-500.webp 500w, /images/service-three-hero-image-p-800.webp 800w, /images/service-three-hero-image-p-1080.webp 1080w, /images/service-three-hero-image-p-1600.webp 1600w, /images/service-three-hero-image-p-2000.webp 2000w, /images/service-three-hero-image-p-2600.webp 2600w, /images/service-three-hero-image-p-3200.webp 3200w, /images/service-three-hero-image.webp 3542w " />
    </div>
  </div>
</section>
<section class="feature-v2">
  <div class="blockcontainer container ui-container">
    <div class="vflex feature-v2-main">
      <div class="hflex feature-v2-top gap-l feature-v2-top-direction">
        <div class="process-main">
          <div class="hflex tag-wrapper gap-md landscape-display-none">
            <div class="hflex tag-icon">
              <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
            </div>
            <div class="sub-text"> ${copy.process}</div>
          </div>
          <h2 class="gap-off feature-v2-right-text"> ${copy.processTitle} <span> ${copy.processAccent} </span></h2>
        </div>
        <p class="gap-off feature-v2-description"> ${copy.processText} </p>
      </div>
      <div class="hflex feature-v2-bottom align-stretch">
        <div class="vflex feature-bottom-left feature-bottom-left-width">
          <div class="feature-v2-image overflow-hidden radius-xs desktop-full-height">
            <div class="card-cover-wrap">
              <div class="card-cover"></div>
              <div class="card-cover"></div>
              <div class="card-cover"></div>
              <div class="card-cover"></div>
              <div class="card-cover"></div>
            </div>
            <img alt="" loading="lazy" sizes="100vw" src="/images/service-three-image-v1.webp" srcset=" /images/service-three-image-v1-p-500.webp 500w, /images/service-three-image-v1-p-800.webp 800w, /images/service-three-image-v1-p-1080.webp 1080w, /images/service-three-image-v1.webp 1246w " />
          </div>
        </div>
        <div class="hflex feature-v2-bottom-list">
          <div class="vflex">
            <div class="vflex feature-v2-list-item">
              <div class="h6-heading gap-s feature-number">${number(1)}</div>
              <div class="h4-heading gap-md h4-title"> ${copy.discovery}</div>
              <p class="gap-off"> ${copy.discoveryText} </p>
              <div class="line-v2 landscape-display-none"></div>
              <div class="line-v3"></div>
            </div>
            <div class="vflex feature-v2-list-item third-item">
              <div class="h6-heading gap-s feature-number">${number(3)}</div>
              <div class="h4-heading gap-md h4-title"> ${copy.development}</div>
              <p class="gap-off"> ${copy.developmentText} </p>
              <div class="line-v2 landscape-display-none"></div>
              <div class="line-v3 responsive-line"></div>
            </div>
          </div>
          <div class="vflex">
            <div class="vflex feature-v2-list-item second-item">
              <div class="h6-heading gap-s feature-number">${number(2)}</div>
              <div class="h4-heading gap-md h4-title"> ${copy.concept}</div>
              <p class="gap-off"> ${copy.conceptText} </p>
              <div class="line-v2 mobile-display-none"></div>
              <div class="line-v3"></div>
            </div>
            <div class="vflex feature-v2-list-item third-item">
              <div class="h6-heading gap-s feature-number">${number(4)}</div>
              <div class="h4-heading gap-md h4-title"> ${copy.execution}</div>
              <p class="gap-off"> ${copy.executionText} </p>
              <div class="line-v2 mobile-display-none"></div>
              <div class="line-v3 responsive-line"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
<section class="service-v6">
  <div class="blockcontainer container ui-container">
    <div class="hflex service-v6-top-wrapper gap-l landscape-text-center">
      <div class="hflex tag-wrapper">
        <div class="hflex tag-icon">
          <img alt="" loading="lazy" src="/images/star-icon-789cdb.svg" />
        </div>
        <div class="sub-text text-color-white"> ${copy.servicesLabel}</div>
      </div>
      <div class="service-v6-title-wrapper">
        <h2 class="gap-off text-color-white"> ${copy.servicesTitle} </h2>
      </div>
      <div class="service-v6-description">
        <p class="gap-off text-color-white"> ${copy.servicesText} </p>
      </div>
    </div>
    <div class="hflex service-v6-bottom-wrapper">
      <div class="vflex service-v6-right-wrapper">
        <a class="service-wrapper ui-inline-block" href="#/service/space-planning">
          <div class="text-color-white">${number(1)}</div>
          <div class="service-title-wrapper">
            <div class="h3-heading text-color-white"> ${copy.planning}</div>
          </div>
          <div class="vflex icon-main-wrapper radius-l">
            <div class="vflex service-arrow-wrapper">
              <img alt="" class="service-arrow" loading="lazy" src="/images/black-arrow.svg" />
            </div>
          </div>
        </a>
        <a class="service-wrapper ui-inline-block" href="#/service/residential-interior">
          <div class="text-color-white">${number(2)}</div>
          <div class="service-title-wrapper">
            <div class="h3-heading text-color-white"> ${copy.residential}</div>
          </div>
          <div class="vflex icon-main-wrapper radius-l">
            <div class="vflex service-arrow-wrapper">
              <img alt="" class="service-arrow" loading="lazy" src="/images/black-arrow.svg" />
            </div>
          </div>
        </a>
        <a class="service-wrapper ui-inline-block" href="#/service/commercial-interior">
          <div class="text-color-white">${number(3)}</div>
          <div class="service-title-wrapper">
            <div class="h3-heading text-color-white"> ${copy.commercial}</div>
          </div>
          <div class="vflex icon-main-wrapper radius-l">
            <div class="vflex service-arrow-wrapper">
              <img alt="" class="service-arrow" loading="lazy" src="/images/black-arrow.svg" />
            </div>
          </div>
        </a>
        <a class="service-wrapper ui-inline-block" href="#/service/modular-kitchen">
          <div class="text-color-white">${number(4)}</div>
          <div class="service-title-wrapper">
            <div class="h3-heading text-color-white"> ${copy.kitchen}</div>
          </div>
          <div class="vflex icon-main-wrapper radius-l">
            <div class="vflex service-arrow-wrapper">
              <img alt="" class="service-arrow" loading="lazy" src="/images/black-arrow.svg" />
            </div>
          </div>
        </a>
      </div>
      <div class="service-v6-left-wrapper">
        <div class="service-v6-content">
          <div class="service-v6-main-image-wrapper radius-xs overflow-hidden">
            <div class="hflex service-v6-box">
              <img alt="${copy.planning}" class="service-image" loading="lazy" sizes="100vw" src="/images/service-three-hover-image-1.webp" srcset=" /images/service-three-hover-image-1-p-500.webp 500w, /images/service-three-hover-image-1-p-800.webp 800w, /images/service-three-hover-image-1-p-1080.webp 1080w, /images/service-three-hover-image-1.webp 1190w " />
            </div>
            <div class="hflex service-v6-box">
              <img alt="${copy.residential}" class="service-image" loading="lazy" sizes="100vw" src="/images/service-three-hover-image-3.webp" srcset=" /images/service-three-hover-image-3-p-500.webp 500w, /images/service-three-hover-image-3-p-800.webp 800w, /images/service-three-hover-image-3-p-1080.webp 1080w, /images/service-three-hover-image-3.webp 1190w " />
            </div>
            <div class="hflex service-v6-box">
              <img alt="${copy.commercial}" class="service-image" loading="lazy" sizes="100vw" src="/images/service-hover-image-v1.webp" srcset=" /images/service-hover-image-v1-p-500.webp 500w, /images/service-hover-image-v1-p-800.webp 800w, /images/service-hover-image-v1-p-1080.webp 1080w, /images/service-hover-image-v1-p-1600.webp 1600w, /images/service-hover-image-v1.webp 1706w " />
            </div>
            <div class="hflex service-v6-box">
              <img alt="${copy.kitchen}" class="service-image" loading="lazy" sizes="100vw" src="/images/service-three-hover-image-4.webp" srcset=" /images/service-three-hover-image-4-p-500.webp 500w, /images/service-three-hover-image-4-p-800.webp 800w, /images/service-three-hover-image-4-p-1080.webp 1080w, /images/service-three-hover-image-4.webp 1190w " />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
<section class="service-v5">
  <div class="blockcontainer container ui-container">
    <div class="hflex service-v5-top">
      <div class="vflex service-v5-top-left">
        <div class="service-tag">
          <div class="hflex tag-wrapper gap-md">
            <div class="hflex tag-icon">
              <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
            </div>
            <div class="sub-text"> ${copy.featured}</div>
          </div>
        </div>
        <h2 class="gap-off"> ${copy.featuredTitle} </h2>
      </div>
      <div class="landscape-display-none">
        <div class="large-text-v1 lower-case text-color"> ${copy.portfolio}</div>
      </div>
    </div>
    <div class="ui-dyn-list">
      <div class="service-v5-main-wrapper ui-dyn-items">
        <div class="ui-dyn-item">
          <div class="hflex service-v5-card">
            <div class="vflex service-v5-card-left-content">
              <div class="service-v5-icon">
                <img alt="" class="desktop-height-auto" loading="lazy" src="/images/vector-2084.svg" />
              </div><h3 class="gap-off"> ${copy.coastal} </h3>
            </div>
            <div class="service-v5-card-middle radius-xs overflow-hidden">
              <img alt="" loading="lazy" sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px" src="/images/thumbnail-image-two.webp" srcset=" /images/thumbnail-image-two-p-500.webp 500w, /images/thumbnail-image-two-p-800.webp 800w, /images/thumbnail-image-two-p-1080.webp 1080w, /images/thumbnail-image-two-p-1600.webp 1600w, /images/thumbnail-image-two.webp 2313w " />
              <div class="card-cover-wrap">
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
              </div>
            </div>
            <div class="vflex service-v5-card-right-content">
              <p class="gap-off"> ${copy.coastalText} </p>
              <a aria-label="${copy.readMore} — ${copy.coastal}" class="button-v2 ui-inline-block" href="#/project/coastal-luxury-lifestyle">
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text variant-10"> ${copy.readMore}</div>
                  <div aria-hidden="true" class="button-text bottom-text button-text-color variant-10"> ${copy.readMore}</div>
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
        <div class="ui-dyn-item">
          <div class="hflex service-v5-card">
            <div class="vflex service-v5-card-left-content">
              <div class="service-v5-icon">
                <img alt="" class="desktop-height-auto" loading="lazy" src="/images/group-2147228172.svg" />
              </div><h3 class="gap-off"> ${copy.ocean} </h3>
            </div>
            <div class="service-v5-card-middle radius-xs overflow-hidden">
              <img alt="" loading="lazy" sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px" src="/images/modern-minimalist-living-room-wjzay.webp" srcset=" /images/modern-minimalist-living-room-wjzay-p-500.webp 500w, /images/modern-minimalist-living-room-wjzay-p-800.webp 800w, /images/modern-minimalist-living-room-wjzay-p-1080.webp 1080w, /images/modern-minimalist-living-room-wjzay-p-1600.webp 1600w, /images/modern-minimalist-living-room-wjzay-p-2000.webp 2000w, /images/modern-minimalist-living-room-wjzay.webp 2298w " />
              <div class="card-cover-wrap">
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
              </div>
            </div>
            <div class="vflex service-v5-card-right-content">
              <p class="gap-off"> ${copy.oceanText} </p>
              <a aria-label="${copy.readMore} — ${copy.ocean}" class="button-v2 ui-inline-block" href="#/project/ocean-crest-living">
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text variant-10"> ${copy.readMore}</div>
                  <div aria-hidden="true" class="button-text bottom-text button-text-color variant-10"> ${copy.readMore}</div>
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
        <div class="ui-dyn-item">
          <div class="hflex service-v5-card">
            <div class="vflex service-v5-card-left-content">
              <div class="service-v5-icon">
                <img alt="" class="desktop-height-auto" loading="lazy" src="/images/group-2147228173.svg" />
              </div><h3 class="gap-off"> ${copy.azure} </h3>
            </div>
            <div class="service-v5-card-middle radius-xs overflow-hidden">
              <img alt="" loading="lazy" src="/images/minimalist-interior-design-91jyv.avif" />
              <div class="card-cover-wrap">
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
              </div>
            </div>
            <div class="vflex service-v5-card-right-content">
              <p class="gap-off"> ${copy.azureText} </p>
              <a aria-label="${copy.readMore} — ${copy.azure}" class="button-v2 ui-inline-block" href="#/project/azure-bay-residence">
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text variant-10"> ${copy.readMore}</div>
                  <div aria-hidden="true" class="button-text bottom-text button-text-color variant-10"> ${copy.readMore}</div>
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
        <div class="ui-dyn-item">
          <div class="hflex service-v5-card">
            <div class="vflex service-v5-card-left-content">
              <div class="service-v5-icon">
                <img alt="" class="desktop-height-auto" loading="lazy" src="/images/group-2147228010.svg" />
              </div><h3 class="gap-off"> ${copy.art} </h3>
            </div>
            <div class="service-v5-card-middle radius-xs overflow-hidden">
              <img alt="" loading="lazy" sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px" src="/images/modern-minimalist-interior-dkkzl.webp" srcset=" /images/modern-minimalist-interior-dkkzl-p-500.webp 500w, /images/modern-minimalist-interior-dkkzl-p-800.webp 800w, /images/modern-minimalist-interior-dkkzl-p-1080.webp 1080w, /images/modern-minimalist-interior-dkkzl-p-1600.webp 1600w, /images/modern-minimalist-interior-dkkzl-p-2000.webp 2000w, /images/modern-minimalist-interior-dkkzl.webp 2313w " />
              <div class="card-cover-wrap">
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
              </div>
            </div>
            <div class="vflex service-v5-card-right-content">
              <p class="gap-off"> ${copy.artText} </p>
              <a aria-label="${copy.readMore} — ${copy.art}" class="button-v2 ui-inline-block" href="#/project/the-art-of-living">
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text variant-10"> ${copy.readMore}</div>
                  <div aria-hidden="true" class="button-text bottom-text button-text-color variant-10"> ${copy.readMore}</div>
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
        <div class="ui-dyn-item">
          <div class="hflex service-v5-card">
            <div class="vflex service-v5-card-left-content">
              <div class="service-v5-icon">
                <img alt="" class="desktop-height-auto" loading="lazy" src="/images/vector-2114.svg" />
              </div><h3 class="gap-off"> ${copy.harmony} </h3>
            </div>
            <div class="service-v5-card-middle radius-xs overflow-hidden">
              <img alt="" loading="lazy" sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px" src="/images/thumbnail-image-six.webp" srcset=" /images/thumbnail-image-six-p-500.webp 500w, /images/thumbnail-image-six-p-800.webp 800w, /images/thumbnail-image-six-p-1080.webp 1080w, /images/thumbnail-image-six-p-1600.webp 1600w, /images/thumbnail-image-six-p-2000.webp 2000w, /images/thumbnail-image-six.webp 2313w " />
              <div class="card-cover-wrap">
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
                <div class="card-cover"></div>
              </div>
            </div>
            <div class="vflex service-v5-card-right-content">
              <p class="gap-off"> ${copy.harmonyText} </p>
              <a aria-label="${copy.readMore} — ${copy.harmony}" class="button-v2 ui-inline-block" href="#/project/harmony-interiors">
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text variant-10"> ${copy.readMore}</div>
                  <div aria-hidden="true" class="button-text bottom-text button-text-color variant-10"> ${copy.readMore}</div>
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
  </div>
</section>`;
}
