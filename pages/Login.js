import { section } from "../code/language.js";
import { authPage, bindAuth } from "../components/auth.js";
const copy = section("login");
import "../css/login.css";

export default function Login({ lang = "en" } = {}) {
  return authPage({
    lang,
    copy: copy[lang],
    mode: "login",
    fields: ["email", "password"],
  });
}

export function mount(root, lang) {
  bindAuth(root, lang, copy[lang].result);
}
