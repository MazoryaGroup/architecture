import { translator } from "../code/language.js";
import "../css/header.css";

const links = [
  ["home-one", "home"],
  ["about", "studio"],
  ["service", "services"],
  ["project", "projects"],
  ["blog", "journal"],
  ["contact", "contact"],
];
const extras = [
  ["dashboard", "clientDashboard"],
  ["login", "signIn"],
  ["dashboard/pricing", "pricing"],
  ["faq", "faq"],
];

export function header(route, fa = false) {
  const t = translator(fa, "header");
  const current = route === "home" ? "home-one" : route;
  const link = ([path, key]) => {
    const active = path === current ? ' aria-current="page"' : "";
    return `<a href="#/${path}"${active}>${t(key)}</a>`;
  };
  const moreActive = extras.some(([path]) => path === current);
  return `
    <a class="asma-brand" href="#/home-one" dir="ltr" aria-label="${t("asmaHome")}">
      <svg viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M2 38V17a16 16 0 0 1 32 0v21H2Z"/>
        <path d="M9 38V19a12.5 12.5 0 0 1 25 0M16 38V21a9 9 0 0 1 18 0M23 38V23a5.5 5.5 0 0 1 11 0"/>
      </svg>
      ASMA
    </a>
    <button type="button" id="menu" aria-label="${t("menu")}" aria-controls="links" aria-expanded="false">
      <span></span><span></span>
    </button>
    <nav id="links" aria-label="${t("mainNavigation")}">
      ${links.map(link).join("")}
      <details>
        <summary class="${moreActive ? "selected" : ""}">${t("more")}</summary>
        <div>${extras.map(link).join("")}</div>
      </details>
    </nav>
    <div class="asma-tools">
      <button type="button" id="language" lang="${t("fa")}" aria-label="${t("switchToPersian")}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
        </svg>
        ${t("label")}
      </button>
      <a class="asma-start" href="#/dashboard/studio" ${current === "studio" ? 'aria-current="page"' : ""}>
        ${t("startDesigning")}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
          <path d="M2 14 14 2M3 2h11v11"/>
        </svg>
      </a>
    </div>`;
}
