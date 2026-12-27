import {clearAccessToken} from "../code/api.js";
import {projectId,projectIdFromHash,projectHref,listClientProjects,getClientProject} from "../code/clientProjectsApi.js";
import {questionnaireHref,getQuestionnaire,startQuestionnaire,saveQuestionnaireStep,submitQuestionnaire,validAnswer,validReferenceUrl} from "../code/questionnaireApi.js";
import {listProjectFiles,uploadLinkedFile,downloadProjectFile,deleteProjectFile,validateLinkedFile,LINKED_FILE_CATEGORIES,filesHref,isProjectFileDeletable,savePrivateDownload} from "../code/projectFilesApi.js";
import "../css/questionnaire.css";

const esc=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const clone=value=>structuredClone(value);
const owns=(obj,key)=>Object.hasOwn(obj,key);
const privateLink=id=>projectHref(id);
export function mountClientQuestionnaire(host,{lang="en",signal:parentSignal}={}) {
  const fa=lang==="fa",ui=(en,pr)=>fa?pr:en,n=value=>Number(value).toLocaleString(fa?"fa":"en");
  const controller=new AbortController(),signal=controller.signal,abort=()=>controller.abort();
  if(parentSignal?.aborted)abort();else parentSignal?.addEventListener("abort",abort,{once:true});
  const active=()=>!signal.aborted&&host.isConnected;
  const query=new URLSearchParams(location.hash.split("?")[1]||"");
  const id=projectIdFromHash(location.hash,"project_id");
  const invalidId=query.has("project_id")&&!id;
  let project=null,model=null,projects=null,page=1,step=0,loading=true,error="",notice="",busy=false;
  let answers=Object.create(null),baseline=Object.create(null),reference="",savedReference="";
  let files=[],filesKnown=false,filesError=false,submittedLocal=false;
  const editable=()=>model?.state==="draft"&&!["cancelled","completed"].includes(project?.status)&&!submittedLocal;
  const canStart=()=>["draft","submitted"].includes(project?.status);
  const button=(action,label,cls="d-btn",extra="")=>`<button type="button" class="${cls}" data-q-action="${action}" ${extra} ${busy?"disabled":""}>${esc(label)}</button>`;
  const backToProjects=()=>`<a class="d-text" href="#/dashboard/projects">${ui("My projects","پروژه‌های من")}</a>`;
  const backToProject=()=>id?`<a class="d-text" href="${privateLink(id)}">${ui("Project details","جزئیات پروژه")}</a>`:backToProjects();
  const questionFor=key=>model?.sections.flatMap(s=>s.questions).find(q=>q.key===key);
  const fileRules=key=>owns(LINKED_FILE_CATEGORIES,key)?LINKED_FILE_CATEGORIES[key]:null;
  const linkedFiles=key=>files.filter(f=>f.questionKey===key&&f.category===fileRules(key)?.category);
  const currentSection=()=>model?.sections[step];
  const dirty=()=>model?.sections.some(s=>s.questions.some(q=>!same(answers[q.key],baseline[q.key])))||(answers.design_reference==="link"&&reference!==savedReference);
  const completed=()=>model?.sections.reduce((sum,s)=>sum+s.questions.filter(q=>validAnswer(q,baseline[q.key])).length,0)??0;
  const total=()=>model?.sections.reduce((sum,s)=>sum+s.questions.length,0)??0;
  const fail=e=>e?.status===0?ui("Unable to connect to the server.","ارتباط با سرور برقرار نشد."):e?.status===429?ui("Too many requests. Please wait.","تعداد درخواست‌ها زیاد است؛ کمی صبر کنید."):e?.status===422?ui("The server rejected the submitted answers. Check the required fields.","سرور پاسخ‌ها را نپذیرفت؛ موارد الزامی را بررسی کنید."):e?.status===409?ui("The questionnaire status changed. Reload before continuing.","وضعیت پرسش‌نامه تغییر کرده؛ قبل از ادامه دوباره دریافت کنید."):ui("Unable to complete the request. Please try again.","انجام درخواست ممکن نبود؛ دوباره تلاش کنید.");
  function sessionError(e){
    if(!active())return true;
    if(e?.status===401||(e?.status===403&&/inactive/i.test(e.message??""))){clearAccessToken();return true;}
    return false;
  }
  function status(message){notice=message;const el=host.querySelector("[data-q-status]");if(el)el.textContent=message;}
  function setBusy(value){
    busy=value;
    host.querySelectorAll("button,input").forEach(el=>{
      if(value){el.dataset.qWasDisabled=String(el.disabled);el.disabled=true;}
      else if(owns(el.dataset,"qWasDisabled")){el.disabled=el.dataset.qWasDisabled==="true";delete el.dataset.qWasDisabled;}
    });
  }
  function take(modelValue,chooseStep=false) {
    model=submittedLocal?{...modelValue,state:"submitted"}:modelValue;answers=clone(model.answers);baseline=clone(model.answers);
    reference=model.referenceUrl;savedReference=reference;
    if(chooseStep){
      const first=model.sections.findIndex(s=>s.questions.some(q=>q.required&&!validAnswer(q,answers[q.key])));
      step=first<0?0:first;
    }
    step=Math.min(step,model.sections.length-1);
  }
  async function loadFiles(){
    filesKnown=false;filesError=false;
    try{files=await listProjectFiles(id,signal);if(active())filesKnown=true;}
    catch(e){if(sessionError(e))return;filesError=true;files=[];}
  }
  async function init(){
    if(!active())return;
    loading=true;error="";draw();
    try {
      if(invalidId){error=ui("Invalid project identity.","شناسه پروژه معتبر نیست.");}
      else if(!id){projects=await listClientProjects({lang,page,signal});if(!active())return;page=projects.page;}
      else{
        project=await getClientProject(id,lang,signal);if(!active())return;
        const result=await getQuestionnaire(id,lang,signal);if(!active())return;
        take(result,true);
        if(model.state!=="not_started")await loadFiles();
      }
    }catch(e){
      if(sessionError(e))return;
      error=e?.status===404?ui("Project or published questionnaire not found. Check publication in the admin panel.","پروژه یا پرسش‌نامه منتشرشده پیدا نشد؛ انتشار نسخه در پنل ادمین را بررسی کنید."):
        e?.status===502?ui("Questionnaire response does not match the supported schema.","ساختار پاسخ پرسش‌نامه با قالب مورد انتظار یکسان نیست."):fail(e);
    }
    if(!active())return;
    loading=false;draw();
  }
  function projectListHTML(){
    if(!projects)return "";
    return `<section class="d-box"><h2>${ui("Select a project","پروژه را انتخاب کنید")}</h2>
      <p>${ui("Each questionnaire belongs to one project.","هر پرسش‌نامه به یک پروژه اختصاص دارد.")}</p>
      ${projects.items.length?`<div class="d-grid">${projects.items.map(p=>`<article class="d-box"><h3>${esc(p.title||"#"+p.id)}</h3><a class="d-btn" href="${questionnaireHref(p.id)}">${ui("Open questionnaire","مشاهده پرسش‌نامه")}</a></article>`).join("")}</div>`:`<p>${ui("No projects yet. Create a project first.","هنوز پروژه‌ای ندارید؛ ابتدا یک پروژه بسازید.")}</p>${backToProjects()}`}
      ${projects.lastPage>1?`<div class="dq-actions">${page>1?button("page:"+(page-1),ui("Previous","قبلی"),"d-text"):""}<span>${n(page)} / ${n(projects.lastPage)}</span>${page<projects.lastPage?button("page:"+(page+1),ui("Next","بعدی"),"d-text"):""}</div>`:""}
    </section>`;
  }
  function attachmentsHTML(q){
    const rules=fileRules(q.key);if(!rules)return "";
    if(q.key==="design_reference"&&answers[q.key]!=="upload")return "";
    // Floor plans and photos are optional attachments, not a replacement for
    // that question's answer code.
    const rows=linkedFiles(q.key);
    return `<div class="dq-files"><strong>${q.key==="design_reference"?ui("Reference images","تصاویر مرجع"):q.key==="floor_plan"?ui("Floor plan files","فایل نقشه"):ui("Property photos","عکس‌های ملک")}</strong>
      ${filesError?`<p>${ui("Unable to load attached files.","دریافت فایل‌های پیوست ممکن نشد.")}</p>${button("files-reload",ui("Reload files","دریافت مجدد فایل‌ها"),"d-text")}`:rows.map(f=>`<div class="d-row"><span>${esc(f.name)}</span><span>${button("download:"+f.id,ui("Download","دانلود"),"d-text")}${editable()&&isProjectFileDeletable(f,model.state)?button("delete:"+f.id,ui("Remove","حذف"),"d-text"):""}</span></div>`).join("")}
      ${editable()?`<label><small>${ui("Select a file to upload","انتخاب فایل برای آپلود")} · ${n(rules.maxBytes/1024/1024)} MB</small><input class="dq-file-input" type="file" data-q-file="${q.key}" accept="${rules.types.join(",")}" ${busy?"disabled":""}></label>`:""}
    </div>`;
  }
  function questionHTML(q,index){
    const value=answers[q.key],selected=q.type==="multiple"?(Array.isArray(value)?value:[]):[value];
    const count=q.type==="multiple"?selected.length:null;
    return `<fieldset><legend>${n(index+1)}. ${esc(q.label)} ${q.required?"*":""}</legend>
      ${q.type==="multiple"&&q.maxChoices!==null?`<small>${ui("Select up to","حداکثر انتخاب")}: ${n(q.maxChoices)}</small>`:""}
      <div class="dq-options">${q.options.map((o,i)=>{
        const isChecked=selected.includes(o.value);
        const disabled=!editable()||busy||(q.type==="multiple"&&q.maxChoices!==null&&count>=q.maxChoices&&!isChecked);
        return `<label class="dq-choice"><input id="dq-${step}-${index}-${i}" type="${q.type==="single"?"radio":"checkbox"}" name="dq-${esc(q.key)}" data-q-answer="${esc(q.key)}" value="${esc(o.value)}" ${isChecked?"checked":""} ${disabled?"disabled":""}><span>${esc(o.label)}</span></label>`;
      }).join("")}</div>
      ${q.key==="design_reference"&&value==="link"?`<label class="dq-ref">${ui("Reference URL (required)","لینک تصویر یا نمونه (الزامی)")}<input type="url" dir="ltr" data-q-reference value="${esc(reference)}" ${!editable()||busy?"disabled":""} placeholder="https://"></label>`:""}
      ${attachmentsHTML(q)}
    </fieldset>`;
  }
  function modelHTML(){
    if(!model)return "";
    const title=model.title||ui("Design questionnaire","پرسش‌نامه طراحی");
    const header=`<div class="d-line"><div><h2>${esc(title)}</h2><p>${esc(project?.title||"#"+id)} ${model.version!=null?" · v"+esc(model.version):""}</p></div>${backToProject()} <a class="d-text" href="${filesHref(id)}">${ui("Project files","فایل‌های پروژه")}</a></div>`;
    if(model.state==="not_started")return `<section class="d-box">${header}<p>${ui("Start the questionnaire for this project. Its published version will be pinned on the server.","پرسش‌نامه را برای این پروژه شروع کنید. نسخه منتشرشده در سرور برای همین پروژه ثبت می‌شود.")}</p>
      <p>${n(model.sections.length)} ${ui("sections","بخش")} · ${n(total())} ${ui("questions","سؤال")}</p>
      ${canStart()?button("start",ui("Start / continue","شروع / ادامه")):`<p>${ui("A questionnaire can be started only for draft or submitted projects.","شروع پرسش‌نامه فقط برای پروژه پیش‌نویس یا ارسال‌شده امکان‌پذیر است.")}</p>`}</section>`;
    if(model.state==="unknown")return `<section class="d-box">${header}<p role="alert">${ui("The server did not provide a recognizable questionnaire status. Reload or check the API response.","وضعیت پرسش‌نامه از پاسخ سرور مشخص نیست؛ دوباره دریافت کنید یا پاسخ API را بررسی کنید.")}</p>${button("reload",ui("Reload","دریافت مجدد"))}</section>`;
    const section=currentSection();
    return `<section class="d-box">${header}
      ${!editable()?`<p class="d-tag">${model.state==="submitted"||submittedLocal?ui("Submitted · read only","ارسال‌شده · فقط نمایش"):ui("Read only","فقط نمایش")}</p>`:`<small data-q-dirty>${dirty()?ui("Unsaved changes","تغییرات ذخیره‌نشده"):ui("Save each section before leaving.","پیش از خروج پاسخ‌های بخش را ذخیره کنید.")}</small>`}
      <div class="dq-progress"><progress max="${total()}" value="${completed()}" aria-label="${ui("Saved answers","پاسخ‌های ذخیره‌شده")}"></progress><small>${n(completed())} / ${n(total())}</small></div>
      <nav class="dq-steps" aria-label="${ui("Questionnaire sections","بخش‌های پرسش‌نامه")}">${model.sections.map((s,i)=>button("step:"+i,n(i+1)+". "+s.title,"d-text",i===step?'aria-current="step"':"")).join("")}</nav>
      <h3>${esc(section.title)}</h3><small>${ui("Section","بخش")} ${n(step+1)} / ${n(model.sections.length)}</small>
      ${section.questions.map(questionHTML).join("")}
      <div class="dq-actions">
        ${step>0?button("previous",ui("Previous","قبلی"),"d-text"):""}
        ${editable()?button("save",ui("Save draft","ذخیره پیش‌نویس"),"d-text"):""}
        ${step<model.sections.length-1?button("next",editable()?ui("Save and continue","ذخیره و ادامه"):ui("Next","بعدی")):editable()?button("submit",ui("Submit questionnaire","ارسال نهایی پرسش‌نامه")):""}
      </div></section>`;
  }
  function draw(focusId){
    if(!active())return;
    host.innerHTML=`<div class="dq">${loading?`<section class="d-box" role="status">${ui("Loading questionnaire…","در حال دریافت پرسش‌نامه…")}</section>`:error?`<section class="d-box"><p role="alert">${esc(error)}</p>${button("reload",ui("Try again","تلاش مجدد"))} ${backToProjects()}</section>`:!id?projectListHTML():modelHTML()}
    <p class="dq-status" data-q-status role="status">${esc(notice)}</p></div>`;
    if(focusId)host.querySelector("#"+focusId)?.focus({preventScroll:true});
  }
  function sectionError(section,requireAll){
    for(const q of section.questions){
      const value=answers[q.key];
      const has=q.type==="multiple"?Array.isArray(value)&&value.length>0:!!value;
      if(has&&!validAnswer(q,value))return ui("Check your answer: ","پاسخ را بررسی کنید: ")+q.label;
      if(requireAll&&q.required&&!validAnswer(q,value))return ui("Required: ","الزامی: ")+q.label;
      // A required answer already saved may not be cleared silently.
      if(q.required&&!has&&validAnswer(q,baseline[q.key]))return ui("Required: ","الزامی: ")+q.label;
      if(q.key==="design_reference"&&value==="link"&&!validReferenceUrl(reference))
        return ui("Enter a valid HTTP/HTTPS reference URL.","لینک مرجع معتبر با HTTP یا HTTPS وارد کنید.");
    }
    return "";
  }
  async function saveCurrent(requireAll=false){
    if(!editable())return true;
    const section=currentSection(),problem=sectionError(section,requireAll);
    if(problem){status(problem);return false;}
    const changed=Object.create(null);
    for(const q of section.questions)if(!same(answers[q.key],baseline[q.key])){
      const v=answers[q.key];
      if(v!==undefined&&(!q.required||validAnswer(q,v)))changed[q.key]=clone(v);
    }
    const refQuestion=section.questions.find(q=>q.key==="design_reference");
    const ref=refQuestion&&answers.design_reference==="link"&&(reference!==savedReference||owns(changed,"design_reference"))?reference.trim():undefined;
    if(!Object.keys(changed).length&&ref===undefined)return true;
    try{
      await saveQuestionnaireStep(id,section.step,changed,ref,signal);
      if(!active())return false;
      Object.assign(baseline,clone(changed));
      if(ref!==undefined){reference=ref;savedReference=ref;}
      return true;
    }catch(e){if(!sessionError(e))status(fail(e));return false;}
  }
  async function navigate(to,requireAll){
    if(!model||!Number.isSafeInteger(to)||to<0||to>=model.sections.length||to===step||busy)return;
    setBusy(true);
    try{
      if(!await saveCurrent(requireAll)||!active())return;
      step=to;notice="";
    }finally{if(active()){setBusy(false);draw();}}
  }
  async function submitAll(){
    if(!editable()||busy)return;
    setBusy(true);
    try{
      if(!await saveCurrent(true)||!active())return;
      for(let i=0;i<model.sections.length;i++){
        const problem=sectionError(model.sections[i],true);
        if(problem){step=i;status(problem);return;}
      }
      if(answers.design_reference==="upload"&&(!filesKnown||!linkedFiles("design_reference").length)){
        const index=model.sections.findIndex(s=>s.questions.some(q=>q.key==="design_reference"));if(index>=0)step=index;
        status(ui("Upload at least one linked reference image before submitting.","پیش از ارسال نهایی حداقل یک تصویر مرجع پیوست کنید."));return;
      }
      if(!window.confirm(ui("Submit final answers? They cannot be edited afterward.","ارسال نهایی انجام شود؟ پس از ارسال امکان ویرایش وجود ندارد.")))return;
      await submitQuestionnaire(id,signal);
      if(!active())return;
      // Even if the follow-up GET fails, do not permit another edit or submit.
      submittedLocal=true;notice=ui("Questionnaire submitted.","پرسش‌نامه با موفقیت ارسال شد.");
      try{const latest=await getQuestionnaire(id,lang,signal);if(active())take(latest);}
      catch(e){if(sessionError(e))return;notice=ui("Submitted. Reload to see the latest server status.","ارسال شد؛ برای مشاهده وضعیت جدید دوباره دریافت کنید.");}
    }catch(e){if(!sessionError(e))status(fail(e));}
    finally{if(active()){setBusy(false);draw();}}
  }
  async function fileAction(action,fileId){
    if(!active()||busy)return;
    const f=files.find(v=>v.id===fileId&&fileRules(v.questionKey)?.category===v.category);
    if(!f)return;
    if(action==="delete"&&(!editable()||!isProjectFileDeletable(f,model.state)||!window.confirm(ui("Remove this attached file?","فایل پیوست حذف شود؟"))))return;
    setBusy(true);
    try{
      if(action==="download"){
        const blob=await downloadProjectFile(id,f.id,signal);if(!active())return;
        savePrivateDownload(blob,f.name,f.id);
      }else{
        await deleteProjectFile(id,f.id,signal);if(!active())return;await loadFiles();
        notice=ui("Attachment removed.","پیوست حذف شد.");
      }
    }catch(e){if(!sessionError(e))status(fail(e));}
    finally{if(active()){setBusy(false);draw();}}
  }
  host.onclick=async event=>{
    const control=event.target.closest("[data-q-action]");if(!control)return;
    event.preventDefault();event.stopPropagation();if(busy)return;
    const [action,value]=control.dataset.qAction.split(":");const index=Number(value);
    if(action==="reload"){if(dirty()&&editable()&&!window.confirm(ui("Discard unsaved changes?","تغییرات ذخیره‌نشده حذف شوند؟")))return;await init();return;}
    if(action==="page"&&projects&&Number.isSafeInteger(index)&&index>0&&index<=projects.lastPage){page=index;await init();return;}
    if(action==="start"&&model?.state==="not_started"&&canStart()){
      setBusy(true);
      try{await startQuestionnaire(id,signal);if(!active())return;const result=await getQuestionnaire(id,lang,signal);if(!active())return;take(result,true);await loadFiles();notice=model.state==="draft"?ui("Questionnaire started.","پرسش‌نامه شروع شد."):"";}
      catch(e){if(!sessionError(e))status(fail(e));}
      finally{if(active()){setBusy(false);draw();}}return;
    }
    if(action==="step"){await navigate(index,false);return;}
    if(action==="previous"){await navigate(step-1,false);return;}
    if(action==="next"){await navigate(step+1,true);return;}
    if(action==="save"&&editable()){
      setBusy(true);try{if(await saveCurrent(false)){status(ui("Draft saved.","پیش‌نویس ذخیره شد."));}}
      finally{if(active()){setBusy(false);draw();}}return;
    }
    if(action==="submit"){await submitAll();return;}
    if(action==="files-reload"){setBusy(true);try{await loadFiles();}finally{if(active()){setBusy(false);draw();}}return;}
    if(action==="delete"||action==="download"){await fileAction(action,index);}
  };
  host.onchange=async event=>{
    const input=event.target;
    if(!input.dataset.qAnswer&&!input.dataset.qFile&&!input.hasAttribute("data-q-reference"))return;
    event.stopPropagation();if(!editable()||busy)return;
    if(input.dataset.qAnswer){
      const q=currentSection()?.questions.find(v=>v.key===input.dataset.qAnswer);
      if(!q||!q.options.some(o=>o.value===input.value))return;
      if(q.type==="single")answers[q.key]=input.value;
      else{
        const values=Array.isArray(answers[q.key])?[...answers[q.key]]:[];
        const result=input.checked?[...new Set([...values,input.value])]:values.filter(v=>v!==input.value);
        if(q.maxChoices!==null&&result.length>q.maxChoices){status(ui("Maximum choices reached.","حداکثر تعداد انتخاب رعایت شود."));draw(input.id);return;}
        answers[q.key]=result;
      }
      notice="";draw(input.id);return;
    }
    if(input.dataset.qFile){
      const key=input.dataset.qFile,file=input.files?.[0];
      if(!currentSection()?.questions.some(q=>q.key===key)||!file)return;
      if(!validateLinkedFile(file,key)){status(ui("Unsupported file type or size.","نوع یا حجم فایل مجاز نیست."));input.value="";return;}
      setBusy(true);
      try{if(key==="design_reference"&&!await saveCurrent(false))return;await uploadLinkedFile(id,key,file,signal);if(!active())return;await loadFiles();notice=ui("Attachment uploaded.","فایل پیوست آپلود شد.");}
      catch(e){if(!sessionError(e))status(fail(e));}
      finally{if(active()){setBusy(false);draw();}}return;
    }
    reference=input.value;
  };
  host.oninput=event=>{
    if(event.target.hasAttribute("data-q-reference")&&editable()&&!busy){
      event.stopPropagation();reference=event.target.value;
      const el=host.querySelector("[data-q-dirty]");if(el)el.textContent=ui("Unsaved changes","تغییرات ذخیره‌نشده");
    }
  };
  host.onsubmit=event=>{event.preventDefault();event.stopPropagation();};
  void init();
  return ()=>{controller.abort();parentSignal?.removeEventListener("abort",abort);host.onclick=host.onchange=host.oninput=host.onsubmit=null;};
}
