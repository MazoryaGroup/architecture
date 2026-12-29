import { apiRequest, ApiError } from "./api.js";
import { projectId } from "./clientProjectsApi.js";
import { getCurrentSubscription } from "./billingApi.js";

export const AI_TYPES = Object.freeze([
  "analysis",
  "image",
  "panorama",
]);

export const AI_STATUSES = Object.freeze([
  "queued",
  "processing",
  "completed",
  "failed",
  "cancelled",
]);

const record = value =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const unwrap = body =>
  record(body) && Object.hasOwn(body, "data")
    ? body.data
    : body;

const invalid = () =>
  new ApiError("Unexpected AI API response.", 502);

function requireId(value) {
  const id = projectId(value);

  if (!id) {
    throw new TypeError("Invalid AI resource ID.");
  }

  return id;
}

function projectPath(project) {
  return `/client/projects/${requireId(project)}/ai`;
}

function jobPath(project, job) {
  return `${projectPath(project)}/jobs/${requireId(job)}`;
}

export function newAiRequestKey() {
  return crypto.randomUUID();
}

function validateRequest(key, consent) {
  if (
    typeof key !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(key)
  ) {
    throw new TypeError("Invalid AI request key.");
  }

  if (consent !== true) {
    throw new TypeError("AI processing consent is required.");
  }

  return {
    request_key: key.toLowerCase(),
    consent: true,
  };
}

export function isAiProcessing(job) {
  return ["queued", "processing"].includes(job?.status);
}

/* =============================================
   NORMALIZE AI RESULT
============================================= */

function normalizeResult(value, project, job) {
  if (
    !record(value) ||
    !projectId(value.id) ||
    !AI_TYPES.includes(value.type)
  ) {
    throw invalid();
  }

  const id = requireId(value.id);

  const expectedFile =
    `/api/v1${jobPath(project, job)}/results/${id}/file`;

  return {
    id,

    type: value.type,

    title: typeof value.title === "string"
      ? value.title
      : "",

    width: value.width ?? null,

    height: value.height ?? null,

    size_bytes: value.size_bytes ?? null,

    mime_type: value.mime_type ?? null,

    file_url:
      value.file_url === expectedFile
        ? expectedFile
        : null,

    data:
      value.type === "analysis" && record(value.data)
        ? value.data
        : null,
  };
}

/* =============================================
   NORMALIZE AI JOB
============================================= */

function normalizeJob(value, project) {
  const expectedProject = requireId(project);

  if (
    !record(value) ||
    !projectId(value.id) ||
    projectId(value.client_project_id) !== expectedProject ||
    !AI_TYPES.includes(value.type) ||
    !AI_STATUSES.includes(value.status)
  ) {
    throw invalid();
  }

  const id = requireId(value.id);

  return {
    id,

    client_project_id: expectedProject,

    parent_job_id: projectId(value.parent_job_id),

    type: value.type,

    status: value.status,

    started_at: value.started_at ?? null,

    completed_at: value.completed_at ?? null,

    created_at: value.created_at ?? null,

    updated_at: value.updated_at ?? null,

    error:
      typeof value.error === "string"
        ? value.error
        : null,

    results: Array.isArray(value.results)
      ? value.results.map(result =>
          normalizeResult(result, expectedProject, id)
        )
      : [],
  };
}

/* =============================================
   CLIENT AI QUOTA
============================================= */

export async function getAiQuota(signal) {
  const body = await apiRequest(
    "/client/ai/quota",
    { signal }
  );

  const data = unwrap(body);

  if (
    !record(data) ||
    data.window_hours !== 24 ||
    !record(data.limits)
  ) {
    throw invalid();
  }

  const limits = {};

  for (const type of AI_TYPES) {
    const item = data.limits[type];

    if (
      !record(item) ||
      !["limit", "used", "remaining"].every(
        key =>
          Number.isSafeInteger(item[key]) &&
          item[key] >= 0
      ) ||
      item.remaining !== Math.max(0, item.limit - item.used)
    ) {
      throw invalid();
    }

    limits[type] = {
      limit: item.limit,
      used: item.used,
      remaining: item.remaining,
    };
  }

  return { window_hours: 24, limits };
}

