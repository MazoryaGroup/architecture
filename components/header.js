import { translator } from "../code/language.js";
import "../css/header.css";

// =============================================
// HEADER ROUTES
// =============================================

const links = [
  ["home", "home"],
  ["about", "studio"],
  ["service", "services"],
  ["project", "projects"],
  ["gallery", "gallery"],
  ["blog", "journal"],
  ["contact", "contact"],
];

// =============================================
// AUTHENTICATION — DEVELOPMENT
// =============================================

const AUTH_KEY = "asma-demo-authenticated";

export function isAuthenticated() {
  return (
    import.meta.env.DEV &&
    sessionStorage.getItem(AUTH_KEY) === "1"
  );
}

export function setHeaderAuth(authenticated) {
  const active = import.meta.env.DEV && authenticated;

  if (active) {
    sessionStorage.setItem(AUTH_KEY, "1");
  } else {
    sessionStorage.removeItem(AUTH_KEY);
  }

  window.dispatchEvent(
    new CustomEvent("asma:auth-changed", {
      detail: {
        authenticated: Boolean(active),
      },
    })
  );
}

// =============================================
// SVG ICONS
// =============================================

const icons = {
  logo: `
    <svg
      viewBox="0 0 36 40"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M2 38V17a16 16 0 0 1 32 0v21"/>
      <path d="M7 38V18a11 11 0 0 1 22 0v20"/>
      <path d="M12 38V19a6 6 0 0 1 12 0v19"/>
    </svg>
  `,

  globe: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10"/>
      <ellipse cx="12" cy="12" rx="4.5" ry="10"/>
      <path d="M2 12h20"/>
    </svg>
  `,

  user: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="4"/>
      <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
    </svg>
  `,
};

// =============================================
// ESCAPE
// =============================================

function escape(value = "") {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]
  );
}

// =============================================
// NORMALIZE ROUTES
// =============================================

function normalizeRoute(route) {
  if (!route || route === "home-one") {
    return "home";
  }

  if (
    route === "blog-one" ||
    route.startsWith("blog-post/")
  ) {
    return "blog";
  }

  if (route.startsWith("project/")) {
    return "project";
  }

  if (route.startsWith("service/")) {
    return "service";
  }

  return route;
}

// =============================================
// HEADER COMPONENT
// =============================================

export function header(route = "home", fa = false) {
  const t = translator(fa, "header");

  const current = normalizeRoute(route);

  const authenticated = isAuthenticated();

  const accountUrl = authenticated
    ? "#/dashboard"
    : "#/login";

  const accountLabel = authenticated
    ? t("clientDashboard")
    : t("signIn");

  // ===========================================
  // NAVIGATION LINKS
  // ===========================================

  function link([path, key]) {
    const active =
      current === path
        ? 'aria-current="page"'
        : "";

    return `
      <a
        href="#/${path}"
        ${active}
      >
        ${escape(t(key))}
      </a>
    `;
  }

  // ===========================================
  // RENDER
  // ===========================================

  return `

    <!-- BRAND -->

    <a
      class="asma-brand"
      href="#/home"
      dir="ltr"
      aria-label="${escape(t("asmaHome"))}"
    >

      ${icons.logo}

      <span>ASMA</span>

    </a>

    <!-- MOBILE MENU -->

    <button
      type="button"
      id="menu"
      aria-label="${escape(t("menu"))}"
      aria-controls="links"
      aria-expanded="false"
    >
      <span></span>
      <span></span>
    </button>

    <!-- NAVIGATION -->

    <nav
      id="links"
      aria-label="${escape(t("mainNavigation"))}"
    >

      ${links.map(link).join("")}

    </nav>

    <!-- HEADER TOOLS -->

    <div class="asma-tools">

      <!-- LANGUAGE -->

      <button
        type="button"
        id="language"

        lang="${fa ? "en" : "fa"}"

        aria-label="${escape(
          fa
            ? t("switchToEnglish")
            : t("switchToPersian")
        )}"
      >

        ${icons.globe}

        <span>${fa ? "EN" : "FA"}</span>

      </button>

      <!-- DIVIDER -->

      <span
        class="asma-tools-divider"
        aria-hidden="true"
      ></span>

      <!-- DIRECT ACCOUNT LINK -->

      <a
        href="${accountUrl}"

        class="asma-account-link"

        aria-label="${escape(accountLabel)}"

        title="${escape(accountLabel)}"

        ${
          authenticated &&
          current.startsWith("dashboard")
            ? 'aria-current="page"'
            : ""
        }
      >

        ${icons.user}

        ${
          authenticated
            ? '<span class="asma-auth-dot"></span>'
            : ""
        }

      </a>

    </div>

  `;
}