import {
  projectId,
  projectIdFromHash,
  projectHref,
  listClientProjects,
  getClientProject,
} from "../code/clientProjectsApi.js";

import {
  AI_TYPES,
  getAiAvailability,
canUseAiOperation,
  listAiJobs,
  getAiJob,
  newAiRequestKey,
  isAiProcessing,
  requestAiAnalysis,
  requestAiImage,
  requestAiPanorama,
} from "../code/aiDesignApi.js";

import { clearAccessToken } from "../code/api.js";

import { questionnaireHref } from "../code/questionnaireApi.js";

import "../css/clientAiProgress.css";

const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

// Keep unresolved request keys in the current session.
const pendingKeys = new Map();

let sessionOwner = null;

window.addEventListener("duna:auth-changed", event => {
  if (!event.detail?.authenticated) {
    pendingKeys.clear();
    sessionOwner = null;
  }
});

export function aiStudioHref(project) {
  const id = projectId(project);

  return "#/dashboard/studio" +
    (id ? "?project_id=" + id : "");
}

export function mountClientAiStudio(
  host,
  {
    lang = "en",
    signal: parentSignal,
    owner = null,
  } = {}
) {
  const fa = lang === "fa";

  const t = (en, persian) => fa ? persian : en;

  if (sessionOwner !== owner) {
    pendingKeys.clear();
    sessionOwner = owner;
  }

  const controller = new AbortController();
  const signal = controller.signal;

  const abort = () => controller.abort();

  if (parentSignal?.aborted) abort();
  else parentSignal?.addEventListener(
    "abort",
    abort,
    { once: true }
  );

  const active = () =>
    !signal.aborted && host.isConnected;

  const selectedProjectId = projectIdFromHash(
    location.hash,
    "project_id"
  );

  const query = new URLSearchParams(
    location.hash.split("?")[1] || ""
  );

  const invalidProject =
    query.has("project_id") && !selectedProjectId;

  let project = null;
  let projects = null;
  let quota = null;
  let jobs = [];
  let analysis = null;

  let projectPage = 1;
  let jobPage = 1;
  let lastJobPage = 1;

  let busy = false;
  let timer = null;
  let message = "";

  const liveJobs = new Map();
  const finishedJobs = new Map();

  let submittingType = null;
  let progressStale = false;
  let preferredAnalysisId = null;

  const trackedType = type =>
    type === "analysis" || type === "image";

  const consent = {
    analysis: false,
    image: false,
    panorama: false,
  };

  const names = {
    analysis: t("Design Analysis", "تحلیل طراحی"),
    image: t("Concept Image", "تصویر پیشنهادی"),
    panorama: t("360° Panorama", "پانورامای ۳۶۰ درجه"),
  };

  const statuses = {
    queued: t("Queued", "در صف پردازش"),
    processing: t("Processing", "در حال پردازش"),
    completed: t("Completed", "تکمیل شده"),
    failed: t("Failed", "ناموفق"),
    cancelled: t("Cancelled", "لغو شده"),
  };

  const numbers = value =>
    Number(value).toLocaleString(fa ? "fa" : "en");

  const clockNumber = new Intl.NumberFormat(
    fa ? "fa-IR" : "en-US",
    {
      minimumIntegerDigits: 2,
      useGrouping: false,
    }
  );

  function elapsedLabel(start) {

    if (!Number.isFinite(start)) return "—";

    const seconds = Math.max(
      0,
      Math.floor((Date.now() - start) / 1000)
    );

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const remainder = seconds % 60;

    return [
      ...(hours ? [hours] : []),
      minutes,
      remainder,
    ].map(value => clockNumber.format(value)).join(":");
  }

  function updateElapsed() {

    if (!active()) return;

    host.querySelectorAll("[data-ai-elapsed]")
      .forEach(element => {

        element.textContent = elapsedLabel(
          Number(element.dataset.aiElapsed)
        );

      });
  }

  function rememberJob(job, requested = false) {

    if (!trackedType(job.type)) return;

    if (isAiProcessing(job)) {

      if (finishedJobs.get(job.type)?.id === job.id) {
        return;
      }

      liveJobs.set(job.id, job);

      const previous = finishedJobs.get(job.type);

      if (previous && previous.id < job.id) {
        finishedJobs.delete(job.type);
      }

      return;
    }

    const wasLive = liveJobs.delete(job.id);

    if (wasLive || requested) {

      const previous = finishedJobs.get(job.type);

      if (!previous || previous.id <= job.id) {
        finishedJobs.set(job.type, job);
      }

      if (
        job.type === "analysis" &&
        job.status === "completed"
      ) {
        preferredAnalysisId = job.id;
      }
    }
  }

  function progressCard(job) {

    const created = typeof job.created_at === "string"
      ? Date.parse(job.created_at)
      : NaN;

    return `
      <section class="d-box d-ai-live-card">

        <div class="d-ai-live-header">

          <div>

            <h3>${names[job.type]}</h3>

            <span class="d-ai-live-id" dir="ltr">
              #${job.id}
            </span>

          </div>

          <span class="d-tag">
            ${statuses[job.status]}
          </span>

        </div>

        <p>
          ${
            job.status === "queued"
              ? t(
                  "Request received. Waiting for the AI worker.",
                  "درخواست ثبت شد و در صف پردازش قرار دارد."
                )
              : t(
                  "Your design is being processed.",
                  "هوش مصنوعی در حال پردازش طرح شماست."
                )
          }
        </p>

        <div class="d-ai-live-track" aria-hidden="true">
          <span></span>
        </div>

        <div class="d-ai-live-time">

          <span>
            ${t("Elapsed time", "زمان سپری‌شده")}
          </span>

          <strong
            dir="ltr"
            aria-live="off"
            ${
              Number.isFinite(created)
                ? `data-ai-elapsed="${created}"`
                : ""
            }
          >
            ${elapsedLabel(created)}
          </strong>

        </div>

        <small class="d-ai-live-hint">
          ${t(
            "You may leave this page. Processing continues on the server.",
            "می‌توانید از این صفحه خارج شوید؛ پردازش در سرور ادامه دارد."
          )}
        </small>

      </section>
    `;
  }

  function progressHTML() {

    const running = [...liveJobs.values()]
      .sort((a, b) => b.id - a.id);

    const finished = [...finishedJobs.values()]
      .sort((a, b) => b.id - a.id);

    if (
      !submittingType &&
      !running.length &&
      !finished.length
    ) return "";

    return `
      <div class="d-ai-live">

        ${submittingType ? `
          <section class="d-box d-ai-live-card">

            <h3>${names[submittingType]}</h3>

            <p role="status">
              ${t(
                "Submitting your request…",
                "در حال ارسال درخواست به سرور…"
              )}
            </p>

            <div class="d-ai-live-track" aria-hidden="true">
              <span></span>
            </div>

          </section>
        ` : ""}

        ${running.map(progressCard).join("")}

        ${progressStale && running.length ? `
          <p class="d-ai-live-hint" role="status">
            ${t(
              "Status temporarily unavailable. Reconnecting…",
              "دریافت وضعیت موقتاً ناموفق بود؛ در حال تلاش مجدد."
            )}
          </p>
        ` : ""}

        ${finished.map(job => `
          <section
            class="d-box d-ai-live-result"
            data-status="${escape(job.status)}"
          >

            <div class="d-ai-live-header">

              <strong>${names[job.type]}</strong>

              <span class="d-tag">
                ${statuses[job.status]}
              </span>

            </div>

            <p role="status">
              ${
                job.status === "completed"
                  ? t(
                      "Processing completed. Your result is ready.",
                      "پردازش تکمیل شد و نتیجه طراحی شما آماده است."
                    )
                  : job.status === "cancelled"
                    ? t(
                        "This request was cancelled.",
                        "این درخواست لغو شده است."
                      )
                    : t(
                        "Processing failed. Check your allowance before retrying.",
                        "پردازش ناموفق بود. قبل از تلاش مجدد سهمیه خود را بررسی کنید."
                      )
              }
            </p>

          </section>
        `).join("")}

      </div>
    `;
  }

  function localized(value) {
    if (typeof value === "string") return value;

    if (!value || typeof value !== "object") {
      return "";
    }

    return typeof value[lang] === "string"
      ? value[lang]
      : value.en || value.fa || "";
  }

  function handleError(error) {
    if (!active()) return;

    if (
      error?.status === 401 ||
      (
        error?.status === 403 &&
        /inactive/i.test(error.message ?? "")
      )
    ) {
      clearAccessToken();
      return;
    }

    message =
  error?.status === 402

    ? t(
        "Your subscription is inactive or its allowance is exhausted. Check your subscription plans.",
        "اشتراک شما فعال نیست یا سهمیه آن به پایان رسیده است. پلن‌های اشتراک را بررسی کنید."
      )

    : error?.status === 429
        ? t(
            "Request limit reached. Please check your remaining quota.",
            "محدودیت درخواست یا سهمیه مصرف به پایان رسیده است."
          )
        : error?.status === 422
          ? t(
              "Check your submitted questionnaire and previous analysis.",
              "پرسشنامه ارسال‌شده و تحلیل قبلی را بررسی کنید."
            )
          : error?.status === 503
            ? t(
                "The AI provider is currently unavailable.",
                "سرویس تولید هوش مصنوعی فعلاً در دسترس نیست."
              )
            : error?.status === 404
              ? t(
                  "The requested project or result was not found.",
                  "پروژه یا نتیجه درخواستی پیدا نشد."
                )
              : t(
                  "Unable to complete the request. You can try again.",
                  "انجام درخواست ممکن نشد. دوباره تلاش کنید."
                );
  }

  function intentKey(type) {
    return [
      owner,
      project?.id,
      type,
      type === "analysis" ? 0 : analysis?.id,
    ].join(":");
  }

 function canRequest(type) {

  if (
    !AI_TYPES.includes(type) ||
    busy ||
    !project ||
    project.status === "cancelled" ||
    !quota
  ) {
    return false;
  }

  if (type !== "analysis" && !analysis) {
    return false;
  }

  if (
    trackedType(type) &&
    [...liveJobs.values()].some(job => job.type === type)
  ) {
    return false;
  }

  // Recover an unresolved request using the same UUID.
  if (pendingKeys.has(intentKey(type))) {
    return true;
  }

  return canUseAiOperation(quota, type) &&

    !jobs.some(
      job =>
        job.type === type &&
        isAiProcessing(job)
    );
}

  function quotaHTML() {

  const billingLink = `
    <a class="d-text" href="#/dashboard/pricing">
      ${t("Manage subscription", "مدیریت اشتراک")}
    </a>
  `;

  if (!quota) {

    return `
      <section class="d-box">

        <p>
          ${t(
            "Subscription quota is unavailable.",
            "اطلاعات سهمیه اشتراک در دسترس نیست."
          )}
        </p>

        ${billingLink}

      </section>
    `;
  }

  return `

    <section class="d-box">

      <div class="d-line">

        <div>

          <h2>
            ${t("Your subscription", "اشتراک شما")}
          </h2>

          ${
            quota.hasActiveSubscription

              ? `<strong>
                  ${escape(quota.subscription.title)}
                </strong>`

              : `<p>
                  ${t(
                    "An active subscription is required.",
                    "برای تولید طرح به اشتراک فعال نیاز دارید."
                  )}
                </p>`
          }

        </div>

        ${billingLink}

      </div>

    </section>

    <div class="d-grid d-sub">

      ${AI_TYPES.map(type => {

        const item = quota.operations[type];

        return `

          <section class="d-box">

            <h3>${names[type]}</h3>

            <strong>
              ${numbers(item.available)}
            </strong>

            <p>
              ${t(
                "Available now",
                "سهمیه قابل استفاده"
              )}
            </p>

            <progress
              max="${Math.max(1, item.subscriptionLimit)}"
              value="${item.subscriptionRemaining}"
              aria-label="${names[type]} — ${t(
                "Subscription allowance",
                "سهمیه اشتراک"
              )}"
            ></progress>

            <div class="d-row">

              <span>
                ${t("Subscription", "سهمیه اشتراک")}
              </span>

              <strong>
                ${numbers(item.subscriptionRemaining)}
                /
                ${numbers(item.subscriptionLimit)}
              </strong>

            </div>

            <div class="d-row">

              <span>
                ${t("Last 24 hours", "سهمیه ۲۴ساعته")}
              </span>

              <strong>
                ${numbers(item.dailyRemaining)}
                /
                ${numbers(item.dailyLimit)}
              </strong>

            </div>

          </section>

        `;

      }).join("")}

    </div>

  `;
}

  function generatorForm(type) {
    const labels = {

      analysis: [
  t("Analyze questionnaire", "تحلیل پرسشنامه"),
  t(
    "I agree to send my questionnaire answers, uploaded property photos and design reference images (if provided) to OpenAI for design analysis.",
    "با ارسال پاسخ‌های پرسشنامه، تصاویر محیط فعلی و تصاویر مرجع طراحی (در صورت بارگذاری) به OpenAI برای تحلیل طراحی موافقم."
  ),
],

      image: [
  t("Generate image", "تولید تصویر"),
  t(
    "I agree to send the design prompt, uploaded property photos and design reference images (if provided) to OpenAI to generate a personalized redesign.",
    "با ارسال پرامپت طراحی، تصاویر محیط فعلی و تصاویر مرجع طراحی (در صورت بارگذاری) به OpenAI برای تولید طرح اختصاصی موافقم."
  ),
],

      panorama: [
        t("Generate panorama", "تولید پانوراما"),
        t(
          "I agree to send the panorama prompt to Skybox.",
          "با ارسال پرامپت پانوراما به Skybox موافقم."
        ),
      ],
    };

    return `
      <form class="d-box" data-ai-kind="${type}">

        <h3>${names[type]}</h3>

        <label>
          <input
            type="checkbox"
            name="consent"
            required
            ${consent[type] ? "checked" : ""}
            ${busy ? "disabled" : ""}
          >
          ${labels[type][1]}
        </label>

        <div class="d-sub">
          <button
            type="submit"
            class="d-btn"
            ${canRequest(type) ? "" : "disabled"}
          >
            ${
              pendingKeys.has(intentKey(type))
                ? t("Retry previous request", "تلاش مجدد درخواست قبلی")
                : labels[type][0]
            }
          </button>
        </div>

      </form>
    `;
  }

  function analysisHTML() {
    const choices = jobs.filter(
      job =>
        job.type === "analysis" &&
        job.status === "completed"
    );

    const result = analysis?.results.find(
      item => item.type === "analysis"
    );

    const brief = result?.data;

    if (!choices.length) return "";

    return `
      <section class="d-box d-sub">

        <h2>${t("Design Brief", "خلاصه طرح")}</h2>

        <label>
          ${t("Select analysis", "انتخاب تحلیل")}

          <select
            data-ai-analysis
            ${busy ? "disabled" : ""}
          >
            ${choices.map(job => `
              <option
                value="${job.id}"
                ${analysis?.id === job.id ? "selected" : ""}
              >
                ${names.analysis} #${job.id}
              </option>
            `).join("")}
          </select>
        </label>

        ${brief ? `
          <h3>${escape(localized(brief.concept_name))}</h3>

          <p>${escape(localized(brief.summary))}</p>

          <p>
            <strong>${t("Design style", "سبک طراحی")}:</strong>
            ${escape(localized(brief.design_style))}
          </p>
        ` : ""}

      </section>

      ${analysis ? `
        <div class="d-grid d-sub">
          ${generatorForm("image")}
          ${generatorForm("panorama")}
        </div>
      ` : ""}
    `;
  }

  function jobsHTML() {
    return `
      <section class="d-box d-sub">

        <div class="d-line">
          <h2>${t("Processing history", "تاریخچه پردازش")}</h2>

          <button
            class="d-text"
            type="button"
            data-ai-action="refresh"
            ${busy ? "disabled" : ""}
          >
            ${t("Refresh", "به‌روزرسانی")}
          </button>
        </div>

        ${jobs.length ? jobs.map(job => `
          <div class="d-row">

            <div>
              <strong>${names[job.type]}</strong>
              <small dir="ltr">#${job.id}</small>
            </div>

            <span class="d-tag">
              ${statuses[job.status]}
            </span>

          </div>
        `).join("") : `
          <p>
            ${t(
              "No AI requests for this project yet.",
              "هنوز درخواست طراحی برای این پروژه ثبت نشده است."
            )}
          </p>
        `}

        ${lastJobPage > 1 ? `
          <div class="d-line d-sub">

            <button
              type="button"
              class="d-text"
              data-ai-action="previous-jobs"
              ${jobPage <= 1 || busy ? "disabled" : ""}
            >
              ${t("Previous", "قبلی")}
            </button>

            <span>
              ${numbers(jobPage)} / ${numbers(lastJobPage)}
            </span>

            <button
              type="button"
              class="d-text"
              data-ai-action="next-jobs"
              ${jobPage >= lastJobPage || busy ? "disabled" : ""}
            >
              ${t("Next", "بعدی")}
            </button>

          </div>
        ` : ""}

      </section>
    `;
  }

  function render() {
    if (!active()) return;

    const notice = message
      ? `<p role="status" aria-live="polite">
          ${escape(message)}
        </p>`
      : "";

    if (!project) {
      host.innerHTML = `
        <section class="d-box">

          <h2>${t("Choose your project", "انتخاب پروژه")}</h2>

          ${notice}

          ${
            busy
              ? `<p>${t("Loading…", "در حال دریافت اطلاعات…")}</p>`
              : ""
          }

          ${
            projects?.items
              .filter(item => item.status !== "cancelled")
              .map(item => `
                <div class="d-row">
                  <strong>${escape(item.title || "#" + item.id)}</strong>

                  <a
                    class="d-btn"
                    href="${aiStudioHref(item.id)}"
                  >
                    ${t("Open studio", "ورود به استودیو")}
                  </a>
                </div>
              `).join("") || ""
          }

          ${projects?.lastPage > 1 ? `
            <div class="d-line d-sub">

              <button
                type="button"
                class="d-text"
                data-ai-action="previous-projects"
                ${projectPage <= 1 || busy ? "disabled" : ""}
              >
                ${t("Previous", "قبلی")}
              </button>

              <span>
                ${numbers(projectPage)}
                /
                ${numbers(projects.lastPage)}
              </span>

              <button
                type="button"
                class="d-text"
                data-ai-action="next-projects"
                ${
                  projectPage >= projects.lastPage || busy
                    ? "disabled"
                    : ""
                }
              >
                ${t("Next", "بعدی")}
              </button>

            </div>
          ` : ""}

          <a class="d-text" href="#/dashboard/projects">
            ${t("My projects", "پروژه‌های من")}
          </a>

        </section>
      `;

      return;
    }

    host.innerHTML = `

      <section class="d-box">

        <div class="d-line">

          <div>
            <h2>${escape(project.title || "#" + project.id)}</h2>
            <small dir="ltr">#${project.id}</small>
          </div>

          <a class="d-text" href="${aiStudioHref()}">
            ${t("Change project", "تغییر پروژه")}
          </a>

        </div>

        <div class="d-line d-sub">

          <a
            class="d-text"
            href="${projectHref(project.id)}"
          >
            ${t("Project details", "جزئیات پروژه")}
          </a>

          <a
            class="d-text"
            href="${questionnaireHref(project.id)}"
          >
            ${t("Design questionnaire", "پرسشنامه طراحی")}
          </a>

        </div>

      </section>

      ${notice}

      ${progressHTML()}

      ${quotaHTML()}

      ${generatorForm("analysis")}

      ${analysisHTML()}

      ${jobsHTML()}

    `;
  }

  function schedule() {
    clearTimeout(timer);

    if (
      active() &&
      (
        liveJobs.size > 0 ||
        jobs.some(isAiProcessing)
      )
    ) {
      timer = setTimeout(() => {
        if (busy) schedule();
        else void refresh();
      }, 8000);
    }
  }

  async function refresh() {
    if (!active() || busy || !project) return;

    busy = true;

    clearTimeout(timer);

    render();

    try {
      const [nextQuota, history, latest] = await Promise.all([
        getAiAvailability(lang, signal),
        listAiJobs(project.id, {
          page: jobPage,
          signal,
        }),
        jobPage === 1
          ? Promise.resolve(null)
          : listAiJobs(project.id, {
              page: 1,
              signal,
            }),
      ]);

      if (!active()) return;

      quota = nextQuota;

      jobs = history.items;

      jobPage = history.currentPage;

      lastJobPage = history.lastPage;

      const observed = new Map();

      for (const job of [
        ...jobs,
        ...(latest?.items ?? []),
      ]) {

        const previous = observed.get(job.id);

        if (
          !previous ||
          isAiProcessing(previous) ||
          !isAiProcessing(job)
        ) {
          observed.set(job.id, job);
        }
      }

      for (const job of observed.values()) {
        rememberJob(job);
      }

      const missing = [...liveJobs.values()]
        .filter(job => !observed.has(job.id));

      const checked = await Promise.allSettled(
        missing.map(job =>
          getAiJob(project.id, job.id, signal)
        )
      );

      if (!active()) return;

      const wasStale = progressStale;
      progressStale = false;

      for (const result of checked) {

        if (result.status === "fulfilled") {
          rememberJob(result.value);
        } else {
          progressStale = true;
          handleError(result.reason);
        }
      }

      if (wasStale && !progressStale) {
        message = "";
      }

      const preferred = jobs.find(
        job =>
          job.id === preferredAnalysisId &&
          job.type === "analysis" &&
          job.status === "completed"
      );

      if (preferred) {
        preferredAnalysisId = null;
      }

      const selected = preferred || jobs.find(
        job =>
          job.id === analysis?.id &&
          job.type === "analysis" &&
          job.status === "completed"
      ) || jobs.find(
        job =>
          job.type === "analysis" &&
          job.status === "completed"
      );

      if (!selected) {
        analysis = null;
      } else if (analysis?.id !== selected.id) {

        analysis = null;

        consent.image = false;
        consent.panorama = false;

        const detail = await getAiJob(
          project.id,
          selected.id,
          signal
        );

        if (!active()) return;

        if (
          detail.type === "analysis" &&
          detail.status === "completed"
        ) {
          analysis = detail;
        }
      }

    } catch (error) {

  quota = null;

  progressStale = liveJobs.size > 0;

  handleError(error);

} finally {
      busy = false;

      if (active()) {
        render();
        schedule();
      }
    }
  }

  async function loadProjects() {
    if (!active() || busy) return;

    busy = true;

    message = "";

    render();

    try {
      projects = await listClientProjects({
        lang,
        page: projectPage,
        signal,
      });

      if (!active()) return;

      projectPage = projects.page;

      if (!projects.items.length) {
        message = t(
          "Create a project to start designing.",
          "برای شروع طراحی ابتدا یک پروژه ایجاد کنید."
        );
      }

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
      render();
    }
  }

  /* =============================================
     AI GENERATION
  ============================================= */

  async function generate(type) {
    if (
      !active() ||
      !AI_TYPES.includes(type) ||
      !canRequest(type) ||
      consent[type] !== true
    ) {
      return;
    }

    const intent = intentKey(type);
    const wasPending = pendingKeys.has(intent);

    const requestKey =
      pendingKeys.get(intent) || newAiRequestKey();

    pendingKeys.set(intent, requestKey);

    const options = {
  requestKey,
  consent: true,
  signal,

  ...(
    type === "analysis" || type === "image"
      ? {
          shareProjectMedia: true,
        }
      : {}
  ),
};

    busy = true;

    clearTimeout(timer);

    if (trackedType(type)) {

      submittingType = type;
      finishedJobs.delete(type);
      message = "";

    } else {

      message = t(
        "Submitting your request…",
        "در حال ثبت درخواست…"
      );
    }

    render();

    let accepted = false;
    let recheckQuota = false;

    try {
      let job;

      if (type === "analysis") {
        job = await requestAiAnalysis(
          project.id,
          options
        );
      }

      if (type === "image") {
        job = await requestAiImage(
          project.id,
          analysis.id,
          options
        );
      }

      if (type === "panorama") {
        job = await requestAiPanorama(
          project.id,
          analysis.id,
          {
            ...options,
            mode: "text",
          }
        );
      }

      if (!active()) return;

      pendingKeys.delete(intent);

      consent[type] = false;

      jobPage = 1;

      jobs = [
        job,
        ...jobs.filter(item => item.id !== job.id),
      ];

      if (trackedType(type)) {

        rememberJob(job, true);

        progressStale = false;
        message = "";

      } else {

        message = t(
          "Request registered. Check its processing status.",
          "درخواست ثبت شد. وضعیت پردازش را بررسی کنید."
        );
      }

      accepted = true;

    } catch (error) {

  if (
    error?.status === 402 ||
    (
      !wasPending &&
      [403, 404, 409, 422, 429].includes(error?.status)
    )
  ) {

    pendingKeys.delete(intent);
  }

  recheckQuota =
    error?.status === 402 ||
    error?.status === 429;

  handleError(error);

} finally {

  submittingType = null;
  busy = false;

  render();
}

   if ((accepted || recheckQuota) && active()) {
      await refresh();
    } else {
      schedule();
    }
  }

  /* =============================================
     UI EVENTS
  ============================================= */

  host.addEventListener("submit", event => {
    const form = event.target.closest("[data-ai-kind]");

    if (!form) return;

    event.preventDefault();

    if (busy || !form.reportValidity()) return;

    const type = form.dataset.aiKind;

    consent[type] =
      form.elements.namedItem("consent").checked;

    void generate(type);

  }, { signal });

  host.addEventListener("change", async event => {
    const input = event.target;

    const form = input.closest("[data-ai-kind]");

    if (form && input.name === "consent") {
      consent[form.dataset.aiKind] = input.checked;
      return;
    }

    if (!input.matches("[data-ai-analysis]") || busy) {
      return;
    }

    const id = projectId(input.value);

    if (!jobs.some(job =>
      job.id === id &&
      job.type === "analysis" &&
      job.status === "completed"
    )) {
      return;
    }

    busy = true;

    clearTimeout(timer);

    analysis = null;

    consent.image = false;
    consent.panorama = false;

    render();

    try {
      const detail = await getAiJob(
        project.id,
        id,
        signal
      );

      if (
        active() &&
        detail.type === "analysis" &&
        detail.status === "completed"
      ) {
        analysis = detail;
      }

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
      render();
      schedule();
    }

  }, { signal });

  host.addEventListener("click", event => {
    const button = event.target.closest(
      "[data-ai-action]"
    );

    if (!button || busy) return;

    const action = button.dataset.aiAction;

    if (action === "refresh") {
      void refresh();
    }

    if (action === "previous-jobs" && jobPage > 1) {
      jobPage--;
      void refresh();
    }

    if (
      action === "next-jobs" &&
      jobPage < lastJobPage
    ) {
      jobPage++;
      void refresh();
    }

    if (
      action === "previous-projects" &&
      projectPage > 1
    ) {
      projectPage--;
      void loadProjects();
    }

    if (
      action === "next-projects" &&
      projectPage < (projects?.lastPage ?? 1)
    ) {
      projectPage++;
      void loadProjects();
    }

  }, { signal });

  async function init() {
    if (invalidProject) {
      message = t(
        "Invalid project ID.",
        "شناسه پروژه معتبر نیست."
      );

      render();
      return;
    }

    if (!selectedProjectId) {
      await loadProjects();
      return;
    }

    busy = true;

    render();

    try {
      const selected = await getClientProject(
        selectedProjectId,
        lang,
        signal
      );

      if (!active()) return;

      project = selected;

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
    }

    if (active() && project) {
      await refresh();
    } else {
      render();
    }
  }

  const elapsedClock = signal.aborted
    ? null
    : window.setInterval(() => {

        if (!active()) {
          window.clearInterval(elapsedClock);
          return;
        }

        updateElapsed();

      }, 1000);

  signal.addEventListener("abort", () => {
    window.clearInterval(elapsedClock);
    clearTimeout(timer);
  }, { once: true });

  void init();

  return () => {
    controller.abort();
    window.clearInterval(elapsedClock);
    clearTimeout(timer);

    parentSignal?.removeEventListener("abort", abort);
  };
}