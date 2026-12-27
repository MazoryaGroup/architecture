import { apiRequest, ApiError } from "./api.js";

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const unwrap = body => record(body) && Object.hasOwn(body, "data") ? body.data : body;
const string = value => typeof value === "string" ? value : "";
const count = value => {
  if (!(typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value.trim())))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};
const firstCount = (...values) => {
  for (const value of values) {
    const n = count(value);
    if (n !== null) return n;
  }
  return null;
};
const firstRecord = (...values) => values.find(record) ?? null;
const list = value => Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : null;
const id = value => {
  const n = count(value);
  return n !== null && n > 0 ? n : null;
};
const invalid = () => new ApiError("Unexpected dashboard API response.", 502);
export function localized(value, lang) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return string(value[lang === "fa" ? 1 : 0]);
  if (record(value)) return string(value[lang]) || string(value.en) || string(value.fa);
  return "";
}
function label(obj, key, lang) {
  return string(obj?.[key + "_" + lang]) || localized(obj?.[key], lang) ||
    string(obj?.[key + "_" + (lang === "fa" ? "en" : "fa")]);
}

export function normalizeClient(body) {
  const data = unwrap(body);
  const value = firstRecord(data?.client, data?.profile?.client, data?.profile, data?.user, data);
  if (!value || (!Object.hasOwn(value, "name") && !Object.hasOwn(value, "email"))) throw invalid();
  return {
    id: id(value.id),
    name: string(value.name),
    email: string(value.email),
    phone: string(value.phone),
    locale: ["fa", "en"].includes(value.locale) ? value.locale : "",
  };
}
function normalizeProject(value, lang) {
  if (!record(value)) return null;
  const title = label(value, "title", lang) || label(value, "name", lang);
  if (!title && !id(value.id)) return null;
  return {
    id: id(value.id),
    title,
    status: string(value.status),
    description: label(value, "description", lang),
  };
}
function normalizeNotification(value, lang) {
  if (!record(value)) return null;
  const title = label(value, "title", lang) || label(value.data, "title", lang);
  const message = label(value, "message", lang) || label(value, "body", lang) || label(value.data, "message", lang);
  if (!title && !message && !id(value.id)) return null;
  return {
    id: id(value.id),
    title,
    message,
    createdAt: string(value.created_at),
    read: Object.hasOwn(value, "is_read") ? [true, 1, "1"].includes(value.is_read) : Object.hasOwn(value, "read_at") ? value.read_at != null : null,
  };
}
function normalizeQuestionnaire(raw) {
  if (!record(raw)) return null;
  let percent = null;
  const v = raw.progress_percent ?? raw.percentage ?? raw.percent ?? raw.completion_percentage ?? raw.progress;
  if (v !== null && v !== undefined && v !== "" && typeof v !== "boolean" &&
      Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 100) percent = Number(v);
  const answered = firstCount(raw.answered_questions, raw.answered_count, raw.answered);
  const total = firstCount(raw.total_questions, raw.questions_count, raw.total);
  if (percent === null && total > 0 && answered !== null && answered <= total) percent = Math.round(answered / total * 100);
  return { percent, answered, total, status: string(raw.status) };
}
export function normalizeDashboard(body, lang) {
  const data = unwrap(body);
  const v = firstRecord(data?.dashboard, data?.summary, data);
  if (!v) throw invalid();
  // The Postman collection defines these concepts but has no response examples.
  // Supported aliases accommodate the common Laravel response envelopes; unknown
  // fields stay null rather than being replaced with fabricated values.
  const stats = firstRecord(v.project_statistics, v.project_stats, v.statistics?.projects, v.statistics, v.stats?.projects, v.stats, v.projects?.stats, v.project_counts, v.projects) ?? {};
  const projects = list(v.recent_projects) ?? list(v.projects?.recent) ?? list(v.projects);
  const notifications = list(v.recent_notifications) ?? list(v.notifications?.recent) ?? list(v.notifications);
  const current = firstRecord(v.current_project, v.projects?.current);
  const next = firstRecord(v.next_consultation, v.consultations?.next);
  const q = firstRecord(v.questionnaire_progress, v.questionnaire, current?.questionnaire_progress, current?.questionnaire);
  const known = (source, key) => record(source) && Object.hasOwn(source, key);
  const currentKnown = known(v, "current_project") || known(v.projects, "current");
  const nextKnown = known(v, "next_consultation") || known(v.consultations, "next");
  const questionnaireKnown = known(v, "questionnaire_progress") || known(v, "questionnaire") ||
    known(current, "questionnaire_progress") || known(current, "questionnaire");
  const counters = {
    total: firstCount(stats.total, stats.total_projects, stats.projects_count, v.total_projects, v.projects_count),
    draft: firstCount(stats.draft, stats.draft_projects, stats.drafts, v.draft_projects),
    submitted: firstCount(stats.submitted, stats.submitted_projects, v.submitted_projects),
    in_progress: firstCount(stats.in_progress, stats.in_progress_projects, stats.active, v.in_progress_projects),
    review: firstCount(stats.review, stats.review_projects),
    completed: firstCount(stats.completed, stats.completed_projects, v.completed_projects),
    cancelled: firstCount(stats.cancelled, stats.cancelled_projects),
  };
  if (!projects && !notifications && !current && !next && !q &&
      Object.values(counters).every(n => n === null) &&
      !["current_project", "recent_projects", "next_consultation", "questionnaire_progress", "recent_notifications"].some(key => Object.hasOwn(v, key))) {
    throw invalid();
  }
  return {
    counters,
    current: normalizeProject(current, lang),
    currentKnown, nextKnown, questionnaireKnown,
    recentProjects: projects?.map(p => normalizeProject(p, lang)).filter(Boolean) ?? null,
    questionnaire: normalizeQuestionnaire(q),
    nextConsultation: next ? {
      subject: label(next, "subject", lang) || label(next, "title", lang),
      status: string(next.status),
      date: string(next.scheduled_at) || string(next.appointment_at) || string(next.scheduled_for),
      preferredDate: string(next.preferred_at),
    } : null,
    recentNotifications: notifications?.map(n => normalizeNotification(n, lang)).filter(Boolean) ?? null,
    unreadCount: firstCount(v.unread_notifications_count, v.unread_count, v.notifications?.unread_count, v.notifications_unread_count),
  };
}

