import "../css/auth.css";

const words = {
  en: {
    name: "Full name",
    email: "Email address",
    phone: "Phone number (optional)",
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
    submitting: "Please wait…",
    requestFailed: "Something went wrong. Please try again.",
    referral_code: "Referral code (optional)",
invalidReferral: "Enter a valid 12-character referral code.",
  },
  fa: {
    name: "نام و نام خانوادگی",
    email: "آدرس ایمیل",
    phone: "شماره تماس (اختیاری)",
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
    submitting: "لطفاً کمی صبر کنید…",
    requestFailed: "خطایی رخ داد. دوباره تلاش کنید.",
    referral_code: "کد معرفی (اختیاری)",
invalidReferral: "کد معرفی ۱۲ کاراکتری معتبر وارد کنید.",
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

  const referral = key === "referral_code";

  const type = secret
    ? "password"
    : key === "email"
      ? "email"
      : key === "phone"
        ? "tel"
        : "text";

  const autocomplete = referral
    ? "off"
    : secret
      ? mode === "login"
        ? "current-password"
        : "new-password"
      : key === "email" && mode === "login"
        ? "username"
        : key === "phone"
          ? "tel"
          : key;

  const hint =
    key === "password" &&
    (mode === "register" || mode === "resetPassword");

  const attributes = key === "phone"
    ? 'maxlength="20"'
    : referral
      ? 'maxlength="12" autocapitalize="characters" spellcheck="false"'
      : "required";

  return `<div class="auth-field">

    <label for="auth-${key}">
      ${w[key]}
      ${hint ? `<small>${w.hint}</small>` : ""}
    </label>

    <div class="auth-control">

      <input
        id="auth-${key}"
        name="${key}"
        type="${type}"
        dir="${key === "name" ? "auto" : "ltr"}"
        autocomplete="${autocomplete}"
        aria-describedby="error-${key}"
        ${attributes}
        ${hint ? 'minlength="8"' : ""}
      >

      ${
        secret
          ? `<button
              type="button"
              class="auth-eye"
              aria-label="${w.show} · ${w[key]}"
              aria-controls="auth-${key}"
              aria-pressed="false"
            >${eye}</button>`
          : ""
      }

    </div>

    <small id="error-${key}" class="auth-error" hidden></small>

  </div>`;
}

export function authPage({ lang, copy, mode, fields }) {
  const w = words[lang],
    fa = lang === "fa";
  return `<section class="auth-page auth-${mode}">
    <div class="auth-photo">
      <a href="#/home" class="auth-logo" dir="ltr" aria-label="ASMA">
        <svg width="35" height="40" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
          <path d="M2 38V17a16 16 0 0 1 32 0v21H2Z"/>
          <path d="M9 38V19a12.5 12.5 0 0 1 25 0M16 38V21a9 9 0 0 1 18 0M23 38V23a5.5 5.5 0 0 1 11 0"/>
        </svg> ASMA
      </a>
    </div>
    <div class="auth-panel">
      <div class="auth-top">
        <a href="#/home">${arrow} ${w.home}</a>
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
          <p class="auth-status" role="status">${["login", "register", "forgotPassword", "resetPassword"].includes(mode) ? "" : w.warning}</p>
        </form>
        <p class="auth-switch">${copy.prompt} <a href="${mode === "login" ? "#/register" : "#/login"}">${copy.link}</a></p>
      </div>
    </div>
  </section>`;
}

// Backward-compatible: existing preview-only forms can keep passing result.
// The optional fourth argument is the real asynchronous submit handler.
export function bindAuth(root, lang, result, onSubmit) {
  const form = root.querySelector(".auth-form");
  if (!form) return;
  const w = words[lang];
  const status = form.querySelector(".auth-status");
  const inputs = [...form.querySelectorAll("input")];
  const submit = form.querySelector('[type="submit"]');
  const register = !!form.elements.namedItem("confirm");
  const isConnectedForm = typeof onSubmit === "function";
  let pending = false;

function validate(input) {
  const value = input.value;
  let message = "";

  if (input.required && !value.trim()) {
    message = w.required;
  }

  else if (
    input.type === "email" &&
    input.validity.typeMismatch
  ) {
    message = w.invalid;
  }

  else if (
    input.name === "referral_code" &&
    value.trim() &&
    !/^[A-F0-9]{12}$/i.test(value.trim())
  ) {
    message = w.invalidReferral;
  }

  else if (
    register &&
    input.name === "password" &&
    value.length < 8
  ) {
    message = w.short;
  }

  else if (
    input.name === "confirm" &&
    value !== form.elements.namedItem("password").value
  ) {
    message = w.mismatch;
  }

  input.setAttribute("aria-invalid", String(!!message));

  const error = form.querySelector("#error-" + input.name);

  if (error) {
    error.textContent = message;
    error.hidden = !message;
  }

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
    if (!pending) {
      status.textContent = isConnectedForm ? "" : w.warning;
      status.style.color = "";
    }
    if (event.target.getAttribute("aria-invalid") === "true")
      validate(event.target);
    if (
      register &&
      event.target.name === "password" &&
      form.elements.namedItem("confirm").value
    )
      validate(form.elements.namedItem("confirm"));
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || form.dataset.authComplete === "true") return;

    const invalid = inputs.filter((input) => !validate(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    if (!isConnectedForm) {
      // Keep other, not-yet-connected preview forms working as before.
      status.textContent = result;
      return;
    }

    pending = true;
    submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.style.color = "";
    status.textContent = w.submitting;

    try {
      await onSubmit(form, status);
    } catch {
      status.textContent = w.requestFailed;
      status.style.color = "#b42318";
    } finally {
      pending = false;
      submit.disabled = form.dataset.authComplete === "true";
      form.removeAttribute("aria-busy");
    }
  });

  submit.disabled = false;
}
