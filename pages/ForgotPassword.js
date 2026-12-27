import { section } from "../code/language.js";
import { clearAccessToken, requestPasswordReset, resetClientPassword } from "../code/api.js";
import { authPage, bindAuth } from "../components/auth.js";
import "../css/forgotPassword.css";

const copy = section("forgotPassword");

export default function ForgotPassword({ lang = "en", reset = false } = {}) {
  return authPage({
    lang,
    copy: reset ? copy[lang].reset : copy[lang],
    mode: reset ? "resetPassword" : "forgotPassword",
    fields: reset ? ["password", "confirm"] : ["email"],
  });
}

// Expected mail link: /#/reset-password?token=...&email=...
// Also accept query parameters before the hash for existing mail templates.
export function recoveryParams(location = window.location) {
  const hashQuery = location.hash.slice(location.hash.indexOf("?") + 1);
  const hashParams = new URLSearchParams(location.hash.includes("?") ? hashQuery : "");
  const urlParams = new URLSearchParams(location.search);
  // Use exactly one source, never mix a token and email from separate links.
  const params = hashParams.has("token") || hashParams.has("email") ? hashParams : urlParams;
  const email = params.get("email")?.trim() ?? "";
  const token = params.get("token") ?? "";
  if (params.getAll("email").length !== 1 || params.getAll("token").length !== 1 ||
      !email || !token || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 || token.length > 2048 || /\s/.test(token)) return null;
  return { email, token };
}

function finish(form, status, message, label, href) {
  form.dataset.authComplete = "true";
  form.reset();
  form.querySelectorAll(".auth-field, .auth-submit").forEach(el => { el.hidden = true; el.style.display = "none"; });
  status.textContent = message;
  const next = document.createElement("a");
  next.className = "recovery-next";
  next.href = href;
  next.textContent = " " + label;
  status.append(next);
  next.focus();
}

// Remove reset credentials from the current history entry before navigating.
// No reset token is ever stored in localStorage or sessionStorage.
function clearRecoveryUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("token");
  url.searchParams.delete("email");
  url.hash = "#/reset-password";
  window.history.replaceState(window.history.state, "", url);
}

export function mount(root, lang) {
  const fa = lang === "fa";
  const reset = !!root.querySelector(".auth-resetPassword");
  const text = reset ? copy[lang].reset : copy[lang];
  const form = root.querySelector(".auth-form");
  if (!form) return;

  const status = form.querySelector(".auth-status");
  const params = reset ? recoveryParams() : null;
  const requestAgain = fa ? "درخواست لینک جدید" : "Request a new link";

  if (reset && !params) {
    status.style.color = "#b42318";
    finish(form, status,
      fa ? "لینک بازیابی ناقص یا نامعتبر است." : "The reset link is incomplete or invalid.",
      requestAgain, "#/forgot-password");
    return;
  }

  bindAuth(root, lang, text.result, async (form, status) => {
    try {
      if (reset) {
        await resetClientPassword({
          email: params.email,
          token: params.token,
          password: form.elements.namedItem("password").value,
          password_confirmation: form.elements.namedItem("confirm").value,
        });
      } else {
        await requestPasswordReset(form.elements.namedItem("email").value.trim().toLowerCase());
      }
    } catch (error) {
      if (!form.isConnected) return;
      status.style.color = "#b42318";

      if (reset && [400, 401, 403, 404, 410, 422].includes(error?.status)) {
        // Wrong/expired links and validation failures can share status 422.
        // Allow the user to correct the password and retry, or request a new link.
        status.textContent = fa
          ? "تغییر رمز انجام نشد. رمز را بررسی کنید یا لینک جدید بگیرید."
          : "Password reset failed. Check your password or request a new link.";
        const next = document.createElement("a");
        next.className = "recovery-next";
        next.href = "#/forgot-password";
        next.textContent = " " + requestAgain;
        next.addEventListener("click", () => clearRecoveryUrl(), { once: true });
        status.append(next);
        return;
      }

      status.textContent = error?.status === 429
        ? (fa ? "تعداد درخواست‌ها زیاد است. کمی صبر کنید." : "Too many attempts. Please wait.")
        : error?.status === 0
          ? (fa ? "ارتباط با سرور برقرار نشد." : "Unable to connect to the server.")
          : (fa ? "درخواست انجام نشد. دوباره تلاش کنید." : "Unable to complete the request. Please try again.");
      return;
    }

    if (!form.isConnected) return;
    status.style.color = "#173f35";

    if (reset) {
      clearRecoveryUrl();
      clearAccessToken();
      finish(form, status,
        fa ? "رمز عبور با موفقیت تغییر کرد." : "Your password has been reset.",
        fa ? "ورود به حساب" : "Sign in", "#/login");
    } else {
      // Avoid exposing whether an email is registered.
      finish(form, status,
        fa ? "اگر حسابی با این ایمیل وجود داشته باشد، لینک بازیابی برای شما ارسال می‌شود." : "If an account exists for this email, a password reset link will be sent.",
        fa ? "بازگشت به ورود" : "Back to sign in", "#/login");
    }
  });
}
