// =============================================
// FONTS
// =============================================

// import "@fontsource-variable/manrope";
// import "@fontsource-variable/cormorant-garamond";
// import "@fontsource-variable/noto-sans-arabic";

// =============================================
// GLOBAL STYLES
// =============================================

import "../css/base.css";
import "../css/layout.css";
import "../css/asma.css";
import "../css/typography.css";

// =============================================
// COMPONENTS
// =============================================

import NotFound from "../pages/NotFound.js";
import { header } from "../components/header.js";
import footer from "../components/footer.js";

// =============================================
// CORE MODULES
// =============================================

import { interactions } from "./interactions.js";
import { localize } from "./language.js";

// =============================================
// HTML PAGES — TEMPORARY
// =============================================

const pages = import.meta.glob(
  [
    "../pages/**/*.html",
    "!../pages/project/**/*.html",
    "!../pages/blog-post/**/*.html",
    "!../pages/404.html",
  ],
  {
    query: "?raw",
    import: "default",
  },
);

// =============================================
// JAVASCRIPT PAGES
// =============================================

const jsPages = {
  dashboard: () => import("../pages/Dashboard.js"),

  login: () => import("../pages/Login.js"),
  register: () => import("../pages/Register.js"),
  "forgot-password": () => import("../pages/ForgotPassword.js"),

  home: () => import("../pages/Home.js"),
  about: () => import("../pages/About.js"),
  project: () => import("../pages/Projects.js"),
  service: () => import("../pages/Services.js"),
  blog: () => import("../pages/Blog.js"),
  contact: () => import("../pages/Contact.js"),
  faq: () => import("../pages/Faq.js"),
};

// =============================================
// DOM ELEMENTS
// =============================================

const headerElement = document.querySelector("#header");
const mainElement = document.querySelector("main");
const footerElement = document.querySelector("#end");
const viewerElement = document.querySelector("#viewer");

// =============================================
// APPLICATION STATE
// =============================================

let fa = localStorage.getItem("asma-lang") === "fa";

let dispose = null;
let version = 0;
let activeRequest = null;

// =============================================
// GET CURRENT LANGUAGE
// =============================================

function getLanguage() {
  return fa ? "fa" : "en";
}

// =============================================
// APPLY DOCUMENT LANGUAGE
// =============================================

function applyDocumentLanguage() {
  document.documentElement.lang = getLanguage();
  document.documentElement.dir = fa ? "rtl" : "ltr";
}

// =============================================
// GET CURRENT ROUTE
// =============================================

