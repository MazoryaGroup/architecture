import {
  listAiHistory,
  getHistoryJob,
  HISTORY_TYPES,
  HISTORY_STATUSES,
} from "../code/aiHistoryApi.js";

import {
  listClientProjects,
} from "../code/clientProjectsApi.js";

import {
  downloadAiResult,
} from "../code/aiDesignApi.js";

import {
  aiResultsHref,
} from "./clientAiResults.js";

import "../css/clientAiHistory.css";

const translations = {

  en: {
    intro: "Browse the AI designs and analysis from all your projects.",
    project: "Project",
    allProjects: "All projects",
    type: "Design type",
    allTypes: "All types",
    status: "Status",
    allStatuses: "All statuses",
    reset: "Reset filters",

    analysis: "Architecture analysis",
    image: "Design image",
    panorama: "360° panorama",

    queued: "Queued",
    processing: "Processing",
    completed: "Completed",
    failed: "Failed",
    cancelled: "Cancelled",

    loading: "Loading design history…",
    retry: "Try again",
    empty: "No designs match these filters.",
    error: "Unable to load design history. Please try again.",
    signIn: "Your session has ended. Please sign in again.",
    projectError: "Some projects could not be loaded.",

    previous: "Previous",
    next: "Next",
    page: "Page",
    designs: "designs",
    view: "View details",
    close: "Close",
    created: "Created",
    finished: "Completed",

    notReady: "Results are not available yet.",
    failedDetail: "Design processing failed.",
    noOutput: "No results were returned.",

    viewImage: "View image",
    download: "Download",
    mediaError: "Unable to retrieve this image.",
    mediaLoading: "Loading image…",
    projectResults: "Project results",
    projectFallback: "Project",

    concept_name: "Concept",
    summary: "Summary",
    design_style: "Design style",
    lifestyle_analysis: "Lifestyle",
    functional_needs: "Functional needs",
    layout_priorities: "Layout priorities",
    color_palette: "Color palette",
    materials: "Materials",
    lighting: "Lighting",
    furniture: "Furniture",
    budget_strategy: "Budget strategy",
    constraints: "Constraints",
    assumptions: "Assumptions",
    missing_information: "Missing information",
  },

  fa: {
    intro: "تاریخچه تحلیل‌ها و طرح‌های هوش مصنوعی همه پروژه‌های خود را مشاهده کنید.",
    project: "پروژه",
    allProjects: "همه پروژه‌ها",
    type: "نوع طرح",
    allTypes: "همه انواع",
    status: "وضعیت",
    allStatuses: "همه وضعیت‌ها",
    reset: "پاک کردن فیلترها",

    analysis: "تحلیل معماری",
    image: "تصویر طراحی",
    panorama: "پانورامای ۳۶۰ درجه",

    queued: "در صف",
    processing: "در حال پردازش",
    completed: "تکمیل‌شده",
    failed: "ناموفق",
    cancelled: "لغوشده",

    loading: "در حال دریافت تاریخچه طرح‌ها…",
    retry: "تلاش مجدد",
    empty: "طرحی مطابق فیلترهای انتخابی یافت نشد.",
    error: "دریافت تاریخچه انجام نشد. دوباره تلاش کنید.",
    signIn: "نشست شما پایان یافته است. دوباره وارد شوید.",
    projectError: "دریافت برخی پروژه‌ها انجام نشد.",

    previous: "قبلی",
    next: "بعدی",
    page: "صفحه",
    designs: "طرح",
    view: "مشاهده جزئیات",
    close: "بستن",
    created: "ایجاد",
    finished: "تکمیل",

    notReady: "خروجی هنوز آماده نیست.",
    failedDetail: "پردازش طرح ناموفق بود.",
    noOutput: "خروجی‌ای ثبت نشده است.",

    viewImage: "مشاهده تصویر",
    download: "دانلود",
    mediaError: "دریافت تصویر انجام نشد.",
    mediaLoading: "در حال دریافت تصویر…",
    projectResults: "نتایج این پروژه",
    projectFallback: "پروژه",

    concept_name: "کانسپت",
    summary: "خلاصه",
    design_style: "سبک طراحی",
    lifestyle_analysis: "تحلیل سبک زندگی",
    functional_needs: "نیازهای عملکردی",
    layout_priorities: "اولویت‌های چیدمان",
    color_palette: "پالت رنگ",
    materials: "متریال",
    lighting: "نورپردازی",
    furniture: "مبلمان",
    budget_strategy: "برنامه بودجه",
    constraints: "محدودیت‌ها",
    assumptions: "فرضیات",
    missing_information: "اطلاعات تکمیلی موردنیاز",
  },
};

