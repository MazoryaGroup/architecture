import "../css/auth.css";

const words = {
  en: {
    name: "Full name",
    email: "Email address",
    newPassword: "New password",
    password: "Password",
    confirm: "Confirm password",
    show: "Show password",
    hide: "Hide password",
    home: "Back to home",
    language: "Switch to Persian",
    warning: "Preview only. Use sample details.",
    hint: "At least 8 characters",
    required: "Please fill in this field.",
    invalid: "Enter a valid email address.",
    short: "Use at least 8 characters.",
    mismatch: "Passwords do not match.",
  },
  fa: {
    name: "نام و نام خانوادگی",
    email: "آدرس ایمیل",
    newPassword: "رمز عبور جدید",
    password: "رمز عبور",
    confirm: "تکرار رمز عبور",
    show: "نمایش رمز عبور",
    hide: "پنهان کردن رمز عبور",
    home: "بازگشت به خانه",
    language: "تغییر زبان به انگلیسی",
    warning: "نسخه‌ی نمایشی است. از اطلاعات آزمایشی استفاده کنید.",
    hint: "حداقل ۸ کاراکتر",
    required: "این قسمت را پر کنید.",
    invalid: "یک آدرس ایمیل معتبر وارد کنید.",
    short: "رمز عبور باید حداقل ۸ کاراکتر باشد.",
    mismatch: "رمز عبور و تکرار آن یکسان نیستند.",
  },
};
const icon = (path, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const eye = icon(
  '<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="auth-slash" d="M3 3l18 18"/>',
);
const arrow = icon('<path d="M3 12h18m-7-7 7 7-7 7"/>');
const globe = icon(
  '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.3" ry="10"/><path d="M2 12h20"/>',
  17,
);

function field(key, mode, w) {
  const secret = key === "password" || key === "confirm";
  const type = secret ? "password" : key === "email" ? "email" : "text";
  const autocomplete = secret
    ? mode === "login"
      ? "current-password"
      : "new-password"
    : key === "email" && mode === "login"
      ? "username"
      : key;
  const hint = key === "password" && mode !== "login";
  return `<div class="auth-field">
    <label for="auth-${key}">${w[key]}${hint ? `<small>${w.hint}</small>` : ""}</label>
    <div class="auth-control">
      <input id="auth-${key}" name="${key}" type="${type}" dir="${key === "name" ? "auto" : "ltr"}" autocomplete="${autocomplete}" aria-describedby="error-${key}" required ${hint ? 'minlength="8"' : ""}>
      ${secret ? `<button type="button" class="auth-eye" aria-label="${w.show} · ${w[key]}" aria-controls="auth-${key}" aria-pressed="false">${eye}</button>` : ""}
    </div>
    <small id="error-${key}" class="auth-error" hidden></small>
  </div>`;
}

function labels(lang, reset) {
  const w = words[lang];
  return reset ? { ...w, password: w.newPassword } : w;
}

export function authPage({ lang, copy, mode, fields }) {
  const w = labels(lang, mode === "resetPassword"),
    fa = lang === "fa";
  return `<section class="auth-page auth-${mode}">
    <div class="auth-photo">
      <a href="#/home-one" class="auth-logo" dir="ltr" aria-label="ASMA">
        <svg width="35" height="40" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
          <path d="M2 38V17a16 16 0 0 1 32 0v21H2Z"/>
          <path d="M9 38V19a12.5 12.5 0 0 1 25 0M16 38V21a9 9 0 0 1 18 0M23 38V23a5.5 5.5 0 0 1 11 0"/>
        </svg> ASMA
      </a>
    </div>
    <div class="auth-panel">
      <div class="auth-top">
        <a href="#/home-one">${arrow} ${w.home}</a>
        <button id="language" type="button" lang="${fa ? "en" : "fa"}" aria-label="${w.language}">${globe} ${fa ? "EN" : "فارسی"}</button>
      </div>
      <div class="auth-body">
        <div class="auth-accent"></div>
        <h1>${copy.title}</h1>
        <p class="auth-intro">${copy.intro}</p>
        <form class="auth-form" method="post" novalidate>
          ${fields.map((key) => field(key, mode, w)).join("")}
          ${copy.forgot ? `<a class="auth-forgot" href="#/forgot-password">${copy.forgot}</a>` : ""}
          <button type="submit" class="auth-submit" disabled>${copy.submit}${arrow}</button>
          <p class="auth-status" role="status">${w.warning}</p>
        </form>
        <p class="auth-switch">${copy.prompt} <a href="${mode === "login" ? "#/register" : mode === "resetPassword" ? "#/forgot-password" : "#/login"}">${copy.link}</a></p>
      </div>
    </div>
  </section>`;
}

export function bindAuth(root, lang, result, onValid) {
  const form = root.querySelector(".auth-form"),
    w = labels(lang, !!form.closest(".auth-resetPassword"));
  const status = form.querySelector(".auth-status");
  const inputs = [...form.querySelectorAll("input")];
  const hasConfirmation = !!form.elements.namedItem("confirm");
  function validate(input) {
    const value = input.value;
    let message = "";
    if (!value.trim()) message = w.required;
    else if (input.type === "email" && input.validity.typeMismatch)
      message = w.invalid;
    else if (hasConfirmation && input.name === "password" && value.length < 8)
      message = w.short;
    else if (
      input.name === "confirm" &&
      value !== form.elements.namedItem("password").value
    )
      message = w.mismatch;
    input.setAttribute("aria-invalid", String(!!message));
    const error = form.querySelector("#error-" + input.name);
    error.textContent = message;
    error.hidden = !message;
    return !message;
  }
  form.addEventListener("click", (event) => {
    const button = event.target.closest(".auth-eye");
    if (!button) return;
    const input = button.previousElementSibling;
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.setAttribute("aria-pressed", String(reveal));
    button.setAttribute(
      "aria-label",
      (reveal ? w.hide : w.show) + " · " + w[input.name],
    );
  });
  form.addEventListener("input", (event) => {
    status.textContent = w.warning;
    if (event.target.getAttribute("aria-invalid") === "true")
      validate(event.target);
    if (
      hasConfirmation &&
      event.target.name === "password" &&
      form.elements.namedItem("confirm").value
    )
      validate(form.elements.namedItem("confirm"));
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = inputs.filter((input) => !validate(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    // Local form demo. Never persist credentials or create a session.
    status.textContent = result;
    onValid?.(form, status);
  });
  form.querySelector('[type="submit"]').disabled = false;
}
