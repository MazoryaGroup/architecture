import "../css/header.css";

const links = [
  ["home", "Home", "خانه"],
  ["about", "Studio", "درباره ما"],
  ["service", "Services", "خدمات"],
  ["project", "Projects", "پروژه‌ها"],
  ["blog", "Journal", "مجله"],
  ["contact", "Contact", "تماس"],
];
const extras = [

];

export function header(route, fa = false) {
  const t = (en, persian) => (fa ? persian : en);
  const current = route === "home" ? "home-one" : route;
  const link = ([path, en, persian]) => {
    const active = path === current ? ' aria-current="page"' : "";
    return `<a href="#/${path}"${active}>${t(en, persian)}</a>`;
  };
  const moreActive = extras.some(([path]) => path === current);
  return `
    <a class="asma-brand" href="#/home-one" dir="ltr" aria-label="${t("ASMA home", "خانه اسما")}">
      <svg viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M2 38V17a16 16 0 0 1 32 0v21H2Z"/>
        <path d="M9 38V19a12.5 12.5 0 0 1 25 0M16 38V21a9 9 0 0 1 18 0M23 38V23a5.5 5.5 0 0 1 11 0"/>
      </svg>
      ASMA
    </a>
    <button type="button" id="menu" aria-label="${t("Menu", "منو")}" aria-controls="links" aria-expanded="false">
      <span></span><span></span>
    </button>
    <nav id="links" aria-label="${t("Main navigation", "منوی اصلی")}">
      ${links.map(link).join("")}
     
    </nav>
    <div class="asma-tools">
      <button type="button" id="language" lang="${t("fa", "en")}" aria-label="${t("Switch to Persian", "تغییر زبان به انگلیسی")}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
        </svg>
        ${t("فا", "EN")}
      </button>
      <a class="asma-start" href="#/login" ${current === "login" ? 'aria-current="page"' : ""}>
        ${t("Sign in", "ورود")}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
          <path d="M2 14 14 2M3 2h11v11"/>
        </svg>
      </a>
    </div>`;
}
