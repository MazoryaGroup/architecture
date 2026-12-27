import {clearAccessToken} from "../code/api.js";
import {projectId,projectIdFromHash,projectHref,listClientProjects,getClientProject} from "../code/clientProjectsApi.js";
import {questionnaireHref,getQuestionnaire} from "../code/questionnaireApi.js";
import {filesHref,listProjectFiles,uploadIndependentFile,downloadProjectFile,deleteProjectFile,validateIndependentFile,isProjectFileDeletable,savePrivateDownload,INDEPENDENT_FILE_CATEGORIES} from "../code/projectFilesApi.js";
import "../css/projectFiles.css";

const esc=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
export function mountClientProjectFiles(host,{lang="en",signal:parentSignal}={}){
  const fa=lang==="fa",ui=(en,pr)=>fa?pr:en,n=value=>Number(value).toLocaleString(fa?"fa":"en",{maximumFractionDigits:1});
  const controller=new AbortController(),signal=controller.signal,abort=()=>controller.abort();
  if(parentSignal?.aborted)abort();else parentSignal?.addEventListener("abort",abort,{once:true});
  const active=()=>!signal.aborted&&host.isConnected;
  const query=new URLSearchParams(location.hash.split("?")[1]||"");
  const id=projectIdFromHash(location.hash,"project_id"),invalidId=query.has("project_id")&&!id;
  let project=null,projects=null,page=1,files=[],questionnaireState=null,questionnaireUnavailable=false;
  let loading=true,busy=false,error="",notice="",filter="",category="property_photo";
  const label=c=>({property_photo:ui("Property photo","تصویر ملک"),document:ui("Document","مدرک"),design_reference:ui("Design reference","تصویر مرجع"),floor_plan:ui("Floor plan","نقشه")})[c]??(c||ui("Other","سایر"));
  const linkedState=()=>["cancelled","completed"].includes(project?.status)?null:questionnaireState;
  const deletable=f=>isProjectFileDeletable(f,linkedState());
  const btn=(action,title,cls="d-btn")=>`<button type="button" class="${cls}" data-pf-action="${action}" ${busy?"disabled":""}>${esc(title)}</button>`;
  const back=()=>`<a class="d-text" href="#/dashboard/projects">${ui("My projects","پروژه‌های من")}</a>`;
  const status=message=>{notice=message;const el=host.querySelector("[data-pf-status]");if(el)el.textContent=message;};
  function sessionError(e){
    if(!active())return true;
    if(e?.status===401||(e?.status===403&&/inactive/i.test(e.message??""))){clearAccessToken();return true;}
    return false;
  }
  function fail(e){
    return e?.status===0?ui("Unable to connect to the server.","ارتباط با سرور برقرار نشد."):
      e?.status===429?ui("Too many requests. Please wait.","تعداد درخواست‌ها زیاد است؛ کمی صبر کنید."):
      e?.status===413||e?.status===422?ui("The server rejected the file or its details.","سرور فایل یا اطلاعات آن را نپذیرفت."):
      e?.status===403||e?.status===404?ui("File or project not found, or access denied.","فایل یا پروژه پیدا نشد یا اجازه دسترسی ندارید."):
      e?.status===409?ui("The file is locked or its status changed.","فایل قفل شده یا وضعیت آن تغییر کرده است."):
      ui("Unable to complete the request. Please try again.","انجام درخواست ممکن نبود؛ دوباره تلاش کنید.");
  }
  function setBusy(value){
    busy=value;host.querySelectorAll("button,input,select,textarea").forEach(el=>{
      if(value){el.dataset.pfWasDisabled=String(el.disabled);el.disabled=true;}
      else if(Object.hasOwn(el.dataset,"pfWasDisabled")){el.disabled=el.dataset.pfWasDisabled==="true";delete el.dataset.pfWasDisabled;}
    });
  }
  async function loadFiles(){
    const list=await listProjectFiles(id,signal);
    if(!active())return;
    files=list;questionnaireState=null;questionnaireUnavailable=false;
    if(files.some(f=>f.linkage==="linked")){
      try{
        const model=await getQuestionnaire(id,lang,signal);
        if(active())questionnaireState=model.state;
      }catch(e){if(sessionError(e))return;questionnaireUnavailable=true;}
    }
  }
  async function init(){
    if(!active())return;
    loading=true;error="";draw();
    try{
      if(invalidId)error=ui("Invalid project identity.","شناسه پروژه معتبر نیست.");
      else if(!id){projects=await listClientProjects({lang,page,signal});if(active())page=projects.page;}
      else{project=await getClientProject(id,lang,signal);if(active())await loadFiles();}
    }catch(e){if(sessionError(e))return;error=fail(e);}
    if(active()){loading=false;draw();}
  }
  function selector(){
    return `<section class="d-box"><h2>${ui("Select a project","پروژه را انتخاب کنید")}</h2>
    ${projects?.items.length?`<div class="d-grid">${projects.items.map(p=>`<article class="d-box"><h3>${esc(p.title||"#"+p.id)}</h3><a class="d-btn" href="${filesHref(p.id)}">${ui("Open files","مشاهده فایل‌ها")}</a></article>`).join("")}</div>`:`<p>${ui("No projects yet.","هنوز پروژه‌ای ندارید.")}</p>`}
    ${projects?.lastPage>1?`<div class="dpf-actions">${page>1?btn("page:"+(page-1),ui("Previous","قبلی"),"d-text"):""}<span>${n(page)} / ${n(projects.lastPage)}</span>${page<projects.lastPage?btn("page:"+(page+1),ui("Next","بعدی"),"d-text"):""}</div>`:""}${back()}</section>`;
  }
  const sizeText=size=>size===null?"":size>=1048576?n(size/1048576)+" MB":size>=1024?n(size/1024)+" KB":n(size)+" B";
  function rows(){
    const visible=filter?files.filter(f=>f.category===filter):files;
    return visible.length?visible.map(f=>`<article class="dpf-file">
      <div class="dpf-info"><strong>${esc(f.name)}</strong><small>${esc(label(f.category))}${f.size===null?"":" · "+sizeText(f.size)}</small>
      ${f.description?`<p>${esc(f.description)}</p>`:""}
      <small class="dpf-kind">${f.linkage==="linked"?ui("Questionnaire attachment","پیوست پرسش‌نامه"):f.linkage==="independent"?ui("Project file","فایل پروژه"):ui("Linkage unspecified","نوع ارتباط نامشخص")}${deletable(f)?"":" · "+ui("Deletion unavailable","حذف غیرفعال")}</small></div>
      <div class="dpf-actions">${btn("download:"+f.id,ui("Download","دانلود"),"d-text")}${deletable(f)?btn("delete:"+f.id,ui("Remove","حذف"),"d-text"):""}</div>
    </article>`).join(""):`<p class="dpf-empty">${filter?ui("No files in this category.","در این دسته فایلی وجود ندارد."):ui("No files yet.","هنوز فایلی ثبت نشده است.")}</p>`;
  }
  function projectHTML(){
    if(!project)return "";
    const cats=[...new Set(files.map(f=>f.category).filter(Boolean))];
    if(filter&&!cats.includes(filter))filter="";
    const rules=INDEPENDENT_FILE_CATEGORIES[category];
    return `<section class="d-box"><div class="d-line dpf-head"><div><h2>${esc(project.title||"#"+id)}</h2><p>${ui("Private project files","فایل‌های خصوصی پروژه")}</p></div><div class="dpf-actions"><a class="d-text" href="${projectHref(id)}">${ui("Project details","جزئیات پروژه")}</a><a class="d-text" href="${filesHref()}">${ui("Change project","تغییر پروژه")}</a></div></div>
      <form class="dpf-upload" data-pf-upload>
        <h3>${ui("Upload a project file","آپلود فایل پروژه")}</h3>
        <div class="dpf-fields">
          <label>${ui("File category","دسته فایل")}<select name="category" data-pf-category>${Object.keys(INDEPENDENT_FILE_CATEGORIES).map(c=>`<option value="${c}" ${c===category?"selected":""}>${esc(label(c))}</option>`).join("")}</select></label>
          <label>${ui("Select file","انتخاب فایل")}<input name="file" type="file" required accept="${rules.types.join(",")}"><small data-pf-limit>${n(rules.maxBytes/1048576)} MB · ${category==="document"?"PDF":"JPG, PNG, WEBP"}</small></label>
        </div>
        <label>${ui("Description (optional)","توضیحات (اختیاری)")}<textarea name="description" rows="2"></textarea></label>
        <div class="dpf-actions"><button type="submit" class="d-btn">${ui("Upload file","آپلود فایل")}</button><a class="d-text" href="${questionnaireHref(id)}">${ui("Add questionnaire attachments","افزودن پیوست‌های پرسش‌نامه")}</a></div>
      </form>
      <div class="d-line dpf-head"><h3>${ui("Files","فایل‌ها")} · ${n(files.length)}</h3>
        <div class="dpf-actions"><label>${ui("Category","دسته")} <select data-pf-filter><option value="">${ui("All","همه")}</option>${cats.map(c=>`<option value="${esc(c)}" ${c===filter?"selected":""}>${esc(label(c))}</option>`).join("")}</select></label>${btn("reload",ui("Refresh","به‌روزرسانی"),"d-text")}</div></div>
      ${questionnaireUnavailable?`<p class="dpf-note">${ui("Questionnaire status is unavailable. Linked attachments cannot be removed until it is verified.","وضعیت پرسش‌نامه مشخص نیست؛ تا بررسی وضعیت، حذف پیوست‌ها غیرفعال است.")}</p>`:""}
      <div data-pf-rows>${rows()}</div></section>`;
  }
  function draw(){
    if(!active())return;
    host.innerHTML=`<div class="dpf">${loading?`<section class="d-box" role="status">${ui("Loading project files…","در حال دریافت فایل‌های پروژه…")}</section>`:error?`<section class="d-box"><p role="alert">${esc(error)}</p>${btn("reload",ui("Try again","تلاش مجدد"))} ${back()}</section>`:!id?selector():projectHTML()}<p role="status" class="dpf-status" data-pf-status>${esc(notice)}</p></div>`;
  }
  async function refreshAfter(message){
    notice=message;
    try{await loadFiles();if(active()){error="";}}
    catch(e){if(sessionError(e))return;error=ui("The file list could not be refreshed. Retry to see the current state.","دریافت مجدد فایل‌ها انجام نشد؛ برای مشاهده وضعیت فعلی دوباره تلاش کنید.");}
  }
  async function fileAction(action,fileId){
    if(!active()||busy||!id||error)return;
    const f=files.find(v=>v.id===fileId);
    if(!f)return;
    if(action==="delete"&&(!deletable(f)||!window.confirm(ui("Permanently delete this file?","فایل برای همیشه حذف شود؟"))))return;
    setBusy(true);
    try{
      if(action==="download"){
        const blob=await downloadProjectFile(id,f.id,signal);
        if(active()){savePrivateDownload(blob,f.name,f.id);status(ui("Download started.","دانلود آغاز شد."));}
      }else{
        await deleteProjectFile(id,f.id,signal);
        if(active())await refreshAfter(ui("File removed.","فایل حذف شد."));
      }
    }catch(e){
      if(sessionError(e))return;
      status(fail(e));
      if(action==="delete"&&[403,404,409,422].includes(e?.status))await refreshAfter(fail(e));
    }finally{
      if(active()){setBusy(false);if(action==="delete")draw();}
    }
  }
  host.onclick=async e=>{
    const control=e.target.closest("[data-pf-action]");
    if(!control)return;
    e.preventDefault();e.stopPropagation();if(busy)return;
    const [action,value]=control.dataset.pfAction.split(":");
    if(action==="reload"){notice="";await init();return;}
    if(action==="page"&&!id&&projects&&projectId(value)&&Number(value)<=projects.lastPage){page=Number(value);await init();return;}
    if(["download","delete"].includes(action))await fileAction(action,projectId(value));
  };
  host.onchange=e=>{
    if(busy)return;
    const target=e.target;
    if(target.hasAttribute?.("data-pf-category")&&Object.hasOwn(INDEPENDENT_FILE_CATEGORIES,target.value)){
      category=target.value;
      const rules=INDEPENDENT_FILE_CATEGORIES[category],input=host.querySelector('input[name="file"]'),limit=host.querySelector("[data-pf-limit]");
      if(input){input.value="";input.accept=rules.types.join(",");}
      if(limit)limit.textContent=n(rules.maxBytes/1048576)+" MB · "+(category==="document"?"PDF":"JPG, PNG, WEBP");
    }else if(target.hasAttribute?.("data-pf-filter")){
      filter=target.value;const list=host.querySelector("[data-pf-rows]");if(list)list.innerHTML=rows();
    }
    e.stopPropagation();
  };
  host.onsubmit=async e=>{
    if(!e.target.hasAttribute?.("data-pf-upload"))return;
    e.preventDefault();e.stopPropagation();if(busy||loading||error||!id||!project)return;
    const data=new FormData(e.target),kind=data.get("category"),file=data.get("file"),description=data.get("description");
    if(!validateIndependentFile(file,kind)){status(ui("Choose a supported file within the size limit.","فایل مجاز با حجم مناسب انتخاب کنید."));return;}
    setBusy(true);
    let saved=false;
    try{
      await uploadIndependentFile(id,kind,file,description,signal);
      if(active()){saved=true;await refreshAfter(ui("File uploaded.","فایل آپلود شد."));}
    }catch(e){if(!sessionError(e))status(fail(e));}
    finally{if(active()){setBusy(false);if(saved)draw();}}
  };
  void init();
  return ()=>{abort();parentSignal?.removeEventListener("abort",abort);host.onclick=host.onchange=host.onsubmit=null;};
}
