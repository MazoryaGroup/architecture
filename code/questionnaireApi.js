import { apiRequest, ApiError } from "./api.js";
import { projectId } from "./clientProjectsApi.js";

const record = x => x !== null && typeof x === "object" && !Array.isArray(x);
const unwrap = body => record(body) && Object.hasOwn(body,"data") ? body.data : body;
const obj = (...values) => values.find(record) ?? null;
const own = (value,key) => record(value) && Object.hasOwn(value,key);
const invalid = message => new ApiError(message || "Unexpected questionnaire API response.",502);
const schemaKey = key => typeof key === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(key) && !["__proto__","constructor","prototype"].includes(key);
const flag = v => v===true || v===1 || v==="1" || v==="true";
const text = value => typeof value==="string"?value:"";
export function questionnaireLabel(value,lang) {
  return typeof value==="string" ? value : record(value) ? text(value[lang]) || text(value.en) || text(value.fa) : "";
}
function label(value,field,lang) {
  return text(value?.[field+"_"+lang]) || questionnaireLabel(value?.[field],lang) ||
    text(value?.[field+"_"+(lang==="fa"?"en":"fa")]);
}
function parseSections(value) {
  if (Array.isArray(value)) return value;
  if (typeof value==="string") {
    try {const parsed=JSON.parse(value);return Array.isArray(parsed)?parsed:null;}catch{return null;}
  }
  return null;
}
function parseMap(value) {
  if (record(value)) return value;
  if (typeof value==="string") {
    try {const parsed=JSON.parse(value);return record(parsed)?parsed:null;}catch{return null;}
  }
  return null;
}
function normalizeSections(raw,lang) {
  if (!Array.isArray(raw) || !raw.length) throw invalid("Questionnaire schema not found.");
  const sectionKeys=new Set(),questionKeys=new Set();
  return raw.map((section,index)=>{
    if (!record(section)||!schemaKey(section.key)||sectionKeys.has(section.key)||!Array.isArray(section.questions)||!section.questions.length)
      throw invalid("Invalid questionnaire section.");
    sectionKeys.add(section.key);
    return {
      key:section.key,step:index+1,title:label(section,"title",lang)||section.key,
      questions:section.questions.map(q=>{
        if (!record(q)||!schemaKey(q.key)||questionKeys.has(q.key)||!["single","multiple"].includes(q.type)||!Array.isArray(q.options)||!q.options.length)
          throw invalid("Unsupported question definition.");
        questionKeys.add(q.key);
        const seen=new Set();
        const options=q.options.map(o=>{
          if (!record(o)||typeof o.value!=="string"||!o.value||seen.has(o.value))throw invalid("Invalid questionnaire option.");
          seen.add(o.value);
          return {value:o.value,label:label(o,"label",lang)||o.value};
        });
        const max=q.type==="single"?1:q.max_choices==null||q.max_choices===""?null:Number(q.max_choices);
        if (max!==null&&(!Number.isSafeInteger(max)||max<1))throw invalid("Invalid maximum choices.");
        return {key:q.key,type:q.type,label:label(q,"label",lang)||q.key,required:flag(q.required),maxChoices:max,options};
      }),
    };
  });
}
function normalizedAnswer(question,value) {
  const valid=new Set(question.options.map(o=>o.value));
  if (question.type==="single") return typeof value==="string"&&valid.has(value)?value:"";
  if (!Array.isArray(value))return [];
  return [...new Set(value.filter(v=>typeof v==="string"&&valid.has(v)))];
}
export function normalizeQuestionnaire(body,lang="en") {
  const data=unwrap(body);
  if (!record(data))throw invalid();
  // The collection contains request examples, not response examples. Accept
  // common resource envelopes without using the local seed as live data.
  const response=obj(data.client_questionnaire,data.clientQuestionnaire,data.questionnaire_response,data.response,data.submission,data.client_response,data.attempt,
    (record(data.questionnaire)&&("answers" in data.questionnaire||"questionnaire_id" in data.questionnaire)&&!["published","archived"].includes(data.questionnaire.status))?data.questionnaire:null);
  const templateCandidates=[response?.questionnaire,response?.template,response?.definition,response?.schema,
    data.questionnaire?.questionnaire,data.questionnaire?.template,data.questionnaire?.definition,data.questionnaire?.schema,
    data.questionnaire,data.template,data.definition,data.schema,response,data];
  let template=null,sectionsRaw=null;
  for (const candidate of templateCandidates) {
    const sections=parseSections(candidate?.sections)??parseSections(candidate?.schema?.sections)??parseSections(candidate?.schema);
    if (sections) {template=candidate;sectionsRaw=sections;break;}
  }
  if (!sectionsRaw)throw invalid("Published questionnaire schema not found.");
  const sections=normalizeSections(sectionsRaw,lang);
  const answersRaw=parseMap(response?.answers)??parseMap(data.answers)??parseMap(data.questionnaire?.answers)??Object.create(null);
  const answers=Object.create(null);
  for(const section of sections)for(const q of section.questions){
    const nested=obj(answersRaw[section.key],answersRaw[String(section.step)]);
    const value=own(answersRaw,q.key)?answersRaw[q.key]:own(nested,q.key)?nested[q.key]:undefined;
    if(value!==undefined)answers[q.key]=normalizedAnswer(q,value);
  }
  const explicitlyAbsent=["client_questionnaire","clientQuestionnaire","questionnaire_response","response","submission"].some(key=>own(data,key)&&data[key]===null);
  const status=text(response?.status)||text(data.client_questionnaire_status)||text(data.questionnaire_status)||
    (["draft","submitted","not_started","in_progress","completed","locked"].includes(data.status)?data.status:"");
  const submitted=flag(response?.is_submitted)||flag(data.is_submitted)||!!response?.submitted_at||!!data.submitted_at||
    ["submitted","completed","locked"].includes(status)||flag(response?.is_locked)||flag(data.is_locked);
  const started=submitted||["draft","in_progress"].includes(status)||!!projectId(response?.id)||
    !!projectId(data.client_questionnaire_id)||flag(data.started)||flag(data.is_started);
  const state=submitted?"submitted":started&&["draft","in_progress"].includes(status)?"draft":
    !started&&(explicitlyAbsent||data.started===false||data.is_started===false||status==="not_started")?"not_started":
    started?"unknown":"not_started";
  const referenceUrl=text(response?.reference_url)||text(data.reference_url)||text(answersRaw.reference_url)||text(data.questionnaire?.reference_url);
  return {
    title:label(template,"title",lang)||label(data,"title",lang),
    version:template?.version??response?.questionnaire_version??data.questionnaire_version??null,
    state,sections,answers,referenceUrl,
  };
}
function questionnairePath(value) {
  const id=projectId(value);
  if(!id)throw new TypeError("Invalid linked project.");
  return "/client/projects/"+id+"/questionnaire";
}
export function questionnaireHref(value) {
  const id=projectId(value);
  return "#/dashboard/questionnaire"+(id?"?project_id="+id:"");
}
export async function getQuestionnaire(value,lang,signal) {
  return normalizeQuestionnaire(await apiRequest(questionnairePath(value),{signal}),lang);
}
export function startQuestionnaire(value,signal) {
  return apiRequest(questionnairePath(value),{method:"POST",signal});
}
export function saveQuestionnaireStep(value,step,answers,referenceUrl,signal) {
  if(!projectId(step)||!record(answers))throw new TypeError("Invalid questionnaire step.");
  return apiRequest(questionnairePath(value)+"/steps/"+step,{
    method:"PATCH",data:{answers,...(referenceUrl!==undefined?{reference_url:referenceUrl}:{})},signal,
  });
}
export function submitQuestionnaire(value,signal) {
  return apiRequest(questionnairePath(value)+"/submit",{method:"POST",signal});
}
export function validAnswer(question,value) {
  if (question.type==="single")return typeof value==="string"&&question.options.some(o=>o.value===value);
  if (!Array.isArray(value)||!value.length||new Set(value).size!==value.length) return false;
  return (question.maxChoices===null||value.length<=question.maxChoices)&&value.every(v=>question.options.some(o=>o.value===v));
}
export function validReferenceUrl(value) {
  try {
    if(typeof value!=="string"||value.length>2048)return false;
    const url=new URL(value);
    return ["https:","http:"].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password;
  }catch{return false;}
}
