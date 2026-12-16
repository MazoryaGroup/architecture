import { translator } from "./language.js";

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
    home: "Home",
    about: "About",
    service: "Services",
    project: "Projects",
    blog: "Blog",
    contact: "Contact",
    gallery: "Gallery",
    faq: "Faq",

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

let fa = localStorage.getItem("asma-lang") === "fa";

let request;
let dispose;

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

  // Dashboard

  if (panel) {
    return {
      name: "Dashboard",
      tab: panel[1] || "overview",
    };
  }

  // Dynamic pages

  const details = [
    [
      /^service\/([a-z0-9-]+)$/,
      "ServiceDetails",
      "service",
    ],

    [
      /^project\/([a-z0-9_-]+)$/i,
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

  // Public pages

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
  // Cleanup previous page

  if (typeof dispose === "function") {
    dispose();
  }

  dispose = null;

  // Close image viewer

  if (viewer?.open) {
    viewer.close();
  }

  // Current page

  document.body.dataset.page = route;

  // Header and footer visibility

  topBar.hidden = end.hidden = standalone;

  // Header

  topBar.innerHTML = standalone
    ? ""
    : header(nav, fa);

  // Main content

  main.innerHTML = html;

  // Footer

  end.innerHTML = standalone
    ? ""
    : footer(fa);

  if (!standalone) {
    initFooter(end, fa);
  }

  // Reset scroll

  window.scrollTo(0, 0);

  syncScroll();
}

// =============================================
// RENDER PAGE
// =============================================

async function render() {
  // Cancel previous request

  request?.abort();

  request = new AbortController();

  const { signal } = request;

  const path = currentPath();

  const lang = fa ? "fa" : "en";

  // ===========================================
  // DOCUMENT LANGUAGE
  // ===========================================

  document.documentElement.lang = lang;

  document.documentElement.dir = fa
    ? "rtl"
    : "ltr";

  const labels = translator(lang, "viewer");

  for (const key of ["dismiss", "prev", "next"]) {
    viewer
      ?.querySelector("." + key)
      ?.setAttribute("aria-label", labels(key));
  }

  // ===========================================
  // PROTECTED DASHBOARD ROUTES
  // ===========================================

  if (
    (
      path === "dashboard" ||
      path.startsWith("dashboard/")
    ) &&
    !isAuthenticated()
  ) {
    show("", "login", "login", true);

    location.replace(
      "#/login?redirect=" +
      encodeURIComponent(path),
    );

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
      (
        panelPattern.test(target)
          ? target
          : "dashboard"
      ),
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

  const standalone =
    Boolean(tab) ||
    authPages.has(path);

  const load = pages[
    "../pages/" + name + ".js"
  ];

  // ===========================================
  // GALLERY FALLBACK
  // ===========================================

  if (path === "gallery" && !load) {
    location.replace("#/project");

    return;
  }

  // ===========================================
  // LOAD PAGE
  // ===========================================

  try {
    if (!name || !load) {
      throw Object.assign(
        new Error("404"),
        {
          status: 404,
        },
      );
    }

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
      ? page.mount?.(main, lang)
      : interactions(main, fa);

  } catch (error) {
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

      main
        .querySelector("#retry")
        ?.addEventListener("click", render);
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
    ?.setAttribute("aria-expanded", "false");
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

    closeMenu();

    // =========================================
    // LANGUAGE SWITCH
    // =========================================

    if (
      target.closest("#header #language")
    ) {
      fa = !fa;

      localStorage.setItem(
        "asma-lang",
        fa ? "fa" : "en",
      );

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
).addEventListener("change", closeMenu);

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

window.addEventListener(
  "asma:auth-changed",
  render,
);

// =============================================
// INITIALIZE APPLICATION
// =============================================

render();