const language = lang => lang === "fa" ? "fa" : "en";

export async function getDashboardSummary(lang, signal) {
  return normalizeDashboard(await apiRequest("/client/dashboard?lang=" + language(lang), { signal }), lang);
}
export async function getClientProfile(signal) {
  return normalizeClient(await apiRequest("/client/profile", { signal }));
}
export function updateClientProfile({ name, phone, locale }, signal) {
  return apiRequest("/client/profile", {
    method: "PATCH",
    data: { name, phone: phone || null, locale: language(locale) },
    signal,
  });
}
export async function getUnreadCount(signal) {
  const data = unwrap(await apiRequest("/client/notifications/unread-count", { signal }));
  const result = firstCount(data?.unread_count, data?.count, data?.unread_notifications_count, data?.unread, data?.total_unread, (typeof data === "number" || typeof data === "string") ? data : null);
  if (result === null) throw invalid();
  return result;
}
export async function getNotifications(lang, page = 1, signal) {
  const body = await apiRequest("/client/notifications?lang=" + language(lang) + "&per_page=20&page=" + page, { signal });
  const data = unwrap(body);
  const pagination = firstRecord(data?.notifications, data) ?? {};
  const items = list(data?.notifications) ?? list(data?.items) ?? list(data);
  if (!items) throw invalid();
  const currentPage = firstCount(pagination.current_page, pagination.meta?.current_page, data?.meta?.current_page, body?.meta?.current_page, body?.pagination?.current_page) || page;
  const lastPage = firstCount(pagination.last_page, pagination.meta?.last_page, data?.meta?.last_page, body?.meta?.last_page, body?.pagination?.last_page) || currentPage;
  return { items: items.map(n => normalizeNotification(n, lang)).filter(Boolean), page: currentPage, lastPage: Math.max(currentPage, lastPage) };
}
export function markNotificationRead(notificationId, lang, signal) {
  if (!id(notificationId)) throw new TypeError("Invalid notification ID.");
  return apiRequest("/client/notifications/" + notificationId + "/read?lang=" + language(lang), { method: "PATCH", signal });
}
export function markAllNotificationsRead(signal) {
  return apiRequest("/client/notifications/read-all", { method: "PATCH", signal });
}
