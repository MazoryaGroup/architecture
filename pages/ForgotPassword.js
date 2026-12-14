import { authPage, bindAuth } from "../components/auth.js";
import copy from "../code/forgotPassword.mock.json";
import "../css/forgotPassword.css";

export default function ForgotPassword({ lang = "en" } = {}) {
  return authPage({
    lang,
    copy: copy[lang],
    mode: "forgotPassword",
    fields: ["email"],
  });
}

export function mount(root, lang) {
  bindAuth(root, lang, copy[lang].result);
}
