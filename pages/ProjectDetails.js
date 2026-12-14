import "../css/projectDetails.css";
import { loadProjectDetails, mediaUrl } from "../code/projectDetailsApi.js";

const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const src = (value) => escape(mediaUrl(value, location.origin));
const mask = `<div class="card-cover-wrap" aria-hidden="true">${'<div class="card-cover"></div>'.repeat(5)}</div>`;

function image(item, alt, hero = false) {
  const sources = item.srcset
    ?.split(",")
    .map((entry) => {
      const [url, width] = entry.trim().split(/\s+/);
      if (!/^\d+w$/.test(width)) throw new Error("Invalid responsive image");
      return src(url) + " " + width;
    })
    .join(", ");
  const responsive = sources
    ? `srcset="${sources}" sizes="${escape(item.sizes || "100vw")}"`
    : "";
  return `<img alt="${escape(item.alt || alt)}" src="${src(item.src)}" ${responsive} ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

function card(item, n) {
  return `<div class="project-card-v${n} ui-dyn-list">
    <div class="ui-dyn-items"><div class="ui-dyn-item">
      <a class="project-card-v${n} ui-inline-block" href="#/project/${encodeURIComponent(item.slug)}">
        <div class="project-image-wrapper-v${n} radius-xs overflow-hidden">
          ${mask}${image(item.image, item.title)}
        </div>
        <div class="hflex project-card-top-wrapper">
          ${item.logo ? `<div class="logo"><img alt="" class="desktop-height-auto" loading="lazy" src="${src(item.logo)}"></div>` : ""}
          <div>${escape(item.title)}</div>
        </div>
      </a>
    </div></div>
  </div>`;
}

function rows(items) {
  const result = [];
  for (let i = 0; i < items.length; i += 2) {
    const variant = i % 4 === 0 ? 1 : 2;
    result.push(`<div class="hflex project-v1-card-wrapper">
      ${card(items[i], variant)}
      ${items[i + 1] ? card(items[i + 1], 3 - variant) : ""}
    </div>`);
  }
  return result.join("");
}

export default async function ProjectDetails({ slug, lang = "en", signal }) {
  const d = await loadProjectDetails(slug, lang, signal);
  const label = (key) => escape(d.labels[key]);
  const tag = (key, gap = "gap-md") => `<div class="hflex tag-wrapper ${gap}">
    <div class="hflex tag-icon"><img alt="" loading="lazy" src="${src(d.tagIcon)}"></div>
    <div class="sub-text">${label(key)}</div>
  </div>`;
  const facts = ["client", "location", "area", "year", "status"]
    .filter((key) => d[key] != null && String(d[key]).trim())
    .map(
      (key) => `<div class="hflex overview-v5-list-item">
      <div class="h5-heading overview-v5-min-width">${label(key)}</div>
      <div dir="auto">${escape(d[key])}</div>
    </div>`,
    )
    .join("");
  const gallery = d.gallery
    .map(
      (item, i) => `
    <a class="gallery-box radius-xs overflow-hidden ui-inline-block ui-lightbox" href="${src(item.full || item.src)}">
      ${image(item, d.title + " " + (i + 1))}${mask}
    </a>`,
    )
    .join("");
  const related = rows(d.related.filter((x) => x.slug !== slug));
  return `
    <section class="project-hero-v1">
      <div class="blockcontainer container ui-container">
        <div class="hflex work-v1-top align-center">
          <div class="vflex work-v1-top-left mobile-text-center">
            <div class="gap-md overflow-hidden">${tag("work", "")}</div>
            <div class="overflow-hidden"><h1 class="gap-off">${escape(d.title)}</h1></div>
          </div>
          <div class="mobile-display-none project-text-wrap">
            <div class="large-text-v1 lower-case text-color">${label("project")}</div>
          </div>
        </div>
        <div class="project-featured-image-wrapper radius-xs overflow-hidden">${image(d.cover, d.title, true)}</div>
      </div>
    </section>
    <section class="overview-v5">
      <div class="blockcontainer container ui-container">
        <div class="hflex overview-v5-main-wrapper">
          <div class="vflex overview-v5-left">
            ${tag("overview")}
            <h2 class="gap-off h3-heading">${escape(d.overview)}</h2>
          </div>
          ${facts ? `<div class="vflex overview-v5-right">${facts}</div>` : ""}
        </div>
        ${gallery ? `<div class="grid overview-v5-gallery">${gallery}</div>` : ""}
      </div>
    </section>
    <section class="project-v1 project-v1-bottom-gap">
      <div class="blockcontainer container ui-container">
        <div class="hflex project-v1-top gap-l">
          <div class="vflex project-top-left">
            ${tag("more")}
            <h2 class="gap-off">${label("heading")} <span>${label("accent")}</span></h2>
          </div>
          <div class="vflex project-top-right">
            <p class="gap-md">${label("description")}</p>
            <div>
              <a class="button-v1 radius-xs overflow-hidden ui-inline-block" href="${escape(d.allProjectsUrl)}">
                <div class="vflex button-v1-icon-wrapper overflow-hidden">
                  <img alt="" class="button-arrow-v1" loading="lazy" src="${src(d.arrow)}">
                  <img alt="" class="button-arrow-v2" loading="lazy" src="${src(d.hoverArrow)}">
                </div>
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text">${label("button")}</div>
                  <div aria-hidden="true" class="button-text bottom-text">${label("button")}</div>
                </div>
                <div class="button-circle radius-l"></div>
              </a>
            </div>
          </div>
        </div>
        ${related ? `<div class="vflex project-v1-bottom">${related}</div>` : ""}
      </div>
    </section>`;
}
