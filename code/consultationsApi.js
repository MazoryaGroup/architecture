import { apiRequest, ApiError } from "./api.js";
import { localized } from "./dashboardApi.js";
import { projectId } from "./clientProjectsApi.js";

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const unwrap = body => record(body) && Object.hasOwn(body, "data") ? body.data : body;
const str = value => typeof value === "string" ? value : "";
const invalid = () => new ApiError("Unexpected consultation API response.", 502);
const array = value => Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : Array.isArray(value?.items) ? value.items : null;

function label(value, key, lang) {
  return str(value?.[key + "_" + lang]) || localized(value?.[key], lang) ||
    str(value?.[key + "_" + (lang === "fa" ? "en" : "fa")]);
}
function normalize(value, lang) {
  if (!record(value) || !projectId(value.id)) throw invalid();
  const project = value.client_project ?? value.project;
  return {
    id: projectId(value.id),
    subject: label(value, "subject", lang) || label(value, "title", lang),
    message: label(value, "message", lang),
    status: str(value.status),
    preferredAt: str(value.preferred_at),
    scheduledAt: str(value.scheduled_at) || str(value.appointment_at) || str(value.scheduled_for),
    createdAt: str(value.created_at),
    projectId: projectId(value.client_project_id) ?? projectId(project?.id),
    projectTitle: label(project, "title", lang) || label(project, "name", lang),
    serviceName: label(value.service, "title", lang) || label(value.service, "name", lang),
  };
}
export function normalizeConsultations(body, lang, requestedPage = 1) {
  const data = unwrap(body);
  const nested = data?.consultations;
  const items = array(nested) ?? array(data);
  if (!items) throw invalid();
  const meta = [nested, nested?.meta, nested?.pagination, data, data?.meta, data?.pagination, body, body?.meta, body?.pagination];
  const pageValue = key => meta.map(v => projectId(v?.[key])).find(Boolean);
  const page = pageValue("current_page") ?? requestedPage;
  return { items: items.map(item => normalize(item, lang)), page, lastPage: Math.max(page, pageValue("last_page") ?? page) };
}
export function normalizeConsultationDetail(body, lang, expectedId) {
  const data = unwrap(body);
  const value = normalize(data?.consultation ?? data, lang);
  if (value.id !== expectedId) throw invalid();
  return value;
}
function pathFor(value) {
  const id = projectId(value);
  if (!id) throw new TypeError("Invalid consultation ID.");
  return "/client/consultations/" + id;
}
export function consultationHref(value) {
  const id = projectId(value);
  return "#/dashboard/my-consultations" + (id ? "?id=" + id : "");
}
export function requestConsultationHref(value) {
  const id = projectId(value);
  return "#/dashboard/consultation" + (id ? "?project_id=" + id : "");
}

// datetime-local is explicitly presented as Tehran wall time. Convert with
// Intl's time-zone rules rather than assuming the device or a hardcoded offset.
const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function parts(ms) {
  return Object.fromEntries(formatter.formatToParts(new Date(ms)).filter(p => p.type !== "literal").map(p => [p.type, Number(p.value)]));
}
function utc(year, month, day, hour, minute, second = 0) {
  return Date.UTC(year, month - 1, day, hour, minute, second);
}
export function tehranPreferredAt(value, now = Date.now()) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new TypeError("Invalid preferred date/time.");
  const [y,m,d,h,min] = match.slice(1).map(Number);
  const naive = utc(y,m,d,h,min);
  const base = new Date(naive);
  if (y < 1000 || base.getUTCFullYear() !== y || base.getUTCMonth()+1 !== m || base.getUTCDate() !== d || base.getUTCHours() !== h || base.getUTCMinutes() !== min)
    throw new TypeError("Invalid preferred date/time.");
  let candidate = naive;
  for (let i=0; i<3; i++) {
    const p = parts(candidate);
    const wall = utc(p.year,p.month,p.day,p.hour,p.minute,p.second);
    candidate += naive - wall;
  }
  const p = parts(candidate);
  if (p.year!==y || p.month!==m || p.day!==d || p.hour!==h || p.minute!==min || candidate<=now)
    throw new TypeError("Preferred time must be in the future.");
  return new Date(candidate).toISOString();
}
export function minTehranDateTime(now = Date.now()) {
  const p = parts(Math.ceil((now + 60000)/60000)*60000);
  const pad = v => String(v).padStart(2,"0");
  return p.year+"-"+pad(p.month)+"-"+pad(p.day)+"T"+pad(p.hour)+":"+pad(p.minute);
}
export async function listClientConsultations({lang="en",page=1,signal}={}) {
  if (!projectId(page)) throw new TypeError("Invalid consultation page.");
  return normalizeConsultations(await apiRequest("/client/consultations?per_page=20&page="+page,{signal}),lang,page);
}
export async function getClientConsultation(value,lang="en",signal) {
  const body = await apiRequest(pathFor(value),{signal});
  return normalizeConsultationDetail(body,lang,projectId(value));
}
export async function createClientConsultation({subject,message,client_project_id,preferred_at},signal) {
  const project = client_project_id === null || client_project_id === undefined || client_project_id === "" ? null : projectId(client_project_id);
  if (client_project_id && !project) throw new TypeError("Invalid linked project.");
  const body = await apiRequest("/client/consultations",{
    method:"POST",
    data:{subject:String(subject??"").trim(),message:String(message??"").trim(),...(project?{client_project_id:project}:{}),...(preferred_at?{preferred_at}:{})},
    signal,
  });
  const data=unwrap(body);
  return projectId(data?.id) ?? projectId(data?.consultation?.id) ?? projectId(body?.id);
}
export function cancelClientConsultation(value,signal) {
  return apiRequest(pathFor(value)+"/cancel",{method:"POST",signal});
}
