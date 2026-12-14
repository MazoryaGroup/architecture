import { section } from "./language.js";
const mock = section("home");

// Leave the endpoint unset to use the bilingual sample data.
export async function loadHome(lang, signal) {
  const endpoint = import.meta.env.VITE_HOME_API_URL;
  if (!endpoint) return structuredClone(mock[lang]);
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Home HTTP " + response.status);
  const body = await response.json();
  const data = body.data ?? body;
  const image = (x) => typeof x?.src === "string" && /^(?:https?:\/\/|\/[^/])/.test(x.src);
  const title = (x) => typeof x?.title === "string";
  const valid = (key, limit, check) =>
    Array.isArray(data?.[key]) && data[key].length <= limit && data[key].every(check);
  if (
    !valid(
      "stats",
      3,
      (x) =>
        title(x) &&
        Number.isFinite(x.value) &&
        typeof x.description === "string" &&
        typeof x.suffix === "string",
    ) ||
    !valid(
      "services",
      4,
      (x) => title(x) && Array.isArray(x.images) && x.images.length === 2 && x.images.every(image),
    ) ||
    !valid("solutions", 3, (x) => title(x) && typeof x.description === "string" && image(x.image)) ||
    !valid(
      "posts",
      3,
      (x) => title(x) && typeof x.slug === "string" && typeof x.date === "string" && image(x.image),
    ) ||
    !valid("gallery", 4, image)
  )
    throw new Error("Unexpected home response");
  return data;
}
