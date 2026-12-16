import { section } from "../code/language.js";
import { authPage, bindAuth } from "../components/auth.js";
import { setHeaderAuth } from "../components/header.js";

import "../css/login.css";

const copy = section("login");

// =============================================
// LOGIN PAGE
// =============================================

export default function Login({ lang = "en" } = {}) {
  return authPage({
    lang,
    copy: copy[lang],
    mode: "login",
    fields: ["email", "password"],
  });
}

// =============================================
// LOGIN HANDLER
// =============================================

export function mount(root, lang) {
  const fa = lang === "fa";

  bindAuth(
    root,
    lang,
    copy[lang].result,
    (form, status) => {

      // Development only
      if (!import.meta.env.DEV) return;

      const email = form.elements
        .namedItem("email")
        .value
        .trim()
        .toLowerCase();

      const password = form.elements
        .namedItem("password")
        .value;

      // Demo account
      if (
        email === "demo@asma.test" &&
        password === "12345678"
      ) {
        status.textContent = fa
          ? "ورود موفقیت‌آمیز بود."
          : "Login successful.";

        status.style.color = "#173f35";

        setHeaderAuth(true);

        return;
      }

      // Invalid credentials
      status.textContent = fa
        ? "ایمیل یا رمز عبور اشتباه است."
        : "Incorrect email or password.";

      status.style.color = "#b42318";
    }
  );
}