import { section } from "./language.js";
import { galleryImageUrl } from "./galleryApi.js";

// Compatibility with references selected before the dynamic gallery update.
export const catalog = [
  ["wide-0","living"],["detail-0","details"],["detail-1","details"],
  ["detail-2","bedroom"],["detail-4","details"],["detail-3","kitchen"],
  ["detail-5","bath"],["wide-2","details"],["wide-1","exterior"],
  ["gallery-1","details"],["wide-3","living"],["gallery-0","living"],
  ["gallery-2","exterior"],["gallery-3","bedroom"],["villa","exterior"],
  ["dining","living"],["frame-3","kitchen"],["frame-0","living"],["stair","details"]
];
export const source = id => "/images/asma-gallery/" + id + ".webp";
const key = "asma:gallery:reference";
let cached;

function normalize(value) {
  if (typeof value === "string") {
    if (catalog.some(([id]) => id === value)) {
      return { id: value, src: source(value), legacy: true };
    }
    try { return normalize(JSON.parse(value)); } catch { return null; }
  }
  if (!value || typeof value !== "object") return null;
  const id = String(value.id ?? "");
  if (catalog.some(([legacy]) => legacy === id)) {
    return { id, src: source(id), legacy: true };
  }
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  const src = galleryImageUrl(value.src);
  if (!src) return null;
  return { id, src, alt: typeof value.alt === "string" ? value.alt : "" };
}

export function setReference(value) {
  cached = normalize(value);
  try {
    if (cached) sessionStorage.setItem(key, JSON.stringify(cached));
    else sessionStorage.removeItem(key);
  } catch {}
}
export function getReference() {
  if (cached === undefined) {
    try { cached = normalize(sessionStorage.getItem(key)); }
    catch { cached = null; }
  }
  return cached;
}
export function galleryReference(tab, lang) {
  if (!["studio", "questionnaire"].includes(tab) || !getReference()) return "";
  return '<asma-reference lang="' + (lang === "fa" ? "fa" : "en") + '"></asma-reference>';
}
if (!customElements.get("asma-reference")) customElements.define("asma-reference", class extends HTMLElement {
  connectedCallback() {
    const ref = getReference();
    if (!ref) { this.remove(); return; }
    const t = section("gallery")[this.lang === "fa" ? "fa" : "en"];
    this.innerHTML = '<aside class="d-box" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px"><img width="96" height="72" style="border-radius:10px;object-fit:cover"><strong></strong><button type="button" class="d-text" style="margin-inline-start:auto"></button></aside>';
    const image = this.querySelector("img");
    image.src = ref.src;
    image.alt = ref.alt || t.pictures?.[catalog.findIndex(([id]) => id === ref.id)] || t.reference;
    this.querySelector("strong").textContent = t.reference;
    const button = this.querySelector("button");
    button.textContent = t.remove;
    button.onclick = () => { setReference(null); this.remove(); };
  }
});
