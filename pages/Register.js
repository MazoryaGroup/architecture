import { section } from "../code/language.js";
import { authPage, bindAuth } from "../components/auth.js";
const copy = section("register");
import "../css/register.css";

export default function Register({ lang = "en" } = {}) {
  return authPage({
    lang,
    copy: copy[lang],
    mode: "register",
    fields: ["name", "email", "password", "confirm"],
  });
}

export function mount(root, lang) {
  bindAuth(root, lang, copy[lang].result);
}
