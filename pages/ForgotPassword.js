import { section } from "../code/language.js";
import { authPage, bindAuth } from "../components/auth.js";
const copy = section("forgotPassword");
import "../css/forgotPassword.css";

export default function ForgotPassword({ lang = "en", reset = false } = {}) {
  return authPage({
    lang,
    copy: reset ? copy[lang].reset : copy[lang],
    mode: reset ? "resetPassword" : "forgotPassword",
    fields: reset ? ["password", "confirm"] : ["email"],
  });
}

export function mount(root, lang) {
  const reset = !!root.querySelector(".auth-resetPassword");
  const text = reset ? copy[lang].reset : copy[lang];

  // Local preview only. No email, token exchange or account update.
  bindAuth(root, lang, text.result, (form, status) => {
    const next = document.createElement("a");
    next.className = "recovery-next";
    next.href = reset ? "#/login" : "#/reset-password";
    next.textContent = reset ? text.login : text.preview;
    status.append(next);
    if (reset) {
      form.reset();
      form.querySelectorAll(".auth-field, .auth-submit").forEach(el => el.remove());
    }
    next.focus();
  });
}
