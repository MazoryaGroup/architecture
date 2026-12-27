import { dictionary } from "../code/language.js";
import { loadHome } from "../code/publicApi.js";
import "../css/home.css";

// =============================================
// CONFIGURATION
// =============================================

const config = {
  panoramaViewer: "/viewer/pannellum.htm",

  panoramaImage: "",

  panoramaPoster: "/images/home-one-about-image.webp",

  aboutImages: {
    main: "/images/home-one-image.webp",
    first: "/images/home-one-service-image-4d1986.webp",
    second: "/images/home-one-about-image-v3.webp",
  },
};

// =============================================
// HELPERS
// =============================================

const escape = (value = "") =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]
  );

const number = (value, lang) =>
  String(value)
    .padStart(2, "0")
    .replace(/[0-9]/g, (digit) =>
      lang === "fa"
        ? "۰۱۲۳۴۵۶۷۸۹"[digit]
        : digit
    );

function picture(image, className = "", alt = "") {
  const source =
    typeof image === "string"
      ? { src: image }
      : image;

  if (!source?.src) return "";

  return `
    <img
      class="${escape(className)}"
      src="${escape(source.src)}"
      ${
        source.srcset
          ? `
            srcset="${escape(source.srcset)}"
            sizes="${escape(source.sizes || "100vw")}"
          `
          : ""
      }
      alt="${escape(alt)}"
      loading="lazy"
      decoding="async"
    >
  `;
}

// =============================================
// SVG ICONS
// =============================================

const icon = (path, size = 24) => `
  <svg
    width="${size}"
    height="${size}"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${path}
  </svg>
`;

const icons = {
  arrow: icon(
    '<path d="M7 17 17 7M7 7h10v10"/>',
    20
  ),

  design: icon(`
    <circle cx="12" cy="12" r="3"/>
    <circle cx="12" cy="12" r="8"/>
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
  `, 32),

  ai: icon(`
    <path d="
      M12 3
      14.5 9.5
      21 12
      14.5 14.5
      12 21
      9.5 14.5
      3 12
      9.5 9.5Z
    "/>
    <path d="M19 3v4M17 5h4"/>
  `, 32),

  cube: icon(`
    <path d="m12 2 9 5v10l-9 5-9-5V7Z"/>
    <path d="m3 7 9 5 9-5M12 12v10"/>
  `, 32),

  play: icon(
    '<path d="m9 5 11 7-11 7Z"/>',
    28
  ),

  rotate: icon(`
    <path d="M20 7v5h-5"/>
    <path d="M20 12a8 8 0 1 0-2 5"/>
  `, 24),
};

// =============================================
// SHARED COMPONENTS
// =============================================

function label(text) {
  return `
    <div class="ah-label">
      <span aria-hidden="true">✳</span>
      ${escape(text)}
    </div>
  `;
}

function button(text, url, variant = "") {
  return `
    <a
      href="${escape(url)}"
      class="ah-button ${variant}"
    >
      <span>${escape(text)}</span>
      ${icons.arrow}
    </a>
  `;
}

// =============================================
// HERO SECTION
// =============================================

function hero(copy, t) {
  return `
    <section class="ah-hero">

      <h1 class="ah-sr-only">
        ${escape(copy.headline)}
      </h1>

      <div class="ah-hero-media">

        <img
          src="/images/hiro.png"

          srcset="
            /images/hiro.png,
            /images/hiro.png,
            /images/hiro.png,
            /images/hiro.png,
         

          sizes="100vw"
          fetchpriority="high"
          decoding="async"
          alt="${escape(copy.headline)}"
        >

      </div>

      

    </section>
  `;
}

// =============================================
// ABOUT US — CLASSIC CENTERED DESIGN
// =============================================

function about(copy, t) {
  const content = t.aboutSection;

  return `
    <section class="ah-section ah-about">

      <div class="ah-about-heading">

        ${label(content?.label || copy.about)}

        <h2 class="ah-about-title">

          ${escape(copy.aboutLead)}

          <span>
            ${escape(copy.aboutEnd)}
          </span>

        </h2>

      </div>

      <div class="ah-about-grid">

        <div class="ah-about-image">

          ${picture(
            config.aboutImages.first,
            "",
            ""
          )}

        </div>

        <div class="ah-about-image ah-about-middle">

          <img
            src="${config.aboutImages.main}"

            srcset="
              /images/home-one-image-p-500.webp 500w,
              /images/home-one-image-p-800.webp 800w,
              /images/home-one-image-p-1080.webp 1080w,
              /images/home-one-image.webp 1154w
            "

            sizes="(max-width: 767px) 42vw, 36vw"

            alt="${escape(content?.imageAlt || "")}"

            loading="lazy"
            decoding="async"
          >

        </div>

        <div class="ah-about-image">

          ${picture(
            config.aboutImages.second,
            "",
            ""
          )}

        </div>

      </div>

      <div class="ah-about-action">

        ${button(
          content?.button || copy.about,
          "#/about",
          "ah-button-outline"
        )}

      </div>

    </section>
  `;
}
// =============================================
// WHY CHOOSE US
// =============================================

