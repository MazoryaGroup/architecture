import { section, translator } from "../code/language.js";
import "../css/projects.css";
const mock = section("projects");

const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

async function loadProjects(lang, signal) {
  const endpoint = import.meta.env.VITE_PROJECTS_API_URL;
  if (!endpoint) return mock[lang];
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Projects HTTP " + response.status);
  const body = await response.json();
  const data = body?.data ?? body;
  const fields = Object.keys(mock.en).filter((key) => key !== "projects");
  const validProject = (item) =>
    typeof item?.slug === "string" &&
    /^[a-z0-9_-]+$/i.test(item.slug) &&
    typeof item.title === "string" &&
    typeof item.description === "string" &&
    typeof item.src === "string" &&
    /^(?:https?:\/\/|\/[^/])/.test(item.src);
  if (
    !fields.every((key) => typeof data?.[key] === "string") ||
    !Array.isArray(data.projects) ||
    !data.projects.every(validProject)
  ) {
    throw new Error("Invalid projects response");
  }
  return data;
}

function projectCard(item, variant) {
  const href = `#/project/${item.slug}`;
  const title = escapeText(item.title);
  const responsive = item.srcset
    ? `srcset="${escapeText(item.srcset)}" sizes="${escapeText(item.sizes || "100vw")}"`
    : "";
  return `
    <div class="work-list-item-v${variant} ui-dyn-list">
      <div class="ui-dyn-items">
        <div class="ui-dyn-item">
          <div class="vflex work-list-item-v${variant}">
            <a class="work-list-image-wrapper-v${variant} radius-xs overflow-hidden ui-inline-block" href="${href}">
              <div class="card-cover-wrap" aria-hidden="true">
                ${'<div class="card-cover"></div>'.repeat(5)}
              </div>
              <img alt="${title}" loading="lazy" src="${escapeText(item.src)}" ${responsive} />
            </a>
            <div class="vflex work-list-v1-list-content">
              <a class="ui-inline-block" href="${href}"><div class="h4-heading">${title}</div></a>
              <p class="gap-off">${escapeText(item.description)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

function projectRows(projects, locale) {
  if (!projects.length)
    return `<p role="status">${translator(locale, "projects")("noProjectsPublishedYet")}</p>`;
  const rows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const first = i % 4 === 0 ? 1 : 2;
    rows.push(`<div class="hflex work-list-row">
      ${projectCard(projects[i], first)}
      ${projects[i + 1] ? projectCard(projects[i + 1], 3 - first) : ""}
    </div>`);
  }
  return rows.join("");
}

export default async function Projects({ lang = "en", signal } = {}) {
  const locale = lang === "fa" ? "fa" : "en";
  const { projects, ...labels } = await loadProjects(locale, signal);
  const copy = Object.fromEntries(
    Object.entries(labels).map(([k, v]) => [k, escapeText(v)]),
  );
  return `<section class="hero-v13">
  <div class="vflex hero-v7-main-wrapper">
    <div class="vflex hero-v7-inner-wrapper desktop-text-center">
      <div>
        <div class="hflex hero-v7-top">
          <div class="overflow-hidden">
            <h1 aria-label="${copy.title} ${copy.middle} ${copy.last}" class="gap-off">${copy.title}</h1>
          </div>
          <div class="hero-v7-small-image-wrap-v1">
            <img alt="" src="/images/about-one-hero-small-image-v2.webp" />
          </div>
          <div class="overflow-hidden">
            <div class="h1-heading">${copy.middle}</div>
          </div>
        </div>
        <div class="hflex hero-v7-bottom">
          <div class="overflow-hidden">
            <div class="h1-heading">${copy.last}</div>
          </div>
          <div class="hero-v7-small-image-wrap-v2">
            <img alt="" src="/images/about-one-hero-small-image-v1.webp" />
          </div>
        </div>
      </div>
      <div class="overflow-hidden">
        <p class="gap-off hero-v7-description">${copy.description}</p>
      </div>
    </div>
  </div>
  <div>
    <img alt="${translator(locale, "projects")("livingArea")}" sizes="(max-width: 3840px) 100vw, 3840px" src="/images/living-area.webp" srcset=" /images/living-area-p-500.webp 500w, /images/living-area-p-800.webp 800w, /images/living-area-p-1080.webp 1080w, /images/living-area-p-1600.webp 1600w, /images/living-area-p-2000.webp 2000w, /images/living-area-p-2600.webp 2600w, /images/living-area-p-3200.webp 3200w, /images/living-area.webp 3840w " />
  </div>
</section>
<section class="work-v1">
  <div class="blockcontainer container ui-container">
    <div class="vflex work-v1-main">
      <div class="hflex work-v1-top">
        <div class="vflex work-v1-top-left mobile-text-center">
          <div class="hflex tag-wrapper gap-md">
            <div class="hflex tag-icon">
              <img alt="" loading="lazy" src="/images/star-icon-d18a79.svg" />
            </div>
            <div class="sub-text">${copy.label}</div>
          </div>
          <div class="hflex overview-v2-text-top chage-direction">
            <h2 class="gap-off">${copy.heading}</h2>
            <div class="overview-v2-small-image">
              <img alt="" loading="lazy" src="/images/blog-small-image.webp" />
            </div>
            <h2 class="gap-off">${copy.accent}</h2>
          </div>
          <h2 class="gap-off">${copy.closing}</h2>
        </div>
        <div class="mobile-display-none">
          <div class="large-text-v1 lower-case text-color">${copy.projectLabel}</div>
        </div>
      </div>
      <div class="vflex work-v1-bottom">${projectRows(projects, locale)}</div>
    </div>
  </div>
</section>`;
}
