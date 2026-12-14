import { section } from "../code/language.js";
import "../css/contact.css";
const mock = section("contact");

const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function options(items) {
  return items
    .map(
      ({ value, label }, i) =>
        `<option value="${escape(value)}" ${i === 0 ? "disabled selected" : ""}>${escape(label)}</option>`,
    )
    .join("");
}

export default function Contact({ lang = "en" } = {}) {
  const data = mock[lang === "fa" ? "fa" : "en"];
  const copy = Object.fromEntries(
    Object.entries(data)
      .filter(([, v]) => typeof v === "string")
      .map(([k, v]) => [k, escape(v)]),
  );
  return `<section class="hero-v6">
  <div class="blockcontainer container ui-container">
    <div class="vflex hero-v6-main-wrapper desktop-text-center">
      <div class="hflex tag-wrapper gap-md">
        <div class="hflex tag-icon"><img alt="" loading="lazy" src="/images/star-icon-789cdb.svg" /></div>
        <div class="sub-text text-color-white">${copy.label}</div>
      </div>
      <h1 class="gap-off gap-tiny text-color-white">${copy.title}</h1>
      <div>
        <button type="button" class="button-v1 variant-7 radius-xs overflow-hidden ui-inline-block" data-contact-start aria-controls="contact-form">
          <div class="vflex button-v1-icon-wrapper overflow-hidden">
            <img alt="" class="button-arrow-v1" loading="lazy" src="/images/arrow.svg" />
            <img alt="" class="button-arrow-v2" loading="lazy" src="/images/button-arrow.svg" />
          </div>
          <div class="vflex button-v1-text-wrapper overflow-hidden">
            <div class="button-text top-text variant-7">${copy.start}</div>
            <div aria-hidden="true" class="button-text bottom-text variant-7">${copy.start}</div>
          </div>
          <div class="button-circle variant-7 radius-l"></div>
        </button>
      </div>
      <div class="blur-v5"></div>
    </div>
  </div>
  <div class="hero-v6-image-wrapper">
    <img
      alt=""
      class="hero-v6-main-image variant-13"
      sizes="(max-width: 3840px) 100vw, 3840px"
      src="/images/contact-three-hero-image.webp"
      srcset="
        /images/contact-three-hero-image-p-500.webp   500w,
        /images/contact-three-hero-image-p-800.webp   800w,
        /images/contact-three-hero-image-p-1080.webp 1080w,
        /images/contact-three-hero-image-p-1600.webp 1600w,
        /images/contact-three-hero-image-p-2000.webp 2000w,
        /images/contact-three-hero-image.webp        3832w
      "
    />
  </div>
  <div class="vflex overlay-v4 variant-13"></div>
</section>
<section class="contact-details">
  <div class="blockcontainer container ui-container">
    <div class="grid contact-top-cards">
      <div class="vflex contact-card radius-xs desktop-text-center">
        <div class="contact-card-icon">
          <img alt="" loading="lazy" src="/images/contact-icon.svg" />
        </div>
        <div class="vflex contact-card-text-wrapper align-center">
          <div class="h5-heading">${copy.call}</div>
          <a dir="ltr" href="tel:${copy.tel}">${copy.phone}</a>
        </div>
      </div>
      <div class="vflex contact-card radius-xs desktop-text-center">
        <div class="contact-card-icon"><img alt="" loading="lazy" src="/images/mail-icon.svg" /></div>
        <div class="vflex contact-card-text-wrapper align-center">
          <div class="h5-heading">${copy.emailLabel}</div>
          <a dir="ltr" href="mailto:${copy.email}">${copy.email}</a>
        </div>
      </div>
      <div class="vflex contact-card radius-xs desktop-text-center">
        <div class="contact-card-icon">
          <img alt="" loading="lazy" src="/images/location-icon.svg" />
        </div>
        <div class="vflex contact-card-text-wrapper align-center">
          <div class="h5-heading">${copy.find}</div>
          <div>${copy.address}</div>
        </div>
      </div>
    </div>
    <div class="hflex contact-details-main-wrapper">
      <div class="contact-details-left radius-xs overflow-hidden">
        <div class="card-cover-wrap">
          <div class="card-cover"></div>
          <div class="card-cover"></div>
          <div class="card-cover"></div>
          <div class="card-cover"></div>
          <div class="card-cover"></div>
        </div>
        <img
          alt=""
          loading="lazy"
          sizes="(max-width: 767px) 100vw, (max-width: 991px) 728px, 940px"
          src="/images/contact-three-image.webp"
          srcset="
            /images/contact-three-image-p-500.webp   500w,
            /images/contact-three-image-p-800.webp   800w,
            /images/contact-three-image-p-1080.webp 1080w,
            /images/contact-three-image.webp        1292w
          "
        />
      </div>
      <div class="vflex contact-form-box radius-xs contact-form-box-v2">
        <div class="vflex contact-title-box">
          <h2 class="gap-off gap-tiny">${copy.formTitle}</h2>
          <p class="gap-off gap-s">
            ${copy.description}
          </p>
        </div>
        <div class="contact-form-v1-main ui-form">
          <form id="contact-form" class="contact-v1-body inquiry">
            <div class="vflex form-field-main-box">
              <div class="hflex form-field-wrapper-v1">
                <input
                  aria-label="${copy.name}"
                  class="text-field ui-input"
                  maxlength="256"
                  name="name" autocomplete="name" pattern=".*\\S.*"
                  placeholder="${copy.name}"
                  required=""
                  type="text"
                />
                <input
                  aria-label="${copy.phoneLabel}"
                  class="text-field ui-input"
                  maxlength="256"
                  name="phone" autocomplete="tel" dir="ltr"
                  placeholder="${copy.phoneLabel}"
                  required=""
                  type="tel"
                />
              </div>
              <div class="hflex form-field-wrapper-v1">
                <input
                  aria-label="${copy.emailField}"
                  class="text-field ui-input"
                  maxlength="256"
                  name="email" autocomplete="email" dir="ltr"
                  placeholder="${copy.emailField}"
                  required=""
                  type="email"
                />
                <select aria-label="${escape(data.types[0].label)}" class="select-field ui-select" name="project-type" required="">
                  ${options(data.types)}
                </select>
              </div>
              <div class="hflex form-field-wrapper-v1">
                <select aria-label="${escape(data.budgets[0].label)}" class="select-field ui-select" name="budget-range" required="">
                  ${options(data.budgets)}
                </select>
              </div>
              <div class="hflex form-field-wrapper-v1">
                <textarea
                  aria-label="${copy.message}"
                  class="text-area-v1 ui-input"
                  maxlength="5000"
                  name="message"
                  placeholder="${copy.message}"
                ></textarea>
              </div>
            </div>
            <div class="vflex submit-button-wrapper">
              <div class="button-v1 radius-xs overflow-hidden">
                <div class="vflex button-v1-icon-wrapper overflow-hidden">
                  <img alt="" class="button-arrow-v1" loading="lazy" src="/images/button-arrow.svg" />
                  <img alt="" class="button-arrow-v2" loading="lazy" src="/images/arrow.svg" />
                </div>
                <div class="vflex button-v1-text-wrapper overflow-hidden">
                  <div class="button-text top-text">${copy.submit}</div>
                  <div aria-hidden="true" class="button-text bottom-text">${copy.submit}</div>
                </div>
                <div class="button-circle radius-l"></div>
                <input
                  aria-label="${copy.submit}"
                  class="submit-button ui-button"
                  
                  type="submit"
                  value="${copy.submit}"
                />
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</section>`;
}
