import { translator } from "./language.js";
import { projectIdFromHash, safeDashboardTarget } from "./clientProjectsApi.js";

import {
  getCurrentClient,
  clearAccessToken,
} from "./api.js";

// =============================================
// GLOBAL STYLES
// =============================================

import "../css/base.css";
import "../css/layout.css";
import "../css/asma.css";
import "../css/typography.css";
import "../css/fonts.css";
import "./fonts.js";

// =============================================
// COMPONENTS
// =============================================

import NotFound from "../pages/NotFound.js";

import {
  header,
  isAuthenticated,
} from "../components/header.js";

import footer, {
  initFooter,
} from "../components/footer.js";

import { interactions } from "./interactions.js";

// =============================================
// PAGES
// =============================================

const pages = import.meta.glob("../pages/*.js");

const routes = new Map(
  Object.entries({

    // Public pages

    home: "Home",
    about: "About",
    service: "Services",
    project: "Projects",
    blog: "Blog",
    contact: "Contact",
    gallery: "Gallery",
    faq: "Faq",

    // Authentication

    login: "Login",
    register: "Register",

    "forgot-password": "ForgotPassword",
    "reset-password": "ForgotPassword",

  }),
);

// =============================================
// ROUTE ALIASES
// =============================================

const aliases = new Map(
  Object.entries({

    "home-one": "home",
    "about-one": "about",
    "blog-one": "blog",
    "service-one": "service",

    projects: "project",

    "contact-one": "contact",
    "contact-two": "contact",
    "contact-three": "contact",

    studio: "dashboard/studio",
    pricing: "dashboard/pricing",
    consultation: "dashboard/consultation",

  }),
);

// =============================================
// AUTHENTICATION ROUTES
// =============================================

const authPages = new Set([
  "login",
  "register",
  "forgot-password",
  "reset-password",
]);

const panelPattern =
  /^dashboard(?:\/([a-z0-9-]+))?$/;

function isDashboardPath(path) {
  return path === "dashboard" || path.startsWith("dashboard/");
}

function redirectToLogin(path) {
  // Preserve only a validated identity on known client routes.
  const key = ["dashboard/project-details", "dashboard/my-consultations"].includes(path)
    ? "id" : ["dashboard/consultation","dashboard/questionnaire","dashboard/files"].includes(path) ? "project_id" : null;
  const id = key ? projectIdFromHash(location.hash, key) : null;
  const target = safeDashboardTarget(path + (id ? "?" + key + "=" + id : ""));
  show("", "login", "login", true);
  location.replace("#/login?redirect=" + encodeURIComponent(target));
}

// =============================================
// DOM ELEMENTS
// =============================================

const topBar = document.querySelector("#header");

const main = document.querySelector("main");

const end = document.querySelector("#end");

const viewer = document.querySelector("#viewer");

// =============================================
// GLOBAL STATE
// =============================================

const root = document.documentElement;

let fa = root.lang === "fa";

let request;

let dispose;

let lastAuthenticated = isAuthenticated();

// =============================================
// GLOBAL LANGUAGE MANAGEMENT
// =============================================

function applyLanguage() {

  const lang = fa ? "fa" : "en";

  // Document language

  root.lang = lang;

  // Document direction

  root.dir = fa ? "rtl" : "ltr";

  // Image viewer translations

  const labels = translator(lang, "viewer");

  for (const key of ["dismiss", "prev", "next"]) {

    viewer
      ?.querySelector("." + key)
      ?.setAttribute(
        "aria-label",
        labels(key),
      );

  }

  return lang;
}

// =============================================
// CURRENT ROUTE
// =============================================