/* =============================================
   REQUEST ANALYSIS
============================================= */

export async function requestAiAnalysis(
  project,
  {
    requestKey,
    consent,
    shareProjectMedia = false,
    signal,
  } = {}
) {
  const body = await apiRequest(
    `${projectPath(project)}/analysis`,
    {
      method: "POST",

      data: {
        ...validateRequest(requestKey, consent),
        share_project_media: shareProjectMedia === true,
      },

      signal,
    }
  );

  const job = normalizeJob(unwrap(body), project);

  if (job.type !== "analysis") {
    throw invalid();
  }

  return job;
}
/* =============================================
   SUBSCRIPTION + DAILY AI AVAILABILITY
============================================= */

export async function getAiAvailability(
  lang = "en",
  signal,
) {

  const [daily, current] = await Promise.all([

    getAiQuota(signal),

    getCurrentSubscription(lang, signal),

  ]);

  signal?.throwIfAborted();

  const hasActiveSubscription =
    current.has_active_subscription === true &&
    current.subscription?.is_active === true &&
    current.subscription?.status === "active";

  const subscription = hasActiveSubscription

    ? current.subscription

    : null;

  const operations = {};

  for (const type of AI_TYPES) {

    const dailyQuota = daily.limits[type];

    const subscriptionQuota =
      subscription?.quotas?.[type] ?? null;

    const subscriptionRemaining =
      subscriptionQuota?.remaining ?? 0;

    operations[type] = {

      dailyLimit: dailyQuota.limit,

      dailyRemaining: dailyQuota.remaining,

      subscriptionLimit:
        subscriptionQuota?.limit ?? 0,

      subscriptionRemaining,

      available: Math.min(
        dailyQuota.remaining,
        subscriptionRemaining,
      ),

    };
  }

  return {

    hasActiveSubscription,

    subscription,

    daily,

    operations,

  };
}

export function canUseAiOperation(
  availability,
  type,
) {

  return (
    AI_TYPES.includes(type) &&
    availability?.hasActiveSubscription === true &&
    Number.isSafeInteger(
      availability.operations?.[type]?.available,
    ) &&
    availability.operations[type].available > 0
  );
}

/* =============================================
   LIST AI JOBS
============================================= */

export async function listAiJobs(
  project,
  { page = 1, signal } = {}
) {
  const pageNumber = requireId(page);

  const body = await apiRequest(
    `${projectPath(project)}/jobs?page=${pageNumber}`,
    { signal }
  );

  const data = unwrap(body);

  if (!Array.isArray(data)) {
    throw invalid();
  }

  return {
    items: data.map(job => normalizeJob(job, project)),

    currentPage:
      projectId(body?.meta?.current_page) ?? pageNumber,

    lastPage:
      projectId(body?.meta?.last_page) ?? pageNumber,

    total:
      Number.isSafeInteger(body?.meta?.total)
        ? body.meta.total
        : data.length,
  };
}

/* =============================================
   GET SINGLE AI JOB
============================================= */

export async function getAiJob(project, job, signal) {
  const body = await apiRequest(
    jobPath(project, job),
    { signal }
  );

  const data = unwrap(body);

  if (!Array.isArray(data?.results)) {
    throw invalid();
  }

  const result = normalizeJob(data, project);

  if (result.id !== requireId(job)) {
    throw invalid();
  }

  return result;
}

/* =============================================
   GENERATE CONCEPT IMAGE
============================================= */
export async function requestAiImage(
  project,
  analysis,
  {
    requestKey,
    consent,
    shareProjectMedia = false,
    signal,
  } = {}
) {
  const body = await apiRequest(
    `${jobPath(project, analysis)}/image`,
    {
      method: "POST",

      data: {
        ...validateRequest(requestKey, consent),
        share_project_media: shareProjectMedia === true,
      },

      signal,
    }
  );

  const job = normalizeJob(unwrap(body), project);

  if (
    job.type !== "image" ||
    job.parent_job_id !== requireId(analysis)
  ) {
    throw invalid();
  }

  return job;
}

