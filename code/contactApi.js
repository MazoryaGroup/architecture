import { apiRequest, ApiError } from "./api.js";
import { validContactEmail, normalizePhoneDigits, phoneLink } from "./siteSettingsApi.js";

const str=value=>typeof value==="string"?value.trim():"";

export function buildContactPayload(values,copy,lang){
  const fa=lang==="fa";
  const name=str(values.name),email=str(values.email),phone=normalizePhoneDigits(str(values.phone));
  const type=str(values.type),budget=str(values.budget),note=str(values.message);
  const types=Array.isArray(copy.types)?copy.types:[];
  const budgets=Array.isArray(copy.budgets)?copy.budgets:[];
  const selectedType=types.find(v=>v.value&&v.value===type);
  const selectedBudget=budgets.find(v=>v.value&&v.value===budget);
  const errors={};
  if(!name||name.length>255)errors.name="name";
  if(!validContactEmail(email))errors.email="email";
  if(!phoneLink(phone)||phone.length>20)errors.phone="phone";
  if(!selectedType)errors["project-type"]="type";
  if(!selectedBudget)errors["budget-range"]="budget";
  // Postman defines only subject/message, not project_type or budget_range.
  // Preserve both form selections as readable text in the actual inbox message.
  const subject=(fa?"درخواست طراحی: ":"Project inquiry: ")+(selectedType?.label||type);
  const message=[
    (fa?"نوع پروژه: ":"Project type: ")+(selectedType?.label||type),
    (fa?"محدوده بودجه: ":"Budget range: ")+(selectedBudget?.label||budget),
    ...(note?["",note]:[])
  ].join("\n");
  if(note.length>4800||message.length>5000)errors.message="message";
  if(Object.keys(errors).length)throw new ApiError("Invalid contact fields.",422,{errors});
  return {name,email,phone,subject,message,locale:fa?"fa":"en"};
}

export async function sendContactMessage(payload,signal){
  const body=await apiRequest("/contact",{method:"POST",data:payload,auth:false,signal});
  if(body?.success===false||body?.error)throw new ApiError("Contact message was not accepted.",400,body);
  return body;
}
