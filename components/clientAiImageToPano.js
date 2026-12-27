import {
  newAiRequestKey,
  requestAiPanorama,
  waitForAiJob,
  isAiProcessing,
} from "../code/aiDesignApi.js";

import { projectId } from "../code/clientProjectsApi.js";
import { aiTourHref } from "./clientAiTour.js";

// =============================================
// REQUEST MANAGEMENT
// =============================================

const requests = new Map();

window.addEventListener("duna:auth-changed", event => {
  if (event.detail?.authenticated === false) {
    requests.clear();
  }
});

// =============================================
// IMAGE TO PANORAMA
// =============================================

export function mountClientAiImageToPano(
  host,
  {
    lang = "en",
    signal: parentSignal,
    owner,
    project,
    job,
    result,
  } = {}
) {

  const fa = lang === "fa";

  const t = (en, faText) => fa ? faText : en;

  const projectID = projectId(project?.id);
  const analysisID = projectId(job?.parent_job_id);
  const resultID = projectId(result?.id);

  if (
    !owner ||
    !projectID ||
    !analysisID ||
    !resultID ||
    job.client_project_id !== projectID ||
    job.type !== "image" ||
    job.status !== "completed" ||
    result.type !== "image"
  ) {
    return () => {};
  }

  const controller = new AbortController();
  const signal = controller.signal;

  const abort = () => controller.abort();

  parentSignal?.addEventListener("abort", abort, {
    once: true,
  });

  if (parentSignal?.aborted) abort();

  const identity = JSON.stringify([
    String(owner),
    projectID,
    analysisID,
    resultID,
  ]);

  let request = requests.get(identity) ?? null;

  let busy = false;
  let polling = false;
  let message = "";

  const active = () => !signal.aborted;

  const statuses = {
    queued: t("Queued", "در صف انتظار"),
    processing: t("Processing", "در حال تولید"),
    completed: t("Completed", "تکمیل شده"),
    failed: t("Failed", "ناموفق"),
    cancelled: t("Cancelled", "لغو شده"),
  };

  // =============================================
  // RENDER
  // =============================================

  function render() {

    if (!active()) return;

    const current = request?.job;

    host.innerHTML = `

      <section class="d-box d-sub">

        <h2>
          ${t(
            "Create 360° panorama",
            "ساخت پانورامای ۳۶۰ درجه"
          )}
        </h2>

        <p>
          ${t(
            "Create an interactive panoramic view using this generated design as the reference image.",
            "با استفاده از این تصویر طراحی‌شده، یک نمای پانورامای تعاملی تولید کنید."
          )}
        </p>

        ${message ? `
          <p role="status" aria-live="polite">
            ${message}
          </p>
        ` : ""}

        ${current ? `

          <div class="d-line d-sub">

            <strong dir="ltr">#${current.id}</strong>

            <span class="d-tag">
              ${statuses[current.status]}
            </span>

          </div>

          ${current.status === "completed" ? `

            <a
              class="d-btn"
              href="${aiTourHref(projectID, current.id)}"
            >
              ${t(
                "Explore 360° panorama",
                "مشاهده پانورامای ۳۶۰ درجه"
              )}
            </a>

          ` : ""}

          ${isAiProcessing(current) ? `

            <p role="status">
              ${t(
                "Your panorama is being generated.",
                "پانورامای شما در حال تولید است."
              )}
            </p>

            <button
              type="button"
              class="d-text"
              data-i2p-action="check"
              ${polling || busy ? "disabled" : ""}
            >
              ${polling
                ? t("Checking status…", "در حال بررسی وضعیت…")
                : t("Check status", "بررسی وضعیت")
              }
            </button>

          ` : ""}

          ${["failed", "cancelled"].includes(
            current.status
          ) ? `

            <button
              type="button"
              class="d-text"
              data-i2p-action="retry"
            >
              ${t(
                "Start a new request",
                "ایجاد درخواست جدید"
              )}
            </button>

          ` : ""}

        ` : `

          <form data-i2p-form>

            <fieldset ${busy ? "disabled" : ""}>

              <div class="d-sub">

                <label>

                  <input
                    type="checkbox"
                    name="consent"
                    required
                  >

                  ${t(
                    "I consent to AI panorama generation and the use of my available generation quota.",
                    "با تولید پانوراما توسط هوش مصنوعی و مصرف سهمیه تولید خود موافقم."
                  )}

                </label>

              </div>

              <div class="d-sub">

                <label>

                  <input
                    type="checkbox"
                    name="share_reference_image"
                    required
                  >

                  ${t(
                    "I consent to sending this generated image to Skybox AI as a reference.",
                    "با ارسال این تصویر طراحی‌شده به سرویس Skybox AI به‌عنوان تصویر مرجع موافقم."
                  )}

                </label>

              </div>

              <div class="d-sub">

                <button
                  type="submit"
                  class="d-btn"
                  ${busy ? "disabled" : ""}
                >

                  ${busy
                    ? t(
                        "Submitting request…",
                        "در حال ارسال درخواست…"
                      )
                    : t(
                        "Generate 360° panorama",
                        "تولید پانورامای ۳۶۰ درجه"
                      )
                  }

                </button>

              </div>

            </fieldset>

          </form>

        `}

      </section>

    `;
  }

  // =============================================
  // ERROR HANDLING
  // =============================================

  function handleError(error) {

    if (!active()) return;

    switch (error?.status) {

      case 429:

        message = t(
          "Your generation limit has been reached. Please try again later.",
          "محدودیت درخواست تولید شما تکمیل شده است. بعداً دوباره تلاش کنید."
        );

        break;

      case 422:

        message = t(
          "The request is not available. Check the reference image and Skybox Model 4 configuration.",
          "درخواست قابل انجام نیست. تصویر مرجع و تنظیمات Skybox Model 4 باید بررسی شوند."
        );

        break;

      case 503:

        message = t(
          "The panorama service is currently unavailable.",
          "سرویس تولید پانوراما فعلاً در دسترس نیست."
        );

        break;

      case 408:

        message = t(
          "Status monitoring stopped. Your generation may still be running.",
          "بررسی وضعیت متوقف شد؛ ممکن است تولید پانوراما همچنان ادامه داشته باشد."
        );

        break;

      default:

        message = t(
          "Unable to complete the request. Please check the status or try again.",
          "انجام درخواست امکان‌پذیر نبود. وضعیت را بررسی کنید یا دوباره تلاش کنید."
        );

        break;
    }
  }

  // =============================================
  // MONITOR PANORAMA JOB
  // =============================================

  async function monitor() {

    if (
      !active() ||
      polling ||
      !request?.job ||
      !isAiProcessing(request.job)
    ) return;

    polling = true;
    message = "";

    render();

    const currentRequest = request;

    try {

      await waitForAiJob(
        projectID,
        currentRequest.job.id,
        {
          signal,

          onUpdate(updated) {

            if (!active()) return;

            if (
              updated.type !== "panorama" ||
              updated.parent_job_id !== analysisID
            ) {
              throw new Error("Unexpected panorama job.");
            }

            currentRequest.job = updated;

            render();
          },
        }
      );

    } catch (error) {

      handleError(error);

    } finally {

      polling = false;

      if (active()) render();
    }
  }

  // =============================================
  // GENERATE IMAGE TO PANORAMA
  // =============================================

  async function generate() {

    if (!active() || busy || request?.job) return;

    busy = true;
    message = "";

    render();

    try {

      // Use the same key if an earlier request
      // was interrupted or its response was lost.

      if (!request) {

        request = {
          key: newAiRequestKey(),
          job: null,
        };

        requests.set(identity, request);
      }

      const panorama = await requestAiPanorama(
        projectID,
        analysisID,
        {
          requestKey: request.key,

          consent: true,

          mode: "image_to_pano",

          referenceImageResultId: resultID,

          shareReferenceImage: true,

          signal,
        }
      );

      if (!active()) return;

      request.job = panorama;

    } catch (error) {

      handleError(error);

    } finally {

      busy = false;

      if (active()) render();
    }

    if (request?.job && active()) {

      void monitor();
    }
  }

  // =============================================
  // FORM EVENTS
  // =============================================

  host.addEventListener("submit", event => {

    const form = event.target.closest(
      "[data-i2p-form]"
    );

    if (!form) return;

    event.preventDefault();
    event.stopPropagation();

    if (busy || !form.reportValidity()) return;

    const consent = form.elements
      .namedItem("consent").checked;

    const shareImage = form.elements
      .namedItem("share_reference_image").checked;

    if (!consent || !shareImage) return;

    void generate();

  }, { signal });

  // =============================================
  // ACTION EVENTS
  // =============================================

  host.addEventListener("click", event => {

    const button = event.target.closest(
      "[data-i2p-action]"
    );

    if (!button) return;

    const action = button.dataset.i2pAction;

    if (action === "check") {

      void monitor();
    }

    if (
      action === "retry" &&
      !busy &&
      !polling &&
      ["failed", "cancelled"].includes(
        request?.job?.status
      )
    ) {

      requests.delete(identity);

      request = null;

      message = "";

      render();
    }

  }, { signal });

  // =============================================
  // INITIALIZATION
  // =============================================

  render();

  if (isAiProcessing(request?.job)) {

    void monitor();
  }

  // =============================================
  // CLEANUP
  // =============================================

  return () => {

    controller.abort();

    parentSignal?.removeEventListener(
      "abort",
      abort
    );

  };
}