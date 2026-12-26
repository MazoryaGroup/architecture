import { section } from "../code/language.js";
import { loginClient } from "../code/api.js";
import { authPage, bindAuth } from "../components/auth.js";

import "../css/login.css";

const copy = section("login");

export default function Login({ lang = "en" } = {}) {
  return authPage({
    lang,
    copy: copy[lang],
    mode: "login",
    fields: ["email", "password"],
  });
}

export function mount(root, lang) {
  const fa = lang === "fa";

  bindAuth(root, lang, copy[lang].result, async (form, status) => {
    const email = form.elements
      .namedItem("email")
      .value
      .trim()
      .toLowerCase();

    const password = form.elements.namedItem("password").value;

    try {
      await loginClient(email, password);
    } catch (error) {
      const code = error?.status;

      status.textContent = code === 401 || code === 403
        ? (fa ? "ایمیل یا رمز عبور اشتباه است، یا حساب غیرفعال است." : "Incorrect credentials or inactive account.")
        : code === 429
          ? (fa ? "تعداد تلاش‌ها زیاد است. کمی صبر کنید." : "Too many attempts. Please wait.")
          : code === 422
            ? (fa ? "اطلاعات ورود معتبر نیست." : "Invalid login details.")
            : code === 0
              ? (fa ? "ارتباط با سرور برقرار نشد." : "Unable to connect to the server.")
              : (fa ? "ورود انجام نشد. دوباره تلاش کنید." : "Unable to sign in. Please try again.");

      status.style.color = "#b42318";
      return;
    }

    status.textContent = fa ? "ورود موفقیت‌آمیز بود." : "Login successful.";
    status.style.color = "#173f35";

    // The router handles duna:auth-changed and preserves a validated redirect.
    // Fallback in case this form is mounted outside its normal router.
    if (form.isConnected && /^#\/?login(?:\?|$)/.test(window.location.hash)) {
      const target = new URLSearchParams(
        window.location.hash.split("?")[1] || "",
      ).get("redirect");
      const valid = typeof target === "string" &&
        /^dashboard(?:\/[a-z0-9-]+)?$/.test(target);
      window.location.replace("#/" + (valid ? target : "dashboard"));
    }
  });
}
