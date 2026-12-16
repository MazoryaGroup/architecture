import { galleryReference as asmaGalleryReference } from "../code/galleryReference.js";
import { dashboardData, translator, dictionary } from "../code/language.js";
import { header, setHeaderAuth } from "../components/header.js";
import "../css/dashboard.css";
const db = dashboardData();

const labels = (key) => ["en", "fa"].map(lang => dictionary(lang).ui.dashboard[key]);
const initialProjects = db.projects.length;
function fresh() {
  return {
    profile: { ...db.profile, name: "" },
    prefs: { design: true, meeting: true, billing: true },
    events: [
      {
        target: "results",
        label: labels("yourDesignsAreReady"),
      },
      {
        target: "invoices",
        label: labels("yourInvoiceIsAvailable"),
      },
    ],
    sessions: [],
    editing: null,
    order: null,
    attempts: new Map(),
    discount: 0,
    ledger: [
      {
        id: 1001,
        tier: 1,
        annual: false,
        total: 19,
        discount: 0,
        date: "2026-12-01",
      },
    ],
    credits: db.credits,
    project: 0,
    likes: new Set([0, 2]),
    messages: [],
    uploads: [],
    step: 0,
    room: 0,
    style: 0,
    photo: null,
    plan: null,
    results: [],
    pair: [0, 1],
    annual: false,
    tier: 1,
  };
}
const state = fresh();
let folded = false;
try { folded = sessionStorage.getItem("asma:rail")==="1"; } catch {}
const panelLabels = {
  "menu": [
    "Panel menu",
    "منوی پنل"
  ],
  "quick": [
    "Quick access",
    "دسترسی سریع"
  ],
  "fold": [
    "Collapse menu",
    "جمع کردن منو"
  ],
  "expand": [
    "Expand menu",
    "باز کردن منو"
  ],
  "overview": [
    "Home",
    "داشبورد"
  ],
  "projects": [
    "Projects",
    "پروژه‌ها"
  ],
  "studio": [
    "Design",
    "طراحی"
  ],
  "messages": [
    "Messages",
    "پیام‌ها"
  ],
  "profile": [
    "Profile",
    "پروفایل"
  ],
  "hello": [
    "Hello,",
    "سلام"
  ],
  "credits": [
    "credits",
    "اعتبار"
  ],
  "start": [
    "New design",
    "شروع طراحی"
  ],
  "current": [
    "Current project",
    "پروژه جاری"
  ],
  "review": [
    "Review designs",
    "بررسی طرح‌ها"
  ],
  "tour": [
    "360° tour",
    "تور ۳۶۰°"
  ],
  "progress": [
    "Project progress",
    "مراحل پروژه"
  ]
};
const paths = {
  exit: "M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5",
  fold: "M3 4h18v16H3zM15 4v16M8 9l3 3-3 3",
  down: "M5 9l7 7 7-7",
  "change-password":"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3",

  profile: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  settings: "M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
  transactions: "M3 7h18l-4-4M21 17H3l4 4",
  invoices: "M5 2h14v20l-4-3-3 3-3-3-4 3zM9 8h6M9 12h6",
  referral:
    "M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21a7 7 0 0 1 14 0M18 7v8m-4-4h8",
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  projects: "M2 6q0-2 2-2h6l2 3h8q2 0 2 2v10H2z",
  designs: "M4 5h16v15H4zM4 17l5-6 4 4 3-3 4 5M15 9h1",
  favorites: "M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z",
  files: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6",
  messages: "M3 4h18v13H9l-6 4zM7 9h10M7 13h6",
  studio: "M10 3q0 9 8 10-8 1-8 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6",
  questionnaire: "M9 4H4v18h16V4h-5M9 2h6v4H9zM8 11h8M8 16h5",
  results: "M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  comparison: "M12 2v20M8 5H3v14h5M16 5h5v14h-5",
  tour: "M2 6Q12 10 22 6v12q-10-4-20 0zM10 3h4M10 21h4",
  consultation: "M3 5h18v16H3zM7 3v5M17 3v5M3 11h18M8 15h2",
  pricing: "M2 5h20v14H2zM2 10h20M6 15h4",
  plus: "M12 4v16M4 12h16",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  bell: "M5 10a7 7 0 0 1 14 0l2 7H3zM10 21h4",
  home: "M3 10l9-8 9 8v11h-7v-7h-4v7H3z",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M2 6h20M2 12h20M2 18h20",
  check: "M4 13l5 5L20 6",
};
const icon = (k) =>
  `<svg class="di di-${k}" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const originalImage = d => "/images/" + d.image + ".webp";
const panelPhotos = new Map(db.designs.slice(0,3).map((design,i) =>
  [design, "/images/asma-panel/" + ["wide-0","frame-3","detail-4"][i]+".webp"]));
panelPhotos.set(db.projects[0], "/images/asma-panel/wide-1.webp");
const img = d => panelPhotos.get(d) || originalImage(d);
const href = (k) => "#/dashboard" + (k === "overview" ? "" : "/" + k);
const navKeys = Object.keys(db.nav);
export default function Dashboard({ tab = "overview" } = {}) {
  if (!navKeys.includes(tab))
    throw Object.assign(new Error("Unknown dashboard page"), { status: 404 });
  return `<div class="dash" data-tab="${tab}"></div>`;
}

export function mount(main, lang) {
  const root = main.querySelector(".dash"),
    tab = root.dataset.tab,
    fa = lang === "fa",
    s = state;
  const t = translator(lang, "dashboard"),
    l = (pair) => pair[+fa],
    n = (v) => Number(v).toLocaleString(fa ? "fa" : "en"),
    title = (k) => l(db.nav[k]);
  const link = (k, label = title(k), cls = "d-btn") =>
    `<a class="${cls}" href="${href(k)}">${label}${icon("arrow")}</a>`;
  const btn = (act, text, cls = "d-btn") =>
    `<button type="button" class="${cls}" data-action="${act}">${text}</button>`;
  const pic = (d, alt = "") => `<img src="${img(d)}" data-backup="${originalImage(d)}" alt="${alt}">`;
  const current =
    {
      "change-password": "settings",
      checkout: "pricing",
      "payment-result": "pricing",
      "project-details": "projects",
    }[tab] || tab;
  // Optional overrides in ui.dashboard.panel. Existing language files work as-is.
  const text = (key) => esc(dictionary(lang).ui.dashboard.panel?.[key] ?? panelLabels[key][+fa]);
  const small = window.matchMedia("(max-width: 960px)");
  const bar = document.getElementById("header");
  if (bar && (bar.hidden || !bar.children.length)) {
    bar.innerHTML = header("dashboard", fa);
    bar.hidden = false;
  }
  root.dir = fa ? "rtl" : "ltr";
  const sizeHeader = () => root.style.setProperty("--panel-top", (bar?.offsetHeight || 0) + "px");
  const observer = new ResizeObserver(sizeHeader);
  if (bar) observer.observe(bar);
  sizeHeader();

  const activeAttr = key => current === key ? ' aria-current="page"' : "";
  const item = (key, label = title(key), glyph = key) =>
    `<a href="${href(key)}" aria-label="${label}" title="${label}"${activeAttr(key)}>${icon(glyph)}<span>${label}</span></a>`;
  const group = (key, label, keys) => {
    const active = keys.includes(current);
    return `<details class="ax-group" ${active ? "open" : ""}>
      <summary aria-label="${label}" title="${label}" class="${active ? "ax-current" : ""}">${icon(key)}<span>${label}</span>${icon("down")}</summary>
      <div>${keys.map(k => item(k, title(k), k === "my-consultations" ? "consultation" : k)).join("")}</div>
    </details>`;
  };
  function railHTML() {
    return `<nav class="ax-rail" id="customer-nav" aria-label="${text("menu")}">
      <div class="ax-user">
        <a href="${href("profile")}"><b>${esc((s.profile.name || l(db.user)).trim().slice(0,1))}</b>
          <span>${name()}<small>${t("account")}</small></span></a>
        <button type="button" class="ax-fold" data-action="fold" aria-label="${text("fold")}">${icon("fold")}</button>
        <button type="button" class="ax-hide" data-action="menu" aria-label="${t("close")}">${icon("close")}</button>
      </div>
      ${item("overview")}
      ${group("projects",title("projects"),["projects","designs"])}
      ${group("studio",title("studio"),["studio","questionnaire","results","comparison","tour"])}
      ${item("favorites")}${item("files")}<hr>
      ${group("consultation",t("consultations"),["consultation","my-consultations"])}
      ${item("messages")}<hr>
      ${group("pricing",t("billing"),["pricing","transactions","invoices"])}
      ${item("referral")}
      ${group("settings",title("settings"),["profile","settings","change-password"])}
      <button type="button" data-action="logout" title="${t("exitDemo")}">${icon("exit")}<span>${t("exitDemo")}</span></button>
    </nav>`;
  }
  function quickNav(){
    return `<nav class="ax-quick" aria-label="${text("quick")}">${["overview","projects","studio","messages","profile"].map(k =>
      item(k, text(k))).join("")}</nav>`;
  }
  function toolbar(){
    const unreadCount = s.events.filter(e => !e.read).length;
    return `<div class="ax-toolbar">
      <button type="button" data-action="menu" class="ax-menu" aria-controls="customer-nav" aria-expanded="false">${icon("overview")}${text("menu")}${icon("down")}</button>
      <h1>${tab === "overview" ? text("hello") + " " + name() : title(tab)}</h1>
      <div class="ax-tools">
        <a class="ax-bell" href="${href("notifications")}" aria-label="${t("notifications")} (${n(unreadCount)})">${icon("bell")}${unreadCount ? "<i></i>" : ""}</a>
        <a class="ax-wallet" href="${href("pricing")}" title="${title("pricing")}">${icon("pricing")}${n(s.credits)} ${text("credits")}${icon("arrow")}</a>
        ${tab==="projects" ? btn("newProject",icon("plus")+t("newProject"),"d-btn ax-start d-new") : tab==="overview" ? `<a class="d-btn ax-start" href="${href("studio")}">${icon("studio")}${text("start")}</a>` : ""}
      </div>
    </div>`;
  }
  function overview(){
    const p = db.projects[s.project];
    if (!p) return btn("newProject", t("newProject"));
    const steps = db.stages.map((pair,i) =>
      `<li class="${i<p.stage?"done":""}" ${i===p.stage?'aria-current="step"':""}><b>${i<p.stage?icon("check"):""}</b>${l(pair)}</li>`).join("");
    return `<section class="ax-feature">
      <div class="ax-info">
        <label class="ax-switch">${text("current")}${icon("down")}
          <select aria-label="${text("current")}" name="project" data-project-switch>
          ${db.projects.map((v,i)=>`<option value="${i}" ${i===s.project?"selected":""}>${l(v.name)}</option>`).join("")}</select>
        </label>
        <h2><a href="${href("project-details")}">${l(p.name)}</a></h2>
        <div>${n(p.size)} ${t("m")}</div>
        <ol aria-label="${text("progress")}">${steps}</ol>
        <div class="ax-links"><a href="${href("designs")}">${text("review")} ${icon("arrow")}</a>
          <a href="${href("messages")}">${icon("messages")}${t("messageArchitect")}</a></div>
      </div>
      <div class="ax-scene">
        <a href="${href("project-details")}" aria-label="${t("viewProject")}">
          <img alt="" src="${s.project===0?"/images/asma-panel/wide-1.webp":img(p)}" data-backup="${originalImage(p)}">
        </a>
        <a href="${href("tour")}">${icon("tour")}${text("tour")}</a>
      </div>
    </section>
    <div class="d-line d-sub"><h2>${t("recentDesigns")}</h2>${link("designs", t("viewAll"), "d-text")}</div>
    ${grid(latest().slice(0,3))}`;
  }
  const name = () => esc(s.profile.name || l(db.user));
  const unread = () => s.events.some((e) => !e.read);
  const notify = (kind, target, key) => {
    if (s.prefs[kind]) s.events.unshift({ target, label: labels(key) });
  };
  const money = (v) => `<bdi dir="ltr">$${Number(v).toFixed(2)}</bdi>`;
  const product = (o) =>
    o.pack
      ? n(db.pack.credits) + t("designCredits")
      : l(db.plans[o.tier].name) +
        " · " +
        (o.annual ? t("annual") : t("monthly"));
  const price = (o) =>
    o.pack ? db.pack.price : db.plans[o.tier][o.annual ? "yearly" : "monthly"];
  const total = () => Math.round(price(s.order) * (100 - s.discount)) / 100;
  const date = (v) =>
    new Date(v + "T12:00:00Z").toLocaleDateString(fa ? "fa-IR" : "en-GB", {
      dateStyle: "medium",
      timeZone: "Asia/Tehran",
    });
  const tomorrow = () =>
    new Date(Date.now() + 86400000).toLocaleDateString("sv-SE", {
      timeZone: "Asia/Tehran",
    });
  const invite =
    location.origin + location.pathname + "#/register?ref=ASMA-NIKA";
  const row = (a, b) =>
    `<div class="d-row"><div>${a}</div><div>${b}</div></div>`;
  const submit = (label) =>
    `<button class="d-btn" type="submit">${label}</button>`;
  const save = submit(t("saveChanges"));
  const input = (key, label, type = "text", extra = "") =>
    `<label>${label}<input type="${type}" name="${key}" value="${esc(s.profile[key] || "")}" maxlength="120" ${extra}></label>`;
  const receipt = (o) =>
    `<h2>ASMA · #${o.id}</h2><p>${t("sampleInvoice")} · ${date(o.date)}</p>${row(product(o), money(price(o)))}${row(t("discount"), n(o.discount) + t("label"))}${row(t("total"), money(o.total))}`;
  const author = () =>
    `<div class="d-person"><img src="/images/profile-image-nine.webp" alt=""><div><strong>${l(db.architect)}</strong><small>${t("projectArchitect")}</small></div></div>`;
  const empty = (msg) => `<p class="d-empty">${msg}</p>`;
  const demo = t("previewChangesStayInThisTab");
  const grid = (ids) =>
    ids.length
      ? `<div class="d-grid">${ids
          .map((i) => {
            const d = db.designs[i];
            return `<article class="d-card">
 <button class="d-cover" data-action="view:${i}">${pic(d)}<strong>${l(d.name)}</strong><small>${l(db.rooms[d.room])} · ${l(db.styles[d.style])}</small></button>
 <button class="d-like" data-action="like:${i}" aria-label="${title("favorites")} · ${l(d.name)}" aria-pressed="${s.likes.has(i)}">${icon("favorites")}</button></article>`;
          })
          .join("")}</div>`
      : empty(
          t("selectAHeartOnADesign"),
        );
  const project = (p, i) =>
    `<button class="d-project" data-action="project:${i}">${pic(p)}<span class="d-tag">${l(db.stages[p.stage])}</span><span class="d-project-name">${l(p.name)}</span><span class="d-line"><span>${n(p.size)} ${t("m")}</span><span>${t("viewProject")} ${icon("arrow")}</span></span></button>`;
  const balance = () =>
    `<div class="d-balance"><div>${t("designCredits2")} · ${l(db.plans[s.tier].name)}</div><div><b>${n(s.credits)}</b> / ${n(db.plans[s.tier].credits)}</div><progress max="${db.plans[s.tier].credits}" value="${s.credits}" aria-label="${title("pricing")}"></progress>${link("pricing", t("managePlan"), "d-text")}</div>`;
  const ids = db.designs.map((_, i) => i);
  const field = (k, options) =>
    `<select name="${k}" aria-label="${k === "project" ? title("projects") : t("design")}">${options.map((d, i) => `<option value="${i}" ${(k === "project" ? s.project : s.pair[+k]) === i ? "selected" : ""}>${l(d.name)}</option>`).join("")}</select>`;
  const upload = (key, label) =>
    `<label class="d-upload">${icon("plus")}${label}<input type="file" data-file="${key}" accept="image/jpeg,image/png,image/webp${key === "plan" || key === "files" ? ",application/pdf" : ""}"></label>`;
  const attachment = (k) =>
    s[k]
      ? `<p>${esc(s[k].name)} ${btn("remove:" + k, icon("close"), "d-text")}</p>`
      : "";
  const latest = () => [...new Set([...s.results, ...ids])];
  function paymentResult() {
    // Only show attempts created by this demo. A URL never changes billing state.
    const ref = new URLSearchParams(location.hash.split("?")[1]).get("ref");
    const attempt = s.attempts.get(ref);
    if (!attempt) {
      return `<section class="d-box d-payment">
        <h2>${t("paymentResultUnavailable")}</h2>
        <p>${t("thisDemoKeepsResultsOnlyUntil")}</p>
        ${link(s.order ? "checkout" : "pricing")}
      </section>`;
    }
    const { order, paid, source } = attempt;
    const invoice = s.ledger.indexOf(order);
    const retry = !paid && s.order === source;
    const message = paid
      ? order.pack
        ? t("yourDemoBalanceIncreasedBy") + n(db.pack.credits) + t("credits")
        : t("theSelectedPlanWasActivatedIn")
      : retry
        ? t("yourOrderAndDiscountAreSaved")
        : t("thisAttemptDidNotChangeYour");
    return `<section class="d-box d-payment ${paid ? "is-paid" : "is-failed"}">
      <svg class="d-payment-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="${paid ? "M6 16l7 7L26 9" : "M9 9l14 14M23 9L9 23"}"/>
      </svg>
      <h2>${paid ? t("paymentSuccessful") : t("paymentFailed")}</h2>
      <p>${message}</p>
      <small>${t("simulationOnlyNoMoneyWasCharged")}</small>
      <div class="d-receipt">
        ${row(t("order"), product(order))}
        ${row(t("reference"), `<bdi dir="ltr">${esc(ref)}</bdi>`)}
        ${row(t("date"), date(order.date))}
        ${paid ? row(t("invoiceNumber"), `<bdi>#${order.id}</bdi>`) : ""}
        ${order.discount ? row(t("discount"), n(order.discount) + t("label")) : ""}
        ${row(t("orderTotal"), money(order.total))}
      </div>
      <div class="d-payment-actions">
        ${paid ? btn("invoice:" + invoice, t("viewInvoice"))
          : retry ? link("checkout", t("tryAgain")) : link("pricing")}
        ${link("transactions", title("transactions"), "d-text")}
        ${link("overview", t("backToDashboard"), "d-text")}
      </div>
    </section>`;
  }

  function content() {
    switch (tab) {
      case "overview": return overview();
      case "projects":
        return `<div class="d-grid">${db.projects.map(project).join("")}</div>`;
      case "designs":
        return grid(latest());
      case "favorites":
        return grid([...s.likes]);
      case "studio":
        return `<div class="d-studio">${pic(db.designs[3])}<div><h2>${t("startWithYourSpace")}</h2><p>${t("chooseARoomAndAStyle")}</p>${link("questionnaire", t("startDesignBrief"))}</div></div><div class="d-sub d-grid">${["results", "comparison", "tour"].map((k) => link(k, icon(k) + title(k), "d-box d-line")).join("")}</div>`;
      case "questionnaire": {
        const key = ["room", "style"][s.step],
          options = [db.rooms, db.styles][s.step];
        return `<div class="d-box"><small>${t("step")} ${n(s.step + 1)} / ${n(3)}</small><h2>${[t("whichSpace"), t("whichStyle"), t("addReferencesOptional")][s.step]}</h2>
 ${options ? `<div class="d-grid">${options.map((v, i) => `<button class="d-option" data-action="pick:${i}" aria-pressed="${s[key] === i}">${pic(db.designs[(s.step ? [0, 3, 2] : [0, 1, 5])[i]])}${l(v)}</button>`).join("")}</div>` : `${l(db.rooms[s.room])} · ${l(db.styles[s.style])}${upload("photo", t("roomPhoto"))}${attachment("photo")}${upload("plan", t("floorPlan"))}${attachment("plan")}<p>${t("samplesComeFromTheGalleryNo")}</p>`}
 <div class="d-line d-sub">${s.step ? btn("prev", t("previous"), "d-text") : link("studio", title("studio"), "d-text")}${btn("next", s.step === 2 ? t("viewSamples") : t("next"))}</div></div>`;
      }
      case "results":
        return `<div class="d-line d-sub"><p>${t("sampleDesignsAiGenerationIsOffline")}</p>${link("comparison")}</div>${grid(s.results.length ? s.results : ids.slice(0, 3))}<div class="d-sub">${link("questionnaire", t("editBrief"), "d-text")}</div>`;
      case "comparison":
        return `<div class="d-box"><div class="d-line">${field("0", db.designs)}${field("1", db.designs)}</div><div class="d-compare" dir="ltr">${s.pair.map((i) => pic(db.designs[i], l(db.designs[i].name))).join("")}<span></span><input type="range" min="0" max="100" value="50" aria-label="${title("comparison")}"></div><p>${t("dragTheDividerToCompare")}</p></div>`;
      case "tour":
        return `<div class="d-box"><p>${t("dragToExploreTheSampleGallery")}</p><canvas class="d-pano" tabindex="0" aria-label="${title("tour")}"></canvas><div class="d-line">${upload("tour", t("openPanorama"))}${s.tour ? btn("sample", t("sampleGallery"), "d-text") : ""}${btn("reset", t("resetView"), "d-text")}</div></div>`;
      case "files":
        return `<div class="d-box">${upload("files", t("addAnImageOrPdf"))}<p>${demo}</p>${s.uploads.map((file, i) => `<div class="d-file"><span>${esc(file.name)}</span>${btn("download:" + i, t("download"), "d-text")}${btn("delete:" + i, t("remove"), "d-text")}</div>`).join("")}${db.projects
          .filter((p) => !p.sampleCover)
          .map(
            (p) =>
              `<div class="d-file">${icon("files")}${l(p.name)}.webp <a download href="${img(p)}">${t("download")}</a></div>`,
          )
          .join("")}</div>`;
      case "messages":
        return `<div class="d-box">${author()}<p>${t("demoConversationNoMessageWillBe")}</p>${field("project", db.projects)}<div class="d-thread"><p>${t("yourConceptIsReadyForReview")}</p>${s.messages
          .filter((m) => m.project === s.project)
          .map(
            (m) =>
              `<p>${m.kind ? l(db.designs[m.design].name) + " · " : ""}${esc(m.text)}</p>`,
          )
          .join("")}</div>${messageForm()}</div>`;
      case "pricing":
        return `<div class="d-line d-box"><strong>${n(s.credits)} ${t("creditsAvailable")}</strong>${btn("pack", t("buyCredits") + " · " + n(db.pack.credits) + " / " + money(db.pack.price))}</div><div class="d-line"><p>${t("sampleUsdPricingNoPayments")}</p>${btn("annual", s.annual ? t("switchToMonthly") : t("switchToAnnual"), "d-text")}</div><div class="d-grid d-sub">${db.plans.map((plan, i) => `<div class="d-box"><h2>${l(plan.name)}</h2><strong>$${n(s.annual ? plan.yearly : plan.monthly)} / ${s.annual ? t("year") : t("month")}</strong><p>${n(plan.credits)} ${t("creditsPerMonth")}</p>${i === s.tier && s.annual === !!s.paidAnnual ? icon("check") + t("currentSamplePlan") : btn("tier:" + i, title("checkout"))}</div>`).join("")}</div>`;
      case "profile":
        return `<div class="d-feature"><form class="d-box d-fields" data-form="profile">
${input("name", t("fullName"), "text", 'required pattern=".*[^ ]+.*"').replace('value=""', 'value="' + name() + '"')}
${input("email", t("email"), "email", "required dir=ltr")}
${input("phone", t("phone"), "tel", "dir=ltr")}
${input("city", t("city"))}${save}</form><div class="d-sidecards">${balance()}<div class="d-box">${link("settings")}</div></div></div>`;
      case "settings":
        return `<div class="d-box"><h2>${title("notifications")}</h2><form data-form="prefs">${Object.keys(
          s.prefs,
        )
          .map(
            (k, i) =>
              `<label class="d-row">${[title("results"), title("my-consultations"), title("invoices")][i]}<input type="checkbox" name="${k}" ${s.prefs[k] ? "checked" : ""}></label>`,
          )
          .join(
            "",
          )}${save}</form>${row(t("language"), btn("language", translator(fa, "dashboard")("label2"), "d-text"))}${row(t("accountSecurity"), link("change-password", title("change-password"), "d-text"))}</div>`;
      case "change-password":
        return `<form class="d-box d-fields" data-form="password" autocomplete="off"><p>${t("demoValidationOnlyUseDummyValues")}</p>${input("current", t("currentPassword"), "password", "required autocomplete=off")}${input("next", t("newPassword8Characters"), "password", "required minlength=8 autocomplete=new-password")}${input("confirm", t("repeatPassword"), "password", "required autocomplete=new-password")}${submit(t("checkPassword"))} ${link("settings", title("settings"), "d-text")}</form>`;
      case "notifications":
        return `<div class="d-box">${row(t("inbox"), btn("all", t("markAllAsRead"), "d-text"))}${s.events.map((e, i) => row(`<strong>${e.read ? "" : "● "}${l(e.label)}</strong><br>${link(e.target, title(e.target), "d-text")}`, btn("read:" + i, e.read ? t("markUnread") : t("markRead"), "d-text"))).join("")}</div>`;
      case "project-details": {
        const p = db.projects[s.project];
        return `<div class="d-feature"><div class="d-box">${pic(p)}<h2>${l(p.name)}</h2><p>${n(p.size)} ${t("m")} · ${l(db.stages[p.stage])}</p>${author()}</div><div class="d-box">${field("project", db.projects)}${db.stages.map((v, j) => row(l(v), j < p.stage ? icon("check") : j === p.stage ? t("current") : "○")).join("")}${link("messages")} ${link("projects", title("projects"), "d-text")}</div></div>`;
      }
      case "payment-result":
        return paymentResult();
      case "checkout":
        return !s.order
          ? `<div class="d-box"><p>${t("chooseCreditsOrAPlanFirst")}</p>${link("pricing")}</div>`
          : `<div class="d-feature"><div class="d-box"><h2>${product(s.order)}</h2>${row(t("subtotal"), money(price(s.order)))}${row(t("discount"), n(s.discount) + "%")}${row(t("total2"), money(total()))}<p>${t("simulationOnlyNoCharge")}</p><div class="d-payment-actions">${btn("pay", t("simulateSuccess"))}${btn("fail", t("simulateFailure"), "d-text")}</div></div><form class="d-box d-fields" data-form="coupon">${input("coupon", t("discountCode"), "text", "dir=ltr")}<p>${t("try")} ${db.coupon.code}</p>${submit(t("applyCode"))} ${link("pricing", title("pricing"), "d-text")}</form></div>`;
      case "transactions":
      case "invoices":
        return `<div class="d-box">${row(t("demoRecordsUsd"), link(tab === "transactions" ? "invoices" : "transactions", undefined, "d-text"))}${s.ledger.map((o, i) => row(`<bdi>#${o.id}</bdi> · ${product(o)}<small>${date(o.date)} · ${t("simulatedPayment")}</small>`, money(o.total) + " " + btn("invoice:" + i, t("viewInvoice"), "d-text"))).join("")}</div>`;
      case "referral":
        return `<div class="d-box"><h2>${t("yourInvitationLink")}</h2><p>${t("sampleLinkRewardsAreIllustrative")}</p>${row('<bdi dir="ltr">' + esc(invite) + "</bdi>", btn("copy", t("copyLink")))}<h2>${t("invitationHistory")}</h2>${db.invites.map((a) => row(l(a), a[2] ? "+" + n(a[2]) + t("credits2") : t("pending"))).join("")}</div>`;
      case "consultation": {
        const old = s.sessions[s.editing];
        return `<div class="d-box">${author()}<p>${t("sampleTimesInTehranNoReal")}</p><form class="d-fields" data-form="book"><label>${t("date")}<input type="date" name="date" min="${tomorrow()}" value="${old?.date || ""}" required></label><label>${t("time")}<select name="time">${["10:00", "14:00", "17:30"].map((v) => `<option ${old?.time === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>${submit(old ? t("reschedule") : t("bookSampleAppointment"))} ${old ? btn("abortEdit", t("cancelEdit"), "d-text") : link("my-consultations", undefined, "d-text")}</form></div>`;
      }
      case "my-consultations":
        return `<div class="d-box">${row(author(), btn("bookNew", title("consultation")))}${s.sessions.map((v, i) => row(date(v.date) + " · <bdi>" + v.time + "</bdi>", v.cancelled ? t("cancelled") : btn("reschedule:" + i, t("reschedule"), "d-text") + " " + btn("cancel:" + i, t("cancel"), "d-text"))).join("") || empty(t("noAppointmentsYet"))}</div>`;
    }
  }
  function messageForm(i) {
    return `<form data-form="msg" data-design="${i ?? ""}">${i != null ? field("project", db.projects) : ""}<textarea name="text" aria-label="${title("messages")}" required maxlength="1500" placeholder="${t("writeANote")}"></textarea><button class="d-btn">${i != null ? t("saveRevisionRequest") : t("addSampleMessage")}</button></form>`;
  }
  function setFold(value) {
    folded = value;
    try { sessionStorage.setItem("asma:rail", value ? "1" : "0"); } catch {}
    syncFold();
  }
  function syncFold(){
    const mini = folded && !small.matches;
    root.classList.toggle("ax-mini",mini);
    const toggle = root.querySelector(".ax-fold");
    toggle.setAttribute("aria-expanded",String(!mini));
    toggle.setAttribute("aria-label",text(mini?"expand":"fold"));
    toggle.title = toggle.getAttribute("aria-label");
  }
  function drawer(open, focus = true){
    const wasOpen = root.classList.contains("ax-open");
    root.classList.toggle("ax-open",open);
    const trigger = root.querySelector(".ax-menu");
    trigger.setAttribute("aria-expanded",String(open));
    for (const el of [bar,root.querySelector(".ax-main"),root.querySelector(".ax-quick")]){
      if (el && (open || wasOpen)) el.inert = open;
    }
    if (open) root.querySelector(".ax-hide").focus();
    else if (wasOpen && focus) trigger.focus({preventScroll:true});
  }
  function breakpoint(){drawer(false,false);syncFold()}
  small.addEventListener("change",breakpoint);
  root.addEventListener("error",event=>{
    const image=event.target;
    if(image.dataset?.backup){
      const backup=image.dataset.backup;
      delete image.dataset.backup;
      image.src=backup;
    }
  },true);

  let stop = () => {};
  function draw() {
    const pos = root.querySelector(".ax-rail")?.scrollTop;
    if(root.classList.contains("ax-open"))drawer(false,false);
    stop();
    root.innerHTML = `${railHTML()}
      <button class="ax-shade" tabindex="-1" data-action="menu" aria-label="${t("close")}"></button>
      <section class="ax-main d-body">${toolbar()}${asmaGalleryReference(tab,lang)}${content()}
        <p class="d-demo">${demo}</p><p role="status" class="d-feedback"></p>
      </section>
      ${quickNav()}<dialog class="d-modal"></dialog>`;
    document.title = "ASMA — " + root.querySelector("h1").textContent;
    syncFold();
    const rail = root.querySelector(".ax-rail");
    if (pos != null) rail.scrollTop = pos;
    else {
      const active=rail.querySelector("[aria-current],.ax-current");
      if(active && active.offsetTop > rail.clientHeight - 55) rail.scrollTop=active.offsetTop-90;
    }
    if (tab === "tour") stop = panorama(root, s.tour);
  }
  function modal(html) {
    const el = root.querySelector("dialog");
    el.innerHTML = `<button data-action="close" class="d-close" aria-label="${t("close")}">${icon("close")}</button>${html}`;
    el.showModal();
  }
  function feedback(msg) {
    const status = root.querySelector(".d-feedback");
    status.textContent = msg;
    status.getAnimations().forEach((animation) => {
      animation.currentTime = 0;
    });
  }
  root.onclick = async (e) => {
    if (e.target.closest(".ax-rail a")) drawer(false,false);
    if (e.target.closest(".ax-group summary") && root.classList.contains("ax-mini")) {
      e.preventDefault();
      setFold(false);
      e.target.closest("details").open=true;
      return;
    }
    const b = e.target.closest("[data-action]");
    if (!b) return;
    const [a, k] = b.dataset.action.split(":"),
      i = Number(k);
    switch (a) {
      case "reset":
        break;
      case "newProject":
        modal(
          `<h2>${t("newProject")}</h2><form data-form="project"><label>${t("projectName")}<input name="name" required maxlength="70" pattern=".*[^ ]+.*"></label><label>${t("areaM")}<input type="number" min="1" max="1000000" step="any" name="size" required></label><button class="d-btn">${t("addProject")}</button></form>`,
        );
        return;
      case "fold":
        setFold(!folded);
        return;
      case "menu":
        drawer(!root.classList.contains("ax-open"));
        return;
      case "close":
        root.querySelector("dialog").close();
        return;
      case "language":
        bar?.querySelector("#language")?.click();
        return;
      case "logout":
        drawer(false);
        modal(
          `<h2>${t("exitDemo2")}</h2><p>${t("thisClearsAllDemoChanges")}</p>${btn("exit", t("exit"))}`,
        );
        return;
      case "exit":
        db.projects.splice(initialProjects);
        Object.assign(s, fresh(), {tour:null, paidAnnual:false});
        history.replaceState(null, "", "#/login");
        setHeaderAuth(false);
        return;
      case "bell":
        location.hash = href("notifications");
        return;
      case "all":
        s.events.forEach((v) => (v.read = true));
        break;
      case "read":
        s.events[i].read = !s.events[i].read;
        break;
      case "copy":
        try {
          await navigator.clipboard.writeText(invite);
          feedback(t("linkCopied"));
        } catch {
          modal(`<textarea readonly dir="ltr">${esc(invite)}</textarea>`);
          root.querySelector("dialog textarea").select();
        }
        return;
      case "invoice":
        modal(
          receipt(s.ledger[i]) +
            btn("print", t("printSavePdf")),
        );
        return;
      case "print":
        window.print();
        return;
      case "tier":
      case "pack":
        s.order = a === "pack" ? { pack: true } : { tier: i, annual: s.annual };
        s.discount = 0;
        location.hash = href("checkout");
        return;
      case "fail":
      case "pay": {
        if (!s.order) return;
        const order = {
          ...s.order,
          date: new Date().toLocaleDateString("sv-SE", {
            timeZone: "Asia/Tehran",
          }),
          total: total(),
          discount: s.discount,
        };
        const ref = "DEMO-" + (10001 + s.attempts.size);
        const result = href("payment-result") + "?ref=" + ref;
        s.attempts.set(ref, { order, paid: a === "pay", source: s.order });
        if (a === "fail") {
          location.hash = result;
          return;
        }
        order.id = s.ledger[0].id + 1;
        if (order.pack) s.credits += db.pack.credits;
        else {
          s.tier = order.tier;
          s.paidAnnual = order.annual;
          s.credits = db.plans[s.tier].credits;
        }
        s.ledger.unshift(order);
        s.order = null;
        s.discount = 0;
        notify("billing", "invoices", "newSampleInvoice");
        location.hash = result;
        return;
      }
      case "cancel":
        s.sessions[i].cancelled = true;
        s.editing = null;
        notify("meeting", "my-consultations", "appointmentCancelled");
        break;
      case "reschedule":
      case "bookNew":
        s.editing = a === "reschedule" ? i : null;
        location.hash = href("consultation");
        return;
      case "abortEdit":
        s.editing = null;
        location.hash = href("my-consultations");
        return;
      case "like":
        if (s.likes.has(i)) s.likes.delete(i);
        else s.likes.add(i);
        if (tab !== "favorites") {
          b.setAttribute("aria-pressed", s.likes.has(i));
          return;
        }
        break;
      case "project":
        s.project = i;
        location.hash = href("project-details");
        return;
      case "view":
        modal(
          `<h2>${l(db.designs[i].name)}</h2>${pic(db.designs[i])}<div class="d-line">${btn("edit:" + i, t("requestChanges"))}${btn("compare:" + i, title("comparison"), "d-text")}</div>`,
        );
        return;
      case "edit":
        modal(
          `<h2>${l(db.designs[i].name)}</h2><p>${demo}</p>${messageForm(i)}`,
        );
        return;
      case "compare":
        s.pair = [i, i === 0 ? 1 : 0];
        location.hash = href("comparison");
        return;
      case "prev":
        s.step--;
        break;
      case "pick":
        s[s.step ? "style" : "room"] = i;
        break;
      case "next":
        if (s.step < 2) s.step++;
        else {
          s.results = ids
            .filter((j) => db.designs[j].room === s.room)
            .sort(
              (a, b) =>
                Number(db.designs[b].style === s.style) -
                Number(db.designs[a].style === s.style),
            );
          s.pair = [s.results[0], s.results[1] ?? (s.results[0] === 0 ? 1 : 0)];
          s.step = 0;
          notify("design", "results", "yourSampleDesignsAreReady");
          location.hash = href("results");
          return;
        }
        break;
      case "annual":
        s.annual = !s.annual;
        break;
      case "remove":
        s[k] = null;
        break;
      case "delete":
        s.uploads.splice(i, 1);
        break;
      case "download": {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(s.uploads[i]);
        a.download = s.uploads[i].name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        return;
      }
      case "sample":
        s.tour = null;
        break;
    }
    draw();
  };
  root.oninput = (e) => {
    if (e.target.type === "range")
      e.target.parentElement.style.setProperty("--pos", e.target.value + "%");
  };
  root.onchange = async (e) => {
    const input = e.target,
      key = input.dataset.file;
    if (input.name === "project") {
      s.project = +input.value;
      if (!input.closest("dialog")) {
        draw();
        if (input.hasAttribute?.("data-project-switch")) root.querySelector("[data-project-switch]")?.focus({preventScroll:true});
      }
      return;
    }
    if (input.matches("select") && tab === "comparison") {
      s.pair[+input.name] = +input.value;
      draw();
      return;
    }
    if (!key || !input.files.length) return;
    const file = input.files[0];
    if (
      file.size > 20 * 1024 * 1024 ||
      !(
        ["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
        (["files", "plan"].includes(key) && file.type === "application/pdf")
      )
    ) {
      feedback(
        t("chooseASupportedFileUnder20"),
      );
      return;
    }
    if (key === "tour") {
      try {
        const bitmap = await createImageBitmap(file);
        if (!root.isConnected || bitmap.width !== 2 * bitmap.height) {
          bitmap.close();
          throw Error();
        }
        const c = document.createElement("canvas");
        c.width = 2048;
        c.height = 1024;
        c.getContext("2d").drawImage(bitmap, 0, 0, 2048, 1024);
        bitmap.close();
        s.tour = c;
      } catch {
        feedback(
          t("useAValid21Panorama"),
        );
        return;
      }
    } else if (key === "files") s.uploads.push(file);
    else s[key] = file;
    draw();
  };
  root.onsubmit = (e) => {
    e.preventDefault();
    const form = e.target,
      f = new FormData(form);
    if (form.dataset.form === "project") {
      const name = esc(f.get("name").trim());
      if (!name) return;
      s.project = db.projects.length;
      db.projects.push({
        name: [name, name],
        image: db.projects[0].image,
        size: Number(f.get("size")),
        stage: 0,
        sampleCover: true,
      });
    } else if (form.dataset.form === "book") {
      const date = f.get("date"),
        time = f.get("time");
      if (
        s.sessions.some(
          (v, i) =>
            !v.cancelled &&
            i !== s.editing &&
            v.date === date &&
            v.time === time,
        )
      ) {
        feedback(t("timeAlreadyBooked"));
        return;
      }
      s.sessions[s.editing ?? s.sessions.length] = { date, time };
      s.editing = null;
      notify("meeting", "my-consultations", "appointmentSaved");
      location.hash = href("my-consultations");
      return;
    } else if (
      form.dataset.form === "profile" ||
      form.dataset.form === "prefs"
    ) {
      if (form.dataset.form === "profile")
        for (const k in s.profile) s.profile[k] = f.get(k).trim();
      else for (const k in s.prefs) s.prefs[k] = f.has(k);
      draw();
      feedback(t("savedForThisDemo"));
      return;
    } else if (form.dataset.form === "password") {
      if (f.get("next") !== f.get("confirm"))
        feedback(t("passwordsDoNotMatch"));
      else if (f.get("next") === f.get("current"))
        feedback(t("chooseADifferentPassword"));
      else {
        form.reset();
        feedback(
          t("validFormatPasswordUnchanged"),
        );
      }
      return;
    } else if (form.dataset.form === "coupon") {
      const valid = f.get("coupon").trim().toUpperCase() === db.coupon.code;
      s.discount = valid ? db.coupon.percent : 0;
      draw();
      feedback(
        valid
          ? t("discountApplied")
          : t("invalidCode"),
      );
      return;
    } else {
      const text = f.get("text").trim();
      if (!text) return;
      s.messages.push({
        project: s.project,
        text,
        kind: form.dataset.design !== "",
        design: +form.dataset.design,
      });
      if (tab !== "messages") {
        location.hash = href("messages");
        return;
      }
    }
    draw();
  };
  root.onkeydown = e => {
    if (!root.classList.contains("ax-open")) return;
    if(e.key==="Escape")drawer(false);
    if(e.key==="Tab"){
      const nodes=[...root.querySelectorAll(".ax-rail :is(a,button,summary)")].filter(el=>el.getClientRects().length);
      const first=nodes[0],last=nodes.at(-1);
      if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus()}
      if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus()}
    }
  };
  draw();
  return () => {
    if(root.classList.contains("ax-open"))drawer(false,false);
    observer.disconnect();
    small.removeEventListener("change",breakpoint);
    stop();
  };
}

