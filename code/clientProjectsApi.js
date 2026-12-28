import { apiRequest, ApiError } from "./api.js";
import { localized } from "./dashboardApi.js";

export const PROJECT_STATUSES = Object.freeze([
  "draft", "submitted", "in_progress", "review", "completed", "cancelled",
]);
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const unwrap = body => record(body) && Object.hasOwn(body, "data") ? body.data : body;
const string = value => typeof value === "string" ? value : "";
const invalid = () => new ApiError("Unexpected project API response.", 502);
const language = lang => lang === "fa" ? "fa" : "en";

export function projectId(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value);
  if (!/^[1-9]\d*$/.test(text)) return null;
  const n = Number(text);
  return Number.isSafeInteger(n) ? n : null;
}
export function projectHref(value) {
  const id = projectId(value);
  return id ? "#/dashboard/project-details?id=" + id : "#/dashboard/projects";
}
export function projectIdFromHash(hash, parameter = "id") {
  const query = new URLSearchParams(String(hash).split("?")[1] || "");
  const ids = query.getAll(parameter);
  return ids.length === 1 ? projectId(ids[0]) : null;
}

// Only canonical IDs on known panel routes can survive a login redirect.
export function safeDashboardTarget(target) {
  if (typeof target !== "string") return "dashboard";

  // Standard dashboard routes
  if (/^dashboard(?:\/[a-z0-9-]+)?$/.test(target)) {
    return target;
  }

  // Subscription checkout / Zarinpal callback
  const checkout =
    /^dashboard\/checkout\?order_id=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
      .exec(target);

  if (checkout) {
    return "dashboard/checkout?order_id=" +
      checkout[1].toLowerCase();
  }

  // Project and consultation details
  const match =
    /^(dashboard\/(?:project-details|my-consultations))\?id=([1-9]\d*)$/
      .exec(target);

  // Project-linked dashboard routes
  const linked =
    /^(dashboard\/(?:consultation|questionnaire|files|studio|results|tour|comparison))\?project_id=([1-9]\d*)$/
      .exec(target);

  // AI virtual tour
  const tour =
    /^dashboard\/tour\?project_id=([1-9]\d*)&job_id=([1-9]\d*)$/
      .exec(target);

  const id = match && projectId(match[2]);

  const linkedId = linked && projectId(linked[2]);

  if (id) {
    return match[1] + "?id=" + id;
  }

  if (linkedId) {
    return linked[1] + "?project_id=" + linkedId;
  }

  if (
    tour &&
    projectId(tour[1]) &&
    projectId(tour[2])
  ) {
    return "dashboard/tour?project_id=" + tour[1] +
      "&job_id=" + tour[2];
  }

  return "dashboard";
}
function label(value, key, lang) {
  return string(value?.[key + "_" + lang]) ||
    localized(value?.[key], lang) || string(value?.[key + "_" + (lang === "fa" ? "en" : "fa")]);
}
function normalizeProject(value, lang) {
  if (!record(value)) throw invalid();
  const id = projectId(value.id);
  if (!id) throw invalid();
  return {
    id,
    title: label(value, "title", lang) || label(value, "name", lang),
    description: label(value, "description", lang),
    status: string(value.status),
    serviceName: label(value.service, "title", lang) || label(value.service, "name", lang) ||
      label(value, "service_name", lang),
    createdAt: string(value.created_at),
    updatedAt: string(value.updated_at),
    submittedAt: string(value.submitted_at),
  };
}
function projectList(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return null;
}

export function normalizeProjectList(body, lang, requestedPage = 1) {
  const data = unwrap(body);
  const nested = data?.projects ?? data?.client_projects;
  const pagination = record(nested) ? nested : record(data) ? data : {};
  const items = projectList(nested) ?? projectList(data);
  if (!items) throw invalid();
  const meta = [pagination, pagination.meta, pagination.pagination, data?.meta,
    data?.pagination, body?.meta, body?.pagination, body];
  function getPage(key) {
    for (const part of meta) {
      const n = projectId(part?.[key]);
      if (n) return n;
    }
    return null;
  }
  const page = getPage("current_page") ?? requestedPage;
  const lastPage = Math.max(page, getPage("last_page") ?? page);
  return { items: items.map(p => normalizeProject(p, lang)), page, lastPage };
}

export function normalizeProjectDetail(body, lang, expectedId) {
  const data = unwrap(body);
  const project = normalizeProject(data?.project ?? data?.client_project ?? data, lang);
  if (project.id !== expectedId) throw invalid();
  return project;
}

function pathFor(value) {
  const id = projectId(value);
  if (!id) throw new TypeError("Invalid client project ID.");
  return "/client/projects/" + id;
}
export async function listClientProjects({ lang = "en", status = "", page = 1, signal } = {}) {
  if (status && !PROJECT_STATUSES.includes(status)) throw new TypeError("Invalid project status.");
  if (!projectId(page)) throw new TypeError("Invalid project page.");
  const query = new URLSearchParams({ lang: language(lang), per_page: "20", page: String(page) });
  if (status) query.set("status", status);
  const body = await apiRequest("/client/projects?" + query, { signal });
  return normalizeProjectList(body, lang, page);
}
export async function getClientProject(value, lang = "en", signal) {
  const path = pathFor(value);
  const body = await apiRequest(path + "?lang=" + language(lang), { signal });
  return normalizeProjectDetail(body, lang, projectId(value));
}
function payload({ title, description }) {
  // Explicit allowlist: client_id, status, service_id and other fields cannot
  // be injected by form data. Service selection is a separate integration.
  return { title: String(title ?? "").trim(), description: String(description ?? "").trim() };
}
export async function createClientProject(fields, signal) {
  const body = await apiRequest("/client/projects", { method: "POST", data: payload(fields), signal });
  const data = unwrap(body);
  // Match the existing Postman create-project ID extraction.
  return projectId(data?.id) ?? projectId(data?.project?.id) ??
    projectId(data?.client_project?.id) ?? projectId(body?.id);
}
export function updateClientProject(value, fields, signal) {
  return apiRequest(pathFor(value), { method: "PATCH", data: payload(fields), signal });
}
export function submitClientProject(value, signal) {
  return apiRequest(pathFor(value) + "/submit", { method: "POST", signal });
}
export function cancelClientProject(value, signal) {
  return apiRequest(pathFor(value) + "/cancel", { method: "POST", signal });
}