function why(copy, t, entries, lang) {
  const benefitIcons = [
    icons.design,
    icons.ai,
    icons.cube,
  ];

  const benefits = (t.benefits || [])
    .map(
      (item, index) => `
        <article class="ah-benefit-card">

          <div class="ah-benefit-icon">
            ${benefitIcons[index] || icons.design}
          </div>

          <h3>
            ${escape(item.title)}
          </h3>

          <p>
            ${escape(item.description)}
          </p>

        </article>
      `
    )
    .join("");

  const stats = entries
    .map((item) => {
      const numericValue = Number(item.value);

      const displayValue = Number.isFinite(numericValue)
        ? new Intl.NumberFormat(lang).format(numericValue)
        : item.value;

      return `
        <div class="ah-stat">

          <div class="ah-stat-value">

            <bdi dir="ltr">
              ${escape(displayValue)}${escape(item.suffix)}
            </bdi>

          </div>

          <h3>
            ${escape(item.title)}
          </h3>

          ${
            item.description
              ? `
                <p>
                  ${escape(item.description)}
                </p>
              `
              : ""
          }

        </div>
      `;
    })
    .join("");

  return `
    <section class="ah-section ah-why">

      ${label(copy.why)}

      <div class="ah-why-heading">

        <h2>
          ${escape(t.whyTitle)}

          <span>
            ${escape(t.whyTitleAccent)}
          </span>
        </h2>

        <p>
          ${escape(t.whyDescription)}
        </p>

      </div>

      ${
        benefits
          ? `
            <div class="ah-benefits">
              ${benefits}
            </div>
          `
          : ""
      }

      ${
        stats
          ? `
            <div class="ah-stats">
              ${stats}
            </div>
          `
          : ""
      }

    </section>
  `;
}

// =============================================
// MERGE SERVICES
// =============================================

function mergeServices(services = [], solutions = []) {
  const items = new Map();

  services.forEach((service) => {
    const key = String(service.title || "")
      .trim()
      .toLowerCase();

    if (!key) return;

    items.set(key, {
      title: service.title,
      description: service.description || "",
      image: service.images?.[0] || service.image,
    });
  });

  solutions.forEach((solution) => {
    const key = String(solution.title || "")
      .trim()
      .toLowerCase();

    if (!key) return;

    const existing = items.get(key);

    if (existing) {
      existing.description =
        existing.description ||
        solution.description ||
        "";

      existing.image =
        existing.image ||
        solution.image;

      return;
    }

    items.set(key, {
      title: solution.title,
      description: solution.description || "",
      image: solution.image,
    });
  });

  return [...items.values()];
}

// =============================================
// OUR EXPERTISE
// =============================================

function expertise(t, entries, lang, failed = false) {
  if (!entries.length) {
    const message = failed
      ? (lang === "fa" ? "دریافت خدمات موقتاً ممکن نیست." : "Services are temporarily unavailable.")
      : (lang === "fa" ? "هنوز خدمتی منتشر نشده است." : "No services have been published yet.");
    return `<section class="ah-section ah-expertise"><div class="ah-expertise-panel">
      ${label(t.expertiseLabel)}<h2>${escape(t.expertiseTitle)}</h2>
      <p role="status">${escape(message)}</p>
      <div class="ah-expertise-bottom">${button(t.viewServices, "#/service", "ah-button-light")}</div>
    </div></section>`;
  }

  const rows = entries
    .map(
      (entry, index) => `
        <button
          type="button"
          class="ah-service-row ${
            index === 0 ? "active" : ""
          }"
          data-ah-service="${index}"
          aria-pressed="${index === 0}"
        >

          <span class="ah-service-number">
            ${number(index + 1, lang)}
          </span>

          <span class="ah-service-info">

            <span class="ah-service-title">
              ${escape(entry.title)}
            </span>

            ${
              entry.description
                ? `
                  <span class="ah-service-description">
                    ${escape(entry.description)}
                  </span>
                `
                : ""
            }

          </span>

          <span class="ah-service-arrow">
            ${icons.arrow}
          </span>

        </button>
      `
    )
    .join("");

  const images = entries
    .map(
      (entry, index) => `
        <div
          class="ah-service-image ${
            index === 0 ? "active" : ""
          }"
          data-ah-service-image="${index}"
          ${index === 0 ? "" : "hidden"}
        >

          ${
            picture(
              entry.image,
              "",
              entry.title
            ) ||
            `
              <img
                src="/images/home-one-image.webp"
                loading="lazy"
                alt=""
              >
            `
          }

          <div class="ah-service-image-label">

            <span>
              ${escape(entry.title)}
            </span>

            <span dir="ltr">
              ${number(index + 1, lang)}
              /
              ${number(entries.length, lang)}
            </span>

          </div>

        </div>
      `
    )
    .join("");

  return `
    <section class="ah-section ah-expertise">

      <div class="ah-expertise-panel">

        ${label(t.expertiseLabel)}

        <h2>
          ${escape(t.expertiseTitle)}
        </h2>

        <div class="ah-expertise-grid">

          <div class="ah-service-list">
            ${rows}
          </div>

          <div class="ah-service-visual">
            ${images}
          </div>

        </div>

        <div class="ah-expertise-bottom">

          <span>
            ${escape(t.expertiseCaption)}
          </span>

          ${button(
            t.viewServices,
            "#/service",
            "ah-button-light"
          )}

        </div>

      </div>

    </section>
  `;
}

