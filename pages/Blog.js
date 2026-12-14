import { section, translator } from "../code/language.js";
import "../css/blog.css";
const mock = section("blog");

async function loadBlog(lang, page, signal) {
  const endpoint = import.meta.env.VITE_BLOG_API_URL;
  if (!endpoint) {
    const items = mock[lang].posts;
    const start = (page - 1) * 8;
    return {
      posts: items.slice(start, start + 8),
      current: page,
      last: Math.max(1, Math.ceil(items.length / 8)),
    };
  }
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  url.searchParams.set("page", page);
  url.searchParams.set("per_page", "8");
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Blog HTTP " + response.status);
  const body = await response.json();
  const posts = body?.data;
  const meta = body?.meta ?? body;
  const current = meta?.current_page ?? page;
  const last = meta?.last_page ?? current;
  if (
    !Array.isArray(posts) ||
    !Number.isSafeInteger(current) ||
    current < 1 ||
    !Number.isSafeInteger(last) ||
    last < 1
  )
    throw new Error("Invalid blog response");
  return { posts, current, last };
}

const escape = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function media(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const url = new URL(value, location.origin);
  if (!["https:", "http:"].includes(url.protocol))
    throw new Error("Invalid image URL");
  return escape(url.href);
}

function card(post, fa) {
  const slug = post?.slug ?? post?.blog_slug;
  if (
    typeof slug !== "string" ||
    !/^[\p{L}\p{M}\p{N}_\u200c-]+$/u.test(slug) ||
    !post.title
  )
    throw new Error("Invalid blog article");
  const href = "#/blog-post/" + encodeURIComponent(slug);
  const title = escape(post.title);
  const image = media(post.image ?? post.image_1);
  const avatar = media(post.author_image ?? post.author?.image);
  const author = escape(
    post.author?.name ?? (typeof post.author === "string" ? post.author : ""),
  );
  const date = escape(post.date);
  return `<div class="ui-dyn-item">
    <div class="blog-v4-card-item">
      ${
        image
          ? `<a class="blog-v4-card-image-wrapper radius-xs overflow-hidden ui-inline-block" href="${href}">
        <img alt="${title}" class="blog-v4-image" loading="lazy" src="${image}" ${post.srcset ? `srcset="${escape(post.srcset)}" sizes="${escape(post.sizes || "100vw")}"` : ""}>
        <div class="card-cover-wrap" aria-hidden="true">${'<div class="card-cover"></div>'.repeat(5)}</div>
      </a>`
          : ""
      }
      <div class="vflex blog-v4-bottom-content">
        <a class="h5-heading" href="${href}">${title}</a>
        ${
          author || date
            ? `<div class="line-v6"></div>
        <div class="hflex blog-v4-card-top">
          ${
            author
              ? `<div class="hflex author-details">
            ${avatar ? `<div class="author-image radius-l overflow-hidden"><img alt="" loading="lazy" src="${avatar}"></div>` : ""}
            <div dir="auto">${author}</div>
          </div>`
              : ""
          }
          ${
            date
              ? `<div class="hflex blog-date-wrapper">
            <div class="text-color-black">${translator(fa, "blog")("date")}</div><div>:</div><div dir="auto">${date}</div>
          </div>`
              : ""
          }
        </div>`
            : ""
        }
      </div>
    </div>
  </div>`;
}

function pagination(current, last, fa) {
  if (last === 1 && current === 1) return "";
  const number = new Intl.NumberFormat(fa ? "fa" : "en");
  return `<nav class="blog-pagination" aria-label="${translator(fa, "blog")("blogPages")}">
    ${current > 1 ? `<a href="#/blog?page=${Math.min(current - 1, last)}" rel="prev">${translator(fa, "blog")("previous")}</a>` : ""}
    <span aria-current="page">${number.format(current)}</span>
    ${current < last ? `<a href="#/blog?page=${current + 1}" rel="next">${translator(fa, "blog")("next")}</a>` : ""}
  </nav>`;
}