function currentPath() {

  const path =
    location.hash
      .replace(/^#\/?/, "")
      .split("?")[0]
      .replace(/\/+$/, "") || "home";

  return aliases.get(path) || path;

}

// =============================================
// RESOLVE ROUTES
// =============================================

function resolve(path) {

  const panel = panelPattern.exec(path);

  // ===========================================
  // DASHBOARD
  // ===========================================

  if (panel) {

    return {
      name: "Dashboard",
      tab: panel[1] || "overview",
    };

  }

  // ===========================================
  // DYNAMIC PAGES
  // ===========================================

  const details = [

    [
      /^service\/([^/]+)$/,
      "ServiceDetails",
      "service",
    ],

    [
      /^project\/([^/]+)$/,
      "ProjectDetails",
      "project",
    ],

    [
      /^blog-post\/([^/]+)$/,
      "BlogDetails",
      "blog",
    ],

  ];

  for (const [pattern, name, nav] of details) {

    const match = pattern.exec(path);

    if (match) {

      return {
        name,
        nav,
        slug: match[1],
      };

    }

  }

  // ===========================================
  // PUBLIC PAGES
  // ===========================================

  return {
    name: routes.get(path),
    nav: path,
  };

}

// =============================================
// HEADER SCROLL
// =============================================

function syncScroll() {

  topBar.classList.toggle(
    "is-scrolled",
    window.scrollY > 24,
  );

}

// =============================================
// DISPLAY PAGE
// =============================================

function show(html, route, nav, standalone) {

  // ===========================================
  // CLEANUP PREVIOUS PAGE
  // ===========================================

  if (typeof dispose === "function") {
    dispose();
  }

  dispose = null;

  // ===========================================
  // CLOSE IMAGE VIEWER
  // ===========================================

  if (viewer?.open) {
    viewer.close();
  }

  // ===========================================
  // CURRENT PAGE
  // ===========================================

  document.body.dataset.page = route;

  // ===========================================
  // HEADER & FOOTER VISIBILITY
  // ===========================================

  topBar.hidden = end.hidden = standalone;

  // ===========================================
  // HEADER
  // ===========================================

  topBar.innerHTML = standalone
    ? ""
    : header(nav, fa);

  // ===========================================
  // MAIN CONTENT
  // ===========================================

  main.innerHTML = html;

  // ===========================================
  // FOOTER
  // ===========================================

  end.innerHTML = standalone
    ? ""
    : footer(fa);

  if (!standalone) {
    initFooter(end, fa);
  }

  // ===========================================
  // RESET SCROLL
  // ===========================================

  window.scrollTo(0, 0);

  syncScroll();

}

// =============================================
// RENDER PAGE
// =============================================

async function render() {

  // ===========================================
  // CANCEL PREVIOUS REQUEST
  // ===========================================

  request?.abort();

  request = new AbortController();

  const { signal } = request;

  // ===========================================
  // CURRENT PATH
  // ===========================================

  const path = currentPath();

  // ===========================================
  // APPLY LANGUAGE & DIRECTION
  // ===========================================

  const lang = applyLanguage();

  // ===========================================
  // PROTECTED DASHBOARD ROUTES
  // ===========================================

  const protectedRoute = isDashboardPath(path);
  let clientSession = null;

  if (protectedRoute && !isAuthenticated()) {
    redirectToLogin(path);
    return;
  }

  // ===========================================
  // AUTHENTICATED USER REDIRECT
  // ===========================================

  if (
    path === "login" &&
    isAuthenticated()
  ) {

    const target = new URLSearchParams(
      location.hash.split("?")[1],
    ).get("redirect");

    location.replace(
      "#/" +
      safeDashboardTarget(target),
    );

    return;

  }

  // ===========================================
  // RESOLVE PAGE
  // ===========================================

  const {
    name,
    nav,
    tab,
    slug,
  } = resolve(path);

  // ===========================================
  // STANDALONE PAGES
  // ===========================================

  const standalone =
    Boolean(tab) ||
    authPages.has(path);

  // ===========================================
  // PAGE LOADER
  // ===========================================

  const load = pages[
    "../pages/" + name + ".js"
  ];

  // ===========================================
  // GALLERY FALLBACK
  // ===========================================

  if (
    path === "gallery" &&
    !load
  ) {

    location.replace("#/project");

    return;

  }

  // ===========================================
  // LOAD PAGE
  // ===========================================

  try {

    // Validate the real session on protected navigation. The API core handles
    // an expired token with one refresh and one retry.
    if (protectedRoute) {
      try {
        clientSession = await getCurrentClient(signal);
      } catch (error) {
        if (signal.aborted) return;

        if (error?.status === 401 || error?.status === 403) {
          clearAccessToken();
          if (!signal.aborted) redirectToLogin(path);
          return;
        }

        // Do not display dashboard content on connection/server errors.
        throw error;
      }

      if (signal.aborted) return;
    }

    // =========================================
    // CHECK PAGE
    // =========================================

    if (!name || !load) {

      throw Object.assign(
        new Error("404"),
        {
          status: 404,
        },
      );

    }

    // =========================================
    // IMPORT PAGE MODULE
    // =========================================

    const page = await load();

    if (signal.aborted) {
      return;
    }

    // =========================================
    // LOADING STATE
    // =========================================

    if (typeof page.loading === "function") {

      show(
        page.loading(lang),
        path,
        nav,
        standalone,
      );

    }

    // =========================================
    // PAGE CONTENT
    // =========================================

    const html = await page.default({

      lang,

      signal,

      slug,

      ...(tab
        ? { tab }
        : {}),

      ...(path === "reset-password"
        ? { reset: true }
        : {}),

    });

    // =========================================
    // CHECK REQUEST STATUS
    // =========================================

    if (signal.aborted) {
      return;
    }

    // =========================================
    // DISPLAY CONTENT
    // =========================================

    show(
      html,
      path,
      nav,
      standalone,
    );

    // =========================================
    // PAGE INTERACTIONS
    // =========================================

    dispose = standalone
      ? page.mount?.(main, lang, { signal, clientSession })
      : interactions(main, fa);

  } catch (error) {

    // =========================================
    // CANCELLED REQUEST
    // =========================================

    if (signal.aborted) {
      return;
    }

    // =========================================
    // NOT FOUND
    // =========================================

    if (error?.status === 404) {

      show(
        NotFound({ lang }),
        "404",
        "404",
        false,
      );

      dispose = interactions(main, fa);

    } else {

      // =======================================
      // RENDER ERROR
      // =======================================

      console.error(
        "Page Render Error:",
        error,
      );

      const t = translator(fa, "main");

      show(
        `
          <section
            class="page-error"
            role="alert"
          >

            <p>
              ${t("couldNotLoadThisPage")}
            </p>

            <button
              type="button"
              class="action"
              id="retry"
            >
              ${t("retry")}
            </button>

          </section>
        `,
        path,
        nav,
        false,
      );

      // Retry button

      main
        .querySelector("#retry")
        ?.addEventListener(
          "click",
          render,
        );

    }

  }

  // ===========================================
  // DOCUMENT TITLE
  // ===========================================

  document.title =
    "ASMA — " +
    (
      main
        .querySelector("h1")
        ?.textContent
        ?.trim() ||
      document.body.dataset.page
    );

}

// =============================================
// CLOSE MOBILE MENU
// =============================================

function closeMenu() {

  topBar
    .querySelector("#links")
    ?.classList.remove("open");

  topBar
    .querySelector("#menu")
    ?.setAttribute(
      "aria-expanded",
      "false",
    );

}

// =============================================
// GLOBAL CLICK EVENTS
// =============================================

document.addEventListener(
  "click",
  ({ target }) => {

    if (!(target instanceof Element)) {
      return;
    }

    // =========================================
    // MOBILE MENU
    // =========================================

    const button = target.closest(
      "#header #menu",
    );

    if (button) {

      const open = topBar
        .querySelector("#links")
        ?.classList.toggle("open");

      button.setAttribute(
        "aria-expanded",
        String(Boolean(open)),
      );

      return;

    }

    // =========================================
    // CLOSE MOBILE MENU
    // =========================================

    closeMenu();

    // =========================================
    // LANGUAGE SWITCH
    // =========================================

    if (
      target.closest("#header #language, main .auth-page #language")
    ) {

      fa = !fa;

      try {

        localStorage.setItem(
          "asma-lang",
          fa ? "fa" : "en",
        );

      } catch {

        // Keep language in memory when
        // localStorage is unavailable.

      }

      render();

      return;

    }

    // =========================================
    // CONTACT FORM
    // =========================================

    if (
      target.closest("[data-contact-start]")
    ) {

      const form = main.querySelector(
        "#contact-form",
      );

      form?.scrollIntoView({

        block: "center",

        behavior: matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches
          ? "instant"
          : "smooth",

      });

      form
        ?.querySelector('[name="name"]')
        ?.focus({
          preventScroll: true,
        });

      return;

    }

    // =========================================
    // CURRENT PAGE SCROLL
    // =========================================

    if (
      location.hash &&
      target.closest("a")?.hash === location.hash
    ) {

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    }

  },
);

// =============================================
// ESCAPE KEY
// =============================================

document.addEventListener("keydown", (e) => {

  if (e.key === "Escape") {
    closeMenu();
  }

});

// =============================================
// RESPONSIVE MENU RESET
// =============================================

matchMedia(
  "(max-width: 1100px)",
).addEventListener(
  "change",
  closeMenu,
);

// =============================================
// HEADER SCROLL EVENT
// =============================================

window.addEventListener(
  "scroll",
  syncScroll,
  {
    passive: true,
  },
);

// =============================================
// ROUTER
// =============================================

window.addEventListener(
  "hashchange",
  render,
);

// =============================================
// AUTHENTICATION EVENTS
// =============================================

window.addEventListener("duna:auth-changed", () => {
  const authenticated = isAuthenticated();

  // Token refresh does not change sign-in state. Keep the current page intact.
  if (authenticated === lastAuthenticated) return;
  lastAuthenticated = authenticated;

  const path = currentPath();

  if (isDashboardPath(path) || path === "login") {
    render();
    return;
  }

  // Update only the header on public pages; preserve form/page state.
  if (!topBar.hidden) {
    const { nav } = resolve(path);
    topBar.innerHTML = header(nav ?? path, fa);
    syncScroll();
  }
});

// =============================================
// INITIALIZE APPLICATION
// =============================================

render();