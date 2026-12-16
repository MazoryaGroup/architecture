import "../css/footer.css";
import en from "../lang/en.json";
import fa from "../lang/fa.json";

const icons = {
  instagram: `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.6">
      <rect x="3" y="3" width="18" height="18" rx="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="1"
              fill="currentColor" stroke="none"/>
    </svg>
  `,

  linkedin: `
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3H5a2 2 0 0 0-2 2v14
        a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5
        a2 2 0 0 0-2-2ZM8.5 18H6V9h2.5ZM7.25
        7.8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1
        0 3ZM18 18h-2.5v-4.5c0-1.2-.5-2-1.6-2
        -1.2 0-1.9.8-1.9 2V18H9.5V9H12v1.2
        a3.1 3.1 0 0 1 2.7-1.4c2.1 0 3.3
        1.4 3.3 4Z"/>
    </svg>
  `,

  pinterest: `
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.6 19.3
        c-.1-1.6 0-2.2.3-3.5l1.3-5.5
        s-.3-.7-.3-1.7c0-1.6.9-2.8 2-2.8
        1 0 1.4.7 1.4 1.5 0 1-.6 2.4-.9 3.8
        -.3 1.2.6 2.1 1.7 2.1
        2 0 3.4-2.6 3.4-5.5
        0-2.2-1.5-3.9-4.3-3.9
        -3.1 0-5.1 2.3-5.1 4.9
        0 .9.3 1.6.7 2.1l-.3 1.1
        c-.1.2-.3.3-.5.2
        -1.4-.6-2-2.1-2-3.8
        0-2.9 2.4-6.4 7.3-6.4
        3.9 0 6.5 2.8 6.5 5.8
        0 4-2.2 7-5.5 7
        -1.1 0-2.1-.6-2.5-1.3
        l-.7 2.8c-.3 1.2-.8 2.4-1.4 3.4
        A10 10 0 1 0 12 2Z"/>
    </svg>
  `,

  arrow: `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.6"
         stroke-linecap="round"
         stroke-linejoin="round">
      <path d="M4 12h15M13 6l6 6-6 6"/>
    </svg>
  `,

  external: `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.5"
         stroke-linecap="round"
         stroke-linejoin="round">
      <path d="M7 17 17 7M7 7h10v10"/>
    </svg>
  `,
};

const socialLinks = [
  {
    name: "Instagram",
    url: "https://www.instagram.com/",
    icon: icons.instagram,
  },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/",
    icon: icons.linkedin,
  },
  {
    name: "Pinterest",
    url: "https://www.pinterest.com/",
    icon: icons.pinterest,
  },
];

const pageLinks = [
  { key: "home", url: "#/home-one" },
  { key: "about", url: "#/about-one" },
  { key: "projects", url: "#/project" },
  { key: "blog", url: "#/blog-one" },
  { key: "contact", url: "#/contact-one" },
];

const serviceLinks = [
  { key: "architecture", url: "#/service-one" },
  { key: "interior", url: "#/service-one" },
  { key: "ai", url: "#/service-one" },
  { key: "visualization", url: "#/service-one" },
  { key: "consultation", url: "#/contact-one" },
];

export default function footer(isFa = false) {
  const t = (isFa ? fa : en).footer;

  return `
    <footer class="asma-footer"
            dir="${isFa ? "rtl" : "ltr"}">

      <div class="af-container">

        <div class="af-grid">

          <!-- BRAND -->
          <div class="af-brand">

            <a href="#/home-one"
               class="af-logo"
               aria-label="ASMA">
              ASMA
            </a>

            <span class="af-brand-label">
              ${t.brandLabel}
            </span>

            <p class="af-brand-description">
              ${t.brandLine1}<br>
              ${t.brandLine2}
            </p>

          </div>

          <!-- PAGES -->
          <nav class="af-column"
               aria-label="${t.pagesTitle}">

            <h3 class="af-title">
              ${t.pagesTitle}
            </h3>

            <ul class="af-links">
              ${pageLinks.map((item) => `
                <li>
                  <a href="${item.url}">
                    ${t.pages[item.key]}
                  </a>
                </li>
              `).join("")}
            </ul>

          </nav>

          <!-- SERVICES -->
          <nav class="af-column"
               aria-label="${t.servicesTitle}">

            <h3 class="af-title">
              ${t.servicesTitle}
            </h3>

            <ul class="af-links">
              ${serviceLinks.map((item) => `
                <li>
                  <a href="${item.url}">
                    ${t.services[item.key]}
                  </a>
                </li>
              `).join("")}
            </ul>

          </nav>

          <!-- WHITELIST -->
          <div class="af-whitelist">

            <h3 class="af-whitelist-title">
              ${t.whitelist.title}
            </h3>

            <p class="af-whitelist-description">
              ${t.whitelist.description}
            </p>

            <form class="af-form"
                  id="af-whitelist-form">

              <div class="af-input-wrapper">

                <input
                  type="email"
                  name="email"
                  dir="ltr"
                  placeholder="${t.whitelist.placeholder}"
                  aria-label="${t.whitelist.placeholder}"
                  autocomplete="email"
                  maxlength="254"
                  required
                >

                <button
                  type="submit"
                  class="af-submit"
                  aria-label="${t.whitelist.submit}"
                >
                  ${icons.arrow}
                </button>

              </div>

              <span class="af-form-note">
                ${t.whitelist.note}
              </span>

              <p class="af-form-feedback"
                 role="status"
                 aria-live="polite"></p>

            </form>

          </div>

        </div>

        <!-- BOTTOM BAR -->
        <div class="af-bottom">

          <div class="af-copyright">
            © ${new Date().getFullYear()} ASMA.
            ${t.copyright}
          </div>

          <div class="af-social">

            ${socialLinks.map((item) => `
              <a href="${item.url}"
                 target="_blank"
                 rel="noopener noreferrer"
                 aria-label="${item.name}"
                 title="${item.name}">
                ${item.icon}
              </a>
            `).join("")}

          </div>

          <div class="af-credit">

            <a href="https://mazoryagroup.com/"
               target="_blank"
               rel="noopener noreferrer">

              <span>${t.developed}</span>
              <strong>Mazorya Group</strong>
              ${icons.external}

            </a>

          </div>

        </div>

      </div>

    </footer>
  `;
}

export function initFooter(root, isFa = false) {
  const t = (isFa ? fa : en).footer;
  const form = root.querySelector("#af-whitelist-form");

  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const feedback = form.querySelector(
      ".af-form-feedback"
    );

    // TODO: Connect to Laravel whitelist API.

    feedback.textContent = t.whitelist.unavailable;
    feedback.classList.add("is-visible");
  });
}