const esc = value =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const glyph = {
  analysis:
    '<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/>',

  image:
    '<path d="M3 4h18v16H3zM4 16l5-5 4 4 3-3 4 4M16 8h1"/>',

  panorama:
    '<path d="M2 5q10 4 20 0v14q-10-4-20 0zM8 6v12M16 6v12"/>',
};

function icon(type) {
  return `
    <svg class="dh-icon"
         viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="1.6"
         stroke-linecap="round"
         stroke-linejoin="round"
         aria-hidden="true">
      ${glyph[type] || ""}
    </svg>
  `;
}

function valueText(value, depth = 0) {

  if (depth > 6) return "";

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map(item => valueText(item, depth + 1))
      .filter(Boolean)
      .join(" · ");
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) =>
        [key, valueText(item, depth + 1)]
          .filter(Boolean)
          .join(": ")
      )
      .join(" · ");
  }

  return "";
}

const imageExt = blob => ({
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}[blob.type] || "img");

export function mountClientAiHistory(
  host,
  {
    lang = "en",
    signal: outerSignal,
  } = {}
) {

  const locale = lang === "fa" ? "fa" : "en";

  const t = translations[locale];

  const controller = new AbortController();

  const signal = controller.signal;

  const active = () =>
    !signal.aborted && host.isConnected;

  const number = n =>
    Number(n).toLocaleString(locale);

  const date = value => {

    if (!value) return "—";

    const d = new Date(value);

    if (Number.isNaN(d.valueOf())) return "—";

    return new Intl.DateTimeFormat(
      locale === "fa" ? "fa-IR" : "en",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    ).format(d);
  };

  let rows = [];
  let projects = new Map();

  let page = 1;
  let lastPage = 1;
  let total = 0;

  let listing = null;
  let detailRequest = null;

  let selected = null;
  let details = null;

  let filters = {
    project: "",
    type: "",
    status: "",
  };

  let seq = 0;
  let detailSeq = 0;

  let loading = false;
  let listFailed = false;
  let disposed = false;

  let urls = new Map();
  let mediaPending = new Set();

  let opener = null;

  const title = job =>
    job.projectTitle ||
    projects.get(job.projectId) ||
    t.projectFallback + " " + number(job.projectId);

  const msg = error =>
    error?.status === 401
      ? t.signIn
      : t.error;

  const selectOptions = (items, all) =>
    `<option value="">${esc(all)}</option>` +
    items.map(key =>
      `<option value="${key}">${esc(t[key])}</option>`
    ).join("");

  host.innerHTML = `
    <section class="dh-wrap"
      dir="${locale === "fa" ? "rtl" : "ltr"}">

      <p class="dh-intro">
        ${esc(t.intro)}
      </p>

      <div class="d-box dh-filters">

        <label>
          ${esc(t.project)}
          <select data-dh-filter="project">
            <option value="">
              ${esc(t.allProjects)}
            </option>
          </select>
        </label>

        <label>
          ${esc(t.type)}
          <select data-dh-filter="type">
            ${selectOptions(HISTORY_TYPES, t.allTypes)}
          </select>
        </label>

        <label>
          ${esc(t.status)}
          <select data-dh-filter="status">
            ${selectOptions(HISTORY_STATUSES, t.allStatuses)}
          </select>
        </label>

        <button type="button"
                class="d-text dh-reset"
                data-dh-action="reset">
          ${esc(t.reset)}
        </button>

      </div>

      <p class="dh-project-note"
         data-dh-project-note
         hidden
         role="status"></p>

      <div class="dh-meta">

        <span data-dh-total></span>

        <span data-dh-status
              role="status"
              aria-live="polite"></span>

      </div>

      <div data-dh-list class="dh-grid"></div>

      <div class="dh-empty d-box"
           data-dh-empty
           hidden>

        <p></p>

        <button type="button"
                class="d-btn"
                data-dh-action="retry"
                hidden>
          ${esc(t.retry)}
        </button>

      </div>

      <nav class="dh-pages"
           aria-label="${esc(t.page)}">

        <button type="button"
                class="d-btn"
                data-dh-action="prev">
          ${esc(t.previous)}
        </button>

        <span data-dh-page></span>

        <button type="button"
                class="d-btn"
                data-dh-action="next">
          ${esc(t.next)}
        </button>

      </nav>

      <dialog class="dh-dialog"
              aria-labelledby="dh-dialog-title">

        <div class="dh-dialog-top">

          <h2 id="dh-dialog-title"></h2>

          <button type="button"
                  class="d-text"
                  data-dh-action="close">
            ${esc(t.close)}
          </button>

        </div>

        <div data-dh-details></div>

      </dialog>

    </section>
  `;

  const q = selector =>
    host.querySelector(selector);

  const dialog = q("dialog");
  const list = q("[data-dh-list]");
  const detailHost = q("[data-dh-details]");

  const control = key =>
    q('[data-dh-action="' + key + '"]');

  const on = (el, event, fn) =>
    el.addEventListener(event, fn, { signal });

  function updateProjects() {

    if (!active()) return;

    const select = q('[data-dh-filter="project"]');

    select.innerHTML = `
      <option value="">${esc(t.allProjects)}</option>
      ${Array.from(projects).map(([id, label]) => `
        <option value="${id}">${esc(label)}</option>
      `).join("")}
    `;

    select.value = filters.project;
  }

  async function loadProjects() {

    try {

      let n = 1;

      while (active()) {

        const result = await listClientProjects({
          lang: locale,
          page: n,
          signal,
        });

        if (!active()) return;

        for (const p of result.items) {

          if (p.id) {
            projects.set(
              Number(p.id),
              p.title || t.projectFallback + " " + number(p.id)
            );
          }
        }

        updateProjects();

        if (n >= result.lastPage) break;

        n++;
      }

    } catch (error) {

      if (active() && error?.name !== "AbortError") {

        const note = q("[data-dh-project-note]");

        note.hidden = false;

        note.textContent =
          error?.status === 401
            ? t.signIn
            : t.projectError;
      }
    }
  }

  const stateBadge = job => `
    <span class="dh-badge dh-${job.status}">
      ${esc(t[job.status])}
    </span>
  `;

  function card(job) {

    const analysis = job.results.find(
      r => r.type === "analysis"
    );

    const summary = valueText(
      analysis?.data?.summary
    );

    return `
      <article class="d-box dh-card">

        <div class="dh-card-top">
          ${icon(job.type)}
          ${stateBadge(job)}
        </div>

        <h3>${esc(title(job))}</h3>

        <p class="dh-type">
          ${esc(t[job.type])}
        </p>

        ${summary ? `
          <p class="dh-summary">
            ${esc(summary)}
          </p>
        ` : ""}

        <div class="dh-date">
          ${esc(t.created)}:
          ${esc(date(job.createdAt))}
        </div>

        <button type="button"
                class="d-btn dh-view"
                data-dh-action="detail"
                data-dh-id="${job.id}">
          ${esc(t.view)}
        </button>

      </article>
    `;
  }

  function paint() {

    if (!active()) return;

    list.setAttribute(
      "aria-busy",
      String(loading)
    );

    list.innerHTML = rows.map(card).join("");

    q("[data-dh-total]").textContent =
      loading && rows.length === 0
        ? ""
        : number(total) + " " + t.designs;

    q("[data-dh-status]").textContent =
      loading ? t.loading : "";

    const empty = q("[data-dh-empty]");

    empty.hidden =
      loading ||
      (!listFailed && rows.length > 0);

    empty.querySelector("p").textContent =
      listFailed ? listFailed : t.empty;

    control("retry").hidden = !listFailed;

    q("[data-dh-page]").textContent =
      t.page + " " +
      number(page) + " / " +
      number(lastPage);

    control("prev").disabled =
      loading || page <= 1;

    control("next").disabled =
      loading || page >= lastPage;

    q(".dh-pages").hidden =
      !loading && lastPage <= 1;
  }

  async function load(requested = 1) {

    if (!active()) return;

    const run = ++seq;

    listing?.abort();

    const local = new AbortController();

    listing = local;

    page = requested;
    loading = true;
    listFailed = false;
    rows = [];

    paint();

    try {

      const result = await listAiHistory({
        ...filters,
        page: requested,
        signal: local.signal,
      });

      if (
        !active() ||
        run !== seq ||
        local.signal.aborted
      ) {
        return;
      }

      if (result.currentPage > result.lastPage) {

        loading = false;

        return load(result.lastPage);
      }

      rows = result.items;
      page = result.currentPage;
      lastPage = result.lastPage;
      total = result.total;

      for (const job of rows) {

        if (job.projectTitle) {

          projects.set(
            job.projectId,
            job.projectTitle
          );
        }
      }

      updateProjects();

    } catch (error) {

      if (
        active() &&
        run === seq &&
        !local.signal.aborted
      ) {
        listFailed = msg(error);
      }

    } finally {

      if (
        active() &&
        run === seq &&
        !local.signal.aborted
      ) {
        loading = false;
        listing = null;
        paint();
      }
    }
  }

  function clearMedia() {

    for (const entry of urls.values()) {

      URL.revokeObjectURL(entry.url);
    }

    urls.clear();
    mediaPending.clear();
  }

  function cancelDetail() {

    detailSeq++;

    detailRequest?.abort();
    detailRequest = null;

    clearMedia();

    selected = null;
    details = null;

    detailHost.replaceChildren();
  }

  function renderAnalysis(result) {

    const fields = Object.entries(result.data || {})

      .map(([key, value]) => [
        key,
        valueText(value),
      ])

      .filter(([, value]) => value);

    if (!fields.length) {

      return `<p>${esc(t.noOutput)}</p>`;
    }

    return `
      <dl class="dh-analysis">

        ${fields.map(([key, value]) => `

          <div>

            <dt>${esc(t[key] || key)}</dt>

            <dd>${esc(value)}</dd>

          </div>

        `).join("")}

      </dl>
    `;
  }

  function renderDetail(job) {

    detailHost.innerHTML = `

      <div class="dh-details-meta">

        ${stateBadge(job)}

        <span>${esc(t[job.type])}</span>

        <span>
          ${esc(t.created)}:
          ${esc(date(job.createdAt))}
        </span>

        ${job.completedAt ? `
          <span>
            ${esc(t.finished)}:
            ${esc(date(job.completedAt))}
          </span>
        ` : ""}

      </div>

      ${
        job.status !== "completed"

          ? `
            <p>
              ${esc(
                job.status === "failed"
                  ? t.failedDetail
                  : t.notReady
              )}
            </p>
          `

          : job.results.length

            ? job.results.map(result => `

              <section class="dh-output">

                <h3>
                  ${esc(result.title || t[result.type])}
                </h3>

                ${
                  result.type === "analysis"

                    ? renderAnalysis(result)

                    : result.file_url

                      ? `

                        <div class="dh-media-buttons">

                          <button type="button"
                                  class="d-btn"
                                  data-dh-action="preview"
                                  data-dh-result="${result.id}">
                            ${esc(t.viewImage)}
                          </button>

                          <button type="button"
                                  class="d-text"
                                  data-dh-action="download"
                                  data-dh-result="${result.id}">
                            ${esc(t.download)}
                          </button>

                        </div>

                        <p data-dh-media-status="${result.id}"
                           role="status"></p>

                        <div data-dh-media="${result.id}"></div>

                      `

                      : `<p>${esc(t.noOutput)}</p>`
                }

              </section>

            `).join("")

            : `<p>${esc(t.noOutput)}</p>`
      }

      <a class="d-text"
         href="${esc(aiResultsHref(job.projectId))}">

        ${esc(t.projectResults)}

      </a>
    `;
  }

  async function openDetail(job, button) {

    cancelDetail();

    selected = job;
    opener = button;

    const run = detailSeq;

    const local = new AbortController();

    detailRequest = local;

    q("#dh-dialog-title").textContent =
      title(job);

    detailHost.innerHTML = `
      <p role="status">
        ${esc(t.loading)}
      </p>
    `;

    if (!dialog.open) {
      dialog.showModal();
    }

    try {

      const result = await getHistoryJob(
        job.projectId,
        job.id,
        local.signal
      );

      if (
        !active() ||
        run !== detailSeq ||
        local.signal.aborted ||
        !dialog.open
      ) {
        return;
      }

      details = result;

      renderDetail(result);

    } catch (error) {

      if (
        active() &&
        run === detailSeq &&
        !local.signal.aborted
      ) {

        detailHost.innerHTML = `
          <p role="alert">
            ${esc(msg(error))}
          </p>

          <button type="button"
                  class="d-btn"
                  data-dh-action="retry-detail">
            ${esc(t.retry)}
          </button>
        `;
      }
    }
  }

  async function media(id, download) {

    if (
      !details ||
      !detailRequest ||
      mediaPending.has(id)
    ) {
      return;
    }

    const result = details.results.find(
      r => r.id === id && r.file_url
    );

    if (!result) return;

    const job = details;
    const run = detailSeq;
    const local = detailRequest;

    const status = q(
      '[data-dh-media-status="' + id + '"]'
    );

    mediaPending.add(id);

    const buttons = detailHost.querySelectorAll(
      '[data-dh-result="' + id + '"]'
    );

    buttons.forEach(b => b.disabled = true);

    try {

      let entry = urls.get(id);

      if (!entry) {

        status.textContent = t.mediaLoading;

        const blob = await downloadAiResult(
          job.projectId,
          job.id,
          result,
          local.signal
        );

        if (
          !active() ||
          run !== detailSeq ||
          local.signal.aborted ||
          !dialog.open
        ) {
          return;
        }

        entry = {
          url: URL.createObjectURL(blob),
          ext: imageExt(blob),
        };

        urls.set(id, entry);
      }

      if (download) {

        const a = document.createElement("a");

        a.href = entry.url;

        a.download =
          "duna-" +
          job.type + "-" +
          job.id + "-" +
          id + "." +
          entry.ext;

        document.body.append(a);

        a.click();
        a.remove();

      } else {

        const image = document.createElement("img");

        image.src = entry.url;

        image.alt =
          result.title || t[result.type];

        q('[data-dh-media="' + id + '"]')
          .replaceChildren(image);
      }

      status.textContent = "";

    } catch (error) {

      if (
        active() &&
        run === detailSeq &&
        !local.signal.aborted
      ) {

        status.textContent =
          error?.status === 401
            ? t.signIn
            : t.mediaError;
      }

    } finally {

      if (active() && run === detailSeq) {

        mediaPending.delete(id);

        buttons.forEach(
          b => b.disabled = false
        );
      }
    }
  }

  on(dialog, "close", () => {

    cancelDetail();

    opener?.focus?.({
      preventScroll: true,
    });

    opener = null;
  });

  on(host, "change", event => {

    const key = event.target.dataset.dhFilter;

    if (!Object.hasOwn(filters, key || "")) {

      return;
    }

    filters[key] = event.target.value;

    page = 1;
    lastPage = 1;
    total = 0;

    load(1);
  });

  on(host, "click", event => {

    const button = event.target.closest(
      "button[data-dh-action]"
    );

    if (
      !button ||
      !host.contains(button) ||
      button.disabled
    ) {
      return;
    }

    const action = button.dataset.dhAction;

    if (action === "reset") {

      filters = {
        project: "",
        type: "",
        status: "",
      };

      host.querySelectorAll("[data-dh-filter]")

        .forEach(el => el.value = "");

      page = 1;
      lastPage = 1;
      total = 0;

      load(1);

    } else if (action === "retry") {

      load(page);

    } else if (action === "prev" && page > 1) {

      load(page - 1);

    } else if (action === "next" && page < lastPage) {

      load(page + 1);

    } else if (action === "detail") {

      const job = rows.find(
        j => j.id === Number(button.dataset.dhId)
      );

      if (job) openDetail(job, button);

    } else if (action === "retry-detail" && selected) {

      openDetail(selected, opener);

    } else if (action === "close" && dialog.open) {

      dialog.close();

    } else if (
      action === "preview" ||
      action === "download"
    ) {

      media(
        Number(button.dataset.dhResult),
        action === "download"
      );
    }
  });

  function dispose() {

    if (disposed) return;

    disposed = true;

    outerSignal?.removeEventListener(
      "abort",
      dispose
    );

    controller.abort();

    listing?.abort();

    cancelDetail();

    if (dialog.open) dialog.close();

    host.replaceChildren();
  }

  if (outerSignal?.aborted) {

    dispose();

  } else {

    outerSignal?.addEventListener(
      "abort",
      dispose,
      { once: true }
    );

    loadProjects();

    load(1);
  }

  return dispose;
}