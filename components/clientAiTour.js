import {
  projectId,
  projectIdFromHash,
  listClientProjects,
  getClientProject,
} from "../code/clientProjectsApi.js";

import {
  listAiJobs,
  getAiJob,
  downloadAiResult,
} from "../code/aiDesignApi.js";

import { createPanoramaTexture } from "../code/aiPanorama.js";
import { clearAccessToken } from "../code/api.js";

const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

export function aiTourHref(project, job = null) {
  const id = projectId(project);
  const jobId = projectId(job);

  if (!id) return "#/dashboard/tour";

  return "#/dashboard/tour?project_id=" + id +
    (jobId ? "&job_id=" + jobId : "");
}

export function mountClientAiTour(
  host,
  {
    lang = "en",
    signal: parentSignal,
    mountPanorama,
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

  const initialJobId = projectIdFromHash(
    location.hash,
    "job_id"
  );

  const query = new URLSearchParams(
    location.hash.split("?")[1] || ""
  );

  let project = null;
  let projects = null;
  let jobs = [];

  let texture = null;
  let currentJob = null;
  let currentResult = null;

  let stopViewer = () => {};

  let busy = false;
  let message = "";

  let projectPage = 1;
  let jobPage = 1;
  let lastJobPage = 1;

  const statuses = {
    queued: t("Queued", "در صف"),
    processing: t("Processing", "در حال پردازش"),
    completed: t("Completed", "تکمیل شده"),
    failed: t("Failed", "ناموفق"),
    cancelled: t("Cancelled", "لغو شده"),
  };

  function clearTexture() {
    stopViewer();
    stopViewer = () => {};

    if (texture) {
      texture.width = 0;
      texture.height = 0;
      texture = null;
    }

    currentJob = null;
    currentResult = null;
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
      "Unable to open this virtual tour.",
      "نمایش این تور مجازی ممکن نشد."
    );
  }

  function render() {
    if (!active()) return;

    stopViewer();
    stopViewer = () => {};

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

              <strong>
                ${escape(item.title || "#" + item.id)}
              </strong>

              <a
                class="d-btn"
                href="${aiTourHref(item.id)}"
              >
                ${t("Open tours", "مشاهده تورها")}
              </a>

            </div>
          `).join("") || ""}

          ${projects?.lastPage > 1 ? `
            <div class="d-line d-sub">

              <button
                type="button"
                class="d-text"
                data-tour-action="prev-projects"
                ${projectPage <= 1 || busy ? "disabled" : ""}
              >
                ${t("Previous", "قبلی")}
              </button>

              <span>${projectPage} / ${projects.lastPage}</span>

              <button
                type="button"
                class="d-text"
                data-tour-action="next-projects"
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

          <a class="d-text" href="${aiTourHref()}">
            ${t("Change project", "تغییر پروژه")}
          </a>

        </div>

        <div class="d-line d-sub">

          <a
            class="d-text"
            href="#/dashboard/results?project_id=${project.id}"
          >
            ${t("Design results", "نتایج طراحی")}
          </a>

          <a
            class="d-text"
            href="#/dashboard/studio?project_id=${project.id}"
          >
            ${t("AI Studio", "استودیو طراحی")}
          </a>

        </div>

      </section>

      ${notice}

      ${
        texture
          ? `
            <section class="d-box d-sub">

              <div class="d-line">

                <h2>${t("360° Virtual Tour", "تور مجازی ۳۶۰ درجه")}</h2>

                <small dir="ltr">
                  ${escape(currentResult.width)}
                  ×
                  ${escape(currentResult.height)}
                </small>

              </div>

              <canvas
                class="d-pano"
                tabindex="0"
                aria-label="${t("Interactive panorama", "پانورامای تعاملی")}"
              ></canvas>

              <div class="d-line d-sub">

                <p>
                  ${t(
                    "Drag to rotate the view.",
                    "برای چرخاندن تصویر، آن را بکشید."
                  )}
                </p>

                <button
                  type="button"
                  class="d-text"
                  data-tour-action="reset"
                >
                  ${t("Reset view", "بازنشانی نما")}
                </button>

              </div>

            </section>
          `
          : ""
      }

      <section class="d-box d-sub">

        <div class="d-line">

          <h2>${t("Generated panoramas", "پانوراماهای تولیدشده")}</h2>

          <button
            class="d-text"
            type="button"
            data-tour-action="refresh"
            ${busy ? "disabled" : ""}
          >
            ${t("Refresh", "به‌روزرسانی")}
          </button>

        </div>

        ${jobs.map(job => `
          <div class="d-row">

            <div>

              <strong>
                ${t("Virtual Tour", "تور مجازی")}
              </strong>

              <small dir="ltr">#${job.id}</small>

            </div>

            <div class="d-line">

              <span class="d-tag">
                ${statuses[job.status]}
              </span>

              ${job.status === "completed" ? `
                <button
                  type="button"
                  class="d-btn"
                  data-tour-action="view"
                  data-job-id="${job.id}"
                  aria-pressed="${currentJob?.id === job.id}"
                  ${busy ? "disabled" : ""}
                >
                  ${t("Open", "نمایش")}
                </button>
              ` : ""}

            </div>

          </div>
        `).join("") || `
          <p>
            ${t(
              "No panoramas on this page.",
              "در این صفحه هنوز پانورامایی وجود ندارد."
            )}
          </p>
        `}

        ${lastJobPage > 1 ? `
          <div class="d-line d-sub">

            <button
              type="button"
              class="d-text"
              data-tour-action="prev-jobs"
              ${jobPage <= 1 || busy ? "disabled" : ""}
            >
              ${t("Previous", "قبلی")}
            </button>

            <span>${jobPage} / ${lastJobPage}</span>

            <button
              type="button"
              class="d-text"
              data-tour-action="next-jobs"
              ${jobPage >= lastJobPage || busy ? "disabled" : ""}
            >
              ${t("Next", "بعدی")}
            </button>

          </div>
        ` : ""}

      </section>

    `;

    if (
      texture &&
      typeof mountPanorama === "function"
    ) {
      stopViewer = mountPanorama(host, texture);
    }
  }

  async function loadJobs() {
    if (!active() || busy || !project) return;

    busy = true;
    render();

    try {
      const data = await listAiJobs(project.id, {
        page: jobPage,
        signal,
      });

      if (!active()) return;

      jobs = data.items.filter(
        job => job.type === "panorama"
      );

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

  async function openTour(jobId) {
    if (!active() || busy || !project || !projectId(jobId)) {
      return;
    }

    clearTexture();

    busy = true;

    message = t(
      "Loading 360° panorama…",
      "در حال دریافت پانورامای ۳۶۰ درجه…"
    );

    render();

    try {
      const job = await getAiJob(
        project.id,
        jobId,
        signal
      );

      if (
        job.type !== "panorama" ||
        job.status !== "completed"
      ) {
        throw new Error("Panorama unavailable.");
      }

      const result = job.results.find(
        item => item.type === "panorama"
      );

      if (!result?.file_url) {
        throw new Error("Panorama file unavailable.");
      }

      const blob = await downloadAiResult(
        project.id,
        job.id,
        result,
        signal
      );

      const source = await createPanoramaTexture(
        blob,
        signal
      );

      if (!active()) {
        source.width = 0;
        source.height = 0;
        return;
      }

      texture = source;

      currentJob = job;
      currentResult = result;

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
      "[data-tour-action]"
    );

    if (!button || busy) return;

    const action = button.dataset.tourAction;

    if (action === "view") {
      void openTour(projectId(button.dataset.jobId));
    }

    if (action === "reset") {
      render();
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
    if (
      (query.has("project_id") && !id) ||
      (query.has("job_id") && (!id || !initialJobId))
    ) {
      message = t(
        "Invalid virtual tour.",
        "شناسه تور مجازی معتبر نیست."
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

    if (!project || !active()) {
      render();
      return;
    }

    await loadJobs();

    if (initialJobId && active()) {
      await openTour(initialJobId);
    }
  }

  void init();

  return () => {
    controller.abort();
    clearTexture();

    parentSignal?.removeEventListener("abort", abort);
  };
}