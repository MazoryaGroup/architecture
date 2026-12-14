// GET /api/v1/blogs?lang=fa&page=1&per_page=8
// { data: [{ slug, title, image, author, author_image, date }], meta: { current_page, last_page } }
export async function loadBlog(lang, page, signal) {
  const url = new URL(
    import.meta.env.VITE_BLOG_API_URL || "/api/v1/blogs",
    location.origin,
  );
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
