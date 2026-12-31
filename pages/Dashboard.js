import { galleryReference as asmaGalleryReference } from "../code/galleryReference.js";
import { dashboardData, translator, dictionary } from "../code/language.js";
import { header } from "../components/header.js";
import { getCurrentClient, logoutClient, clearAccessToken } from "../code/api.js";
import {
  normalizeClient, getDashboardSummary, getClientProfile, updateClientProfile,
  getUnreadCount, getNotifications, markNotificationRead, markAllNotificationsRead,
} from "../code/dashboardApi.js";
import {
  PROJECT_STATUSES, projectId, projectHref, projectIdFromHash,
  listClientProjects, getClientProject, createClientProject, updateClientProject,
  submitClientProject, cancelClientProject,
} from "../code/clientProjectsApi.js";
import {
  consultationHref, requestConsultationHref, tehranPreferredAt, minTehranDateTime,
  listClientConsultations, getClientConsultation, createClientConsultation, cancelClientConsultation,
} from "../code/consultationsApi.js";
import { questionnaireHref } from "../code/questionnaireApi.js";
import { mountClientQuestionnaire } from "../components/clientQuestionnaire.js";
import { mountClientProjectFiles } from "../components/clientProjectFiles.js";
import { filesHref } from "../code/projectFilesApi.js";
import { saveAccountLocale,validatePasswordChange,changeClientPassword,completePasswordChange } from "../code/accountApi.js";
import { mountClientReferral } from "../components/clientReferral.js";
import {
  mountClientAiHistory,
} from "../components/clientAiHistory.js";
import {
  mountClientAiComparison,
} from "../components/clientAiComparison.js";
import "../css/dashboard.css";
import {
  mountClientAiTour,
} from "../components/clientAiTour.js";
import {
  mountClientAiResults,
  aiResultsHref,
} from "../components/clientAiResults.js";
import {
  mountClientAiStudio,
  aiStudioHref,
} from "../components/clientAiStudio.js";
import { mountClientBilling } from "../components/clientBilling.js";
import {
  mountClientBillingHistory,
} from "../components/clientBillingHistory.js";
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
let previewOwner = null;
function resetPreview(owner = null) {
  db.projects.splice(initialProjects);
  Object.assign(state, fresh(), { tour: null, paidAnnual: false });
  previewOwner = owner;
}
window.addEventListener("duna:auth-changed", event => {
  if (!event.detail?.authenticated) resetPreview();
});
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
  "design-history":
  "M3 12a9 9 0 1 0 3-7M3 3v5h5M12 7v5l4 2",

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
const navKeys = [
  ...new Set([
    ...Object.keys(db.nav),
    "design-history",
  ]),
];
export default function Dashboard({ tab = "overview" } = {}) {
  if (!navKeys.includes(tab))
    throw Object.assign(new Error("Unknown dashboard page"), { status: 404 });
  return `<div class="dash" data-tab="${tab}"></div>`;
}