function getCurrentRoute() {
  const path = location.hash
    .replace(/^#\/?/, "")
    .split("?")[0]
    .replace(/\/+$/, "");

  const aliases = {
    home: "home",
    "home-one": "home",

    about: "about",
    service: "service",
    projects: "project",
    blog: "blog",
    contact: "contact",

    // Customer Dashboard
    studio: "dashboard/studio",
    pricing: "dashboard/pricing",
    consultation: "dashboard/consultation",
  };

  if (!path) return "home";

  return Object.hasOwn(aliases, path)
    ? aliases[path]
    : path;
}

// =============================================
// ERROR TEMPLATE
// =============================================

function errorTemplate() {
  return `
    <section class="page-error" role="alert">

      <p>
        ${fa ? "بارگیری صفحه ممکن نشد." : "Could not load this page."}
      </p>

      <button
        type="button"
        class="action"
        id="retry"
      >
        ${fa ? "تلاش دوباره" : "Retry"}
      </button>

    </section>
  `;
}

// =============================================
// RENDER PAGE
// =============================================

async function render() {
  if (!headerElement || !mainElement || !footerElement) {
    console.error("Required layout elements not found.");
    return;
  }

  // Cancel previous API requests
  activeRequest?.abort();

  activeRequest = new AbortController();

  const { signal } = activeRequest;
  const id = ++version;

  const path = getCurrentRoute();
  const lang = getLanguage();

  // ===========================================
  // DYNAMIC ROUTES
  // ===========================================

  const projectMatch = /^project\/([a-z0-9_-]+)$/i.exec(path);

  const blogMatch = /^blog-post\/([^/]+)$/.exec(path);

  const panel = /^dashboard(?:\/([a-z-]+))?$/.exec(path);

  // ===========================================
  // PAGE LOADER
  // ===========================================

  const jsLoader = panel
    ? jsPages.dashboard
    : blogMatch
      ? () => import("../pages/BlogDetails.js")
      : projectMatch
        ? () => import("../pages/ProjectDetails.js")
        : Object.hasOwn(jsPages, path)
          ? jsPages[path]
          : null;

  const htmlLoader = pages[`../pages/${path}.html`];

  let route = path;
  let html = "";
  let hasError = false;
  let mount;

  try {
    // -----------------------------------------
    // JAVASCRIPT PAGES
    // -----------------------------------------

    if (jsLoader) {
      const module = await jsLoader();

      if (signal.aborted) return;

      mount = module.mount;

      if (module.loading) {
        headerElement.hidden = false;

        dispose?.();
        dispose = null;

        viewerElement?.close();

        applyDocumentLanguage();

        document.body.dataset.page = route;

        headerElement.innerHTML = header(route, fa);
        mainElement.innerHTML = module.loading(lang);
        footerElement.innerHTML = footer(fa);

        window.scrollTo(0, 0);
      }

      html = await module.default({
        ...(panel ? { tab: panel[1] || "overview" } : {}),

        slug: blogMatch?.[1] ?? projectMatch?.[1],

        lang,
        signal,
      });
    }

    // -----------------------------------------
    // HTML PAGES
    // -----------------------------------------

    else if (htmlLoader) {
      html = await htmlLoader();
    }

    // -----------------------------------------
    // 404 PAGE
    // -----------------------------------------

    else {
      route = "404";

      html = NotFound({ lang });
    }
  } catch (error) {
    if (signal.aborted) return;

    if (
      (projectMatch || blogMatch || panel) &&
      error.status === 404
    ) {
      route = "404";

      html = NotFound({ lang });
    } else {
      console.error("Page Render Error:", error);

      hasError = true;
      html = errorTemplate();
    }
  }

  // Prevent outdated renders

  if (id !== version || signal.aborted) {
    return;
  }

  // ===========================================
  // CLEANUP PREVIOUS PAGE
  // ===========================================

  if (typeof dispose === "function") {
    dispose();
    dispose = null;
  }

  if (viewerElement?.open) {
    viewerElement.close();
  }

  // ===========================================
  // DOCUMENT SETTINGS
  // ===========================================

  applyDocumentLanguage();

  document.body.dataset.page = route;

  // ===========================================
  // STANDALONE PAGES
  // ===========================================

  const standalone =
    !hasError &&
    route !== "404" &&
    (
      panel ||
      [
        "login",
        "register",
        "forgot-password",
      ].includes(route)
    );

  // ===========================================
  // RENDER LAYOUT
  // ===========================================

  headerElement.hidden = standalone;

  headerElement.innerHTML = standalone
    ? ""
    : header(
        route === "404"
          ? route
          : blogMatch
            ? "blog-one"
            : projectMatch
              ? "project"
              : route,
        fa,
      );

  mainElement.innerHTML = html;

  footerElement.innerHTML = standalone
    ? ""
    : footer(fa);

  // ===========================================
  // TRANSLATION
  // ===========================================

  if (fa) {
    if (!jsLoader && route !== "404" && !hasError) {
      localize(mainElement);
    }
  }

  // ===========================================
  // LEGACY SERVICE TRANSLATION
  // ===========================================

  if (fa && route === "service-one" && !jsLoader) {
    const serviceTitle = mainElement.querySelector(
      ".hero-v10 .large-text-v1",
    );

    if (serviceTitle) {
      serviceTitle.textContent = "طراحی";
    }
  }

  // ===========================================
  // RETRY BUTTON
  // ===========================================

  mainElement
    .querySelector("#retry")
    ?.addEventListener("click", render);

  // ===========================================
  // PAGE TITLE
  // ===========================================

  const pageTitle = mainElement
    .querySelector("h1")
    ?.textContent?.trim();

  document.title = `ASMA — ${pageTitle || route}`;

  // ===========================================
  // RESET SCROLL
  // ===========================================

  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "instant",
  });

  // ===========================================
  // INITIALIZE ANIMATIONS & INTERACTIONS
  // ===========================================

  if (standalone) {
    dispose = mount(mainElement, lang);
  } else {
    dispose = interactions(mainElement, fa);
  }
}

// =============================================
// CLOSE MOBILE MENU
// =============================================

function closeMenu() {
  const nav = headerElement?.querySelector("nav");

  const button = headerElement?.querySelector("#menu");

  const dropdown = headerElement?.querySelector("details");

  if (dropdown) {
    dropdown.open = false;
  }

  nav?.classList.remove("open");

  button?.setAttribute("aria-expanded", "false");
}

// =============================================
// LANGUAGE SWITCH
// =============================================

function switchLanguage() {
  fa = !fa;

  localStorage.setItem("asma-lang", getLanguage());

  render();
}

// =============================================
// GLOBAL CLICK EVENTS
// =============================================

document.addEventListener("click", (event) => {
  const target = event.target;

  if (!(target instanceof Element)) return;

  // Contact Form

  if (target.closest("[data-contact-start]")) {
    const form = mainElement.querySelector("#contact-form");

    form?.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? "instant"
        : "smooth",
    });

    form
      ?.querySelector('[name="name"]')
      ?.focus({ preventScroll: true });

    return;
  }

  // Language Switch

  if (target.closest("#language")) {
    switchLanguage();
    return;
  }

  // Mobile Menu

  if (target.closest("#menu")) {
    const nav = headerElement?.querySelector("nav");

    const button = headerElement?.querySelector("#menu");

    if (!nav || !button) return;

    const isOpen = nav.classList.toggle("open");

    button.setAttribute("aria-expanded", String(isOpen));

    return;
  }

  // Close Menu

  if (!target.closest("summary")) {
    closeMenu();
  }

  // Scroll to top on current page

  const link = target.closest("a");

  if (link && link.hash === location.hash && location.hash) {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }
});

// =============================================
// KEYBOARD EVENTS
// =============================================

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
  }
});

// =============================================
// ROUTER EVENTS
// =============================================

window.addEventListener("hashchange", render);

// =============================================
// START APPLICATION
// =============================================

applyDocumentLanguage();

render();