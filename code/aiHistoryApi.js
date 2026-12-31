import { apiRequest, ApiError } from "./api.js";

export const HISTORY_TYPES = [
  "analysis",
  "image",
  "panorama",
];

export const HISTORY_STATUSES = [
  "queued",
  "processing",
  "completed",
  "failed",
  "cancelled",
];

const analysisKeys = [
  "concept_name",
  "summary",
  "design_style",
  "lifestyle_analysis",
  "functional_needs",
  "layout_priorities",
  "color_palette",
  "materials",
  "lighting",
  "furniture",
  "budget_strategy",
  "constraints",
  "assumptions",
  "missing_information",
];

const record = value =>
  !!value &&
  typeof value === "object" &&
  !Array.isArray(value);

const invalid = () =>
  new ApiError("Unexpected design history response.", 502);

export function historyId(value) {
  if (
    !["string", "number"].includes(typeof value) ||
    !/^[1-9]\d*$/.test(String(value))
  ) {
    return null;
  }

  const n = Number(value);

  return Number.isSafeInteger(n) ? n : null;
}

const string = value =>
  typeof value === "string" ? value : "";

function canonicalResultUrl(project, job, result) {
  return `/api/v1/client/projects/${project}/ai/jobs/${job}/results/${result}/file`;
}

function normalizeResult(value, job) {
  const id = historyId(value?.id);

  if (
    !record(value) ||
    !id ||
    !HISTORY_TYPES.includes(value.type)
  ) {
    throw invalid();
  }

  const media = ["image", "panorama"].includes(value.type);

  const fileUrl =
    media &&
    value.type === job.type &&
    job.status === "completed" &&
    value.file_url === canonicalResultUrl(
      job.projectId,
      job.id,
      id
    )
      ? value.file_url
      : null;

  const data =
    record(value.data) && value.type === "analysis"
      ? Object.fromEntries(
          analysisKeys
            .filter(k => Object.hasOwn(value.data, k))
            .map(k => [k, value.data[k]])
        )
      : null;

  return {
    id,
    type: value.type,
    title: string(value.title),
    file_url: fileUrl,
    mime_type: string(value.mime_type) || null,
    size_bytes: value.size_bytes ?? null,
    width: historyId(value.width),
    height: historyId(value.height),
    data,
  };
}

export function normalizeHistoryJob(value) {
  const id = historyId(value?.id);
  const projectId = historyId(value?.client_project_id);

  if (
    !record(value) ||
    !id ||
    !projectId ||
    !HISTORY_TYPES.includes(value.type) ||
    !HISTORY_STATUSES.includes(value.status) ||
    !Array.isArray(value.results)
  ) {
    throw invalid();
  }

  const job = {
    id,
    projectId,
    projectTitle: string(value.project_title),
    type: value.type,
    status: value.status,
    createdAt: string(value.created_at),
    completedAt: string(value.completed_at),
    error: value.status === "failed"
      ? string(value.error)
      : "",
  };

  job.results = job.status === "completed"
    ? value.results.map(result =>
        normalizeResult(result, job)
      )
    : [];

  return job;
}

export async function listAiHistory({
  project = "",
  type = "",
  status = "",
  page = 1,
  perPage = 12,
  signal,
} = {}) {

  if (
    (project !== "" && !historyId(project)) ||
    (type && !HISTORY_TYPES.includes(type)) ||
    (status && !HISTORY_STATUSES.includes(status)) ||
    !historyId(page) ||
    !historyId(perPage) ||
    perPage > 50
  ) {
    throw new TypeError("Invalid design history filters.");
  }

  const query = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
  });

  if (project !== "") {
    query.set("project_id", String(historyId(project)));
  }

  if (type) query.set("type", type);

  if (status) query.set("status", status);

  const body = await apiRequest(
    "/client/ai/history?" + query,
    { signal }
  );

  if (!Array.isArray(body?.data)) {
    throw invalid();
  }

  const currentPage = historyId(body?.meta?.current_page);
  const lastPage = historyId(body?.meta?.last_page);
  const total = body?.meta?.total;

  if (
    currentPage !== Number(page) ||
    !lastPage ||
    !Number.isSafeInteger(total) ||
    total < 0
  ) {
    throw invalid();
  }

  return {
    items: body.data.map(normalizeHistoryJob),
    currentPage,
    lastPage,
    total,
  };
}

export async function getHistoryJob(project, id, signal) {

  const projectId = historyId(project);
  const jobId = historyId(id);

  if (!projectId || !jobId) {
    throw new TypeError("Invalid AI job ID.");
  }

  const body = await apiRequest(
    `/client/projects/${projectId}/ai/jobs/${jobId}`,
    { signal }
  );

  const job = normalizeHistoryJob(body?.data);

  if (
    job.id !== jobId ||
    job.projectId !== projectId
  ) {
    throw invalid();
  }

  return job;
}