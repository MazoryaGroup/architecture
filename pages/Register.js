import { authPage, bindAuth } from "../components/auth.js";
import copy from "../code/register.mock.json";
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
