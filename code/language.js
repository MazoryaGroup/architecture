import en from "../lang/en.json";
import fa from "../lang/fa.json";

export function dictionary(locale) {
  return locale === "fa" || locale === true ? fa : en;
}

export function translator(locale, scope) {
  const messages = dictionary(locale).ui[scope];
  return key => messages[key] ?? en.ui[scope][key] ?? key;
}

export function section(key) {
  return { en: en.content[key], fa: fa.content[key] };
}

// Keep the dashboard's in-memory projects and notifications across language changes.
export function dashboardData() {
  const { en, fa } = section("dashboard");
  const db = structuredClone(en);
  for (const key of ["user", "architect"]) db[key] = [en[key], fa[key]];
  for (const key of Object.keys(db.nav)) db.nav[key] = [en.nav[key], fa.nav[key]];
  for (const key of ["projects", "designs", "plans"]) {
    db[key].forEach((item, i) => { item.name = [item.name, fa[key][i].name]; });
  }
  for (const key of ["rooms", "styles", "stages"]) {
    db[key] = en[key].map((label, i) => [label, fa[key][i]]);
  }
  db.invites = en.invites.map((item, i) => [item.name, fa.invites[i].name, item.rewarded]);
  return db;
}
