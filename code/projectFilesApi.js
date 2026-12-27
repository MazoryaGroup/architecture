import { apiRequest, ApiError } from "./api.js";
import { projectId } from "./clientProjectsApi.js";

const isRecord=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const unwrap=body=>isRecord(body)&&Object.hasOwn(body,"data")?body.data:body;
const str=x=>typeof x==="string"?x:"";
const own=(obj,key)=>isRecord(obj)&&Object.hasOwn(obj,key);
const yes=x=>x===true||x===1||x==="1"||x==="true";
const no=x=>x===false||x===0||x==="0"||x==="false";
const fileRules=(types,maxBytes)=>Object.freeze({types:Object.freeze(types),maxBytes});
const imageRules=fileRules(["image/jpeg","image/png","image/webp"],10*1024*1024);
const planRules=fileRules(["application/pdf","image/jpeg","image/png"],25*1024*1024);
const documentRules=fileRules(["application/pdf"],25*1024*1024);

export const INDEPENDENT_FILE_CATEGORIES=Object.freeze({
  property_photo:imageRules,
  document:documentRules,
});
export const LINKED_FILE_CATEGORIES=Object.freeze({
  design_reference:Object.freeze({category:"design_reference",...imageRules}),
  floor_plan:Object.freeze({category:"floor_plan",...planRules}),
  current_photos:Object.freeze({category:"property_photo",...imageRules}),
});

function pathFor(value) {
  const id=projectId(value);
  if(!id)throw new TypeError("Invalid project ID.");
  return "/client/projects/"+id+"/files";
}
export function filesHref(value){
  const id=projectId(value);
  return "#/dashboard/files"+(id?"?project_id="+id:"");
}
function normalizeFile(file) {
  if(!isRecord(file)||!projectId(file.id))throw new ApiError("Unexpected project file metadata.",502);
  const questionKey=str(file.question_key)||str(file.questionnaire_question_key);
  const questionnaireId=projectId(file.client_questionnaire_id)??projectId(file.questionnaire_id)??projectId(file.client_questionnaire?.id);
  const questionnaireStatus=str(file.questionnaire_status)||str(file.client_questionnaire?.status)||str(file.questionnaire?.status);
  const explicitLinked=yes(file.is_linked)||yes(file.linked_to_questionnaire)||yes(file.is_questionnaire_attachment);
  const explicitIndependent=no(file.is_linked)||no(file.linked_to_questionnaire)||no(file.is_questionnaire_attachment)||
    ["question_key","questionnaire_question_key","client_questionnaire_id","questionnaire_id"].some(key=>own(file,key)&&(file[key]===null||file[key]===""));
  const linkage=questionKey||questionnaireId||explicitLinked?"linked":explicitIndependent?"independent":"unknown";
  const locked=yes(file.is_locked)||yes(file.locked)||["submitted","completed","locked"].includes(questionnaireStatus)||!!file.client_questionnaire?.submitted_at;
  const canDelete=no(file.can_delete)||no(file.deletable)?false:yes(file.can_delete)||yes(file.deletable)?true:null;
  const rawSize=file.size??file.file_size??file.size_bytes;
  const size=(typeof rawSize==="number"||(typeof rawSize==="string"&&rawSize.trim()!==""&&/^\d+$/.test(rawSize)))&&
    Number.isSafeInteger(Number(rawSize))&&Number(rawSize)>=0?Number(rawSize):null;
  return {
    id:projectId(file.id),name:str(file.original_name)||str(file.original_filename)||str(file.original_file_name)||str(file.file_name)||str(file.filename)||str(file.name)||("File #"+file.id),
    category:str(file.category),questionKey,questionnaireId,questionnaireStatus,linkage,locked,canDelete,
    size,description:str(file.description),createdAt:str(file.created_at),mimeType:str(file.mime_type),
  };
}
export function normalizeProjectFiles(body) {
  const data=unwrap(body);
  const array=[data?.files?.data,data?.files,data?.data,data?.items,data].find(Array.isArray);
  if(!array)throw new ApiError("Unexpected project files response.",502);
  return array.map(normalizeFile);
}
export async function listProjectFiles(value,signal) {
  return normalizeProjectFiles(await apiRequest(pathFor(value),{signal}));
}
function validFile(file,rules) {
  return !!rules&&!!file&&Number.isFinite(file.size)&&file.size>0&&file.size<=rules.maxBytes&&rules.types.includes(file.type);
}
export function validateLinkedFile(file,key) {
  return validFile(file,Object.hasOwn(LINKED_FILE_CATEGORIES,key)?LINKED_FILE_CATEGORIES[key]:null);
}
export function validateIndependentFile(file,category) {
  return validFile(file,Object.hasOwn(INDEPENDENT_FILE_CATEGORIES,category)?INDEPENDENT_FILE_CATEGORIES[category]:null);
}
export function uploadLinkedFile(value,key,file,signal) {
  if(!validateLinkedFile(file,key))throw new TypeError("Unsupported file type or size.");
  const form=new FormData();
  form.append("file",file);
  form.append("category",LINKED_FILE_CATEGORIES[key].category);
  form.append("question_key",key);
  return apiRequest(pathFor(value),{method:"POST",data:form,signal});
}
export function uploadIndependentFile(value,category,file,description,signal) {
  if(!validateIndependentFile(file,category))throw new TypeError("Unsupported file type or size.");
  const form=new FormData();
  form.append("file",file);
  form.append("category",category);
  const note=String(description??"").trim();
  if(note)form.append("description",note);
  // No question_key or client identity: the server associates the file with the requested project.
  return apiRequest(pathFor(value),{method:"POST",data:form,signal});
}
export function isProjectFileDeletable(file,questionnaireState) {
  if(!file||file.locked||file.canDelete===false)return false;
  if(file.linkage==="independent")return true;
  if(file.linkage==="linked")return questionnaireState==="draft";
  // Unknown linkage: do not guess that an attachment is independent.
  return false;
}
export async function downloadProjectFile(value,fileId,signal) {
  const id=projectId(fileId);
  if(!id)throw new TypeError("Invalid project file ID.");
  const blob=await apiRequest(pathFor(value)+"/"+id+"/download",{responseType:"blob",signal});
  if(!(blob instanceof Blob)||blob.size===0)throw new ApiError("Empty file response.",502);
  if(/(?:json|text\/html)/i.test(blob.type)){
    if(/json/i.test(blob.type)){
      let payload=null;try{payload=JSON.parse(await blob.text());}catch{}
      const status=Number(payload?.statusCode);
      throw new ApiError(typeof payload?.message==="string"?payload.message:"Unexpected download response.",status>=400&&status<=599?status:502,payload);
    }
    throw new ApiError("Unexpected HTML response from file endpoint.",502);
  }
  return blob;
}
export function safeDownloadName(name,id=null) {
  const value=String(name??"").replace(/[\\/\x00-\x1f\x7f]/g,"_").trim();
  return value&&value!=="."&&value!==".."?value:("file"+(id?"-"+id:""));
}
export function savePrivateDownload(blob,name,id=null) {
  const url=URL.createObjectURL(blob);
  try{
    const a=document.createElement("a");
    a.href=url;
    a.download=safeDownloadName(name,id);
    document.body.append(a);
    try{a.click();}finally{a.remove();}
  }finally{setTimeout(()=>URL.revokeObjectURL(url),2000);}
}
export function deleteProjectFile(value,fileId,signal) {
  const id=projectId(fileId);
  if(!id)throw new TypeError("Invalid project file ID.");
  return apiRequest(pathFor(value)+"/"+id,{method:"DELETE",signal});
}
