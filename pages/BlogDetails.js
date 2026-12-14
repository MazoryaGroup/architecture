import { section } from "../code/language.js";
import "../css/blogDetails.css";
const mock = section("blogDetails");

const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const validSlug = (value) =>
  typeof value === "string" && /^[\p{L}\p{M}\p{N}_\u200c-]+$/u.test(value);

async function loadArticle(raw, lang, signal) {
  let slug;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    slug = "";
  }
  const endpoint = import.meta.env.VITE_BLOG_DETAILS_API_URL;
  if (!validSlug(slug) || (!endpoint && !Object.hasOwn(mock[lang], slug))) {
    throw Object.assign(new Error("Article not found"), { status: 404 });
  }
  if (!endpoint) return mock[lang][slug];
  const url = new URL(endpoint, location.origin);
  url.pathname =
    url.pathname.replace(/\/+$/, "") + "/" + encodeURIComponent(slug);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw Object.assign(new Error("Article HTTP " + response.status), {
      status: response.status,
    });
  const body = await response.json();
  const data = body?.data ?? body;
  if (data?.slug !== slug || !data.title || !Array.isArray(data.sections))
    throw new Error("Invalid article");
  return data;
}

function source(value) {
  if (typeof value !== "string" || !value.trim())
    throw new Error("Missing image");
  const url = new URL(value, location.origin);
  if (!["https:", "http:"].includes(url.protocol))
    throw new Error("Invalid image URL");
  return esc(url.href);
}
function image(item, alt = "", cls = "", lazy = true) {
  const sources = item.srcset
    ?.split(",")
    .map((entry) => {
      const [url, width] = entry.trim().split(/\s+/);
      if (!/^\d+w$/.test(width)) throw new Error("Invalid image size");
      return source(url) + " " + width;
    })
    .join(", ");
  return `<img alt="${esc(item.alt ?? alt)}" class="${cls}" src="${source(item.src)}"
    ${lazy ? 'loading="lazy"' : ""} ${sources ? `sizes="${esc(item.sizes || "100vw")}" srcset="${sources}"` : ""}>`;
}
function relatedCard(item) {
  return `<div class="collection-item ui-dyn-item">
    <a class="blog-v1-list-item blog-v1-list-item-v5 ui-inline-block" href="#/blog-post/${encodeURIComponent(item.slug)}">
      <div class="blog-v1-image-wrapper radius-xs">
        <div class="card-cover-wrap" aria-hidden="true">${'<div class="card-cover"></div>'.repeat(5)}</div>
        ${image(item.image, "", "image-ratio")}
      </div>
      <div class="hflex blog-v1-text-wrapper blog-v3-text-wrapper">
        <div>${esc(item.date)}</div><div class="h4-heading">${esc(item.title)}</div>
      </div>
    </a>
  </div>`;
}
export default async function BlogDetails({ slug, lang = "en", signal } = {}) {
  const d = await loadArticle(slug, lang === "fa" ? "fa" : "en", signal);
  const article = d.sections
    .map((s, i) => {
      const tag = i ? "h3" : "h2";
      return `<${tag}>${esc(s.title)}</${tag}>${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}`;
    })
    .join("");
  const photos = (d.images ?? [])
    .map(
      (item) =>
        `<div class="more-details-image-one overflow-hidden radius-xs">${image(item)}</div>`,
    )
    .join("");
  const related = (d.related ?? [])
    .filter((x) => validSlug(x.slug) && x.slug !== d.slug)
    .map(relatedCard)
    .join("");
  return `
<section class="hero-v8">
  <div class="blockcontainer container ui-container">
    <div class="vflex hero-v8-top-main">
      <div class="hflex hero-publish-date gap-s">
        <div class="vflex calendar-icon-wrapper"><img alt="" src="/images/blog-details-calendar-icon.svg"></div>
        <div>${esc(d.date)}</div>
      </div>
      <div class="hero-v8-title desktop-text-center"><h1 class="gap-off gap-l">${esc(d.title)}</h1></div>
      <div class="hero-v8-main-image overflow-hidden radius-xs">${image(d.cover, d.title, "", false)}</div>
    </div>
  </div>
</section>
<section class="more-details">
  <div class="blockcontainer container ui-container">
    <div class="hflex more-details-main">
      <div class="hflex more-details-wrapper">
        <div class="vflex more-details-author-wrapper">
          <div class="vflex more-details-author-inner">
            ${d.avatar ? `<div class="vflex more-details-author-image overflow-hidden radius-xs">${image(d.avatar, d.author, "blog-author-image")}</div>` : ""}
            <div class="vflex author-details-warpper">
              <div class="h4-heading">${esc(d.author)}</div><div>${esc(d.role)}</div>
            </div>
          </div>
        </div>
        <div class="more-details-border-line"></div>
        <div class="vflex more-details-right">
          <div class="vflex more-details-rich-text-wrapper-v1">
            <div class="main-details ui-richtext">${article}</div>
          </div>
          ${photos ? `<div class="hflex more-details-image-wrapper">${photos}</div>` : ""}
          ${
            d.summary
              ? `<div class="vflex more-details-rich-text-wrapper-v2">
            <div class="tick-list ui-richtext">
              <h3>${esc(d.summary.title)}</h3><p>${esc(d.summary.description)}</p>
              <ul>${d.summary.points.map((text) => `<li>${esc(text)}</li>`).join("")}</ul>
            </div>
          </div>`
              : ""
          }
        </div>
      </div>
    </div>
  </div>
</section>
${
  related
    ? `<section class="blog-v3">
  <div class="blockcontainer container ui-container">
    <div class="vflex blog-v3-main-wrapper">
      <div class="vflex blog-v3-top gap-l">
        <div class="hflex tag-wrapper gap-md">
          <div class="hflex tag-icon"><img alt="" loading="lazy" src="/images/star-icon-d18a79.svg"></div>
          <div class="sub-text">${esc(d.label)}</div>
        </div>
        <h2 class="gap-off">${esc(d.heading)} <span>${esc(d.accent)}</span></h2>
      </div>
      <div class="ui-dyn-list"><div class="blog-v3-bottom ui-dyn-items">${related}</div></div>
    </div>
  </div>
</section>`
    : ""
}`;
}
