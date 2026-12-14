import { section } from "../code/language.js";
import "../css/about.css";
const mock = section("about");

const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

async function loadAbout(lang, signal) {
  const endpoint = import.meta.env.VITE_ABOUT_API_URL;
  if (!endpoint) return mock[lang];
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("About HTTP " + response.status);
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
      throw new Error("Invalid About field: " + key);
  }
  return data;
}

function button(href, label, light = false) {
  return `<a class="button-v1${light ? " variant-6" : ""} radius-xs overflow-hidden ui-inline-block" href="${href}">
  <div class="vflex button-v1-icon-wrapper overflow-hidden">
    <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
    <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
  </div>
  <div class="vflex button-v1-text-wrapper overflow-hidden">
    <div class="button-text top-text"> ${label}
    </div>
    <div aria-hidden="true" class="button-text bottom-text"> ${label}
    </div>
  </div>
  <div class="button-circle radius-l">
  </div>
</a>`;
}

export default async function About({ lang = "en", signal } = {}) {
  const locale = lang === "fa" ? "fa" : "en";
  const data = await loadAbout(locale, signal);
  const copy = Object.fromEntries(
    Object.keys(mock[locale]).map((key) => [key, escapeText(data[key])]),
  );
  return `<section class="hero-v7">
  <div class="blockcontainer container ui-container">
    <div class="vflex hero-v7-main-wrapper hero-v7-main-wrapper-v2">
      <div class="vflex hero-v7-inner-wrapper desktop-text-center">
        <div class="hflex tag-wrapper">
          <div class="hflex tag-icon">
            <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
          </div>
          <div class="sub-text"> ${copy.eyebrow}
          </div>
        </div>
        <div>
          <div class="overflow-hidden">
            <h1 class="gap-off"> ${copy.title} </h1>
          </div>
        </div>
        <div class="overflow-hidden gap-tiny responsive-gap-off">
          <p class="gap-off hero-v7-description"> ${copy.description} </p>
        </div>
        <div class="overflow-hidden button-wrap">
          <div> ${button("#/contact", copy.start)}
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="hflex gallery-main-wrapper">
    <div class="gallery-image-v1 overflow-hidden">
      <img alt="" src="/images/about-three-hero-image-1.webp" />
    </div>
    <div class="vflex gallery-col-2">
      <div class="gallery-image-v2 radius-xs overflow-hidden">
        <img alt="" sizes="(max-width: 690px) 100vw, 690px" src="/images/about-three-hero-image-2.webp" srcset=" /images/about-three-hero-image-2-p-500.webp 500w, /images/about-three-hero-image-2.webp 690w " />
      </div>
      <div class="gallery-image-v2 radius-xs overflow-hidden">
        <img alt="" sizes="(max-width: 690px) 100vw, 690px" src="/images/about-three-hero-image-3.webp" srcset=" /images/about-three-hero-image-3-p-500.webp 500w, /images/about-three-hero-image-3.webp 690w " />
      </div>
    </div>
    <div class="gallery-image-v3 radius-xs overflow-hidden">
      <img alt="" sizes="(max-width: 1380px) 100vw, 1380px" src="/images/about-three-hero-image-4.webp" srcset=" /images/about-three-hero-image-4-p-500.webp 500w, /images/about-three-hero-image-4-p-800.webp 800w, /images/about-three-hero-image-4-p-1080.webp 1080w, /images/about-three-hero-image-4.webp 1380w " />
    </div>
    <div class="vflex gallery-col-2">
      <div class="gallery-image-v2 radius-xs overflow-hidden">
        <img alt="" sizes="(max-width: 690px) 100vw, 690px" src="/images/about-three-hero-image-5.webp" srcset=" /images/about-three-hero-image-5-p-500.webp 500w, /images/about-three-hero-image-5.webp 690w " />
      </div>
      <div class="gallery-image-v2 radius-xs overflow-hidden">
        <img alt="" sizes="(max-width: 690px) 100vw, 690px" src="/images/about-three-hero-image-6.webp" srcset=" /images/about-three-hero-image-6-p-500.webp 500w, /images/about-three-hero-image-6.webp 690w " />
      </div>
    </div>
    <div class="gallery-image-v4 overflow-hidden">
      <img alt="" src="/images/about-three-hero-image-7.webp" />
    </div>
  </div>
</section>
<section class="about-v7">
  <div class="blockcontainer container ui-container">
    <div class="vflex about-v7-main-wrapper">
      <div class="hflex about-v7-top gap-l mobile-text-center">
        <div class="vflex about-v7-content">
          <div class="hflex tag-wrapper gap-md">
            <div class="hflex tag-icon">
              <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
            </div>
            <div class="sub-text"> ${copy.aboutLabel}
            </div>
          </div>
          <h2 class="gap-off"> ${copy.aboutTitle} <span> ${copy.aboutAccent} </span></h2>
        </div>
        <div> ${button("#/project", copy.design)}
        </div>
      </div>
      <div class="hflex about-v7-bottom">
        <div class="vflex about-v7-card radius-xs overflow-hidden">
          <div class="dots">
            <img alt="" loading="lazy" src="/images/bg-dots.webp" />
          </div>
          <div class="h1-heading" dir="ltr"><span data-counter="${copy.years}">${copy.years}</span> +
          </div>
          <div class="vflex about-card-details">
            <div class="h5-heading"> ${copy.experience}
            </div>
            <p class="gap-off"> ${copy.experienceText} </p>
          </div>
        </div>
        <div class="vflex about-v7-card radius-xs overflow-hidden" id="grid-cell-28">
          <div class="h1-heading" dir="ltr"><span data-counter="${copy.projects}">${copy.projects}</span> +
          </div>
          <div class="vflex about-card-details">
            <div class="h5-heading"> ${copy.completed}
            </div>
            <p class="gap-off"> ${copy.completedText} </p>
          </div>
          <div class="dots">
            <img alt="" loading="lazy" src="/images/bg-dots.webp" />
          </div>
        </div>
        <div class="vflex about-v7-card radius-xs overflow-hidden">
          <div class="h1-heading" dir="ltr"><span data-counter="${copy.satisfaction}">${copy.satisfaction}</span> %
          </div>
          <div class="vflex about-card-details">
            <div class="h5-heading"> ${copy.satisfied}
            </div>
            <p class="gap-off"> ${copy.satisfiedText} </p>
          </div>
          <div class="dots">
            <img alt="" loading="lazy" src="/images/bg-dots.webp" />
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
<section class="overview-v3 overflow-hidden">
  <div class="blockcontainer container ui-container">
    <div class="vflex overview-v3-main-wrapper">
      <div class="vflex overview-v3-inner-content desktop-text-center">
        <h2 class="gap-off text-color-white gap-tiny"> ${copy.overviewTitle} </h2>
        <p class="gap-off text-color-white gap-md"> ${copy.overviewText} </p>
        <div> ${button("#/contact", copy.renovate, true)}
        </div>
      </div>
      <div class="overview-v3-image-v1 radius-xs overflow-hidden">
        <img alt="" loading="lazy" src="/images/overview-red-ball.webp" />
      </div>
      <div class="overview-v3-image-v2 radius-xs overflow-hidden">
        <img alt="" loading="lazy" src="/images/overview-image-three.webp" />
      </div>
      <div class="overview-v3-image-v3 radius-xs overflow-hidden">
        <img alt="" loading="lazy" src="/images/overview-image-four.webp" />
      </div>
      <div class="overview-v3-image-v4 radius-xs overflow-hidden">
        <img alt="" loading="lazy" sizes="(max-width: 606px) 100vw, 606px" src="/images/overview-image-two.webp" srcset=" /images/20overview-image-two-p-500.webp 500w, /images/overview-image-two.webp 606w " />
      </div>
      <div class="overview-v3-image-v5 radius-xs overflow-hidden">
        <img alt="" loading="lazy" src="/images/overview-image-five.webp" />
      </div>
      <div class="overview-v3-image-v6 radius-xs overflow-hidden">
        <img alt="" loading="lazy" sizes="(max-width: 562px) 100vw, 562px" src="/images/overview-image-six.webp" srcset=" /images/overview-image-six-p-500.webp 500w, /images/overview-image-six.webp 562w " />
      </div>
    </div>
  </div>
</section>
<section class="overview-v4">
  <div class="blockcontainer container ui-container">
    <div class="vflex overview-v4-top gap-l">
      <div class="hflex tag-wrapper gap-md">
        <div class="hflex tag-icon">
          <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
        </div>
        <div class="sub-text"> ${copy.whyLabel}
        </div>
      </div>
      <h2 class="gap-off"> ${copy.whyTitle} <span> ${copy.whyAccent} </span></h2>
    </div>
    <div class="hflex overview-v4-bottom">
      <div class="overview-v4-bottom-left radius-xs overflow-hidden" id="grid-cell-23">
        <div class="card-cover-wrap">
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
        </div>
        <img alt="" loading="lazy" sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px" src="/images/about-main-image.webp" srcset=" /images/about-main-image-p-500.webp 500w, /images/about-main-image-p-800.webp 800w, /images/about-main-image-p-1080.webp 1080w, /images/about-main-image.webp 1206w " />
      </div>
      <div class="vflex overview-v4-bottom-content">
        <div class="vflex">
          <p class="gap-off gap-md"> ${copy.whyText} </p>
          <div> ${button("#/project", copy.explore)}
          </div>
        </div>
        <div class="vflex overview-v4-counter">
          <div class="large-text-v2 text-color-black" dir="ltr"><span data-counter="${copy.years}">${copy.years}</span> +
          </div>
          <div class="h5-heading"> ${copy.experience}
          </div>
        </div>
      </div>
      <div class="overview-v4-right radius-xs overflow-hidden">
        <div class="card-cover-wrap">
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
          <div class="card-cover">
          </div>
        </div>
        <img alt="" loading="lazy" sizes="(max-width: 703px) 100vw, 703px" src="/images/about-overview-image.webp" srcset=" /images/about-overview-image-p-500.webp 500w, /images/about-overview-image.webp 703w " />
      </div>
    </div>
  </div>
</section>
<section class="gallery-v3">
  <div class="blockcontainer container ui-container">
    <div class="vflex gallery-v3-main-wrapper desktop-text-center gap-l">
      <div class="gap-md gallery-top-icon">
        <img alt="" loading="lazy" src="/images/instagram-icon.svg" />
      </div>
      <div class="overflow-hidden">
        <h2 class="gap-off gap-tiny"> ${copy.galleryTitle} <span> ${copy.galleryAccent} </span></h2>
      </div>
      <p class="gap-md"> ${copy.galleryText} </p>
      <div> ${button("#/project", copy.viewGallery)}
      </div>
    </div>
    <div class="grid gallery-v3-bottom-wrap">
      <a class="gallery-card radius-xs overflow-hidden ui-inline-block" href="https://www.instagram.com/" aria-label="Instagram">
        <img alt="" loading="lazy" sizes="100vw" src="/images/gallery-image-v1.webp" srcset=" /images/gallery-image-v1-p-500.webp 500w, /images/gallery-image-v1.webp 520w " />
        <div class="vflex blur-v2">
          <div class="gallery-icon">
            <img alt="" loading="lazy" src="/images/instagram-icon-155507.svg" />
          </div>
        </div>
      </a>
      <a class="gallery-card radius-xs overflow-hidden ui-inline-block" href="https://www.instagram.com/" aria-label="Instagram">
        <img alt="" loading="lazy" sizes="100vw" src="/images/gallery-image-v2.webp" srcset=" /images/gallery-image-v2-p-500.webp 500w, /images/gallery-image-v2.webp 520w " />
        <div class="vflex blur-v2">
          <div class="gallery-icon">
            <img alt="" loading="lazy" src="/images/instagram-icon-155507.svg" />
          </div>
        </div>
      </a>
      <a class="gallery-card radius-xs overflow-hidden ui-inline-block" href="https://www.instagram.com/" aria-label="Instagram">
        <img alt="" loading="lazy" sizes="100vw" src="/images/gallery-image-v3.webp" srcset=" /images/gallery-image-v3-p-500.webp 500w, /images/gallery-image-v3.webp 520w " />
        <div class="vflex blur-v2">
          <div class="gallery-icon">
            <img alt="" loading="lazy" src="/images/instagram-icon-155507.svg" />
          </div>
        </div>
      </a>
      <a class="gallery-card radius-xs overflow-hidden ui-inline-block" href="https://www.instagram.com/" aria-label="Instagram">
        <img alt="" loading="lazy" sizes="100vw" src="/images/gallery-image-v4.webp" srcset=" /images/gallery-image-v4-p-500.webp 500w, /images/gallery-image-v4.webp 520w " />
        <div class="vflex blur-v2">
          <div class="gallery-icon">
            <img alt="" loading="lazy" src="/images/instagram-icon-155507.svg" />
          </div>
        </div>
      </a>
      <a class="gallery-card radius-xs overflow-hidden ui-inline-block" href="https://www.instagram.com/" aria-label="Instagram">
        <img alt="" loading="lazy" sizes="100vw" src="/images/gallery-image-v5.webp" srcset=" /images/gallery-image-v5-p-500.webp 500w, /images/gallery-image-v5.webp 520w " />
        <div class="vflex blur-v2">
          <div class="gallery-icon">
            <img alt="" loading="lazy" src="/images/instagram-icon-155507.svg" />
          </div>
        </div>
      </a>
    </div>
  </div>
</section>`;
}