// =============================================
// IMMERSIVE EXPERIENCE — 360°
// =============================================

function immersive(t, data) {
  const panorama =
    data.panorama?.src ||
    config.panoramaImage;

  const poster =
    data.panorama?.preview ||
    config.panoramaPoster;

  return `
    <section class="ah-section ah-immersive">

      <div class="ah-immersive-heading">

        <div>

          ${label(t.immersiveLabel)}

          <h2>
            ${escape(t.immersiveTitle)}
          </h2>

        </div>

        <div class="ah-360-badge" dir="ltr">
          360°
        </div>

      </div>

      <div class="ah-panorama">

        <div class="ah-panorama-preview">

          <img
            src="${escape(poster)}"
            loading="lazy"
            decoding="async"
            alt="${escape(t.immersiveLabel)}"
          >

          ${
            panorama
              ? `
                <button
                  type="button"
                  class="ah-panorama-play"
                  data-ah-panorama="${escape(panorama)}"
                  data-ah-viewer="${escape(config.panoramaViewer)}"
                  aria-label="${escape(t.explore360)}"
                >
                  ${icons.play}
                </button>
              `
              : ""
          }

          <div class="ah-panorama-info">

            <div class="ah-panorama-icon">
              ${icons.rotate}
            </div>

            <div>

              <h3>
                ${escape(t.explore360)}
              </h3>

              <p>
                ${escape(
                  panorama
                    ? t.panoramaInstructions
                    : t.panoramaComingSoon
                )}
              </p>

            </div>

          </div>

        </div>

        <div
          class="ah-panorama-viewer"
          hidden
        ></div>

      </div>

      <div class="ah-immersive-bottom">

        <p>
          ${escape(t.immersiveDescription)}
        </p>

        ${button(
          t.discoverStudio,
          "#/studio"
        )}

      </div>

    </section>
  `;
}

// =============================================
// JOURNAL
// =============================================

function journal(copy, t, entries, lang, failed = false) {
  const empty = !entries.length
    ? (failed
      ? (lang === "fa" ? "دریافت مقالات موقتاً ممکن نیست." : "Articles are temporarily unavailable.")
      : (lang === "fa" ? "هنوز مقاله‌ای منتشر نشده است." : "No articles have been published yet."))
    : "";

  const cards = entries
    .slice(0, 3)
    .map((entry) => {
      const url =
        "#/blog-post/" +
        encodeURIComponent(entry.slug);

      return `
        <article class="ah-journal-card">

          ${entry.image?.src ? `
          <a href="${escape(url)}" class="ah-journal-image">
            ${picture(entry.image, "", entry.title)}
          </a>` : ""}

          <div class="ah-journal-content">

            ${entry.date ? `<span class="ah-journal-date">${escape(entry.date)}</span>` : ""}

            <h3>

              <a href="${url}">
                ${escape(entry.title)}
              </a>

            </h3>

            <a
              href="${url}"
              class="ah-journal-link"
            >
              ${escape(copy.read)}
              ${icons.arrow}
            </a>

          </div>

        </article>
      `;
    })
    .join("");

  return `
    <section class="ah-section ah-journal">

      <div class="ah-journal-heading">

        <div>

          ${label(copy.blog)}

          <h2>

            ${escape(copy.blogLead)}

            <span>
              ${escape(copy.blogEnd)}
            </span>

          </h2>

        </div>

        ${button(
          t.viewArticles,
          "#/blog",
          "ah-button-outline"
        )}

      </div>

      ${empty ? `<p role="status">${escape(empty)}</p>` : `<div class="ah-journal-grid">${cards}</div>`}

    </section>
  `;
}

