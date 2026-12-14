import "../css/footer.css";

// Replace the sample contact details and profile URLs before launch.
const contact = {
  phone: "(888) 123 4560",
  tel: "8881234560",
  email: "info@example.com",
  profiles: [
    ["Dribbble", "https://dribbble.com/", "social-media-icon.svg"],
    ["Pinterest", "https://in.pinterest.com/", "social-media-icon-a199d6.svg"],
    ["Instagram", "https://www.instagram.com/", "social-media-icon-832c30.svg"],
    ["LinkedIn", "https://www.linkedin.com/", "social-media-icon-46fc42.svg"],
  ],
};

export default function footer(fa = false) {
  const t = (en, persian) => (fa ? persian : en);
  const social = contact.profiles
    .map(
      ([name, url, icon]) => `
    <a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name}">
      <img src="/images/${icon}" width="19" height="19" alt="" loading="lazy">
    </a>`,
    )
    .join("");

  return `
    <footer class="asma-footer">
      <div class="af-grid">
        <div class="af-intro">
          <a class="af-brand" href="#/home-one" dir="ltr" aria-label="${t("ASMA home", "خانه اسما")}">
            <svg width="36" height="40" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
              <path d="M2 38V17a16 16 0 0 1 32 0v21H2Z"/>
              <path d="M9 38V19a12.5 12.5 0 0 1 25 0M16 38V21a9 9 0 0 1 18 0M23 38V23a5.5 5.5 0 0 1 11 0"/>
            </svg>
            ASMA
          </a>
          <p>${t("Let’s create spaces elegant, timeless, and designed to inspire living", "با هم فضایی زیبا و ماندگار بسازیم که هر روز الهام‌بخش زندگی باشد.")}</p>
          <a class="af-cta" href="#/contact-one">
            ${t("Get in touch", "تماس با ما")}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M2 14 14 2M3 2h11v11"/>
            </svg>
          </a>
        </div>
        <dl class="af-info">
          <div>
            <dt>${t("Address", "نشانی")}</dt>
            <dd>${t("123 Riverbend, California 94025, USA", "آمریکا، کالیفرنیا، ریوربند، پلاک ۱۲۳، کد پستی ۹۴۰۲۵")}</dd>
          </div>
          <div>
            <dt>${t("Visit time", "ساعات مراجعه")}</dt>
            <dd>${t("Monday – Friday", "دوشنبه تا جمعه")}<br>${t("10:00 AM – 07:00 PM", "۱۰ صبح تا ۷ عصر")}</dd>
          </div>
          <div>
            <dt>${t("Get in touch", "راه‌های ارتباطی")}</dt>
            <dd>
              <a dir="ltr" href="tel:${contact.tel}">${contact.phone}</a><br>
              <a dir="ltr" href="mailto:${contact.email}">${contact.email}</a>
            </dd>
          </div>
          <div>
            <dt>${t("Follow us", "ما را دنبال کنید")}</dt>
            <dd class="af-social">${social}</dd>
          </div>
        </dl>
      </div>
      <div class="af-copy" dir="ltr">© ASMA Architecture</div>
    </footer>`;
}