/* =============================================
   GENERATE 360° PANORAMA
============================================= */

export async function requestAiPanorama(
  project,
  analysis,
  {
    requestKey,
    consent,
    mode = "text",
    referenceImageResultId = null,
    shareReferenceImage = false,
    signal,
  } = {}
) {
  const data = validateRequest(requestKey, consent);

  if (!["text", "image_to_pano"].includes(mode)) {
    throw new TypeError("Invalid panorama mode.");
  }

  data.mode = mode;

  if (mode === "image_to_pano") {
    if (shareReferenceImage !== true) {
      throw new TypeError("Image sharing consent is required.");
    }

    data.reference_image_result_id =
      requireId(referenceImageResultId);

    data.share_reference_image = true;
  } else if (
    referenceImageResultId !== null ||
    shareReferenceImage
  ) {
    throw new TypeError("Text mode cannot include a reference image.");
  }

  const body = await apiRequest(
    `${jobPath(project, analysis)}/panorama`,
    {
      method: "POST",
      data,
      signal,
    }
  );

  const job = normalizeJob(unwrap(body), project);

  if (
    job.type !== "panorama" ||
    job.parent_job_id !== requireId(analysis)
  ) {
    throw invalid();
  }

  return job;
}
/* =============================================
   DOWNLOAD PRIVATE AI RESULT
============================================= */

const AI_IMAGE_TYPES = Object.freeze([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function downloadAiResult(
  project,
  job,
  result,
  signal
) {
  if (
    !record(result) ||
    !["image", "panorama"].includes(result.type)
  ) {
    throw new TypeError("Invalid AI media result.");
  }

  const resultId = requireId(result.id);

  const path =
    `${jobPath(project, job)}/results/${resultId}/file`;

  // Never send JWT to a URL supplied by the response.
  if (result.file_url !== `/api/v1${path}`) {
    throw new ApiError("Invalid private file URL.", 502);
  }

  const blob = await apiRequest(path, {
    responseType: "blob",
    signal,
  });

  signal?.throwIfAborted();

  if (
    !(blob instanceof Blob) ||
    blob.size === 0 ||
    blob.size > 50 * 1024 * 1024
  ) {
    throw new ApiError("Invalid generated image.", 502);
  }

  if (!AI_IMAGE_TYPES.includes(blob.type)) {
    throw new ApiError("Unsupported image format.", 502);
  }

  if (
    result.mime_type &&
    blob.type !== result.mime_type
  ) {
    throw new ApiError("Image content type mismatch.", 502);
  }

  if (
    result.size_bytes !== null &&
    result.size_bytes !== undefined &&
    Number(result.size_bytes) !== blob.size
  ) {
    throw new ApiError("Image size mismatch.", 502);
  }

  return blob;
}
/* =============================================
   ABORTABLE DELAY
============================================= */

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        signal.reason ??
        new DOMException("Aborted", "AbortError")
      );
      return;
    }

    function cleanup() {
      signal?.removeEventListener("abort", abort);
    }

    function abort() {
      clearTimeout(timer);
      cleanup();

      reject(
        signal.reason ??
        new DOMException("Aborted", "AbortError")
      );
    }

    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    signal?.addEventListener("abort", abort, {
      once: true,
    });
  });
}

/* =============================================
   POLL AI JOB
============================================= */

export async function waitForAiJob(
  project,
  job,
  {
    signal,
    onUpdate = () => {},
  } = {}
) {
  const started = Date.now();

  const maxDuration = 16 * 60 * 1000;

  let interval = 5000;

  while (true) {
    signal?.throwIfAborted();

    const current = await getAiJob(
      project,
      job,
      signal
    );

    signal?.throwIfAborted();

    onUpdate(current);

    if (!isAiProcessing(current)) {
      return current;
    }

    const remaining =
      maxDuration - (Date.now() - started);

    if (remaining <= 0) {
      throw new ApiError(
        "Status monitoring timed out. Check the job again.",
        408
      );
    }

    await delay(
      Math.min(interval, remaining),
      signal
    );

    interval = Math.min(
      interval + 1000,
      10000
    );
  }
}