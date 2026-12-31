import { apiRequest, API_BASE_URL } from "./api.js";

const langCode = lang => lang === "fa" ? "fa" : "en";
const positiveInt = value => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};
const fail = () => new Error("Unexpected Gallery API response.");
const categorySlug = value => typeof value === "string" &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 160;

export function galleryImageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const origin = new URL(API_BASE_URL, window.location.origin).origin;
    const url = new URL(value, origin + "/");
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function category(value) {
  if (!value || !positiveInt(value.id) || !categorySlug(value.slug) ||
      typeof value.title !== "string") throw fail();
  return { id: positiveInt(value.id), slug: value.slug, title: value.title };
}

export async function listGalleryCategories({ lang = "en", signal } = {}) {
  const query = new URLSearchParams({ lang: langCode(lang) });
  const response = await apiRequest("/gallery/categories?" + query, {
    auth: false, signal,
  });
  if (!Array.isArray(response?.data)) throw fail();
  return response.data.map(value => ({
    ...category(value),
    imagesCount: Number(value.images_count) || 0,
  }));
}

export async function listGalleryImages({
  lang = "en", slug = "", page = 1, perPage = 24, signal,
} = {}) {
  if (!positiveInt(page) || !positiveInt(perPage) || perPage > 60 ||
      (slug && !categorySlug(slug))) throw new TypeError("Invalid gallery query.");
  const query = new URLSearchParams({
    lang: langCode(lang), page: String(page), per_page: String(perPage),
  });
  if (slug) query.set("category", slug);
  const response = await apiRequest("/gallery?" + query, { auth: false, signal });
  if (!Array.isArray(response?.data)) throw fail();
  const current = positiveInt(response.meta?.current_page);
  const last = positiveInt(response.meta?.last_page);
  if (!current || !last || current !== Number(page)) throw fail();
  const items = response.data.map(value => {
    const id = positiveInt(value?.id);
    const src = galleryImageUrl(value?.image_url);
    const group = category(value?.category);
    if (!id || !src) throw fail();
    return {
      id: String(id), src, category: group,
      alt: typeof value.alt === "string" && value.alt.trim() ? value.alt : group.title,
    };
  });
  return { items, page: current, lastPage: last };
}
