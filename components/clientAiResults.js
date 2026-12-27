import {
  projectId,
  projectIdFromHash,
  listClientProjects,
  getClientProject,
} from "../code/clientProjectsApi.js";
import { aiTourHref } from "./clientAiTour.js";
import {
  aiComparisonHref,
} from "./clientAiComparison.js";
import {
  mountClientAiImageToPano,
} from "./clientAiImageToPano.js";

import {
  listAiJobs,
  getAiJob,
  downloadAiResult,
} from "../code/aiDesignApi.js";

import { aiStudioHref } from "./clientAiStudio.js";
import { clearAccessToken } from "../code/api.js";

const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

export function aiResultsHref(project) {
  const id = projectId(project);

  return "#/dashboard/results" +
    (id ? "?project_id=" + id : "");
}

export function mountClientAiResults(
  host,
  {
    lang = "en",
    signal: parentSignal,
    owner,
  } = {}
) {
  const fa = lang === "fa";

  const t = (en, persian) => fa ? persian : en;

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

  const id = projectIdFromHash(
    location.hash,
    "project_id"
  );

  const query = new URLSearchParams(
    location.hash.split("?")[1] || ""
  );
  let stopImageToPano = () => {};
  let project = null;
  let projects = null;
  let jobs = [];
  let selectedJob = null;
  let selectedResult = null;
  let imageUrl = null;
  
  let projectPage = 1;
  let jobPage = 1;
  let lastJobPage = 1;

  let busy = false;
  let message = "";

  const labels = {
    analysis: t("Design Analysis", "تحلیل طراحی"),
    image: t("Concept Image", "تصویر پیشنهادی"),
    panorama: t("360° Panorama", "پانورامای ۳۶۰ درجه"),
  };

  const statuses = {
    queued: t("Queued", "در صف"),
    processing: t("Processing", "در حال پردازش"),
    completed: t("Completed", "تکمیل شده"),
    failed: t("Failed", "ناموفق"),
    cancelled: t("Cancelled", "لغو شده"),
  };

  function clearPreview() {
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
      imageUrl = null;
    }

    selectedResult = null;
    selectedJob = null;
  }

  function localized(value, depth = 0) {
    if (value == null || depth > 6) return "";

    if (
      typeof value === "string" ||
      typeof value === "number"
    ) {
      return String(value);
    }

    if (Array.isArray(value)) {
      return value
        .map(item => localized(item, depth + 1))
        .filter(Boolean)
        .join("\n");
    }

    if (typeof value === "object") {
      if (Object.hasOwn(value, lang)) {
        return localized(value[lang], depth + 1);
      }

      if (Object.hasOwn(value, fa ? "en" : "fa")) {
        return localized(
          value[fa ? "en" : "fa"],
          depth + 1
        );
      }

      return Object.values(value)
        .map(item => localized(item, depth + 1))
        .filter(Boolean)
        .join("\n");
    }

    return "";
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

    message = t(
      "Unable to load the requested result.",
      "دریافت نتیجه موردنظر ممکن نشد."
    );
  }

  function briefHTML(data) {
    if (!data) return "";

    const fields = [
      ["summary", "Summary", "خلاصه طرح"],
      ["design_style", "Design Style", "سبک طراحی"],
      ["lifestyle_analysis", "Lifestyle", "سبک زندگی"],
      ["functional_needs", "Functional Needs", "نیازهای عملکردی"],
      ["layout_priorities", "Layout Priorities", "اولویت‌های چیدمان"],
      ["color_palette", "Color Palette", "پالت رنگی"],
      ["materials", "Materials", "متریال"],
      ["lighting", "Lighting", "نورپردازی"],
      ["furniture", "Furniture", "مبلمان"],
      ["budget_strategy", "Budget Strategy", "استراتژی بودجه"],
      ["constraints", "Constraints", "محدودیت‌ها"],
      ["assumptions", "Assumptions", "فرضیات"],
      ["missing_information", "Missing Information", "اطلاعات تکمیلی موردنیاز"],
    ];

    return `
      <section class="d-box d-sub">

        <h2>${escape(localized(data.concept_name))}</h2>

        ${fields.map(([key, en, persian]) => {
          const value = localized(data[key]);

          if (!value) return "";

          return `
            <div class="d-sub">
              <h3>${t(en, persian)}</h3>
              <p style="white-space:pre-line">${escape(value)}</p>
            </div>
          `;
        }).join("")}

      </section>
    `;
  }

  function previewHTML() {
    if (!selectedJob || !selectedResult) return "";

    if (selectedResult.type === "analysis") {
      return briefHTML(selectedResult.data);
    }

    if (!imageUrl) return "";

    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const extension =
      extensions[selectedResult.mime_type] || "jpg";

    const filename =
      `duna-${selectedResult.type}-${selectedResult.id}.${extension}`;

    return `
      <section class="d-box d-sub">

        <h2>${labels[selectedResult.type]}</h2>

        <img
          src="${escape(imageUrl)}"
          alt="${labels[selectedResult.type]}"
          style="width:100%;height:auto;border-radius:8px"
        >

        <div class="d-line d-sub">

          <small dir="ltr">
            ${escape(selectedResult.width)}
            ×
            ${escape(selectedResult.height)}
          </small>

          <a
            class="d-btn"
            href="${escape(imageUrl)}"
            download="${filename}"
          >
            ${t("Download image", "دانلود تصویر")}
          </a>

          ${selectedResult.type === "panorama" ? `
         <a
          class="d-btn"
          href="${aiTourHref(project.id, selectedJob.id)}"
            >
              ${t("Explore 360°", "مشاهده تور ۳۶۰ درجه")}
            </a>
              ` : ""}
${selectedResult.type === "image" ? `

  <a class="d-btn"
     href="${aiComparisonHref(project.id)}">

    ${t("Compare designs", "مقایسه طرح‌ها")}

  </a>

` : ""}
        </div>

${selectedResult.type === "image" &&
  selectedJob.parent_job_id &&
  project.status !== "cancelled"
    ? `<div data-image-to-pano></div>`
    : ""
}
      </section>
    `;
  }

  function render() {

   if (!active()) return;

   stopImageToPano();

   stopImageToPano = () => {};

 
    const notice = message
      ? `<p role="status">${escape(message)}</p>`
      : "";

    if (!project) {
      host.innerHTML = `
        <section class="d-box">

          <h2>${t("Choose project", "انتخاب پروژه")}</h2>

          ${notice}

          ${busy ? `<p>${t("Loading…", "در حال دریافت…")}</p>` : ""}

          ${projects?.items.map(item => `
            <div class="d-row">
              <strong>${escape(item.title || "#" + item.id)}</strong>

              <a
                class="d-btn"
                href="${aiResultsHref(item.id)}"
              >
                ${t("View results", "مشاهده نتایج")}
              </a>
            </div>
          `).join("") || ""}

          ${projects?.lastPage > 1 ? `
            <div class="d-line d-sub">

              <button
                type="button"
                class="d-text"
                data-ai-result-action="prev-projects"
                ${projectPage <= 1 || busy ? "disabled" : ""}
              >
                ${t("Previous", "قبلی")}
              </button>

              <span>${projectPage} / ${projects.lastPage}</span>

              <button
                type="button"
                class="d-text"
                data-ai-result-action="next-projects"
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

          <h2>${escape(project.title || "#" + project.id)}</h2>

          <a class="d-text" href="${aiResultsHref()}">
            ${t("Change project", "تغییر پروژه")}
          </a>

        </div>

        <a class="d-btn" href="${aiStudioHref(project.id)}">
          ${t("AI Design Studio", "استودیو طراحی")}
        </a>

      </section>

      ${notice}

      <section class="d-box d-sub">

        <div class="d-line">
          <h2>${t("Design results", "نتایج طراحی")}</h2>

          <button
            type="button"
            class="d-text"
            data-ai-result-action="refresh"
            ${busy ? "disabled" : ""}
          >
            ${t("Refresh", "به‌روزرسانی")}
          </button>
        </div>

        ${jobs.map(job => `
          <div class="d-row">

            <div>
              <strong>${labels[job.type]}</strong>
              <small dir="ltr">#${job.id}</small>
            </div>

            <div class="d-line">

              <span class="d-tag">
                ${statuses[job.status]}
              </span>

              ${job.status === "completed" ? `
                <button
                  type="button"
                  class="d-text"
                  data-ai-result-action="view"
                  data-job-id="${job.id}"
                  aria-pressed="${selectedJob?.id === job.id}"
                  ${busy ? "disabled" : ""}
                >
                  ${t("View", "مشاهده")}
                </button>
              ` : ""}

            </div>

          </div>
        `).join("") || `
          <p>
            ${t(
              "No design results yet.",
              "هنوز نتیجه طراحی تولید نشده است."
            )}
          </p>
        `}

        ${lastJobPage > 1 ? `
          <div class="d-line d-sub">

            <button
              type="button"
              class="d-text"
              data-ai-result-action="prev-jobs"
              ${jobPage <= 1 || busy ? "disabled" : ""}
            >
              ${t("Previous", "قبلی")}
            </button>

            <span>${jobPage} / ${lastJobPage}</span>

            <button
              type="button"
              class="d-text"
              data-ai-result-action="next-jobs"
              ${jobPage >= lastJobPage || busy ? "disabled" : ""}
            >
              ${t("Next", "بعدی")}
            </button>

          </div>
        ` : ""}

      </section>

      ${previewHTML()}

    `;
    const panoramaHost = host.querySelector(
  "[data-image-to-pano]"
);

if (panoramaHost) {

  stopImageToPano = mountClientAiImageToPano(
    panoramaHost,
    {
      lang,
      signal,
      owner,
      project,
      job: selectedJob,
      result: selectedResult,
    }
  );

}
  }

  async function loadJobs() {
    if (!active() || busy || !project) return;

    busy = true;

    message = "";

    render();

    try {
      const data = await listAiJobs(project.id, {
        page: jobPage,
        signal,
      });

      if (!active()) return;

      jobs = data.items;
      jobPage = data.currentPage;
      lastJobPage = data.lastPage;

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
      render();
    }
  }

  async function loadProjects() {
    if (!active() || busy) return;

    busy = true;

    render();

    try {
      projects = await listClientProjects({
        lang,
        page: projectPage,
        signal,
      });

      if (!active()) return;

      projectPage = projects.page;

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
      render();
    }
  }

  async function openResult(jobId) {
    if (!active() || busy || !project) return;

    if (!jobs.some(job =>
      job.id === jobId && job.status === "completed"
    )) return;

    clearPreview();

    busy = true;

    message = t(
      "Loading result…",
      "در حال دریافت نتیجه…"
    );

    render();

    try {
      const job = await getAiJob(
        project.id,
        jobId,
        signal
      );

      if (!active()) return;

      const result = job.results.find(
        item => item.type === job.type
      );

      if (job.status !== "completed" || !result) {
        throw new Error("Result unavailable.");
      }

      if (result.type !== "analysis") {
        const blob = await downloadAiResult(
          project.id,
          job.id,
          result,
          signal
        );

        if (!active()) return;

        imageUrl = URL.createObjectURL(blob);
      }

      selectedJob = job;
      selectedResult = result;

      message = "";

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
      render();
    }
  }

  host.addEventListener("click", event => {
    const button = event.target.closest(
      "[data-ai-result-action]"
    );

    if (!button || busy) return;

    const action = button.dataset.aiResultAction;

    if (action === "view") {
      void openResult(projectId(button.dataset.jobId));
    }

    if (action === "refresh") {
      void loadJobs();
    }

    if (action === "prev-jobs" && jobPage > 1) {
      jobPage--;
      void loadJobs();
    }

    if (
      action === "next-jobs" &&
      jobPage < lastJobPage
    ) {
      jobPage++;
      void loadJobs();
    }

    if (action === "prev-projects" && projectPage > 1) {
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
    if (query.has("project_id") && !id) {
      message = t(
        "Invalid project.",
        "شناسه پروژه معتبر نیست."
      );

      render();
      return;
    }

    if (!id) {
      await loadProjects();
      return;
    }

    busy = true;
    render();

    try {
      const data = await getClientProject(
        id,
        lang,
        signal
      );

      if (!active()) return;

      project = data;

    } catch (error) {
      handleError(error);
    } finally {
      busy = false;
    }

    if (project && active()) {
      await loadJobs();
    } else {
      render();
    }
  }

  void init();

  return () => {

  stopImageToPano();

  controller.abort();

  clearPreview();

  parentSignal?.removeEventListener("abort", abort);

};
}