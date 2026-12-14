const slugPattern = /^[a-z0-9_-]+$/i;
const validSlug = (value) =>
  typeof value === "string" && slugPattern.test(value);
export function mediaUrl(value, base) {
  if (typeof value !== "string" || !value.trim())
    throw new Error("Missing media URL");
  const url = new URL(value, base);
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Invalid media URL");
  return url.href;
}

export async function loadProjectDetails(slug, lang, signal) {
  if (!validSlug(slug))
    throw Object.assign(new Error("Invalid project slug"), { status: 404 });
  const base =
    import.meta.env.VITE_PROJECT_DETAILS_API_URL || "/api/v1/projects";
  const url = new URL(base, location.origin);
  url.pathname =
    url.pathname.replace(/\/+$/, "") + "/" + encodeURIComponent(slug);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw Object.assign(new Error("Project HTTP " + response.status), {
      status: response.status,
    });
  const body = await response.json();
  const data = body?.data ?? body;
  const text = (x) => typeof x === "string" && x.trim().length > 0;
  const labels =
    "work project overview client location area year status more heading accent description button".split(
      " ",
    );
  if (
    data?.slug !== slug ||
    !text(data.title) ||
    !text(data.overview) ||
    !labels.every((k) => text(data.labels?.[k])) ||
    !Array.isArray(data.gallery) ||
    !Array.isArray(data.related) ||
    !data.related.every((item) => validSlug(item?.slug) && text(item.title)) ||
    !/^#\/[a-z0-9_/-]+$/i.test(data.allProjectsUrl)
  )
    throw new Error("Invalid project response");
  return data;
}