// Perspective view of an equirectangular image, with a local cylindrical gallery as the demo.
function panorama(root, uploaded) {
  const canvas = root.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const source = uploaded || document.createElement("canvas");
  let yaw = 0,
    pitch = 0,
    frame = 0,
    last,
    texture,
    alive = true;
  function render() {
    frame = 0;
    if (!texture) return;
    const w = canvas.width,
      h = canvas.height,
      out = ctx.createImageData(w, h),
      pixels = new Uint32Array(out.data.buffer);
    const cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    for (let y = 0; y < h; y++) {
      const v = (h - 2 * y) / w;
      for (let x = 0; x < w; x++) {
        const u = (2 * x) / w - 1,
          z = cp - v * sp;
        const a = 0.5 + (yaw + Math.atan2(u, z)) / (2 * Math.PI),
          b = 0.5 - Math.atan2(v * cp + sp, Math.sqrt(z * z + u * u)) / Math.PI;
        pixels[y * w + x] =
          texture[
            Math.min(1023, Math.max(0, Math.floor(b * 1024))) * 2048 +
              (Math.floor(a * 2048) & 2047)
          ];
      }
    }
    ctx.putImageData(out, 0, 0);
  }
  function update() {
    pitch = Math.max(-1.3, Math.min(1.3, pitch));
    if (!frame) frame = requestAnimationFrame(render);
  }
  function read() {
    texture = new Uint32Array(
      source.getContext("2d").getImageData(0, 0, 2048, 1024).data.buffer,
    );
    update();
  }
  if (!uploaded) {
    source.width = 2048;
    source.height = 1024;
    const c = source.getContext("2d"),
      g = c.createLinearGradient(0, 260, 0, 760);
    g.addColorStop(0, "#b6ad90");
    g.addColorStop(0.35, "#fcf9f1");
    g.addColorStop(0.74, "#dfd7c8");
    g.addColorStop(0.75, "#ad9879");
    g.addColorStop(1, "#625444");
    c.fillStyle = g;
    c.fillRect(0, 0, 2048, 1024);
    db.designs.forEach((d, i) => {
      const a = new Image();
      a.onload = () => {
        if (!alive) return;
        const x = 1024 + (i * 2048) / 6 - 137;
        for (const dx of [x, x - 2048]) {
          c.fillStyle = "#322e23";
          c.fillRect(dx - 4, 418, 282, 188);
          const r = Math.min(a.width / 274, a.height / 180);
          c.drawImage(
            a,
            (a.width - r * 274) / 2,
            (a.height - r * 180) / 2,
            274 * r,
            180 * r,
            dx,
            422,
            274,
            180,
          );
        }
        read();
      };
      a.src = img(d);
    });
  }
  read();
  const resize = new ResizeObserver(() => {
    canvas.width = Math.min(900, canvas.clientWidth);
    canvas.height = Math.round(
      (canvas.width * canvas.clientHeight) / canvas.clientWidth,
    );
    update();
  });
  resize.observe(canvas);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e;
  };
  canvas.onpointermove = (e) => {
    if (last && canvas.hasPointerCapture(e.pointerId)) {
      yaw += (last.clientX - e.clientX) * 0.006;
      pitch += (e.clientY - last.clientY) * 0.006;
      last = e;
      update();
    }
  };
  canvas.onlostpointercapture = () => (last = null);
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    yaw += e.key === "ArrowRight" ? 0.2 : e.key === "ArrowLeft" ? -0.2 : 0;
    pitch += e.key === "ArrowUp" ? 0.15 : e.key === "ArrowDown" ? -0.15 : 0;
    update();
  };
  return () => {
    alive = false;
    resize.disconnect();
    cancelAnimationFrame(frame);
  };
}
