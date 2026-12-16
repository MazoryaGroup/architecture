import { section } from "../code/language.js";
import "../css/contact.css";

const contact = section("contact");
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[ch]);

function icon(path) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}
const arrow = icon("M4 20 20 4M5 4h15v15");

export default function Contact({ lang = "en" } = {}) {
  const fa = lang === "fa";
  const data = contact[fa ? "fa" : "en"];
  const c = key => escape(data[key]);
  const label = key => escape(String(data[key] ?? "").replace(/\s*\*\s*$/, ""));
  const types = data.types.filter(item => item.value);
  const budgets = data.budgets.filter(item => item.value);
  const budgetTitle = escape(data.budgets[0].label);
  const typeTitle = escape(data.types[0].label);
  const field = (key, name, type, auto) => `
    <label class="ac-field">
      <input type="${type}" name="${name}" required maxlength="256" placeholder=" "
        autocomplete="${auto}" ${type === "text" ? 'pattern=".*\\S.*"' : 'dir="ltr"'}>
      <span>${label(key)} *</span>
    </label>`;
  return `<div class="ac" dir="${fa ? "rtl" : "ltr"}">
    <section class="ac-cover">
      <div class="ac-kicker">${c("label")}</div>
      <h1>${c("title")}</h1>
      <p>${c("description")}</p>
      <button type="button" aria-controls="contact-form" data-contact-start aria-label="${c("start")}">
        ${icon("M12 3v18m-7-7 7 7 7-7")}
      </button>
    </section>
    <div class="ac-body">
      <section>
        <h2 id="ac-heading">${c("formTitle")}</h2>
        <form class="inquiry ac-form" id="contact-form" aria-labelledby="ac-heading" method="post">
          <fieldset>
            <legend>${typeTitle}</legend>
            <div class="ac-options">
              ${types.map(({value, label}, i) => `
                <label>
                  <input type="radio" name="project-type" value="${escape(value)}" required ${i === 0 ? "checked" : ""}>
                  <span>${escape(label)} ${icon("M5 12l5 5L20 7")}</span>
                </label>`).join("")}
            </div>
          </fieldset>
          <div class="ac-fields">
            ${field("name", "name", "text", "name")}
            ${field("phoneLabel", "phone", "tel", "tel")}
            ${field("emailField", "email", "email", "email")}
            <label class="ac-field ac-budget">
              <select name="budget-range" aria-label="${budgetTitle}" required>
                <option value="" selected disabled>${budgetTitle} *</option>
                ${budgets.map(b => `<option value="${escape(b.value)}">${escape(b.label)}</option>`).join("")}
              </select>
              ${icon("m5 9 7 7 7-7")}
            </label>
            <label class="ac-field ac-message">
              <textarea name="message" rows="1" maxlength="5000" placeholder=" "></textarea>
              <span>${c("message")}</span>
            </label>
          </div>
          <button type="submit" class="ac-send">${c("submit")} ${arrow}</button>
          <output role="status" aria-live="polite"></output>
        </form>
      </section>
      <aside>
        <h2>${c("direct") || c("label")}</h2>
        <a href="tel:${c("tel")}"><span>${c("call")}</span><bdi dir="ltr">${c("phone")}</bdi>${arrow}</a>
        <a href="mailto:${c("email")}"><span>${c("emailLabel")}</span><bdi dir="ltr">${c("email")}</bdi>${arrow}</a>
        <address><span>${c("find")}</span>${c("address")}</address>
        <div class="ac-mark" aria-hidden="true"></div>
      </aside>
    </div>
  </div>`;
}