export function mount(main, lang, context = {}) {
  const root = main.querySelector(".dash"),
    tab = root.dataset.tab,
    fa = lang === "fa",
    s = state;
const liveTabs = new Set([
  "overview",
  "profile",
  "notifications",
  "projects",
  "project-details",
  "consultation",
  "my-consultations",
  "questionnaire",
  "referral",
  "files",
  "settings",
  "comparison",
  "results",
"design-history",
"tour",
  "tour",
  "change-password",
  "studio",

  // Phase 5 — Billing
  "pricing",
  "checkout",
  "payment-result",
  "transactions",
"invoices",
]);
  const liveTab = liveTabs.has(tab);
  const controller = new AbortController();
  const signal = controller.signal;
  const abort = () => controller.abort();
  if (context.signal?.aborted) abort();
  else context.signal?.addEventListener("abort", abort, { once: true });
  const active = () => !signal.aborted && root.isConnected;
  let account = null;
  let summary = null;
  let notifications = null;
  let projects = null;
  let projectDetail = null;
  let projectFilter = "";
  let projectPage = 1;
  const selectedProjectId = tab === "project-details" ? projectIdFromHash(location.hash) : null;
  const routeQuery = new URLSearchParams(location.hash.split("?")[1] || "");
  const consultationId = tab === "my-consultations" ? projectIdFromHash(location.hash) : null;
  const linkedProjectId = tab === "consultation" ? projectIdFromHash(location.hash, "project_id") : null;
  const badConsultationId = tab === "my-consultations" && routeQuery.has("id") && !consultationId;
  const badLinkedProject = tab === "consultation" && routeQuery.has("project_id") && !linkedProjectId;
  let consultations = null;
  let consultationDetail = null;
  let consultationPage = 1;
  let consultationProjects = [];
  let moreConsultationProjects = false;
  let projectPickerError = false;
  let unreadCount = null;
  let loading = true;
  let liveError = "";
  let pending = false;
  const ui = (en, persian) => fa ? persian : en;
  const fail = error => error?.status === 0
    ? ui("Unable to connect to the server.", "ارتباط با سرور برقرار نشد.")
    : error?.status === 429
      ? ui("Too many requests. Please wait.", "تعداد درخواست‌ها زیاد است؛ کمی صبر کنید.")
      : ui("Unable to load or save information. Please try again.", "دریافت یا ذخیره اطلاعات انجام نشد؛ دوباره تلاش کنید.");
  function handleSessionError(error) {
    if (!active()) return true;
    if (error?.status === 401 || (error?.status === 403 && /inactive/i.test(error.message ?? ""))) {
      clearAccessToken();
      return true;
    }
    return false;
  }
  const t = translator(lang, "dashboard"),
    l = (pair) => pair[+fa],
    n = (v) => Number(v).toLocaleString(fa ? "fa" : "en"),
title = (k) =>
  k === "design-history"

    ? ui(
        "Design History",
        "تاریخچه طرح‌ها"
      )

    : l(db.nav[k]);  const link = (k, label = title(k), cls = "d-btn") =>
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
        <a href="${href("profile")}"><b>${esc((account?.name || account?.email || ui("Client", "مشتری")).trim().slice(0,1))}</b>
          <span>${name()}<small>${t("account")}</small></span></a>
        <button type="button" class="ax-fold" data-action="fold" aria-label="${text("fold")}">${icon("fold")}</button>
        <button type="button" class="ax-hide" data-action="menu" aria-label="${t("close")}">${icon("close")}</button>
      </div>
      ${item("overview")}
      ${item("projects",title("projects"))}
     ${group(
  "studio",
  title("studio"),
  [
    "studio",
    "questionnaire",
    "results",
    "design-history",
    "comparison",
    "tour"
  ]
)}
      
      ${group("consultation",t("consultations"),["consultation","my-consultations"])}
      
      ${group("pricing",t("billing"),["pricing","transactions","invoices"])}
      ${item("referral")}
      ${group("settings",title("settings"),["profile","settings","change-password"])}
      <button type="button" data-action="logout" title="${ui("Sign out", "خروج از حساب")}">${icon("exit")}<span>${ui("Sign out", "خروج از حساب")}</span></button>
    </nav>`;
  }
  function quickNav(){
    return `<nav class="ax-quick" aria-label="${text("quick")}">${["overview","projects","studio","messages","profile"].map(k =>
      item(k, text(k))).join("")}</nav>`;
  }
  function toolbar(){
    const count = unreadCount;
    return `<div class="ax-toolbar">
      <button type="button" data-action="menu" class="ax-menu" aria-controls="customer-nav" aria-expanded="false">${icon("overview")}${text("menu")}${icon("down")}</button>
      <h1>${tab === "overview" ? text("hello") + " " + name() : title(tab)}</h1>
      <div class="ax-tools">
        <a class="ax-bell" href="${href("notifications")}" aria-label="${t("notifications")} ${count === null ? "" : " (" + n(count) + ")"}">${icon("bell")}${count > 0 ? "<i></i>" : ""}</a>
        ${liveTab || loading || liveError ? "" : `<a class="ax-wallet" href="${href("pricing")}" title="${title("pricing")}">${icon("pricing")}${n(s.credits)} ${text("credits")} · ${ui("Demo","آزمایشی")}${icon("arrow")}</a>`}
        ${!loading && !liveError && tab==="projects" ? btn("newProject",icon("plus")+t("newProject"),"d-btn ax-start d-new") : tab==="overview" ? `<a class="d-btn ax-start" href="${href("projects")}">${icon("projects")}${ui("My projects", "پروژه‌های من")}</a>` : ""}
      </div>
    </div>`;
  }
  const name = () => esc(account?.name || account?.email || ui("Client", "مشتری"));
  const missing = () => ui("Not available", "اطلاعات موجود نیست");
  const statusLabel = value => ({
    draft: ui("Draft", "پیش‌نویس"),
    submitted: ui("Submitted", "ارسال شده"),
    in_progress: ui("In progress", "در حال انجام"),
    review: ui("In review", "در حال بررسی"),
    completed: ui("Completed", "تکمیل شده"),
    cancelled: ui("Cancelled", "لغو شده"),
    pending: ui("Pending", "در انتظار تأیید"),
    confirmed: ui("Confirmed", "تأیید شده"),
    scheduled: ui("Scheduled", "زمان‌بندی شده"),
    rejected: ui("Rejected", "رد شده"),
    not_started: ui("Not started", "شروع نشده"),
  })[value] || (value ? esc(value) : missing());
  const fmtDate = value => {
    if (!value) return missing();
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? esc(value) : d.toLocaleString(fa ? "fa-IR" : "en-GB", {
      dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran",
    });
  };
  const consultationDate = value => {
    if (!value) return missing();
    // A timezone-less value must not be reinterpreted as the browser's zone.
    return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? fmtDate(value)
      : esc(value) + " · " + ui("Server time (timezone unspecified)", "زمان سرور (منطقه زمانی مشخص نیست)");
  };
  const projectTitle = p => esc(p.title || (p.id ? "#" + p.id : missing()));
  const projectLink = p => p.id
    ? `<a href="${projectHref(p.id)}">${projectTitle(p)}</a>`
    : projectTitle(p);
  const notificationRow = (item, canMark = false) => row(
    `<strong>${item.read === false ? "● " : ""}${esc(item.title || ui("Notification","اعلان"))}</strong>
      ${item.message ? `<p>${esc(item.message)}</p>` : ""}
      ${item.createdAt ? `<small>${fmtDate(item.createdAt)}</small>` : ""}`,
    canMark && item.id && item.read === false ? btn("live-read:" + item.id, t("markRead"), "d-text") : "",
  );
  function overview(){
    if (!summary) return empty(missing());
    const { counters, current, currentKnown, questionnaire, questionnaireKnown, nextConsultation, nextKnown, recentProjects, recentNotifications } = summary;
    const metrics = [
      ["total", ui("Total projects", "کل پروژه‌ها")],
      ["draft", ui("Drafts", "پیش‌نویس‌ها")],
      ["submitted", ui("Submitted", "ارسال شده")],
      ["in_progress", ui("In progress", "در حال انجام")],
      ["review", ui("In review", "در حال بررسی")],
      ["completed", ui("Completed", "تکمیل شده")],
      ["cancelled", ui("Cancelled", "لغو شده")],
    ].filter(([key]) => counters[key] !== null);
    return `
      ${metrics.length ? `<div class="d-grid">${metrics.map(([key,label]) =>
        `<section class="d-box"><p>${label}</p><h2>${n(counters[key])}</h2></section>`).join("")}</div>` : ""}
      <div class="d-feature d-sub">
        <section class="d-box ax-info">
          <h2>${text("current")}</h2>
          ${current ? `<h3>${projectLink(current)}</h3><p class="d-tag">${statusLabel(current.status)}</p>${current.description ? `<p>${esc(current.description)}</p>` : ""}` : empty(currentKnown ? ui("No current project yet.", "هنوز پروژه جاری ندارید.") : missing())}
          <div class="d-line"><h3>${ui("Questionnaire progress", "پیشرفت پرسش‌نامه")}</h3>${current?.id ? `<a class="d-text" href="${questionnaireHref(current.id)}">${ui("Open questionnaire","مشاهده پرسش‌نامه")}</a>` : ""}</div>
          ${questionnaire ? `<p>${statusLabel(questionnaire.status)}</p>${questionnaire.percent !== null ? `<progress max="100" value="${questionnaire.percent}" aria-label="${ui("Questionnaire progress", "پیشرفت پرسش‌نامه")}"></progress> <b>${n(questionnaire.percent)}%</b>` : ""}${questionnaire.answered !== null && questionnaire.total !== null ? `<p>${n(questionnaire.answered)} / ${n(questionnaire.total)}</p>` : ""}` : empty(questionnaireKnown ? ui("No questionnaire progress to show.", "پیشرفت پرسش‌نامه‌ای برای نمایش وجود ندارد.") : missing())}
        </section>
        <section class="d-box">
          <div class="d-line"><h2>${ui("Next consultation", "مشاوره بعدی")}</h2>${link("my-consultations",t("viewAll"),"d-text")}</div>
          ${nextConsultation ? `<h3>${esc(nextConsultation.subject || ui("Consultation", "مشاوره"))}</h3><p>${statusLabel(nextConsultation.status)}</p>${nextConsultation.date ? row(ui("Scheduled time","زمان تعیین‌شده"),consultationDate(nextConsultation.date)) : nextConsultation.preferredDate ? row(ui("Preferred time","زمان پیشنهادی"),consultationDate(nextConsultation.preferredDate)) : ""}` : empty(nextKnown ? ui("No upcoming consultation.", "مشاوره پیش‌رویی ندارید.") : missing())}
        </section>
      </div>
      <section class="d-box d-sub">
        <div class="d-line"><h2>${ui("Recent projects", "پروژه‌های اخیر")}</h2>${link("projects", t("viewAll"), "d-text")}</div>
        ${recentProjects === null ? empty(missing()) : recentProjects.map(p => row(`<strong>${projectLink(p)}</strong>`, statusLabel(p.status))).join("") || empty(ui("No projects yet.", "هنوز پروژه‌ای ندارید."))}
      </section>
      <section class="d-box d-sub">
        <div class="d-line"><h2>${ui("Recent notifications","اعلان‌های اخیر")}</h2>${link("notifications",t("viewAll"),"d-text")}</div>
        ${recentNotifications === null ? empty(missing()) : recentNotifications.map(item => notificationRow(item)).join("") || empty(ui("No notifications yet.", "هنوز اعلانی ندارید."))}
      </section>`;
  }
  function projectsContent() {
    if (!projects) return empty(missing());
    const filter = `<div class="d-line d-sub">
      <label>${ui("Project status", "وضعیت پروژه")}
        <select name="live-project-filter" aria-label="${ui("Filter projects", "فیلتر پروژه‌ها")}">
          <option value="">${ui("All projects", "همه پروژه‌ها")}</option>
          ${PROJECT_STATUSES.map(status => `<option value="${status}" ${projectFilter === status ? "selected" : ""}>${statusLabel(status)}</option>`).join("")}
        </select>
      </label>
    </div>`;
    const list = projects.items.length
      ? `<div class="d-grid">${projects.items.map(p => `<article class="d-box">
          <div class="d-line"><span class="d-tag">${statusLabel(p.status)}</span><small dir="ltr">#${p.id}</small></div>
          <h2>${projectLink(p)}</h2>
          ${p.description ? `<p>${esc(p.description.length > 130 ? p.description.slice(0, 130) + "…" : p.description)}</p>` : ""}
          ${p.serviceName ? `<small>${esc(p.serviceName)}</small>` : ""}
          ${p.updatedAt || p.createdAt ? `<p><small>${fmtDate(p.updatedAt || p.createdAt)}</small></p>` : ""}
          <a class="d-text" href="${projectHref(p.id)}">${t("viewProject")} ${icon("arrow")}</a>
        </article>`).join("")}</div>`
      : `<section class="d-box"><p>${projectFilter ? ui("No projects with this status.", "پروژه‌ای با این وضعیت وجود ندارد.") : ui("You have not created a project yet.", "هنوز پروژه‌ای ایجاد نکرده‌اید.")}</p>
        ${projectFilter ? btn("clear-project-filter", ui("Show all projects", "نمایش همه پروژه‌ها"), "d-text") : btn("newProject", icon("plus") + t("newProject"))}</section>`;
    return filter + list + (projects.lastPage > 1 || projects.page > 1 ? `<div class="d-line d-sub">
      ${projects.page > 1 ? btn("project-page:" + (projects.page - 1), t("previous"), "d-text") : ""}
      <span>${n(projects.page)} / ${n(projects.lastPage)}</span>
      ${projects.page < projects.lastPage ? btn("project-page:" + (projects.page + 1), t("next"), "d-text") : ""}
    </div>` : "");
  }
 function projectDetailsContent() {
  const p = projectDetail;

  if (!p) {
    return `
      <section class="d-box">
        <p>${ui(
          "Select a project from your list.",
          "یک پروژه از لیست پروژه‌های خود انتخاب کنید."
        )}</p>
        ${link("projects")}
      </section>
    `;
  }

  const editable = p.status === "draft";
  const cancellable = editable || p.status === "submitted";

  return `
    <div class="d-line d-sub">
      ${link(
        "projects",
        ui("Back to projects", "بازگشت به پروژه‌ها"),
        "d-text"
      )}
    </div>

    <div class="d-feature">

      <section class="d-box">

        <div class="d-line">
          <span class="d-tag">${statusLabel(p.status)}</span>
          <small dir="ltr">#${p.id}</small>
        </div>

        <h2>${projectTitle(p)}</h2>

        <h3>${ui("Description", "توضیحات پروژه")}</h3>

        ${
          p.description
            ? `<p style="white-space:pre-wrap">${esc(p.description)}</p>`
            : empty(
                ui(
                  "No description provided.",
                  "توضیحی ثبت نشده است."
                )
              )
        }

        ${
          p.serviceName
            ? row(ui("Service", "خدمت"), esc(p.serviceName))
            : ""
        }

        ${
          p.createdAt
            ? row(ui("Created", "تاریخ ایجاد"), fmtDate(p.createdAt))
            : ""
        }

        ${
          p.updatedAt
            ? row(ui("Updated", "آخرین تغییر"), fmtDate(p.updatedAt))
            : ""
        }

        ${
          p.submittedAt
            ? row(ui("Submitted", "تاریخ ارسال"), fmtDate(p.submittedAt))
            : ""
        }

      </section>

      <section class="d-box">

        <h2>${ui("Project actions", "عملیات پروژه")}</h2>

        ${
          editable
            ? `
              <p>
                ${ui(
                  "Edit your draft or send it for review.",
                  "پیش‌نویس را ویرایش کنید یا برای بررسی ارسال کنید."
                )}
              </p>

              <div class="d-line d-sub">

                ${btn(
                  "edit-live-project",
                  ui("Edit project", "ویرایش پروژه"),
                  "d-text"
                )}

                ${btn(
                  "ask-project-submit",
                  ui("Submit project", "ارسال پروژه")
                )}

              </div>
            `
            : `
              <p>
                ${ui(
                  "Only draft projects can be edited.",
                  "فقط پروژه‌های پیش‌نویس قابل ویرایش هستند."
                )}
              </p>
            `
        }

        ${
          cancellable
            ? `
              <div class="d-sub">
                ${btn(
                  "ask-project-cancel",
                  ui("Cancel project", "لغو پروژه"),
                  "d-text"
                )}
              </div>
            `
            : ""
        }

        <!-- Questionnaire -->

        <div class="d-sub">
          <a
            class="d-text"
            href="${questionnaireHref(p.id)}"
          >
            ${ui("Design questionnaire", "پرسش‌نامه طراحی")}
            ${icon("arrow")}
          </a>
        </div>

        <!-- Project files -->

        <div class="d-sub">
          <a
            class="d-text"
            href="${filesHref(p.id)}"
          >
            ${ui("Project files", "فایل‌های پروژه")}
            ${icon("arrow")}
          </a>
        </div>

        <!-- AI Design Studio -->

        <div class="d-sub">
          <a
            class="d-btn"
            href="${aiStudioHref(p.id)}"
          >
            ${ui(
              "AI Design Studio",
              "استودیو طراحی هوش مصنوعی"
            )}
            ${icon("arrow")}
          </a>
        </div>

        <!-- Consultation -->

        ${
          p.status !== "cancelled"
            ? `
              <div class="d-sub">
                <a
                  class="d-text"
                  href="${requestConsultationHref(p.id)}"
                >
                  ${ui(
                    "Request consultation",
                    "درخواست مشاوره"
                  )}
                  ${icon("arrow")}
                </a>
              </div>
            `
            : ""
        }

      </section>

    </div>
  `;
}
  const consultationTitle = c => esc(c.subject || "#" + c.id);
  const consultationProject = c => c.projectId
    ? `<a href="${projectHref(c.projectId)}">${esc(c.projectTitle || "#" + c.projectId)}</a>` : "";
  function consultationFormContent() {
    if (badLinkedProject) return `<section class="d-box"><p role="alert">${ui("Invalid linked project.", "شناسه پروژه معتبر نیست.")}</p>${link("projects")}</section>`;
    const options = consultationProjects.map(p => `<option value="${p.id}" ${linkedProjectId === p.id ? "selected" : ""}>${projectTitle(p)}</option>`).join("");
    return `<div class="d-feature">
      <form class="d-box d-fields" data-form="live-consultation-request">
        <label>${ui("Subject", "موضوع مشاوره")}<input name="subject" maxlength="255" required></label>
        <label>${ui("Message", "شرح درخواست")}<textarea name="message" rows="6" required></textarea></label>
        <label>${ui("Related project (optional)", "پروژه مرتبط (اختیاری)")}
          <select name="client_project_id">${linkedProjectId ? "" : '<option value="">' + ui("No project selected", "بدون پروژه مرتبط") + '</option>'}${options}</select>
        </label>
        ${projectPickerError ? `<p><small>${ui("Project options could not be loaded. You can request a general consultation.", "دریافت لیست پروژه‌ها ممکن نشد. می‌توانید مشاوره عمومی درخواست کنید.")}</small></p>` : ""}
        ${moreConsultationProjects ? `<p><small>${ui("For another project, request from its project details page.", "برای سایر پروژه‌ها از صفحه جزئیات همان پروژه درخواست ثبت کنید.")}</small> ${link("projects", title("projects"), "d-text")}</p>` : ""}
        <label>${ui("Preferred date and time (optional, Tehran)", "تاریخ و ساعت پیشنهادی (اختیاری، به وقت تهران)")}
          <input type="datetime-local" dir="ltr" name="preferred_at" min="${minTehranDateTime()}" step="60">
        </label>
        <p>${ui("Your preferred time is not a confirmed appointment. The team will confirm the schedule.", "زمان پیشنهادی به معنی رزرو قطعی نیست. زمان نهایی توسط تیم تأیید خواهد شد.")}</p>
        <button type="submit" class="d-btn">${ui("Send consultation request", "ارسال درخواست مشاوره")}</button>
        <p role="status" data-consultation-status></p>
      </form>
      <section class="d-box"><h2>${ui("My consultations", "مشاوره‌های من")}</h2>${link("my-consultations",t("viewAll"),"d-text")}</section>
    </div>`;
  }
  function consultationsContent() {
    if (badConsultationId) return `<section class="d-box"><p role="alert">${ui("Invalid consultation ID.", "شناسه مشاوره معتبر نیست.")}</p>${link("my-consultations")}</section>`;
    if (consultationId) {
      const c = consultationDetail;
      if (!c) return empty(missing());
      return `<div class="d-line d-sub">${link("my-consultations",ui("Back to consultations","بازگشت به مشاوره‌ها"),"d-text")}</div>
        <div class="d-feature">
          <section class="d-box">
            <div class="d-line"><span class="d-tag">${statusLabel(c.status)}</span><small dir="ltr">#${c.id}</small></div>
            <h2>${consultationTitle(c)}</h2>
            ${c.message ? `<p style="white-space:pre-wrap">${esc(c.message)}</p>` : ""}
            ${c.projectId ? row(ui("Related project","پروژه مرتبط"),consultationProject(c)) : ""}
            ${c.serviceName ? row(ui("Service","خدمت"),esc(c.serviceName)) : ""}
            ${c.createdAt ? row(ui("Requested on","تاریخ درخواست"),fmtDate(c.createdAt)) : ""}
            ${c.preferredAt ? row(ui("Preferred time","زمان پیشنهادی"),consultationDate(c.preferredAt)) : ""}
            ${c.scheduledAt ? row(ui("Scheduled time","زمان تعیین‌شده"),consultationDate(c.scheduledAt)) : ""}
          </section>
          <section class="d-box">
            <h2>${ui("Appointment status","وضعیت مشاوره")}</h2>
            <p>${c.status === "pending" ? ui("Your request is awaiting confirmation.","درخواست شما در انتظار تأیید است.") : statusLabel(c.status)}</p>
            ${c.status === "pending" ? btn("ask-consultation-cancel",ui("Cancel request","لغو درخواست"),"d-text") : ""}
          </section>
        </div>`;
    }
    if (!consultations) return empty(missing());
    return `<div class="d-line d-sub">${link("consultation",ui("New consultation request","درخواست مشاوره جدید"))}</div>
      <section class="d-box">
        ${consultations.items.map(c => row(
          `<strong><a href="${consultationHref(c.id)}">${consultationTitle(c)}</a></strong>
          <p>${statusLabel(c.status)}</p>
          ${c.scheduledAt ? `<small>${ui("Scheduled","زمان تعیین‌شده")}: ${consultationDate(c.scheduledAt)}</small>` : c.preferredAt ? `<small>${ui("Preferred","زمان پیشنهادی")}: ${consultationDate(c.preferredAt)}</small>` : ""}`,
          `<a class="d-text" href="${consultationHref(c.id)}">${ui("Details","جزئیات")} ${icon("arrow")}</a>`
        )).join("") || empty(ui("No consultation requests yet.","هنوز درخواست مشاوره‌ای ثبت نکرده‌اید."))}
      </section>
      ${consultations.lastPage > 1 || consultations.page > 1 ? `<div class="d-line d-sub">
        ${consultations.page > 1 ? btn("consultation-page:"+(consultations.page-1),t("previous"),"d-text") : ""}
        <span>${n(consultations.page)} / ${n(consultations.lastPage)}</span>
        ${consultations.page < consultations.lastPage ? btn("consultation-page:"+(consultations.page+1),t("next"),"d-text") : ""}
      </div>` : ""}`;
  }
  function profileContent() {
    return `<div class="d-feature"><form class="d-box d-fields" data-form="live-profile">
      <label>${t("fullName")}<input name="name" value="${esc(account?.name || "")}" maxlength="255" required></label>
      <label>${t("email")}<input type="email" name="email" value="${esc(account?.email || "")}" dir="ltr" readonly></label>
      <label>${t("phone")}<input type="tel" name="phone" value="${esc(account?.phone || "")}" maxlength="20" dir="ltr"></label>
      <label>${t("language")}<select name="locale"><option value="en" ${(account?.locale || lang) === "en" ? "selected" : ""}>English</option><option value="fa" ${(account?.locale || lang) === "fa" ? "selected" : ""}>فارسی</option></select></label>
      ${save}
    </form><div class="d-sidecards"><div class="d-box">${link("settings",title("settings"))}</div></div></div>`;
  }
  function settingsContent() {
    const locale=account?.locale || "";
    return `<div class="d-feature">
      <form class="d-box d-fields" data-form="live-settings">
        <h2>${ui("Account language","زبان حساب کاربری")}</h2>
        <label>${ui("Preferred language","زبان ترجیحی")}<select name="locale" required>
          <option value="" disabled ${!locale?"selected":""}>${ui("Choose a language","انتخاب زبان")}</option>
          <option value="en" ${locale==="en"?"selected":""}>English</option>
          <option value="fa" ${locale==="fa"?"selected":""}>فارسی</option>
        </select></label>
        <p>${ui("This preference is saved in your account. Use the language switch to change the displayed interface.","این ترجیح در حساب کاربری ذخیره می‌شود. برای تغییر زبان نمایش سایت از دکمه تغییر زبان استفاده کنید.")}</p>
        ${save}
      </form>
      <div class="d-sidecards">
        <section class="d-box"><h2>${ui("Account information","اطلاعات حساب")}</h2>
          ${row(t("fullName"),esc(account?.name || "—"))}
          ${row(t("email"),`<bdi dir="ltr">${esc(account?.email || "—")}</bdi>`)}
          ${link("profile",ui("Edit profile","ویرایش پروفایل"),"d-text")}
        </section>
        <section class="d-box"><h2>${t("accountSecurity")}</h2>${link("change-password",title("change-password"),"d-text")}</section>
        <section class="d-box"><h2>${title("notifications")}</h2>${link("notifications",ui("View notifications","مشاهده اعلان‌ها"),"d-text")}</section>
      </div>
    </div>`;
  }
  function passwordContent(){
    return `<form class="d-box d-fields" data-form="live-password" novalidate>
      <p>${ui("Enter your current password and choose a new one. After a successful change, sign in again.","رمز عبور فعلی و رمز عبور جدید را وارد کنید. پس از تغییر موفق، دوباره وارد حساب شوید.")}</p>
      <label>${ui("Current password","رمز عبور فعلی")}<input name="current_password" type="password" required autocomplete="current-password" dir="ltr"></label>
      <label>${ui("New password (at least 8 characters)","رمز عبور جدید (حداقل ۸ کاراکتر)")}<input name="password" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>
      <label>${ui("Confirm new password","تکرار رمز عبور جدید")}<input name="password_confirmation" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>
      <div class="d-line">${submit(ui("Change password","تغییر رمز عبور"))} ${link("settings",title("settings"),"d-text")}</div>
      <p role="status" aria-live="polite" data-password-status></p>
    </form>`;
  }
  function notificationContent() {
    if (!notifications) return empty(missing());
    return `<div class="d-box">
      ${row(t("inbox"), btn("live-read-all", t("markAllAsRead"), "d-text"))}
      ${notifications.items.map(item => notificationRow(item, true)).join("") || empty(ui("No notifications yet.", "هنوز اعلانی ندارید."))}
      ${notifications.lastPage > 1 || notifications.page > 1 ? `<div class="d-line d-sub">${notifications.page > 1 ? btn("live-page:" + (notifications.page - 1),t("previous"),"d-text") : ""}<span>${n(notifications.page)} / ${n(notifications.lastPage)}</span>${notifications.page < notifications.lastPage ? btn("live-page:" + (notifications.page + 1),t("next"),"d-text") : ""}</div>` : ""}
    </div>`;
  }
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
    if (loading) return `<div class="d-box" role="status">${ui("Loading…", "در حال دریافت اطلاعات…")}</div>`;
    if (liveError) return `<div class="d-box"><p role="alert">${esc(liveError)}</p>${btn("reload-live",ui("Try again", "تلاش مجدد"))} ${tab === "project-details" ? link("projects", ui("Back to projects", "بازگشت به پروژه‌ها"), "d-text") : tab === "my-consultations" && consultationId ? link("my-consultations",ui("Back to consultations","بازگشت به مشاوره‌ها"),"d-text") : tab === "consultation" && linkedProjectId ? link("consultation",ui("General consultation","مشاوره عمومی"),"d-text") : ""}</div>`;
    if (liveTab) {
      if (
  ["pricing", "checkout", "payment-result"].includes(tab)
) {
  return '<div data-client-billing></div>';
}
      if (tab === "overview") return overview();
      if (tab === "profile") return profileContent();
      if (tab === "notifications") return notificationContent();
      if (tab === "projects") return projectsContent();
      if (tab === "project-details") return projectDetailsContent();
      if (tab === "referral") {
  return '<div data-client-referral></div>';
}
      if (tab === "consultation") return consultationFormContent();
      if (tab === "my-consultations") return consultationsContent();
      if (tab === "comparison") {
  return `<div data-client-ai-comparison></div>`;
}
if (
  tab === "transactions" ||
  tab === "invoices"
) {
  return '<div data-client-billing-history></div>';
}
      if (tab === "questionnaire") return '<div data-client-questionnaire></div>';
      if (tab === "files") return '<div data-client-project-files></div>';
      if (tab === "settings") return settingsContent();
      if (tab === "tour") {
  return '<div data-client-ai-tour></div>';
}
   if (tab === "design-history") {

  return '<div data-client-ai-history></div>';

}

if (tab === "results") {

  return '<div data-client-ai-results></div>';

}
      if (tab === "change-password") return passwordContent();
      if (tab === "studio") {
  return '<div data-client-ai></div>';
}
    }
    switch (tab) {
      case "designs":
        return grid(latest());
      case "favorites":
        return grid([...s.likes]);
      case "studio":
        return `<div class="d-studio">${pic(db.designs[3])}<div><h2>${t("startWithYourSpace")}</h2><p>${t("chooseARoomAndAStyle")}</p>${link("questionnaire", t("startDesignBrief"))}</div></div><div class="d-sub d-grid">${["results", "comparison", "tour"].map((k) => link(k, icon(k) + title(k), "d-box d-line")).join("")}</div>`;
      case "results":
        return `<div class="d-line d-sub"><p>${t("sampleDesignsAiGenerationIsOffline")}</p>${link("comparison")}</div>${grid(s.results.length ? s.results : ids.slice(0, 3))}<div class="d-sub">${link("questionnaire", t("editBrief"), "d-text")}</div>`;
      case "comparison":
        return `<div class="d-box"><div class="d-line">${field("0", db.designs)}${field("1", db.designs)}</div><div class="d-compare" dir="ltr">${s.pair.map((i) => pic(db.designs[i], l(db.designs[i].name))).join("")}<span></span><input type="range" min="0" max="100" value="50" aria-label="${title("comparison")}"></div><p>${t("dragTheDividerToCompare")}</p></div>`;
      case "tour":
        return `<div class="d-box"><p>${t("dragToExploreTheSampleGallery")}</p><canvas class="d-pano" tabindex="0" aria-label="${title("tour")}"></canvas><div class="d-line">${upload("tour", t("openPanorama"))}${s.tour ? btn("sample", t("sampleGallery"), "d-text") : ""}${btn("reset", t("resetView"), "d-text")}</div></div>`;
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

  if (root.classList.contains("ax-open")) {
    drawer(false, false);
  }

  stop();

  root.innerHTML = `
    ${railHTML()}

    <button
      class="ax-shade"
      tabindex="-1"
      data-action="menu"
      aria-label="${t("close")}"
    ></button>

    <section class="ax-main d-body">

      ${toolbar()}

      ${
        liveTab
          ? ""
          : `
            <p class="d-demo">
              ${ui(
                "Preview only — this section is not connected to the server. Sample changes are not saved to your account.",
                "پیش‌نمایش — این بخش هنوز به سرور متصل نیست و تغییرات نمونه در حساب شما ذخیره نمی‌شوند."
              )}
            </p>

            ${asmaGalleryReference(tab, lang)}
          `
      }

      ${content()}

      <p role="status" class="d-feedback"></p>

    </section>

    ${quickNav()}

    <dialog class="d-modal"></dialog>
  `;

  document.title =
    "DUNA — " + root.querySelector("h1").textContent;

  syncFold();

  const rail = root.querySelector(".ax-rail");

  if (pos != null) {

    rail.scrollTop = pos;

  } else {

    const active = rail.querySelector(
      "[aria-current],.ax-current"
    );

    if (
      active &&
      active.offsetTop > rail.clientHeight - 55
    ) {
      rail.scrollTop = active.offsetTop - 90;
    }
  }

  stop = () => {};

  // جلوگیری از اجرای کامپوننت‌ها هنگام بارگذاری یا خطا

  if (loading || liveError) return;

  /* =============================================
     DASHBOARD COMPONENTS
  ============================================= */

  switch (tab) {

    case "comparison": {

      const host = root.querySelector(
        "[data-client-ai-comparison]"
      );

      if (host) {
        stop = mountClientAiComparison(host, {
          lang,
          signal,
        });
      }

      break;
    }
    
    case "pricing":
case "checkout":
case "payment-result": {

  const host = root.querySelector(
    "[data-client-billing]"
  );

  if (host) {
    stop = mountClientBilling(host, {
      lang,
      signal,
      tab: tab === "payment-result"
        ? "checkout"
        : tab,
    });
  }

  break;
}
case "transactions":
case "invoices": {

  const host = root.querySelector(
    "[data-client-billing-history]"
  );

  if (host) {

    stop = mountClientBillingHistory(host, {
      lang,
      signal,
      tab,
    });
  }

  break;
}

    case "tour": {

      const host = root.querySelector(
        "[data-client-ai-tour]"
      );

      if (host) {
        stop = mountClientAiTour(host, {
          lang,
          signal,
          mountPanorama: panorama,
        });
      }

      break;
    }

    case "questionnaire": {

      const host = root.querySelector(
        "[data-client-questionnaire]"
      );

      if (host) {
        stop = mountClientQuestionnaire(host, {
          lang,
          signal,
        });
      }

      break;
    }

    case "files": {

      const host = root.querySelector(
        "[data-client-project-files]"
      );

      if (host) {
        stop = mountClientProjectFiles(host, {
          lang,
          signal,
        });
      }

      break;
    }
    case "design-history": {

  const host = root.querySelector(
    "[data-client-ai-history]"
  );

  if (host) {

    stop = mountClientAiHistory(host, {

      lang,

      signal,

    });

  }

  break;
}

    case "results": {

  const host = root.querySelector(
    "[data-client-ai-results]"
  );

  if (host) {

    stop = mountClientAiResults(host, {
      lang,
      signal,
      owner: account?.id ?? account?.email,
    });

  }

  break;
}
case "referral": {

  const host = root.querySelector(
    "[data-client-referral]"
  );

  if (host) {
    stop = mountClientReferral(host, {
      lang,
      signal,
    });
  }

  break;
}

    case "studio": {

      const host = root.querySelector(
        "[data-client-ai]"
      );

      if (host) {
        stop = mountClientAiStudio(host, {
          lang,
          signal,
          owner: account?.id ?? account?.email,
        });
      }

      break;
    }

  }
}
  function modal(html) {
    const el = root.querySelector("dialog");
    el.innerHTML = `<button data-action="close" class="d-close" aria-label="${t("close")}">${icon("close")}</button>${html}`;
    el.showModal();
  }
  function feedback(msg) {
    const status = root.querySelector(".d-feedback");
    status.textContent = msg;
    status.getAnimations?.()?.forEach((animation) => {
      animation.currentTime = 0;
    });
  }
  async function loadLive() {
    if (!active()) return;
    loading = true;
    unreadCount = null;
    liveError = "";
    draw();
    try {
      const session = context.clientSession ?? await getCurrentClient(signal);
      if (!active()) return;
      account = normalizeClient(session);
      const owner = account.id ?? account.email;
      if (previewOwner !== owner) resetPreview(owner);
      if (tab === "overview") {
        summary = await getDashboardSummary(lang, signal);
        if (!active()) return;
        unreadCount = summary.unreadCount;
      } else if (tab === "profile" || tab === "settings") {
        account = await getClientProfile(signal);
        if (!active()) return;
      } else if (tab === "notifications") {
        notifications = await getNotifications(lang, 1, signal);
        if (!active()) return;
      } else if (tab === "projects") {
        projects = await listClientProjects({ lang, status: projectFilter, page: projectPage, signal });
        if (!active()) return;
        projectPage = projects.page;
      } else if (tab === "project-details" && selectedProjectId) {
        projectDetail = await getClientProject(selectedProjectId, lang, signal);
        if (!active()) return;
      } else if (tab === "consultation" && !badLinkedProject) {
        consultationProjects = [];
        moreConsultationProjects = false;
        projectPickerError = false;
        if (linkedProjectId) {
          // Verify ownership through the server before displaying a linked request.
          const project = await getClientProject(linkedProjectId, lang, signal);
          if (!active()) return;
          if (project.status === "cancelled") throw Object.assign(new Error("Unavailable linked project."),{status:403});
          consultationProjects = [project];
        } else {
          try {
            const result = await listClientProjects({lang,page:1,signal});
            if (!active()) return;
            consultationProjects = result.items.filter(p => p.status !== "cancelled");
            moreConsultationProjects = result.lastPage > 1;
          } catch (error) {
            if (handleSessionError(error)) return;
            projectPickerError = true;
          }
        }
      } else if (tab === "my-consultations" && !badConsultationId) {
        if (consultationId) consultationDetail = await getClientConsultation(consultationId,lang,signal);
        else {
          consultations = await listClientConsultations({lang,page:consultationPage,signal});
          consultationPage = consultations.page;
        }
        if (!active()) return;
      }
      if (unreadCount === null) {
        try {
          unreadCount = await getUnreadCount(signal);
        } catch (error) {
          if (handleSessionError(error)) return;
          // A failed badge count must not hide working profile/summary data.
        }
      }
    } catch (error) {
      if (handleSessionError(error)) return;
      liveError = tab === "project-details" && [403, 404].includes(error?.status)
        ? ui("Project not found or access is not allowed.", "پروژه پیدا نشد یا اجازه دسترسی به آن را ندارید.")
        : tab === "my-consultations" && consultationId && [403,404].includes(error?.status)
          ? ui("Consultation not found or access is not allowed.","مشاوره پیدا نشد یا اجازه دسترسی به آن را ندارید.")
          : tab === "consultation" && linkedProjectId && [403,404].includes(error?.status)
            ? ui("The linked project is not available.","پروژه مرتبط در دسترس نیست.")
            : fail(error);
    }
    if (!active()) return;
    loading = false;
    draw();
  }

  function consultationFeedback(message) {
    const status = root.querySelector("[data-consultation-status]");
    if (status) status.textContent = message;
    else feedback(message);
  }
  async function sendConsultation(form, f) {
    if (tab !== "consultation" || pending || loading || liveError || badLinkedProject || !active()) return;
    const subject = String(f.get("subject") ?? "").trim();
    const message = String(f.get("message") ?? "").trim();
    if (!subject || !message) {
      consultationFeedback(ui("Enter a subject and message.","موضوع و شرح درخواست را وارد کنید."));
      return;
    }
    const selected = String(f.get("client_project_id") ?? "").trim();
    const project = selected ? projectId(selected) : null;
    if ((linkedProjectId && project !== linkedProjectId) ||
        (selected && (!project || !consultationProjects.some(p => p.id === project)))) {
      consultationFeedback(ui("Select one of your own projects.","یکی از پروژه‌های حساب خود را انتخاب کنید."));
      return;
    }
    let preferred;
    try { preferred = tehranPreferredAt(String(f.get("preferred_at") ?? "")); }
    catch {
      consultationFeedback(ui("Choose a valid future time in Tehran.","یک تاریخ و ساعت معتبر در آینده به وقت تهران انتخاب کنید."));
      return;
    }
    pending = true;
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    consultationFeedback(ui("Sending…","در حال ارسال درخواست…"));
    try {
      const id = await createClientConsultation({subject,message,client_project_id:project,preferred_at:preferred},signal);
      if (!active()) return;
      form.dataset.completed = "true";
      consultationFeedback(ui("Request sent. Awaiting confirmation.","درخواست ارسال شد و در انتظار تأیید است."));
      location.hash = consultationHref(id);
    } catch (error) {
      if (handleSessionError(error)) return;
      consultationFeedback(error?.status === 422
        ? ui("Check the subject, message and preferred time.","موضوع، شرح درخواست و زمان پیشنهادی را بررسی کنید.")
        : error?.status === 0
          ? ui("No server response. Check My consultations before retrying.","پاسخی دریافت نشد. قبل از ارسال دوباره، مشاوره‌های من را بررسی کنید.")
          : fail(error));
    } finally {
      pending = false;
      if (button.isConnected && form.dataset.completed !== "true") button.disabled = false;
    }
  }
  function askConsultationCancel() {
    const c = consultationDetail;
    if (tab !== "my-consultations" || !c || c.id !== consultationId || c.status !== "pending" || pending || loading || liveError) return;
    modal(`<h2>${ui("Cancel this consultation request?","درخواست مشاوره لغو شود؟")}</h2>
      <p>${consultationTitle(c)}</p>
      <div class="d-line">${btn("confirm-consultation-cancel",ui("Confirm cancellation","تأیید لغو"))} ${btn("close",ui("Go back","بازگشت"),"d-text")}</div>
      <p role="status" data-consultation-status></p>`);
  }
  async function cancelConsultation() {
    const c = consultationDetail;
    if (!active() || tab !== "my-consultations" || !c || c.id !== consultationId || c.status !== "pending" || pending || loading || liveError) return;
    pending = true;
    projectBusy(true);
    consultationFeedback(ui("Cancelling…","در حال لغو درخواست…"));
    try {
      await cancelClientConsultation(c.id,signal);
      if (!active()) return;
      root.querySelector("dialog")?.close();
      await loadLive();
      if (active()) feedback(ui("Consultation cancelled.","درخواست مشاوره لغو شد."));
    } catch (error) {
      if (handleSessionError(error)) return;
      if ([409,422].includes(error?.status)) {
        root.querySelector("dialog")?.close();
        await loadLive();
        if (active()) feedback(ui("Cancellation was not accepted. Check the current status.","لغو پذیرفته نشد؛ وضعیت فعلی را بررسی کنید."));
      } else consultationFeedback(fail(error));
    } finally {
      pending = false;
      if (active()) projectBusy(false);
    }
  }

  function projectForm(p = null) {
    const edit = !!p;
    modal(`<h2>${edit ? ui("Edit project", "ویرایش پروژه") : t("newProject")}</h2>
      <form class="d-fields" data-form="${edit ? "live-project-edit" : "live-project-create"}">
        <label>${t("projectName")}<input name="title" required maxlength="255" value="${esc(p?.title || "")}"></label>
        <label>${ui("Description", "توضیحات پروژه")}<textarea name="description" rows="5">${esc(p?.description || "")}</textarea></label>
        <button type="submit" class="d-btn">${edit ? t("saveChanges") : ui("Create draft", "ایجاد پیش‌نویس")}</button>
        <p class="d-feedback" role="status" data-project-status></p>
      </form>`);
  }
  function projectConfirmation(kind) {
    const p = projectDetail;
    if (!p || pending || loading || liveError) return;
    const submitProject = kind === "submit";
    if (submitProject ? p.status !== "draft" : !["draft", "submitted"].includes(p.status)) return;
    modal(`<h2>${submitProject ? ui("Submit this project?", "پروژه ارسال شود؟") : ui("Cancel this project?", "پروژه لغو شود؟")}</h2>
      <p><strong>${projectTitle(p)}</strong></p>
      <p>${submitProject
        ? ui("After submission you can no longer edit the draft.", "پس از ارسال دیگر امکان ویرایش پیش‌نویس وجود ندارد.")
        : ui("The project will change to cancelled and cannot be edited.", "وضعیت پروژه به لغو شده تغییر می‌کند و قابل ویرایش نخواهد بود.")}</p>
      <div class="d-line">${btn("confirm-project-" + kind, submitProject ? ui("Confirm submission", "تأیید ارسال") : ui("Confirm cancellation", "تأیید لغو"))}
      ${btn("close", ui("Go back", "بازگشت"), "d-text")}</div>
      <p class="d-feedback" role="status" data-project-status></p>`);
  }
  function projectFeedback(message) {
    const status = root.querySelector("dialog [data-project-status]");
    if (status) status.textContent = message;
    else feedback(message);
  }
  function projectBusy(value) {
    root.querySelectorAll("dialog button, dialog input, dialog textarea").forEach(control => {
      control.disabled = value;
    });
  }
  async function projectMutation(kind, fields = {}) {
    if (!active() || pending || loading || liveError) return;
    const p = projectDetail;
    if (kind === "create") {
      if (tab !== "projects") return;
    } else {
      if (tab !== "project-details" || !p || !selectedProjectId || p.id !== selectedProjectId) return;
      if (kind === "cancel" ? !["draft", "submitted"].includes(p.status) : p.status !== "draft") return;
    }
    if (["create", "edit"].includes(kind) && !String(fields.title ?? "").trim()) {
      projectFeedback(ui("Enter a project title.", "نام پروژه را وارد کنید."));
      return;
    }
    pending = true;
    projectBusy(true);
    projectFeedback(ui("Saving…", "در حال ارسال درخواست…"));
    try {
      if (kind === "create") {
        const id = await createClientProject(fields, signal);
        if (!active()) return;
        root.querySelector("dialog")?.close();
        if (id) {
          location.hash = projectHref(id);
          return;
        }
        // Success without an ID is still success. Refresh the list; do not
        // retry the create request or fabricate an ID.
        projectFilter = "";
        projectPage = 1;
        await loadLive();
        if (active()) feedback(ui("Draft created. Check your project list.", "پیش‌نویس ایجاد شد؛ لیست پروژه‌ها را بررسی کنید."));
        return;
      }
      if (kind === "edit") await updateClientProject(p.id, fields, signal);
      else if (kind === "submit") await submitClientProject(p.id, signal);
      else if (kind === "cancel") await cancelClientProject(p.id, signal);
      else return;
      if (!active()) return;
      root.querySelector("dialog")?.close();
      // Reload the authoritative status and project data after every mutation.
      await loadLive();
      if (!active()) return;
      feedback(kind === "edit" ? ui("Project saved.", "پروژه ذخیره شد.")
        : kind === "submit" ? ui("Project submitted.", "پروژه ارسال شد.")
        : ui("Project cancelled.", "پروژه لغو شد."));
    } catch (error) {
      if (handleSessionError(error)) return;
      if (error?.status === 409) {
        root.querySelector("dialog")?.close();
        await loadLive();
        if (active()) feedback(ui("The server rejected this action. Check the latest project status.", "سرور این عملیات را نپذیرفت. وضعیت جدید پروژه را بررسی کنید."));
      } else if (error?.status === 422) {
        projectFeedback(ui("Check the title, description and project requirements.", "نام، توضیحات و شرایط پروژه را بررسی کنید."));
      } else if (kind === "create" && error?.status === 0) {
        projectFeedback(ui("No server response. Check your project list before retrying to avoid duplicate drafts.", "پاسخی از سرور دریافت نشد. قبل از تکرار درخواست، لیست پروژه‌ها را بررسی کنید تا پیش‌نویس تکراری ایجاد نشود."));
      } else {
        projectFeedback(fail(error));
      }
    } finally {
      pending = false;
      if (active()) projectBusy(false);
    }
  }

  async function notificationAction(action, value) {
    if (!active() || pending) return;
    pending = true;
    root.querySelectorAll("[data-action^=live-]").forEach(b => { b.disabled = true; });
    try {
      if (action === "live-read") await markNotificationRead(value, lang, signal);
      if (action === "live-read-all") await markAllNotificationsRead(signal);
      const page = action === "live-page" ? value : notifications.page;
      notifications = await getNotifications(lang, page, signal);
      unreadCount = await getUnreadCount(signal).catch(error => {
        if (handleSessionError(error)) return null;
        return null;
      });
      if (!active()) return;
      draw();
    } catch (error) {
      if (!handleSessionError(error)) feedback(fail(error));
    } finally {
      pending = false;
      if (active()) root.querySelectorAll("[data-action^=live-]").forEach(b => { b.disabled = false; });
    }
  }

  root.onclick = async (e) => {
    if (e.target.closest?.("[data-client-questionnaire],[data-client-project-files],[data-client-ai]")) return;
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
      case "reload-live":
        if (!loading) await loadLive();
        return;
      case "live-read":
      case "live-read-all":
      case "live-page":
        if (tab === "notifications" && notifications) await notificationAction(a, i);
        return;
      case "reset":
        break;
      case "newProject":
        if (tab === "projects" && !pending && !loading && !liveError) projectForm();
        return;
      case "edit-live-project":
        if (tab === "project-details" && projectDetail?.status === "draft" && !pending && !loading && !liveError) projectForm(projectDetail);
        return;
      case "ask-project-submit":
      case "ask-project-cancel":
        projectConfirmation(a === "ask-project-submit" ? "submit" : "cancel");
        return;
      case "confirm-project-submit":
      case "confirm-project-cancel":
        await projectMutation(a === "confirm-project-submit" ? "submit" : "cancel");
        return;
      case "ask-consultation-cancel":
        askConsultationCancel();
        return;
      case "confirm-consultation-cancel":
        await cancelConsultation();
        return;
      case "consultation-page":
        if (tab !== "my-consultations" || consultationId || pending || loading || !Number.isSafeInteger(i) || i < 1 || i > (consultations?.lastPage ?? 0)) return;
        consultationPage = i;
        await loadLive();
        return;
      case "project-page":
      case "clear-project-filter":
        if (tab !== "projects" || pending || loading) return;
        if (a === "clear-project-filter") { projectFilter = ""; projectPage = 1; }
        else if (Number.isSafeInteger(i) && i > 0 && i <= (projects?.lastPage ?? 0)) projectPage = i;
        else return;
        await loadLive();
        return;
      case "fold":
        setFold(!folded);
        return;
      case "menu":
        drawer(!root.classList.contains("ax-open"));
        return;
      case "close":
        if (!pending) root.querySelector("dialog").close();
        return;
      case "language":
        bar?.querySelector("#language")?.click();
        return;
      case "logout":
        drawer(false);
        modal(
          `<h2>${ui("Sign out?", "از حساب خارج می‌شوید؟")}</h2><p>${ui("You will need to sign in again.", "برای ادامه باید دوباره وارد حساب شوید.")}</p>${btn("exit", ui("Sign out", "خروج"))}`,
        );
        return;
      case "exit":
        resetPreview();
        history.replaceState(null, "", "#/login");
        logoutClient().catch(() => console.warn("Local session cleared; server logout could not be confirmed."));
        return;
      case "bell":
        location.hash = href("notifications");
        return;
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
      case "like":
        if (s.likes.has(i)) s.likes.delete(i);
        else s.likes.add(i);
        if (tab !== "favorites") {
          b.setAttribute("aria-pressed", s.likes.has(i));
          return;
        }
        break;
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
      case "annual":
        s.annual = !s.annual;
        break;
      case "remove":
        s[k] = null;
        break;
      case "sample":
        s.tour = null;
        break;
    }
    draw();
  };
  root.oninput = (e) => {
    if (e.target.closest?.("[data-client-questionnaire],[data-client-project-files],[data-client-ai]")) return;
    if (e.target.type === "range")
      e.target.parentElement.style.setProperty("--pos", e.target.value + "%");
  };
  root.onchange = async (e) => {
    if (e.target.closest?.("[data-client-questionnaire],[data-client-project-files],[data-client-ai]")) return;
    const input = e.target,
      key = input.dataset.file;
    if (input.name === "live-project-filter") {
      if (tab !== "projects" || pending || loading) return;
      const value = input.value;
      if (value && !PROJECT_STATUSES.includes(value)) return;
      projectFilter = value;
      projectPage = 1;
      await loadLive();
      return;
    }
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
        (key === "plan" && file.type === "application/pdf")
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
    } else s[key] = file;
    draw();
  };
  async function saveSettings(form,f){
    if(tab!=="settings"||pending||loading||liveError||!active())return;
    const locale=f.get("locale");
    if(!["fa","en"].includes(locale)){feedback(ui("Choose a language.","زبان را انتخاب کنید."));return;}
    pending=true;
    const button=form.querySelector('[type="submit"]');
    if(button)button.disabled=true;
    try{
      account=await saveAccountLocale(locale,signal);
      if(!active())return;
      draw();
      feedback(account.locale===locale?ui("Account language saved.","زبان حساب ذخیره شد."):ui("The server did not confirm this language. Please check your profile.","سرور این زبان را تأیید نکرد؛ پروفایل را بررسی کنید."));
    }catch(error){
      if(!handleSessionError(error))feedback(error?.status===422?ui("The server rejected the selected language or profile details.","سرور زبان انتخاب‌شده یا اطلاعات پروفایل را نپذیرفت."):ui("Could not confirm the saved language. Reload settings and check before retrying.","ذخیره زبان تأیید نشد؛ قبل از تلاش مجدد، تنظیمات را دوباره دریافت کنید."));
    }finally{pending=false;if(button?.isConnected)button.disabled=false;}
  }
  function passwordFeedback(message){
    const el=root.querySelector("[data-password-status]");
    if(el)el.textContent=message;else feedback(message);
  }
  async function changePassword(form,f){
    if(tab!=="change-password"||pending||loading||liveError||!active())return;
    const fields={current_password:f.get("current_password"),password:f.get("password"),password_confirmation:f.get("password_confirmation")};
    const problem=validatePasswordChange(fields);
    if(problem){
      passwordFeedback({
        required:ui("Fill in all password fields.","همه فیلدهای رمز عبور را پر کنید."),
        short:ui("Use at least 8 characters for the new password.","رمز عبور جدید حداقل ۸ کاراکتر باشد."),
        mismatch:ui("The new passwords do not match.","رمز عبور جدید و تکرار آن یکسان نیستند."),
        same:ui("Choose a password different from your current password.","رمز عبور جدید باید با رمز عبور فعلی متفاوت باشد."),
      }[problem]);
      return;
    }
    pending=true;
    const controls=[...form.querySelectorAll("input,button")];
    const previouslyDisabled=controls.map(el=>el.disabled);
    controls.forEach(el=>{el.disabled=true;});
    passwordFeedback(ui("Changing password…","در حال تغییر رمز عبور…"));
    try{
      await changeClientPassword(fields);
      // No secret values in status messages, state, storage, URLs, or logs.
      form.reset();
      completePasswordChange();
    }catch(error){
      if(!active())return;
      if(error?.status===401){
        // A wrong password and an expired JWT can look identical. Verify the
        // current session with a GET, but never resend the password POST.
        try{await getCurrentClient(signal);}
        catch(checkError){
          if(handleSessionError(checkError))return;
          if(active())passwordFeedback(ui("Unable to verify your session. Sign in again before retrying.","بررسی نشست ممکن نبود؛ پیش از تلاش مجدد دوباره وارد حساب شوید."));
          return;
        }
        if(active())passwordFeedback(ui("Password change was not accepted. Check your current password and retry.","تغییر رمز عبور پذیرفته نشد؛ رمز فعلی را بررسی و دوباره تلاش کنید."));
      }else if(handleSessionError(error))return;
      else if([400,422].includes(error?.status)){
        const currentInvalid=Object.hasOwn(error.errors || {},"current_password");
        passwordFeedback(currentInvalid?ui("Check your current password.","رمز عبور فعلی را بررسی کنید."):ui("The server rejected the password details. Check the current password and new password requirements.","سرور اطلاعات رمز عبور را نپذیرفت؛ رمز فعلی و شرایط رمز جدید را بررسی کنید."));
      }else if(error?.status===0||error?.status>=500){
        passwordFeedback(ui("The result could not be confirmed. Before retrying, check whether you can sign in with the new password.","نتیجه تغییر رمز تأیید نشد؛ قبل از تلاش مجدد بررسی کنید که آیا با رمز جدید می‌توانید وارد شوید."));
      }else passwordFeedback(fail(error));
    }finally{
      pending=false;
      controls.forEach((el,i)=>{if(el.isConnected)el.disabled=previouslyDisabled[i];});
    }
  }
  root.onsubmit = async (e) => {
    e.preventDefault();
    if (e.target.closest?.("[data-client-questionnaire],[data-client-project-files],[data-client-ai]")) return;
    const form = e.target,
      f = new FormData(form);
    if (form.dataset.form === "live-settings") {
      await saveSettings(form,f);
      return;
    }
    if (form.dataset.form === "live-password") {
      await changePassword(form,f);
      return;
    }
    if (form.dataset.form === "live-consultation-request") {
      if (form.dataset.completed !== "true") await sendConsultation(form,f);
      return;
    }
    if (["live-project-create", "live-project-edit"].includes(form.dataset.form)) {
      await projectMutation(form.dataset.form === "live-project-create" ? "create" : "edit", {
        title: String(f.get("title") ?? "").trim(),
        description: String(f.get("description") ?? "").trim(),
      });
      return;
    }
    if (form.dataset.form === "live-profile") {
      if (pending || !active()) return;
      const name = String(f.get("name") ?? "").trim();
      if (!name) { feedback(ui("Enter your name.", "نام خود را وارد کنید.")); return; }
      pending = true;
      const submitButton = form.querySelector('[type="submit"]');
      submitButton.disabled = true;
      try {
        await updateClientProfile({ name, phone: String(f.get("phone") ?? "").trim(), locale: f.get("locale") }, signal);
        if (!active()) return;
        try {
          account = await getClientProfile(signal);
          if (!active()) return;
          draw();
          feedback(ui("Profile saved.", "پروفایل با موفقیت ذخیره شد."));
        } catch (error) {
          if (handleSessionError(error)) return;
          liveError = ui("Profile was saved, but the updated data could not be loaded.", "پروفایل ذخیره شد اما دریافت اطلاعات جدید ممکن نبود.");
          draw();
        }
      } catch (error) {
        if (!handleSessionError(error)) {
          feedback(error?.status === 422
            ? ui("Check your name, phone number and language.", "نام، شماره تماس و زبان را بررسی کنید.")
            : fail(error));
        }
      } finally {
        pending = false;
        if (submitButton.isConnected) submitButton.disabled = false;
      }
      return;
    }
    if (form.dataset.form === "coupon") {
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
  root.addEventListener("cancel", event => {
    if (pending && event.target.tagName === "DIALOG") event.preventDefault();
  }, true);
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
  void loadLive();
  return () => {
    controller.abort();
    context.signal?.removeEventListener("abort", abort);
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