function layout(lang, content) {
  const copy = mock[lang];
  return `
<section class="hero-v6">
  <div class="blockcontainer container ui-container">
    <div class="vflex hero-v6-main-wrapper desktop-text-center">
      <div class="hflex tag-wrapper gap-md">
        <div class="hflex tag-icon">
          <img
            alt=""
            loading="lazy"
            src="/images/star-icon-d18a79.svg"
          />
        </div>
        <div class="sub-text text-color-black">${escape(copy.label)}</div>
      </div>
      <h1 class="gap-off gap-tiny text-color-black">
        ${escape(copy.title)}
      </h1>
      <div>
        <a
          class="button-v1 radius-xs overflow-hidden ui-inline-block"
          href="#/contact"
        >
          <div class="vflex button-v1-icon-wrapper overflow-hidden">
            <img
              alt=""
              class="button-arrow-v1"
              loading="lazy"
              src="/images/button-arrow.svg"
            />
            <img
              alt=""
              class="button-arrow-v2"
              loading="lazy"
              src="/images/arrow.svg"
            />
          </div>
          <div class="vflex button-v1-text-wrapper overflow-hidden">
            <div class="button-text top-text">${escape(copy.button)}</div>
            <div aria-hidden="true" class="button-text bottom-text">
              ${escape(copy.button)}
            </div>
          </div>
          <div class="button-circle radius-l"></div>
        </a>
      </div>
    </div>
  </div>
  <div class="hero-v6-image-wrapper">
    <img
      alt=""
      class="hero-v6-main-image"
      sizes="(max-width: 3840px) 100vw, 3840px"
      src="/images/blog-three-hero-image.webp"
      srcset="
        /images/blog-three-hero-image-p-500.webp   500w,
        /images/blog-three-hero-image-p-800.webp   800w,
        /images/blog-three-hero-image-p-1080.webp 1080w,
        /images/blog-three-hero-image-p-1600.webp 1600w,
        /images/blog-three-hero-image-p-2000.webp 2000w,
        /images/blog-three-hero-image-p-2600.webp 2600w,
        /images/blog-three-hero-image-p-3200.webp 3200w,
        /images/blog-three-hero-image.webp        3840w
      "
    />
  </div>
  <div class="vflex overlay-v4 tab-view"></div>
</section>
<section class="blog-v4">
  <div class="blockcontainer container ui-container">
    <div class="vflex blog-v4-main-wrapper">
      <div class="vflex blog-v4-top gap-l desktop-text-center">
        <div class="hflex tag-wrapper gap-md">
          <div class="hflex tag-icon">
            <img
              alt=""
              loading="lazy"
              src="/images/star-icon-d18a79.svg"
            />
          </div>
          <div class="sub-text">${escape(copy.postsLabel)}</div>
        </div>
        <h2 class="gap-off blog-v4-title">
          ${escape(copy.postsTitle)}
        </h2>
      </div>
      <div class="desktop-full-width ui-dyn-list">${content}</div>
    </div>
  </div>
</section>`;
}
export function loading(lang) {
  return layout(
    lang,
    `<p class="blog-state" role="status">${translator(lang, "blog")("loading")}</p>`,
  );
}

export default async function Blog({ lang = "en", signal } = {}) {
  lang = lang === "fa" ? "fa" : "en";
  const fa = lang === "fa";
  const n = Number(
    new URLSearchParams(location.hash.split("?")[1] || "").get("page"),
  );
  const page = Number.isSafeInteger(n) && n > 0 ? n : 1;
  try {
    const { posts, current, last } = await loadBlog(lang, page, signal);
    const list = posts.length
      ? `<div class="blog-v4-bottom desktop-full-width blog-v4-bottom-v2 ui-dyn-items">
      ${posts.map((post) => card(post, fa)).join("")}
    </div>`
      : `<p role="status" class="blog-state">${translator(fa, "blog")("noArticlesOnThisPage")}</p>`;
    return layout(lang, list + pagination(current, last, fa));
  } catch (error) {
    if (signal?.aborted) throw error;
    console.error("Blog:", error);
    return layout(
      lang,
      `<div class="blog-state" role="alert">
      <p>${translator(fa, "blog")("couldNotLoadArticles")}</p>
      <button class="action" type="button" id="retry">${translator(fa, "blog")("retry")}</button>
    </div>`,
    );
  }
}