// =============================================
// HOME PAGE
// =============================================

export default async function Home({
  lang = "en",
  signal,
} = {}) {

  const translations = dictionary(lang);

  const copy = translations.home;

  const t =
    copy?.redesign ??
    translations.redesign;

  if (!copy || !t) {
    throw new Error(
      `Missing home.redesign translations in ${lang}.json`
    );
  }

  const data = await loadHome(lang, signal);

  const services = mergeServices(
    data.services || [],
    data.solutions || []
  );

  return `
    <div
      class="ah-home"
      dir="${lang === "fa" ? "rtl" : "ltr"}"
    >

      ${hero(copy, t)}

      ${about(copy, t)}

      ${why(
        copy,
        t,
        data.stats || [],
        lang
      )}

      ${expertise(
        t,
        services,
        lang,
        data.errors?.services
      )}

      ${immersive(t, data)}

      ${journal(
        copy,
        t,
        data.posts || [],
        lang,
        data.errors?.posts
      )}

    </div>
  `;
}

// =============================================
// SERVICES INTERACTION
// =============================================

function selectService(button) {
  const section = button.closest(
    ".ah-expertise"
  );

  if (!section) return;

  if (button.classList.contains("active")) {
    return;
  }

  const index = button.dataset.ahService;

  section
    .querySelectorAll("[data-ah-service]")
    .forEach((item) => {
      const active =
        item.dataset.ahService === index;

      item.classList.toggle(
        "active",
        active
      );

      item.setAttribute(
        "aria-pressed",
        String(active)
      );
    });

  section
    .querySelectorAll("[data-ah-service-image]")
    .forEach((image) => {
      const active =
        image.dataset.ahServiceImage === index;

      image.classList.toggle(
        "active",
        active
      );

      image.hidden = !active;
    });
}

// =============================================
// OPEN 360 VIEWER
// =============================================

function openPanorama(button) {
  const root = button.closest(".ah-panorama");

  const viewer = root?.querySelector(
    ".ah-panorama-viewer"
  );

  const preview = root?.querySelector(
    ".ah-panorama-preview"
  );

  if (!viewer || !preview) return;

  try {
    const url = new URL(
      button.dataset.ahViewer,
      window.location.origin
    );

    if (url.origin !== window.location.origin) {
      return;
    }

    const panoramaUrl = new URL(
      button.dataset.ahPanorama,
      window.location.origin
    );

    if (
      !["http:", "https:"].includes(
        panoramaUrl.protocol
      )
    ) {
      return;
    }

    url.searchParams.set(
      "panorama",
      panoramaUrl.href
    );

    url.searchParams.set("autoLoad", "true");
    url.searchParams.set("showFullscreenCtrl", "true");

    const iframe = document.createElement("iframe");

    iframe.src = url.href;

    iframe.title =
      button.getAttribute("aria-label") || "360°";

    iframe.allowFullscreen = true;

    viewer.replaceChildren(iframe);

    viewer.hidden = false;
    preview.hidden = true;

    iframe.focus();

  } catch (error) {
    console.error("Panorama error:", error);
  }
}

// =============================================
// HOME EVENTS
// =============================================

function handleHomeClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }

  const service = event.target.closest(
    ".ah-home [data-ah-service]"
  );

  if (service) {
    selectService(service);
    return;
  }

  const panorama = event.target.closest(
    ".ah-home [data-ah-panorama]"
  );

  if (panorama) {
    openPanorama(panorama);
  }
}

function handleHomeHover(event) {
  if (event.pointerType !== "mouse") {
    return;
  }

  if (!(event.target instanceof Element)) {
    return;
  }

  const service = event.target.closest(
    ".ah-home [data-ah-service]"
  );

  if (service) {
    selectService(service);
  }
}

document.addEventListener(
  "click",
  handleHomeClick
);

document.addEventListener(
  "pointerover",
  handleHomeHover
);

// =============================================
// VITE HMR CLEANUP
// =============================================

if (import.meta.hot) {
  import.meta.hot.dispose(() => {

    document.removeEventListener(
      "click",
      handleHomeClick
    );

    document.removeEventListener(
      "pointerover",
      handleHomeHover
    );

  });
}