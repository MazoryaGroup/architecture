import { section } from "../code/language.js";
import { registerClient } from "../code/api.js";
import { authPage, bindAuth } from "../components/auth.js";
import "../css/register.css";

const copy = section("register");

export default function Register({ lang = "en" } = {}) {
  return authPage({
    lang,
    copy: copy[lang],
    mode: "register",

    fields: [
      "name",
      "email",
      "phone",
      "password",
      "confirm",
      "referral_code",
    ],
  });
}

export function mount(root, lang) {
  const fa = lang === "fa";

  const query = new URLSearchParams(
    location.hash.split("?")[1] || ""
  );

  const referralCodes = query.getAll("ref");

  const referralInput = root.querySelector(
    'input[name="referral_code"]'
  );

  if (referralInput && referralCodes.length === 1) {

    const code = referralCodes[0].trim().toUpperCase();

    if (/^[A-F0-9]{12}$/.test(code)) {
      referralInput.value = code;
    }
  }

  bindAuth(root, lang, copy[lang].result, async (form, status) => {

    const value = key =>
      form.elements.namedItem(key)?.value ?? "";

    try {

      await registerClient({

        name: value("name").trim(),

        email: value("email").trim().toLowerCase(),

        phone: value("phone").trim(),

        password: value("password"),

        password_confirmation: value("confirm"),

        locale: lang,

        referral_code: value("referral_code")
          .trim()
          .toUpperCase(),

      });

    } catch (error) {

      if (!form.isConnected) return;

      const invalid =
        error?.status === 422 || error?.status === 409;

      status.textContent = error?.status === 429
        ? (
            fa
              ? "تعداد درخواست‌ها زیاد است. کمی صبر کنید."
              : "Too many attempts. Please wait."
          )
        : invalid
          ? (
              fa
                ? "ثبت‌نام انجام نشد. اطلاعات وارد شده را بررسی کنید."
                : "Registration failed. Please check your details."
            )
          : error?.status === 0
            ? (
                fa
                  ? "ارتباط با سرور برقرار نشد."
                  : "Unable to connect to the server."
              )
            : (
                fa
                  ? "ثبت‌نام انجام نشد. دوباره تلاش کنید."
                  : "Unable to register. Please try again."
              );

      status.style.color = "#b42318";

      if (invalid) {

        const labels = fa
          ? {
              name: "نام معتبر وارد کنید.",
              email: "ایمیل را بررسی کنید.",
              phone: "شماره تماس را بررسی کنید.",
              password: "رمز عبور شرایط لازم را ندارد.",
              confirm: "تکرار رمز عبور را بررسی کنید.",
              referral_code: "کد معرفی معتبر یا قابل استفاده نیست.",
            }
          : {
              name: "Enter a valid name.",
              email: "Check your email.",
              phone: "Check your phone number.",
              password: "Password does not meet the requirements.",
              confirm: "Check your password confirmation.",
              referral_code: "Referral code is invalid or unavailable.",
            };

        for (const [key, label] of Object.entries(labels)) {

          const backendKey = key === "confirm"
            ? "password_confirmation"
            : key;

          if (!Object.prototype.hasOwnProperty.call(
            error.errors ?? {},
            backendKey
          )) continue;

          const input = form.elements.namedItem(key);

          const fieldError = form.querySelector("#error-" + key);

          if (input && fieldError) {
            input.setAttribute("aria-invalid", "true");
            fieldError.textContent = label;
            fieldError.hidden = false;
          }
        }
      }

      return;
    }

    if (!form.isConnected) return;

    form.dataset.authComplete = "true";

    form.reset();

    form.querySelectorAll(".auth-field, .auth-submit")
      .forEach(el => {
        el.hidden = true;
        el.style.display = "none";
      });

    status.textContent = fa
      ? "حساب شما با موفقیت ایجاد شد."
      : "Your account has been created.";

    status.style.color = "#173f35";

    const next = document.createElement("a");

    next.className = "recovery-next";

    next.href = "#/login";

    next.textContent = fa ? " ورود به حساب" : " Sign in";

    status.append(next);

    next.focus();

  });
}