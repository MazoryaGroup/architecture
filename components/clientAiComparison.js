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

const esc = value => String(value ?? "").replace(
  /[&<>"']/g,
  ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]
);

export function aiComparisonHref(value) {
  const id = projectId(value);

  return "#/dashboard/comparison" +
    (id ? "?project_id=" + id : "");
}

export function mountClientAiComparison(
  host,
  { lang = "en", signal } = {}
) {

  const fa = lang === "fa";
  const t = (en, faText) => esc(fa ? faText : en);

  const controller = new AbortController();
  const requestSignal = controller.signal;

  const abort = () => controller.abort();

  signal?.addEventListener("abort", abort, {
    once: true,
  });

  if (signal?.aborted) abort();

  let project = null;
  let projects = [];
  let projectPage = 1;
  let projectLastPage = 1;

  let jobs = [];
  let jobPage = 1;
  let jobLastPage = 1;

  let left = null;
  let right = null;

  let busy = false;
  let error = "";
  let position = 50;

  function release(item) {
    if (item?.url) {
      URL.revokeObjectURL(item.url);
    }
  }

  function clearImages() {
    release(left);
    release(right);

    left = null;
    right = null;
    position = 50;
  }

  function active() {
    return !requestSignal.aborted;
  }

  function button(action, label, id = "", disabled = false) {
    return `
      <button
        type="button"
        class="d-text"
        data-compare-action="${action}"
        data-id="${id}"
        ${busy || disabled ? "disabled" : ""}
      >
        ${label}
      </button>
    `;
  }

  function pagination(type, page, lastPage) {
    if (lastPage <= 1) return "";

    return `
      <div class="d-line d-sub">
        ${button(type, t("Previous", "قبلی"), page - 1, page <= 1)}

        <small>${page} / ${lastPage}</small>

        ${button(type, t("Next", "بعدی"), page + 1, page >= lastPage)}
      </div>
    `;
  }

  function render() {
    if (!active()) return;

    host.innerHTML = `

      ${error ? `
        <section class="d-box" role="alert">
          <p>${error}</p>
          ${button("retry", t("Refresh", "تلاش مجدد"))}
        </section>
      ` : ""}

      ${busy ? `
        <p role="status">
          ${t("Loading...", "در حال دریافت اطلاعات...")}
        </p>
      ` : ""}

      ${!project ? `

        <section class="d-box">

          <h2>${t("Select a project", "انتخاب پروژه")}</h2>

          ${projects.length
            ? projects.map(p => `
              <div class="d-row">

                <span>${esc(p.title || "#" + p.id)}</span>

                ${button(
                  "project",
                  t("Select", "انتخاب"),
                  p.id
                )}

              </div>
            `).join("")
            : !busy ? `<p>${t(
                "No projects found.",
                "پروژه‌ای یافت نشد."
              )}</p>` : ""
          }

          ${pagination(
            "project-page",
            projectPage,
            projectLastPage
          )}

        </section>

      ` : `

        <section class="d-box">

          <div class="d-line">

            <h2>${esc(project.title || "#" + project.id)}</h2>

            ${button(
              "change-project",
              t("Change project", "تغییر پروژه")
            )}

          </div>

          <p>
            ${t(
              "Select two different generated images.",
              "دو تصویر متفاوت تولیدشده را انتخاب کنید."
            )}
          </p>

          <div class="d-line d-sub">

            <span>
              ${t("Image A", "تصویر اول")}:
              ${left ? "#" + left.jobId : "—"}
            </span>

            ${left ? button(
              "remove-left",
              t("Remove", "حذف انتخاب")
            ) : ""}

            <span>
              ${t("Image B", "تصویر دوم")}:
              ${right ? "#" + right.jobId : "—"}
            </span>

            ${right ? button(
              "remove-right",
              t("Remove", "حذف انتخاب")
            ) : ""}

          </div>

          ${left && right ? `

            <div
              class="d-compare"
              dir="ltr"
              style="--pos:${position}%"
            >

              <img
                src="${esc(left.url)}"
                alt="${t("Image A", "تصویر اول")}"
              >

              <img
                src="${esc(right.url)}"
                alt="${t("Image B", "تصویر دوم")}"
              >

              <span></span>

              <input
                type="range"
                min="0"
                max="100"
                value="${position}"
                data-compare-slider
                aria-label="${t(
                  "Compare images",
                  "مقایسه تصاویر"
                )}"
              >

            </div>

            <p>${t(
              "Drag the divider to compare.",
              "برای مقایسه تصاویر، اسلایدر را حرکت دهید."
            )}</p>

            ${button(
              "reset-slider",
              t("Reset comparison", "بازنشانی مقایسه")
            )}

          ` : `

            <div class="d-grid d-sub">

              ${[left, right].map((item, index) => `
                <div class="d-box">

                  <h3>${index === 0
                    ? t("Image A", "تصویر اول")
                    : t("Image B", "تصویر دوم")
                  }</h3>

                  ${item
                    ? `<img
                        src="${esc(item.url)}"
                        alt=""
                        style="width:100%;display:block"
                      >`
                    : `<p>${t(
                        "No image selected.",
                        "تصویری انتخاب نشده است."
                      )}</p>`
                  }

                </div>
              `).join("")}

            </div>

          `}

        </section>

        <section class="d-box d-sub">

          <div class="d-line">

            <h2>${t(
              "Generated designs",
              "طرح‌های تولیدشده"
            )}</h2>

            ${button(
              "refresh",
              t("Refresh", "به‌روزرسانی")
            )}

          </div>

          ${jobs.length ? jobs.map(job => `

            <div class="d-row">

              <span>
                ${t("Design", "طرح")} #${job.id}
              </span>

              <div class="d-line">

                ${button(
                  "left",
                  t("Select A", "انتخاب تصویر اول"),
                  job.id,
                  left?.jobId === job.id ||
                  right?.jobId === job.id
                )}

                ${button(
                  "right",
                  t("Select B", "انتخاب تصویر دوم"),
                  job.id,
                  left?.jobId === job.id ||
                  right?.jobId === job.id
                )}

              </div>

            </div>

          `).join("") : !busy ? `

            <p>
              ${t(
                "No completed images on this page.",
                "در این صفحه تصویر آماده‌ای وجود ندارد."
              )}
            </p>

          ` : ""}

          ${pagination("job-page", jobPage, jobLastPage)}

          <div class="d-sub">

            <a
              class="d-text"
              href="#/dashboard/studio?project_id=${project.id}"
            >
              ${t("AI Studio", "استودیو هوش مصنوعی")}
            </a>

            <a
              class="d-text"
              href="#/dashboard/results?project_id=${project.id}"
            >
              ${t("All results", "همه نتایج")}
            </a>

          </div>

        </section>

      `}
    `;
  }

  async function loadProjects(page = 1) {

    const response = await listClientProjects({
      lang,
      page,
      signal: requestSignal,
    });

    projects = response.items;
    projectPage = response.page;
    projectLastPage = response.lastPage;
  }

  async function loadJobs(page = 1) {

    const response = await listAiJobs(project.id, {
      page,
      signal: requestSignal,
    });

    jobs = response.items.filter(job =>
      job.type === "image" &&
      job.status === "completed"
    );

    jobPage = response.currentPage;
    jobLastPage = response.lastPage;
  }

  async function openProject(id) {

    const data = await getClientProject(
      id,
      lang,
      requestSignal
    );

    requestSignal.throwIfAborted();

    clearImages();

    project = data;
    jobs = [];

    jobPage = 1;
    jobLastPage = 1;

    await loadJobs();
  }

  async function selectImage(side, id) {

    if (
      !project ||
      !id ||
      left?.jobId === id ||
      right?.jobId === id
    ) return;

    const job = await getAiJob(
      project.id,
      id,
      requestSignal
    );

    if (
      job.type !== "image" ||
      job.status !== "completed"
    ) {
      throw new Error("Image is not ready.");
    }

    const result = job.results.find(
      result => result.type === "image"
    );

    if (!result) {
      throw new Error("Image result not found.");
    }

    const blob = await downloadAiResult(
      project.id,
      job.id,
      result,
      requestSignal
    );

    requestSignal.throwIfAborted();

    const item = {
      jobId: job.id,
      resultId: result.id,
      url: URL.createObjectURL(blob),
    };

    if (side === "left") {
      release(left);
      left = item;
    } else {
      release(right);
      right = item;
    }

    position = 50;
  }

  async function run(task) {

    if (busy || !active()) return;

    busy = true;
    error = "";

    render();

    try {

      await task();

    } catch (exception) {

      if (!active()) return;

      error = exception.status === 404
        ? t(
            "Project or result not found.",
            "پروژه یا نتیجه موردنظر یافت نشد."
          )
        : t(
            "Unable to load comparison data.",
            "دریافت اطلاعات مقایسه انجام نشد."
          );

    } finally {

      busy = false;

      if (active()) render();
    }
  }

  host.addEventListener("click", event => {

    const target = event.target.closest(
      "[data-compare-action]"
    );

    if (!target || busy) return;

    const action = target.dataset.compareAction;
    const id = projectId(target.dataset.id);

    switch (action) {

      case "project":
        if (id) {
          location.hash = aiComparisonHref(id);
        }
        break;

      case "change-project":
        location.hash = aiComparisonHref();
        break;

      case "project-page":
        if (id) run(() => loadProjects(id));
        break;

      case "job-page":
        if (id) run(() => loadJobs(id));
        break;

      case "left":
      case "right":
        if (id) run(() => selectImage(action, id));
        break;

      case "remove-left":
        release(left);
        left = null;
        render();
        break;

      case "remove-right":
        release(right);
        right = null;
        render();
        break;

      case "reset-slider":
        position = 50;
        render();
        break;

      case "refresh":
      case "retry":
        run(() => project
          ? loadJobs(jobPage)
          : initialProjectId
            ? openProject(initialProjectId)
            : loadProjects(projectPage)
        );
        break;
    }

  }, { signal: requestSignal });

  host.addEventListener("input", event => {

    if (!event.target.matches(
      "[data-compare-slider]"
    )) return;

    position = Number(event.target.value);

    event.target.closest(".d-compare")
      ?.style.setProperty("--pos", position + "%");

  }, { signal: requestSignal });

  const initialProjectId = projectIdFromHash(
    location.hash,
    "project_id"
  );

  run(() => initialProjectId
    ? openProject(initialProjectId)
    : loadProjects()
  );

  return () => {

    controller.abort();

    signal?.removeEventListener("abort", abort);

    clearImages();
  };
}